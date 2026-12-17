// Razorpay Standard Checkout: create order, signature check, paid only when it matches.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-rzp-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: 'pk', PAYU_SALT: 'ps', PAYMENT_GATEWAY: 'razorpay',
  RAZORPAY_KEY_ID: 'rzp_test_fakekey', RAZORPAY_KEY_SECRET: 'fake_secret', RAZORPAY_WEBHOOK_SECRET: 'whsec'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const razorpay = require('../src/lib/razorpay');
const app = require('../src/app');
const sig = (o, p) => crypto.createHmac('sha256', 'fake_secret').update(`${o}|${p}`).digest('hex');

// Fake Razorpay API
const RZ = { orders: {}, payments: {}, n: 0, fail401: false };
razorpay._fetch = async (url, opts) => {
  assert.equal(opts.headers.Authorization, 'Basic ' + Buffer.from('rzp_test_fakekey:fake_secret').toString('base64'));
  if (RZ.fail401) return { ok: false, status: 401, json: async () => ({ error: { description: 'Authentication failed' } }) };
  const u = new URL(url);
  if (opts.method === 'POST' && u.pathname === '/v1/orders') {
    const b = JSON.parse(opts.body); const id = 'order_T' + (++RZ.n);
    RZ.orders[id] = { id, amount: b.amount, currency: b.currency, receipt: b.receipt, notes: b.notes, status: 'created' };
    return { ok: true, status: 200, json: async () => RZ.orders[id] };
  }
  const m = u.pathname.match(/^\/v1\/orders\/(.+)\/payments$/);
  if (m) return { ok: true, status: 200, json: async () => ({ items: RZ.payments[m[1]] || [] }) };
  return { ok: false, status: 404, json: async () => ({ error: { description: 'not found' } }) };
};

let server, base, cookie = '';
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const req = async (p, { method = 'GET', body, headers = {}, raw } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
let id, opts;

test('Razorpay: order creates a Razorpay order; browser gets only the key ID', async () => {
  const pr = await req('/api/orders/prices');
  assert.equal(pr.body.gateway, 'razorpay'); assert.equal(pr.body.mode, 'test');
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9876523456' } });
  await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9876523456', code: sms.devCodes.get('9876523456') } });
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi', email: 'asha@example.com' } } });
  assert.equal(o.status, 201);
  id = o.body.order.id; opts = o.body.payment;
  assert.equal(opts.gateway, 'razorpay'); assert.equal(opts.key, 'rzp_test_fakekey'); assert.equal(opts.amount, 14900); assert.equal(opts.currency, 'INR');
  assert.equal(opts.notes.bs_order, id); assert.equal(opts.prefill.contact, '+919876523456');
  assert.ok(!JSON.stringify(o.body).includes('fake_secret'), 'secret never leaves the server');
  assert.equal(RZ.orders[opts.order_id].receipt, id);
});

test('Razorpay: verify rejects missing fields and a wrong signature', async () => {
  assert.equal((await req('/api/payments/razorpay/verify', { method: 'POST', body: { order: id } })).status, 400);
  const bad = await req('/api/payments/razorpay/verify', { method: 'POST', body: { order: id, razorpay_order_id: opts.order_id, razorpay_payment_id: 'pay_X', razorpay_signature: 'a'.repeat(64) } });
  assert.equal(bad.status, 400);
  const other = await req('/api/payments/razorpay/verify', { method: 'POST', body: { order: id, razorpay_order_id: 'order_other', razorpay_payment_id: 'pay_X', razorpay_signature: sig('order_other', 'pay_X') } });
  assert.equal(other.status, 400, 'a valid signature for some other order does not count');
  assert.notEqual((await req('/api/orders/' + id)).body.order.status, 'paid');
});

test('Razorpay: a matching signature marks the order paid', async () => {
  const ok = await req('/api/payments/razorpay/verify', { method: 'POST', body: { order: id, razorpay_order_id: opts.order_id, razorpay_payment_id: 'pay_OK1', razorpay_signature: sig(opts.order_id, 'pay_OK1') } });
  assert.equal(ok.status, 200); assert.equal(ok.body.paid, true);
  const g = await req('/api/orders/' + id);
  assert.equal(g.body.order.status, 'paid'); assert.equal(g.body.order.payment_ref, 'pay_OK1'); assert.equal(g.body.canPay, false);
});

test('Razorpay: a captured payment is caught on reload even if the browser never called verify', async () => {
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  const p = o.body.payment;
  RZ.payments[p.order_id] = [{ id: 'pay_F1', status: 'failed', amount: 14900 }, { id: 'pay_C1', status: 'captured', amount: 14900 }];
  const g = await req('/api/orders/' + o.body.order.id);
  assert.equal(g.body.order.status, 'paid'); assert.equal(g.body.order.payment_ref, 'pay_C1');
});

test('Razorpay: retry makes a new Razorpay order; wrong server keys give a friendly error, not a logout', async () => {
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  const again = await req(`/api/orders/${o.body.order.id}/pay`, { method: 'POST' });
  assert.equal(again.status, 200); assert.notEqual(again.body.payment.order_id, o.body.payment.order_id);
  RZ.fail401 = true;
  const broken = await req(`/api/orders/${o.body.order.id}/pay`, { method: 'POST' });
  assert.equal(broken.status, 502); assert.match(broken.body.error, /could not start/);
  const fresh = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  assert.equal(fresh.status, 201); assert.equal(fresh.body.payment, null, 'order is still saved');
  RZ.fail401 = false;
});

test('Razorpay: webhook needs the right signature', async () => {
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  const p = o.body.payment;
  const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_W1', order_id: p.order_id, amount: 14900, notes: { bs_order: o.body.order.id } } } } });
  assert.equal((await req('/api/payments/razorpay/webhook', { method: 'POST', raw: body, headers: { 'X-Razorpay-Signature': 'nope' } })).status, 401);
  const good = crypto.createHmac('sha256', 'whsec').update(body).digest('hex');
  assert.equal((await req('/api/payments/razorpay/webhook', { method: 'POST', raw: body, headers: { 'X-Razorpay-Signature': good } })).status, 200);
  assert.equal((await req('/api/orders/' + o.body.order.id)).body.order.status, 'paid');
});

test('Razorpay: amounts under ₹1 are refused', async () => {
  await assert.rejects(razorpay.createOrder({ orderId: 'BSX', amount: 0.5 }), /at least/);
});
