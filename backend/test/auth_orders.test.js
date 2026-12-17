// Login + orders + payments, end to end against the app with the file store and fake SMS/Cashfree.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-test-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret',
  ALLOWED_ORIGINS: 'http://site.test', CASHFREE_APP_ID: 'app', CASHFREE_SECRET_KEY: 'cf-secret', CASHFREE_ENV: 'sandbox',
  SITE_URL: 'https://bharatscheme.com', API_URL: 'https://api.bharatscheme.com', ADMIN_TOKEN: 'admintoken', ESIGN_ENABLED: 'true', ADMIN_EMAIL: 'team@bharatscheme.test'
});
const mailer = require('../src/lib/mailer');

const cashfree = require('../src/lib/cashfree');
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');

// Fake Cashfree
const cf = { orders: {}, calls: [] };
cashfree._fetch = async (url, opts) => {
  cf.calls.push({ url, opts });
  const j = (status, body) => ({ ok: status < 300, status, json: async () => body });
  const m = url.match(/\/pg\/orders(?:\/([^/]+))?(\/payments)?$/);
  if (opts.method === 'POST') { const b = JSON.parse(opts.body); cf.orders[b.order_id] = { ...b, order_status: 'ACTIVE', payment_session_id: 'sess_' + b.order_id }; return j(200, cf.orders[b.order_id]); }
  if (m && m[2]) return j(200, cf.orders[m[1]]?.order_status === 'PAID' ? [{ payment_status: 'SUCCESS', cf_payment_id: 'pay123' }] : []);
  if (m && m[1]) return cf.orders[m[1]] ? j(200, cf.orders[m[1]]) : j(404, { message: 'not found' });
  return j(404, {});
};

let server, base;
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });

let cookie = '';
const req = async (p, { method = 'GET', body, headers = {}, raw } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => ({})), headers: r.headers };
};

const draft = { kind: 'Residential', agDate: '2026-12-16', city: 'Noida', state: 'Uttar Pradesh', address: 'B-12, Sector 62, Noida 201301', start: '2027-01-01', months: '11',
  rent: '18000', due: '5', deposit: '36000', maint: 'no', notice: '1', ltype: 'Individual', landlords: [{ name: 'Sunil Verma', idType: 'PAN', address: 'Ghaziabad' }],
  ttype: 'Individual', tenants: [{ name: 'Neha Gupta', idType: 'Aadhaar', address: 'Jaipur' }, { name: 'Riya Jain', idType: 'PAN', address: 'Delhi' }] };

test('login options report OTP on', async () => {
  const r = await req('/api/auth/options');
  assert.equal(r.body.otp, true); assert.equal(r.body.google, false);
});

test('cannot create an order without logging in', async () => {
  const r = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft } });
  assert.equal(r.status, 401);
});

test('rejects a request from another site', async () => {
  const r = await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9812345678' }, headers: { Origin: 'https://evil.example' } });
  assert.equal(r.status, 403);
});

test('OTP: bad number, send, resend too soon, wrong code, right code', async () => {
  assert.equal((await req('/api/auth/otp/send', { method: 'POST', body: { phone: '12345' } })).status, 400);
  const s = await req('/api/auth/otp/send', { method: 'POST', body: { phone: '+91 98123 45678' } });
  assert.equal(s.status, 200); assert.equal(s.body.phone, '9812345678');
  const again = await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9812345678' } });
  assert.equal(again.status, 429);
  const code = sms.devCodes.get('9812345678');
  assert.match(code, /^\d{6}$/);
  const wrong = String((Number(code) + 1) % 1000000).padStart(6, '1');
  const w = await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9812345678', code: wrong } });
  assert.equal(w.status, 400); assert.match(w.body.error, /tries left/);
  const ok = await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9812345678', code } });
  assert.equal(ok.status, 200); assert.equal(ok.body.user.phone, '9812345678');
  assert.match(ok.headers.get('set-cookie'), /HttpOnly/i);
  // the code can't be used twice
  const reuse = await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9812345678', code } });
  assert.equal(reuse.status, 400);
  const me = await req('/api/auth/me');
  assert.equal(me.body.user.phone, '9812345678');
});

test('prices are public', async () => {
  const r = await req('/api/orders/prices');
  assert.equal(r.body.prices['rent-agreement'].addons.doorstep.amount, 149);
});

