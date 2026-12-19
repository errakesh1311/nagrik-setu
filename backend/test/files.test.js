// Order documents: the customer uploads on their order page, only they and the team can open them.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os'), fs = require('fs'), path = require('path');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-files-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: '', RAZORPAY_KEY_ID: '', PAYMENT_GATEWAY: '', ADMIN_TOKEN: 'admintoken'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const app = require('../src/app');
require('../src/lib/users').OTP.gapMs = 0;

let server, base;
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });

const jar = {};
async function call(p, { method = 'GET', body, raw, who, auth, origin = 'http://site.test' } = {}) {
  const headers = { Origin: origin };
  if (auth) headers.Authorization = 'Bearer ' + auth;
  if (who && jar[who]) headers.Cookie = jar[who];
  if (raw) headers['Content-Type'] = 'application/octet-stream'; else if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(base + p, { method, headers, body: raw || (body ? JSON.stringify(body) : undefined) });
  const sc = r.headers.get('set-cookie'); if (sc && who) jar[who] = sc.split(';')[0];
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, headers: r.headers, body: ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
}
async function login(who, phone) {
  await call('/api/auth/otp/send', { method: 'POST', body: { phone }, who });
  const v = await call('/api/auth/otp/verify', { method: 'POST', body: { phone, code: sms.devCodes.get(phone) }, who });
  assert.equal(v.body.ok, true);
}
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 7)]);
const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(300, 32)]);
let orderId;

test('setup: customer logs in and books', async () => {
  await login('asha', '9811100011');
  const o = await call('/api/orders', { method: 'POST', body: { service: 'trademark-registration', state: 'Delhi', contact: { name: 'Asha Devi' } }, who: 'asha' });
  assert.equal(o.status, 201, JSON.stringify(o.body));
  orderId = o.body.order.id;
});

test('customer uploads a logo and a PDF; the name is cleaned and the type comes from the bytes', async () => {
  const a = await call(`/api/orders/${orderId}/files?name=${encodeURIComponent('My <logo>.exe')}`, { method: 'POST', raw: PNG, who: 'asha' });
  assert.equal(a.status, 201, JSON.stringify(a.body));
  assert.equal(a.body.file.mime, 'image/png');
  assert.equal(a.body.file.name, 'My logo.png');
  const b = await call(`/api/orders/${orderId}/files?name=msme.pdf`, { method: 'POST', raw: PDF, who: 'asha' });
  assert.equal(b.status, 201);
  assert.equal(b.body.files.length, 2);
  const o = await call(`/api/orders/${orderId}`, { who: 'asha' });
  assert.equal(o.body.files.length, 2);
});

test('other file types and files over 5 MB are refused', async () => {
  const html = await call(`/api/orders/${orderId}/files?name=x.png`, { method: 'POST', raw: Buffer.from('<html><script>alert(1)</script></html>'), who: 'asha' });
  assert.equal(html.status, 415);
  const big = await call(`/api/orders/${orderId}/files?name=big.pdf`, { method: 'POST', raw: Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024)]), who: 'asha' });
  assert.equal(big.status, 413);
  const empty = await call(`/api/orders/${orderId}/files?name=e.pdf`, { method: 'POST', raw: Buffer.alloc(0), who: 'asha' });
  assert.ok([400, 415].includes(empty.status));
});

test('the owner can open a file; another customer and a logged-out visitor cannot', async () => {
  const list = (await call(`/api/orders/${orderId}/files`, { who: 'asha' })).body.files;
  const f = await call(`/api/orders/${orderId}/files/${list[0].id}`, { who: 'asha' });
  assert.equal(f.status, 200);
  assert.equal(f.headers.get('content-type'), 'image/png');
  assert.equal(f.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(f.body.equals(PNG));
  await login('ravi', '9811100022');
  assert.equal((await call(`/api/orders/${orderId}/files/${list[0].id}`, { who: 'ravi' })).status, 404);
  assert.equal((await call(`/api/orders/${orderId}/files`, { who: 'ravi' })).status, 404);
  assert.equal((await call(`/api/orders/${orderId}/files`, { method: 'POST', raw: PNG, who: 'ravi' })).status, 404);
  assert.equal((await call(`/api/orders/${orderId}/files/${list[0].id}`)).status, 401);
});

test('uploads from another website are refused', async () => {
  const r = await call(`/api/orders/${orderId}/files?name=a.png`, { method: 'POST', raw: PNG, who: 'asha', origin: 'http://evil.test' });
  assert.equal(r.status, 403);
});

test('the team sees the files, opens them, adds one; the customer cannot delete the team file', async () => {
  const o = await call(`/api/admin/orders/${orderId}`, { auth: 'admintoken' });
  assert.equal(o.body.files.length, 2);
  assert.ok((o.body.order.admin_notes || []).some(n => /Customer uploaded My logo\.png/.test(n.text)));
  const f = await call(`/api/admin/orders/${orderId}/files/${o.body.files[1].id}`, { auth: 'admintoken' });
  assert.equal(f.headers.get('content-type'), 'application/pdf');
  const t = await call(`/api/admin/orders/${orderId}/files?name=${encodeURIComponent('TM application receipt.pdf')}`, { method: 'POST', raw: PDF, auth: 'admintoken' });
  assert.equal(t.status, 201);
  assert.equal(t.body.file.by, 'team');
  const mine = (await call(`/api/orders/${orderId}/files`, { who: 'asha' })).body.files;
  assert.equal(mine.length, 3);
  const teamFile = mine.find(x => x.by === 'team');
  assert.equal((await call(`/api/orders/${orderId}/files/${teamFile.id}/delete`, { method: 'POST', who: 'asha' })).status, 403);
  const own = mine.find(x => x.by === 'customer');
  const d = await call(`/api/orders/${orderId}/files/${own.id}/delete`, { method: 'POST', who: 'asha' });
  assert.equal(d.status, 200);
  assert.equal(d.body.files.length, 2);
});
