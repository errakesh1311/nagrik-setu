// Where visitors came from (Google Ads, search...), today's summary and unpaid-order alerts in /api/admin/logins.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'), fs = require('fs'), path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-src-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: '', RAZORPAY_KEY_ID: '', PAYMENT_GATEWAY: '', ADMIN_TOKEN: 'admintoken'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');
const source = require('../src/lib/source');
const orders = require('../src/lib/orders');
const fdb = require('../src/lib/filedb');
require('../src/lib/users').OTP.gapMs = 0;

let server, base;
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const call = async (p, { method = 'GET', body, auth } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};
const login = async (phone, src) => {
  await call('/api/auth/otp/send', { method: 'POST', body: { phone } });
  return (await call('/api/auth/otp/verify', { method: 'POST', body: { phone, code: sms.devCodes.get(phone), src } })).body.user.id;
};

test('labels: Google Ads, Google search, social, another site, direct', () => {
  assert.deepEqual(source.describe(source.clean({ ads: true, land: '/service-trademark-registration' })), { kind: 'ads', label: 'Google Ads', page: 'Trademark registration', campaign: '', term: '' });
  assert.equal(source.describe(source.clean({ s: 'google', m: 'cpc', c: 'BS ITR' })).kind, 'ads');
  assert.equal(source.describe(source.clean({ ref: 'www.google.co.in', land: '/' })).label, 'Google search');
  assert.equal(source.describe(source.clean({ ref: 'www.google.co.in', land: '/' })).page, 'Home');
  assert.equal(source.describe(source.clean({ ref: 'l.facebook.com' })).kind, 'social');
  assert.equal(source.describe(source.clean({ ref: 'example.org' })).label, 'example.org');
  assert.equal(source.describe(source.clean({ land: '/rent-agreement' })).label, 'Direct');
  assert.equal(source.clean('junk'), null);
  assert.equal(source.clean({ s: '<script>alert(1)</script>'.repeat(10) }).length < 120, true);
  assert.equal(source.describe(null), null);
});

let A;
test('a login from a Google Ads click is tagged in the live list and counted today', async () => {
  A = await login('9833300001', { ads: true, land: '/service-trademark-registration' });
  await login('9833300002', { ref: 'www.google.com', land: '/' });
  const r = await call('/api/admin/logins?limit=10', { auth: 'admintoken' });
  const a = r.body.logins.find(x => x.phone === '9833300001'), b = r.body.logins.find(x => x.phone === '9833300002');
  assert.equal(a.src.label, 'Google Ads'); assert.equal(a.src.page, 'Trademark registration');
  assert.equal(b.src.kind, 'search');
  assert.equal(r.body.day.logins, 2); assert.equal(r.body.day.signups, 2); assert.equal(r.body.day.from_ads, 1);
});

test('orders keep their source; one unpaid for 15+ minutes shows as stuck', async () => {
  const o = await orders.create({ userId: A, service: 'trademark-registration', title: 'Trademark registration', items: [], amount: 1999, contact: { name: 'Kavita', phone: '9833300001' }, src: source.clean({ ads: true, land: '/service-trademark-registration' }) });
  let r = await call('/api/admin/logins', { auth: 'admintoken' });
  assert.equal(r.body.day.orders, 1); assert.equal(r.body.day.unpaid, 1); assert.equal(r.body.day.orders_from_ads, 1);
  assert.equal(r.body.stuck.length, 0, 'not yet: only 0 minutes old');
  const old = new Date(Date.now() - 20 * 60e3).toISOString().slice(0, 19).replace('T', ' ');
  fdb.update('orders', x => x.id === o.id, { created_at: old });
  r = await call('/api/admin/logins', { auth: 'admintoken' });
  assert.equal(r.body.stuck.length, 1);
  assert.equal(r.body.stuck[0].id, o.id); assert.equal(r.body.stuck[0].src.kind, 'ads'); assert.equal(r.body.stuck[0].phone, '9833300001');
  const list = await call('/api/admin/orders', { auth: 'admintoken' });
  assert.equal(list.body.orders.find(x => x.id === o.id).from.label, 'Google Ads');
  const one = await call('/api/admin/orders/' + o.id, { auth: 'admintoken' });
  assert.equal(one.body.order.from.page, 'Trademark registration');
  await orders.setFields(o.id, { status: 'paid' });
  r = await call('/api/admin/logins', { auth: 'admintoken' });
  assert.equal(r.body.stuck.length, 0); assert.equal(r.body.day.paid, 1); assert.equal(r.body.day.revenue, 1999);
});
