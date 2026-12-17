// PayU hosted checkout: request hash, return with reverse hash, server-side verify.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-payu-'));
Object.assign(process.env, {
  DATA_DIR: DATA, DB_HOST: '', NODE_ENV: 'test', SMS_PROVIDER: 'console', AUTH_SECRET: 'test-secret', ALLOWED_ORIGINS: 'http://site.test',
  CASHFREE_APP_ID: '', CASHFREE_SECRET_KEY: '', PAYU_KEY: 'testkey', PAYU_SALT: 'testsalt', PAYU_ENV: 'test', UPI_ID: 'bharatscheme@ybl',
  SITE_URL: 'https://bharatscheme.com', API_URL: 'https://api.bharatscheme.com'
});
const sms = require('../src/lib/sms');
const store = require('../src/lib/store');
const payu = require('../src/lib/payu');
const app = require('../src/app');
const sha = s => crypto.createHash('sha512').update(s).digest('hex');

// Fake PayU verify API: txnid -> status/amount
const PAYU = {};
payu._fetch = async (url, opts) => {
  const b = new URLSearchParams(opts.body);
  assert.equal(b.get('hash'), sha(['testkey', 'verify_payment', b.get('var1'), 'testsalt'].join('|')));
  const t = PAYU[b.get('var1')];
  return { ok: true, json: async () => ({ status: 1, transaction_details: { [b.get('var1')]: t || { status: 'Not Found' } } }) };
};

let server, base, cookie = '';
before(async () => { await store.init(); await new Promise(r => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(DATA, { recursive: true, force: true }); });
const req = async (p, { method = 'GET', body, headers = {}, form } = {}) => {
  const r = await fetch(base + p, { method, redirect: 'manual', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', Origin: form ? 'https://test.payu.in' : 'http://site.test', ...(cookie && !form ? { Cookie: cookie } : {}), ...headers },
    body: form ? new URLSearchParams(form).toString() : body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc && !form) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => ({})), headers: r.headers };
};
const reply = (f, status, extra = {}) => {
  const b = { key: f.key, txnid: f.txnid, amount: f.amount, productinfo: f.productinfo, firstname: f.firstname, email: f.email, udf1: f.udf1, udf2: '', udf3: '', udf4: '', udf5: '', status, mihpayid: '403993715530000001', ...extra };
  b.hash = sha(['testsalt', b.status, '', '', '', '', '', b.udf5, b.udf4, b.udf3, b.udf2, b.udf1, b.email, b.firstname, b.productinfo, b.amount, b.txnid, b.key].join('|'));
  return b;
};

test('PayU: checkout form, return, verify, paid', async () => {
  const pr = await req('/api/orders/prices');
  assert.equal(pr.body.payments, true); assert.equal(pr.body.gateway, 'payu'); assert.equal(pr.body.upi, false);
  await req('/api/auth/otp/send', { method: 'POST', body: { phone: '9876512345' } });
  await req('/api/auth/otp/verify', { method: 'POST', body: { phone: '9876512345', code: sms.devCodes.get('9876512345') } });
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi', email: 'asha@example.com' } } });
  assert.equal(o.status, 201);
  const p = o.body.payment, f = p.fields, id = o.body.order.id;
  assert.equal(p.gateway, 'payu'); assert.equal(p.action, 'https://test.payu.in/_payment');
  assert.equal(f.udf1, id); assert.equal(f.amount, '149.00'); assert.equal(f.phone, '9876512345');
  assert.equal(f.hash, sha([f.key, f.txnid, f.amount, f.productinfo, f.firstname, f.email, f.udf1, '', '', '', '', '', '', '', '', '', 'testsalt'].join('|')));
  assert.ok(f.txnid.length <= 25);

  // a forged "success" with a bad hash changes nothing
  const forged = reply(f, 'success'); forged.hash = 'x'.repeat(128);
  const bad = await req('/api/payments/payu/return', { method: 'POST', form: forged });
  assert.equal(bad.status, 303);
  assert.equal((await req('/api/orders/' + id)).body.order.status, 'pending');

  // a real-looking success that PayU's verify API does not confirm is not marked paid
  const r1 = await req('/api/payments/payu/return', { method: 'POST', form: reply(f, 'success') });
  assert.equal(r1.status, 303);
  assert.equal(r1.headers.get('location'), `https://bharatscheme.com/rent-agreement-order?order_id=${id}`);
  assert.notEqual((await req('/api/orders/' + id)).body.order.status, 'paid');

  // retry makes a new txnid
  const again = await req(`/api/orders/${id}/pay`, { method: 'POST' });
  assert.equal(again.status, 200); assert.notEqual(again.body.payment.fields.txnid, f.txnid);
  const f2 = again.body.payment.fields;

  PAYU[f2.txnid] = { status: 'success', amt: '149.00', mihpayid: '403993715530000002' };
  const r2 = await req('/api/payments/payu/return', { method: 'POST', form: reply(f2, 'success') });
  assert.equal(r2.status, 303);
  const g = await req('/api/orders/' + id);
  assert.equal(g.body.order.status, 'paid'); assert.equal(g.body.order.payment_ref, '403993715530000002');
  assert.equal(g.body.canPay, false); assert.equal(g.body.upi, null);
});

test('PayU: a paid order is also caught on reload if the return post was lost', async () => {
  const o = await req('/api/orders', { method: 'POST', body: { service: 'pan-card-new', state: 'Bihar', contact: { name: 'Asha Devi' } } });
  const f = o.body.payment.fields;
  PAYU[f.txnid] = { status: 'success', amt: '149.00', mihpayid: '403993715530000003' };
  const g = await req('/api/orders/' + o.body.order.id);
  assert.equal(g.body.order.status, 'paid');
});

test('PayU: webhook rejects a bad hash', async () => {
  const w = await req('/api/payments/payu/webhook', { method: 'POST', form: { key: 'testkey', txnid: 'X', status: 'success', hash: 'nope', udf1: 'BS1' } });
  assert.equal(w.status, 401);
});