let orderId;
test('creates an order with server-side pricing and a Cashfree session', async () => {
  const bad = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft: { ...draft, rent: '' }, contact: { name: 'Neha' } } });
  assert.equal(bad.status, 400); assert.match(bad.body.error, /rent/);
  const noAddr = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft, addons: ['doorstep'], contact: { name: 'Neha Gupta' } } });
  assert.equal(noAddr.status, 400);
  const r = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft, addons: ['doorstep', 'esign', 'hack'], contact: { name: 'Neha Gupta', email: 'neha@example.com' }, deliveryAddress: '45 Civil Lines, Jaipur 302006', amount: 1 } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  // 349 + 49 + 149 + 25 x 3 signers
  assert.equal(r.body.order.amount, 349 + 49 + 149 + 75);
  assert.equal(r.body.payment.sessionId, 'sess_' + r.body.order.id);
  orderId = r.body.order.id;
  const sent = JSON.parse(cf.calls.at(-1).opts.body);
  assert.equal(sent.order_amount, 622); assert.equal(sent.customer_details.customer_phone, '9812345678');
  assert.match(sent.order_meta.return_url, /rent-agreement-order\?order_id=\{order_id\}/);
  const leads = await store.listLeads({});
  assert.equal(leads[0].service, 'Rent agreement (order)'); assert.match(leads[0].notes, new RegExp(orderId));
});

test('order status stays unpaid until Cashfree says PAID', async () => {
  let r = await req('/api/orders/' + orderId);
  assert.equal(r.body.order.status, 'pending'); assert.equal(r.body.canPay, true);
  cf.orders[orderId].order_status = 'PAID';
  r = await req('/api/orders/' + orderId);
  assert.equal(r.body.order.status, 'paid');
  const leads = await store.listLeads({});
  assert.equal(leads[0].status, 'in_progress'); assert.match(leads[0].notes, /PAID Rs 622/);
  // work step starts, and the team and the customer get emails
  assert.equal(r.body.order.progress, 'received');
  await new Promise(res => setTimeout(res, 50));
  assert.ok(mailer.devMails.some(m => m.to.includes('team@bharatscheme.test') && /New order, waiting for payment/.test(m.subject)));
  assert.ok(mailer.devMails.some(m => m.to.includes('team@bharatscheme.test') && /Payment received/.test(m.subject)));
  assert.ok(mailer.devMails.some(m => m.to.includes('neha@example.com') && /Payment received/.test(m.subject)));
});

test('admin: list orders, update the work step with a message, customer sees it', async () => {
  const A = { Authorization: 'Bearer admintoken' };
  assert.equal((await req('/api/admin/orders')).status, 401);
  const l = await req('/api/admin/orders?status=paid', { headers: A });
  assert.equal(l.status, 200); assert.ok(l.body.orders.some(o => o.id === orderId)); assert.ok(l.body.steps.waiting);
  assert.equal(l.body.orders.find(o => o.id === orderId).draft, undefined);
  const full = await req('/api/admin/orders/' + orderId, { headers: A });
  assert.equal(full.body.order.draft.city, 'Noida');
  assert.equal((await req('/api/admin/orders/' + orderId, { method: 'PATCH', headers: A, body: { progress: 'hacked' } })).status, 400);
  assert.equal((await req('/api/admin/orders/' + orderId, { method: 'PATCH', headers: A, body: { status: 'created' } })).status, 400);
  const before = mailer.devMails.length;
  const u = await req('/api/admin/orders/' + orderId, { method: 'PATCH', headers: A, body: { progress: 'waiting', note: "Please send the tenant's ID on WhatsApp", notify: true } });
  assert.equal(u.status, 200); assert.equal(u.body.order.progress, 'waiting');
  assert.equal(mailer.devMails.length, before + 1); assert.match(mailer.devMails.at(-1).subject, /Waiting for you/);
  const mine = await req('/api/orders/' + orderId);
  assert.equal(mine.body.order.progress, 'waiting');
  assert.equal(mine.body.order.progress_log.at(-1).note, "Please send the tenant's ID on WhatsApp");
  const list = await req('/api/orders/mine');
  assert.equal(list.body.orders.find(o => o.id === orderId).progress, 'waiting');
});

test('admin: mark an unpaid order as paid offline, and cancel another', async () => {
  const A = { Authorization: 'Bearer admintoken' };
  const o1 = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft, contact: { name: 'Neha Gupta' } } });
  const p = await req('/api/admin/orders/' + o1.body.order.id, { method: 'PATCH', headers: A, body: { status: 'paid', ref: 'UPI 1234' } });
  assert.equal(p.body.order.status, 'paid'); assert.equal(p.body.order.payment_ref, 'UPI 1234'); assert.equal(p.body.order.progress, 'received');
  const o2 = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft, contact: { name: 'Neha Gupta' } } });
  const c = await req('/api/admin/orders/' + o2.body.order.id, { method: 'PATCH', headers: A, body: { status: 'cancelled' } });
  assert.equal(c.body.order.status, 'cancelled');
  const st = await req('/api/admin/orders', { headers: A });
  assert.ok(st.body.stats.paid >= 2);
});

