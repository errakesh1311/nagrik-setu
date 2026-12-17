// Pay by UPI while no payment gateway is switched on.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-upi-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', UPI_ID: 'bharatscheme@ybl', UPI_NAME: 'BharatScheme', ADMIN_TOKEN: 'admintoken', ADMIN_EMAIL: 'team@bharatscheme.test'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const mailer = require('../src/lib/mailer');
const app = require('../src/app');

let server, base, cookie = '';
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const req = async (p, { method = 'GET', body, headers = {} } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

test('UPI: order page offers UPI, customer sends the UTR, team marks it paid', async () => {
  const pr = await req('/api/orders/prices');
  assert.equal(pr.body.payments, false); assert.equal(pr.body.upi, true);
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9876501234' } });
  await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9876501234', code: sms.devCodes.get('9876501234') } });
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  assert.equal(o.status, 201);
  const id = o.body.order.id;
  const g = await req('/api/orders/' + id);
  assert.equal(g.body.canPay, false);
  assert.deepEqual(g.body.upi, { id: 'bharatscheme@ybl', name: 'BharatScheme' });
  assert.equal((await req(`/api/orders/${id}/upi-ref`, { method: 'POST', body: { utr: '12345' } })).status, 400);
  const before = (mailer.devMails || []).length;
  const u = await req(`/api/orders/${id}/upi-ref`, { method: 'POST', body: { utr: '4123 4567 8901' } });
  assert.equal(u.status, 200); assert.equal(u.body.order.payment_ref, 'UTR 412345678901'); assert.equal(u.body.order.status, 'pending');
  if (mailer.devMails) assert.ok(mailer.devMails.length > before, 'team gets an email');
  const H = { Authorization: 'Bearer admintoken' };
  const pd = await req('/api/admin/orders/' + id, { method: 'PATCH', headers: H, body: { status: 'paid', ref: 'UTR 412345678901' } });
  assert.equal(pd.status, 200); assert.equal(pd.body.order.status, 'paid');
  const g2 = await req('/api/orders/' + id);
  assert.equal(g2.body.upi, null);
  assert.equal((await req(`/api/orders/${id}/upi-ref`, { method: 'POST', body: { utr: '412345678901' } })).status, 409);
});
