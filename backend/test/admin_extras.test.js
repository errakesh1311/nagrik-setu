// Coupons, fee changes, team notes, refunds and the orders report.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-extra-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: '', RAZORPAY_KEY_ID: '', PAYMENT_GATEWAY: '', ADMIN_TOKEN: 'admintoken'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');

let server, base, cookie = '';
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const req = async (p, { method = 'GET', body, admin } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(admin ? { Authorization: 'Bearer admintoken' } : cookie ? { Cookie: cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc && !admin) cookie = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, body: ct.includes('json') ? await r.json() : await r.text(), headers: r.headers };
};

test('setup: log in', async () => {
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9876534567' } });
  const v = await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9876534567', code: sms.devCodes.get('9876534567') } });
  assert.equal(v.body.ok, true);
});

test('fees: admin changes a fee; prices and orders use it; reset goes back', async () => {
  const f = await req('/api/admin/fees', { admin: true });
  const pan = f.body.fees.find(x => x.slug === 'pan-card-new'); assert.equal(pan.fee, 149);
  assert.equal((await req('/api/admin/fees', { method: 'PUT', admin: true, body: { slug: 'pan-card-new', fee: 199 } })).body.fee, 199);
  assert.equal((await req('/api/orders/prices')).body.services['pan-card-new'].fee, 199);
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  assert.equal(o.body.order.amount, 199);
  assert.equal((await req('/api/admin/fees', { method: 'PUT', admin: true, body: { slug: 'pan-card-new', fee: null } })).body.fee, 149);
  assert.equal((await req('/api/admin/fees', { method: 'PUT', admin: true, body: { slug: 'pan-card-new', fee: -5 } })).status, 400);
});

test('coupons: create, preview, apply on order, counted only when paid, limits', async () => {
  assert.equal((await req('/api/admin/coupons', { method: 'POST', admin: true, body: { code: 'new20', kind: 'percent', value: 20, max: 1 } })).status, 200);
  await req('/api/admin/coupons', { method: 'POST', admin: true, body: { code: 'FLAT500', kind: 'flat', value: 500 } });
  await req('/api/admin/coupons', { method: 'POST', admin: true, body: { code: 'OLD', kind: 'flat', value: 50, expires: '2020-01-01' } });
  const pv = await req('/api/orders/coupon', { method: 'POST', body: { code: 'New20', service: 'income-certificate' } });
  assert.equal(pv.body.ok, true); assert.equal(pv.body.discount, 60); assert.equal(pv.body.total, 239);
  assert.match((await req('/api/orders/coupon', { method: 'POST', body: { code: 'OLD', service: 'income-certificate' } })).body.error, /expired/);
  assert.match((await req('/api/orders/coupon', { method: 'POST', body: { code: 'NOPE', service: 'income-certificate' } })).body.error, /not valid/);
  // flat coupon bigger than the fee leaves ₹1 to pay
  const fl = await req('/api/orders/coupon', { method: 'POST', body: { code: 'FLAT500', service: 'income-certificate' } });
  assert.equal(fl.body.total, 1);
  const o = await req('/api/orders', { method: 'POST', body: { service: 'income-certificate', state: 'Bihar', coupon: 'new20', contact: { name: 'Asha Devi' } } });
  assert.equal(o.status, 201); assert.equal(o.body.order.amount, 239);
  assert.ok(o.body.order.items.some(l => l.key === 'coupon' && l.amount === -60 && l.label === 'Coupon NEW20'));
  assert.equal((await req('/api/admin/coupons', { admin: true })).body.coupons.find(c => c.code === 'NEW20').used, 0);
  await req('/api/admin/orders/' + o.body.order.id, { method: 'PATCH', admin: true, body: { status: 'paid', ref: 'UPI 9' } });
  assert.equal((await req('/api/admin/coupons', { admin: true })).body.coupons.find(c => c.code === 'NEW20').used, 1);
  // max 1 use reached
  const again = await req('/api/orders', { method: 'POST', body: { service: 'income-certificate', state: 'Bihar', coupon: 'NEW20', contact: { name: 'Asha Devi' } } });
  assert.equal(again.status, 400); assert.match(again.body.error, /used up/);
  // rent agreement takes coupons too
  const rp = await req('/api/orders/coupon', { method: 'POST', body: { code: 'FLAT500', service: 'rent-agreement', total: 398 } });
  assert.equal(rp.body.total, 1);
  assert.equal((await req('/api/admin/coupons/OLD', { method: 'DELETE', admin: true })).body.coupons.some(c => c.code === 'OLD'), false);
});

test('team notes stay private; refund only after paid; report downloads', async () => {
  const o = await req('/api/orders', { method: 'POST', body: { service: 'income-certificate', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  const id = o.body.order.id;
  await req('/api/admin/orders/' + id, { method: 'PATCH', admin: true, body: { admin_note: 'Customer prefers a call after 6 pm' } });
  const a = await req('/api/admin/orders/' + id, { admin: true });
  assert.equal(a.body.order.admin_notes[0].text, 'Customer prefers a call after 6 pm');
  const mine = await req('/api/orders/' + id);
  assert.equal(mine.body.order.admin_notes, undefined, 'customer never sees team notes');
  assert.ok(!JSON.stringify((await req('/api/orders/mine')).body).includes('after 6 pm'));
  assert.equal((await req('/api/admin/orders/' + id, { method: 'PATCH', admin: true, body: { status: 'refunded' } })).status, 400);
  await req('/api/admin/orders/' + id, { method: 'PATCH', admin: true, body: { status: 'paid', ref: 'UPI 10' } });
  const rf = await req('/api/admin/orders/' + id, { method: 'PATCH', admin: true, body: { status: 'refunded', ref: 'rfnd_1' } });
  assert.equal(rf.body.order.status, 'refunded');
  assert.equal((await req('/api/orders/' + id)).body.order.status, 'refunded');
  const st = (await req('/api/admin/orders', { admin: true })).body.stats;
  assert.equal(st.refunded_n, 1);
  const csv = await req('/api/admin/export/orders.csv', { admin: true });
  assert.equal(csv.status, 200); assert.match(csv.headers.get('content-type'), /text\/csv/);
  assert.ok(csv.body.includes('Order ID,Placed (IST)') && csv.body.includes(id) && csv.body.includes('NEW20'));
  assert.equal((await req('/api/admin/export/orders.csv')).status, 401);
});