test('another user cannot see the order', async () => {
  const keep = cookie; cookie = '';
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9000000001' } });
  await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9000000001', code: sms.devCodes.get('9000000001') } });
  const r = await req('/api/orders/' + orderId);
  assert.equal(r.status, 404);
  cookie = keep;
});

test('webhook: rejects a bad signature, accepts a good one', async () => {
  const o = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft, contact: { name: 'Neha Gupta' } } });
  const id = o.body.order.id;
  const payload = JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: { order: { order_id: id, order_amount: o.body.order.amount }, payment: { payment_status: 'SUCCESS', cf_payment_id: 777 } } });
  const ts = String(Date.now());
  const bad = await req('/api/payments/cashfree/webhook', { method: 'POST', raw: payload, headers: { 'x-webhook-timestamp': ts, 'x-webhook-signature': 'nope' } });
  assert.equal(bad.status, 401);
  const sig = crypto.createHmac('sha256', 'cf-secret').update(ts + payload).digest('base64');
  const good = await req('/api/payments/cashfree/webhook', { method: 'POST', raw: payload, headers: { 'x-webhook-timestamp': ts, 'x-webhook-signature': sig } });
  assert.equal(good.status, 200);
  const r = await req('/api/orders/' + id);
  assert.equal(r.body.order.status, 'paid');
});

test('logout ends the session', async () => {
  await req('/api/auth/logout', { method: 'POST' });
  assert.equal((await req('/api/auth/me')).status, 401);
});

test('profile: update name and email', async () => {
  cookie = '';
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9000000002' } });
  await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9000000002', code: sms.devCodes.get('9000000002') } });
  assert.equal((await req('/api/auth/me', { method: 'PATCH', body: { email: 'bad' } })).status, 400);
  const r = await req('/api/auth/me', { method: 'PATCH', body: { name: 'Asha Rao', email: 'asha@example.com' } });
  assert.equal(r.body.user.name, 'Asha Rao'); assert.equal(r.body.user.email, 'asha@example.com');
  const list = await req('/api/orders/mine');
  assert.deepEqual(list.body.orders, []);
});

