// Admin live logins list: newest login first, login method, first-time flag and order summary.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'), fs = require('fs'), path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-logins-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: '', RAZORPAY_KEY_ID: '', PAYMENT_GATEWAY: '', ADMIN_TOKEN: 'admintoken'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');
require('../src/lib/users').OTP.gapMs = 0; // allow a second code for the same number in this test

let server, base;
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const call = async (p, { method = 'GET', body, auth } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};
const loginPhone = async phone => {
  await call('/api/auth/otp/send', { method: 'POST', body: { phone } });
  const v = await call('/api/auth/otp/verify', { method: 'POST', body: { phone, code: sms.devCodes.get(phone) } });
  assert.equal(v.body.ok, true);
};

test('logins list needs the admin token', async () => {
  assert.equal((await call('/api/admin/logins')).status, 401);
});

test('a phone login shows up at the top, marked first time, method Mobile OTP', async () => {
  await loginPhone('9811100001');
  await new Promise(r => setTimeout(r, 1100));
  await loginPhone('9811100002');
  const r = await call('/api/admin/logins', { auth: 'admintoken' });
  assert.equal(r.status, 200);
  const [top, next] = r.body.logins;
  assert.equal(top.phone, '9811100002');
  assert.equal(next.phone, '9811100001');
  assert.equal(top.method, 'Mobile OTP');
  assert.equal(top.first_time, true);
  assert.equal(top.today, true);
  assert.equal(top.orders, 0);
  assert.equal(top.latest, null);
  assert.ok(r.body.today >= 2 && r.body.new_today >= 2);
});

test('logging in again moves the person back to the top', async () => {
  await new Promise(r => setTimeout(r, 1100));
  await loginPhone('9811100001');
  const r = await call('/api/admin/logins', { auth: 'admintoken' });
  assert.equal(r.body.logins[0].phone, '9811100001');
});
