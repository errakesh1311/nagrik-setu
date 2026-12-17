// Learner licence booking: the Form 2 details are checked and saved with the order.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-ll-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', ADMIN_TOKEN: 'admintoken'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');

let server, base, cookie = '';
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const req = async (p, { method = 'GET', body, headers = {} } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const dobAt = years => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - years); d.setUTCDate(d.getUTCDate() - 2); return d.toISOString().slice(0, 10); };
const good = () => ({ cov: ['MCWG', 'LMV'], rel: 'S/o', father: 'Ram Prasad', dob: dobAt(22), gender: 'Male', rto: 'Dwarka, Delhi', pin: '110075', address: 'House 12, Sector 7, Dwarka', aadhaarMobile: 'yes', blood: 'B+', edu: 'Graduate', lang: 'Hindi' });

test('learner licence: details are required, checked by age, and saved on the order', async () => {
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9876505555' } });
  await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9876505555', code: sms.devCodes.get('9876505555') } });
  const order = ll => req('/api/orders', { method: 'POST', body: { service: 'learner-licence', state: 'Delhi', contact: { name: 'Suresh Kumar' }, ll } });

  assert.equal((await order(undefined)).status, 400);
  assert.match((await order({ ...good(), cov: [] })).body.error, /licence you need/);
  assert.match((await order({ ...good(), father: '' })).body.error, /father/);
  assert.match((await order({ ...good(), dob: dobAt(15) })).body.error, /at least 16/);
  assert.match((await order({ ...good(), dob: dobAt(17) })).body.error, /only a gearless/);
  assert.equal((await order({ ...good(), dob: dobAt(17), cov: ['MCWOG'] })).status, 201);
  assert.match((await order({ ...good(), pin: '12345' })).body.error, /PIN/);

  const r = await order({ ...good(), cov: ['LMV', 'LMV', 'TRUCK'], blood: 'Z+' });
  assert.equal(r.status, 201);
  // only our fee now; the Sarathi fee (₹150 a class + ₹50 test) is collected later
  assert.equal(r.body.order.amount, 499);
  const two = await order({ ...good(), cov: ['MCWG', 'LMV'] });
  assert.equal(two.body.order.amount, 499);
  const g = await req('/api/orders/' + r.body.order.id);
  assert.deepEqual(g.body.order.draft.ll.cov, ['LMV']);
  assert.equal(g.body.order.draft.govFee, 200);
  assert.equal((await req('/api/orders/' + two.body.order.id)).body.order.draft.govFee, 350);
  assert.equal(g.body.order.draft.ll.blood, '');
  assert.equal(g.body.order.draft.ll.father, 'Ram Prasad');
  const a = await req('/api/admin/orders/' + r.body.order.id, { headers: { Authorization: 'Bearer admintoken' } });
  assert.equal(a.status, 200);
  assert.equal((a.body.order || a.body).draft.ll.rto, 'Dwarka, Delhi');
});