test('email login creates an account', async () => {
  const mailer = require('../src/lib/mailer');
  cookie = '';
  assert.equal((await req('/api/auth/email/send', { method: 'POST', body: { email: 'nope' } })).status, 400);
  const s = await req('/api/auth/email/send', { method: 'POST', body: { email: 'Ravi@Example.com' } });
  assert.equal(s.status, 200); assert.equal(s.body.email, 'ravi@example.com');
  const code = mailer.devCodes.get('ravi@example.com');
  // a code sent to an email can't be used as a phone code
  assert.equal((await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9000000003', code } })).status, 400);
  const v = await req('/api/auth/email/verify', { method: 'POST', body: { email: 'ravi@example.com', code } });
  assert.equal(v.status, 200); assert.equal(v.body.user.email, 'ravi@example.com');
});

test('service order: server price, state required, free services skip payment', async () => {
  const bad = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', contact: { name: 'Ravi Kumar', phone: '9876500000' }, state: 'Narnia' } });
  assert.equal(bad.status, 400);
  const r = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', contact: { name: 'Ravi Kumar', phone: '9876500000' }, state: 'Bihar', note: 'Need e-PAN fast', amount: 1 } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const { SERVICES } = require('../src/lib/pricing');
  assert.equal(r.body.order.amount, SERVICES['pan-card-new'].fee);
  assert.ok(r.body.payment.sessionId);
  const free = await req('/api/orders', { method: 'POST', body: { service: 'cyber-crime-complaint', contact: { name: 'Ravi Kumar', phone: '9876500000' }, state: 'Bihar' } });
  assert.equal(free.status, 201); assert.equal(free.body.free, true); assert.equal(free.body.payment, null);
  const list = await req('/api/orders/mine');
  assert.equal(list.body.orders.length, 2);
});

test('HSRP package: priced by vehicle type, details checked on the server', async () => {
  const base = { service: 'hsrp-number-plate', state: 'Delhi', contact: { name: 'Neha Gupta', phone: '9812345678' } };
  const bad = await req('/api/orders', { method: 'POST', body: { ...base, hsrp: { need: 'new', vehicle: 'four', fuel: 'Petrol', regNo: '12', chassis5: 'AB123', engine5: 'CD456' } } });
  assert.equal(bad.status, 400); assert.match(bad.body.error, /registration number/);
  const noAddr = await req('/api/orders', { method: 'POST', body: { ...base, hsrp: { need: 'new', vehicle: 'four', fuel: 'Petrol', regNo: 'dl 3c ab 1234', chassis5: 'ab123', engine5: 'cd456', homeFit: true } } });
  assert.equal(noAddr.status, 400); assert.match(noAddr.body.error, /address/);
  const car = await req('/api/orders', { method: 'POST', body: { ...base, amount: 1, hsrp: { need: 'new', vehicle: 'four', fuel: 'Petrol', regNo: 'dl 3c ab 1234', chassis5: 'ab123', engine5: 'cd456', homeFit: true, address: '45 Civil Lines, Delhi 110054' } } });
  assert.equal(car.status, 201, JSON.stringify(car.body));
  assert.equal(car.body.order.amount, 1349 + 199);
  const o = await req('/api/orders/' + car.body.order.id);
  assert.equal(o.body.order.draft.hsrp.regNo, 'DL3CAB1234'); assert.equal(o.body.order.draft.hsrp.chassis5, 'AB123');
  const sticker = await req('/api/orders', { method: 'POST', body: { ...base, hsrp: { need: 'sticker', vehicle: 'two', fuel: 'CNG', regNo: 'UP16AB1234', chassis5: 'AB123', engine5: 'CD456', homeFit: true, address: 'ignored for sticker' } } });
  assert.equal(sticker.body.order.amount, 899);
  const bike = await req('/api/orders', { method: 'POST', body: { ...base, hsrp: { need: 'replacement', vehicle: 'two', fuel: 'Petrol', regNo: 'UP16AB1234', chassis5: 'AB123', engine5: 'CD456' } } });
  assert.equal(bike.body.order.amount, 1199);
});

test('rent agreement keeps a valid PAN and only the last 4 Aadhaar digits', async () => {
  const d = { ...draft, landlords: [{ name: 'Sunil Verma', idType: 'PAN', idNo: 'abcde1234f', address: 'Ghaziabad' }],
    tenants: [{ name: 'Neha Gupta', idType: 'Aadhaar', idNo: '1234 5678 9012', address: 'Jaipur' }, { name: 'Riya Jain', idType: 'PAN', idNo: 'BAD', address: 'Delhi' }] };
  const r = await req('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft: d, contact: { name: 'Neha Gupta', phone: '9812345678' } } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const o = await req('/api/orders/' + r.body.order.id);
  assert.equal(o.body.order.draft.landlords[0].idNo, 'ABCDE1234F');
  assert.equal(o.body.order.draft.tenants[0].idNo, '9012');
  assert.equal(o.body.order.draft.tenants[1].idNo, '');
});

test('admin stats: money per day, and enquiries apart from order leads', async () => {
  const H = { Authorization: 'Bearer ' + process.env.ADMIN_TOKEN };
  const o = await (await fetch(base + '/api/admin/orders', { headers: H })).json();
  assert.equal(o.ok, true);
  assert.equal(o.stats.series.length, 30);
  assert.ok(Array.isArray(o.stats.bysvc) && 'conversion' in o.stats && 'avg' in o.stats);
  const cu = await (await fetch(base + '/api/admin/customers', { headers: H })).json();
  assert.equal(cu.ok, true); assert.ok(cu.customers.length >= 1 && 'spent' in cu.customers[0]);
  assert.ok('revenue_today' in o.stats && 'revenue_month' in o.stats && Array.isArray(o.stats.top));
  const all = (await (await fetch(base + '/api/leads?limit=500', { headers: H })).json()).leads;
  const enq = (await (await fetch(base + '/api/leads?kind=enquiry&limit=500', { headers: H })).json()).leads;
  const ord = (await (await fetch(base + '/api/leads?kind=order&limit=500', { headers: H })).json()).leads;
  assert.equal(enq.length + ord.length, all.length);
  assert.ok(ord.every(l => /\(order\)$/.test(l.service)) && enq.every(l => !/\(order\)$/.test(l.service)));
  const st = (await (await fetch(base + '/api/leads/stats', { headers: H })).json()).stats;
  assert.ok(typeof st.enquiry_new === 'number');
});

test('an order saved while payment was off can be paid later', async () => {
  const r = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi', phone: '9812345670' } } });
  assert.equal(r.status, 201);
  const id = r.body.order.id;
  delete cf.orders[id]; // as if Cashfree was not switched on when the order was placed
  const g = await req('/api/orders/' + id);
  assert.equal(g.body.canPay, true); assert.equal(g.body.payments, true);
  const p = await req(`/api/orders/${id}/pay`, { method: 'POST' });
  assert.equal(p.status, 200); assert.equal(p.body.payment.sessionId, 'sess_' + id);
  assert.equal(cf.orders[id].order_amount, 149);
});
