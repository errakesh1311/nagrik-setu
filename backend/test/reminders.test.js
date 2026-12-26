// WhatsApp reminders: consent at login, who is due, automatic sending and the team's manual controls.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'), fs = require('fs'), path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-rem-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: '', RAZORPAY_KEY_ID: '', PAYMENT_GATEWAY: '', ADMIN_TOKEN: 'admintoken',
  WHATSAPP_TOKEN: '', WHATSAPP_PHONE_ID: '', WHATSAPP_TEMPLATE: ''
});
const config = require('../src/config');
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');
const users = require('../src/lib/users');
const orders = require('../src/lib/orders');
const reminders = require('../src/lib/reminders');
const whatsapp = require('../src/lib/whatsapp');
users.OTP.gapMs = 0;

let server, base;
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const call = async (p, { method = 'GET', body, auth } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://site.test', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};
const login = async (phone, wa) => {
  await call('/api/auth/otp/send', { method: 'POST', body: { phone } });
  const v = await call('/api/auth/otp/verify', { method: 'POST', body: { phone, code: sms.devCodes.get(phone), ...(wa === undefined ? {} : { wa }) } });
  assert.equal(v.body.ok, true);
  return v.body.user.id;
};
const later = min => new Date(Date.now() + min * 60e3);
const find = (list, uid) => list.find(x => x.user_id === uid);

let A, B, C, D;
test('the WhatsApp box is saved only when ticked', async () => {
  A = await login('9822200001', true);
  B = await login('9822200002', false);
  C = await login('9822200003');
  assert.equal(Number((await reminders.row(A)).optin), 1);
  assert.equal(await reminders.row(B), null);
  assert.equal(await reminders.row(C), null);
});

test('nobody is due before 30 minutes; after that everyone without a paid order is', async () => {
  assert.equal((await reminders.due()).length, 0);
  const list = await reminders.due({ now: later(31) });
  assert.ok(find(list, A) && find(list, B) && find(list, C));
  assert.equal(find(list, A).optin, true);
  assert.equal(find(list, B).optin, false);
  assert.match(find(list, A).text, /BharatScheme/);
  assert.equal((await reminders.due({ now: later(60 * 49) })).length, 0, 'older than 2 days is left alone');
});

test('a paid order removes the person; an unpaid one gets a link to finish it', async () => {
  D = await login('9822200004', true);
  const o = await orders.create({ userId: D, service: 'itr-filing', title: 'ITR filing', items: [], amount: 999, contact: { name: 'Ravi Kumar', phone: '9822200004' } });
  let x = find(await reminders.due({ now: later(31) }), D);
  assert.ok(x);
  assert.match(x.text, new RegExp(`my-order\\?id=${o.id}`));
  assert.match(x.text, /^Hi Ravi,/);
  await orders.setFields(o.id, { status: 'paid' });
  assert.equal(find(await reminders.due({ now: later(31) }), D), undefined);
});

test('nothing is sent automatically while WhatsApp is not set up', async () => {
  assert.equal(whatsapp.ready(), false);
  assert.deepEqual(await reminders.sweep({ now: later(31) }), { sent: 0, failed: 0 });
});

test('once set up, only people who ticked the box get one message', async () => {
  Object.assign(config.whatsapp, { token: 'tok', phoneId: '123', template: 'booking_help' });
  const sent = [];
  whatsapp.http.fetch = async (url, opts) => { sent.push({ url, body: JSON.parse(opts.body), auth: opts.headers.Authorization }); return { ok: true, json: async () => ({ messages: [{ id: 'wamid.X' + sent.length }] }) }; };
  const r = await reminders.sweep({ now: later(31) });
  assert.equal(r.sent, 1);
  assert.equal(sent.length, 1);
  assert.match(sent[0].url, /graph\.facebook\.com\/v[\d.]+\/123\/messages$/);
  assert.equal(sent[0].auth, 'Bearer tok');
  assert.equal(sent[0].body.to, '919822200001');
  assert.equal(sent[0].body.template.name, 'booking_help');
  assert.equal(sent[0].body.template.components[0].parameters[0].text, 'there', 'no name yet, so a friendly fallback');
  const row = await reminders.row(A);
  assert.equal(row.status, 'sent'); assert.equal(row.channel, 'auto'); assert.equal(row.msg_id, 'wamid.X1');
  // not again within 30 days, even after another login
  await login('9822200001', true);
  assert.equal(find(await reminders.due({ now: later(31) }), A), undefined);
  assert.equal((await reminders.sweep({ now: later(31) })).sent, 0);
  assert.equal(sent.length, 1);
});

test('a failed send is recorded and tried at most 3 times', async () => {
  const E = await login('9822200005', true);
  let n = 0;
  whatsapp.http.fetch = async () => { n++; return { ok: false, status: 400, json: async () => ({ error: { message: 'Recipient is not a WhatsApp user', code: 131026 } }) }; };
  assert.equal((await reminders.sweep({ now: later(31) })).failed, 1);
  let row = await reminders.row(E);
  assert.equal(row.status, 'failed'); assert.equal(Number(row.tries), 1); assert.match(row.error, /not a WhatsApp user/);
  assert.equal((await reminders.sweep({ now: later(35) })).failed, 0, 'waits 30 minutes before trying again');
  await reminders.sweep({ now: later(70) }); await reminders.sweep({ now: later(110) });
  assert.equal(Number((await reminders.row(E)).tries), 3);
  assert.equal(find(await reminders.due({ now: later(150) }), E), undefined);
  assert.equal(n, 3);
});

test('admin list needs the token and shows who is due, with the manual message', async () => {
  assert.equal((await call('/api/admin/reminders')).status, 401);
  const r = await call('/api/admin/reminders', { auth: 'admintoken' });
  assert.equal(r.status, 200);
  assert.equal(r.body.auto, true);
  assert.equal(r.body.delay_min, 30);
  assert.ok(Array.isArray(r.body.due) && Array.isArray(r.body.recent));
  assert.ok(r.body.recent.some(x => x.user_id === A && x.status === 'sent'));
});

test('the team can mark sent by hand, skip, or stop messages for good', async () => {
  assert.equal((await call(`/api/admin/reminders/${B}`, { method: 'POST', auth: 'admintoken', body: { action: 'oops' } })).status, 400);
  assert.equal((await call(`/api/admin/reminders/${B}`, { method: 'POST', auth: 'admintoken', body: { action: 'manual' } })).body.ok, true);
  assert.equal((await call(`/api/admin/reminders/${C}`, { method: 'POST', auth: 'admintoken', body: { action: 'skip' } })).body.ok, true);
  const list = await reminders.due({ now: later(31) });
  assert.equal(find(list, B), undefined); assert.equal(find(list, C), undefined);
  await call(`/api/admin/reminders/${A}`, { method: 'POST', auth: 'admintoken', body: { action: 'stop' } });
  assert.equal(Number((await reminders.row(A)).optin), 0);
});
