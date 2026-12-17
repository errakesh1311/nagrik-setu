// PayU India hosted checkout (the customer is sent to PayU's payment page and comes back to us).
// Docs: https://docs.payu.in/docs/integrate-with-payu-hosted-checkout
//   request hash:  sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
//   response hash: sha512(SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
//   verify API:    POST postservice.php?form=2  key, command=verify_payment, var1=txnid, hash=sha512(key|command|var1|SALT)
const crypto = require('crypto');
const config = require('../config');

const cfg = () => config.payu || {};
const ready = () => !!(cfg().key && cfg().salt);
const live = () => cfg().env === 'production';
const payUrl = () => live() ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment';
const apiUrl = () => live() ? 'https://info.payu.in/merchant/postservice.php?form=2' : 'https://test.payu.in/merchant/postservice.php?form=2';
const sha512 = s => crypto.createHash('sha512').update(s).digest('hex');
// PayU rejects some characters in these fields, so keep them plain
const plain = (s, n) => String(s ?? '').replace(/[^A-Za-z0-9 .,@_\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// A new txnid for every attempt (PayU needs it unique). The order ID rides along in udf1.
const newTxnId = orderId => (orderId + 'P' + Date.now().toString(36).slice(-6).toUpperCase()).slice(0, 25);

function checkoutForm({ orderId, amount, title, name, email, phone }) {
  const f = {
    key: cfg().key, txnid: newTxnId(orderId), amount: Number(amount).toFixed(2),
    productinfo: plain(title, 90) || 'BharatScheme service', firstname: plain(name, 60) || 'Customer',
    email: (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') ? email : 'payments@bharatscheme.com'), phone: String(phone || '').replace(/\D/g, '').slice(-10),
    udf1: orderId, udf2: '', udf3: '', udf4: '', udf5: '',
    surl: `${config.apiUrl}/api/payments/payu/return`, furl: `${config.apiUrl}/api/payments/payu/return`
  };
  f.hash = sha512([f.key, f.txnid, f.amount, f.productinfo, f.firstname, f.email, f.udf1, f.udf2, f.udf3, f.udf4, f.udf5, '', '', '', '', '', cfg().salt].join('|'));
  return { gateway: 'payu', action: payUrl(), fields: f, mode: live() ? 'production' : 'test' };
}

// Check the hash on what PayU posts back (to the return URL or the webhook)
function verifyResponse(b) {
  if (!ready() || !b || !b.hash || b.key !== cfg().key) return false;
  const tail = [b.status, '', '', '', '', '', b.udf5 || '', b.udf4 || '', b.udf3 || '', b.udf2 || '', b.udf1 || '', b.email || '', b.firstname || '', b.productinfo || '', b.amount || '', b.txnid || '', b.key].join('|');
  const extra = b.additionalCharges || b.additional_charges || '';
  const want = sha512((extra ? extra + '|' : '') + cfg().salt + '|' + tail);
  const a = Buffer.from(want), g = Buffer.from(String(b.hash).toLowerCase());
  return a.length === g.length && crypto.timingSafeEqual(a, g);
}

// Ask PayU directly, so we never trust the browser alone
async function verifyPayment(txnid, fetchImpl = module.exports._fetch || global.fetch) {
  if (!ready()) throw Object.assign(new Error('PayU is not set up.'), { status: 503 });
  const body = new URLSearchParams({ key: cfg().key, command: 'verify_payment', var1: txnid, hash: sha512([cfg().key, 'verify_payment', txnid, cfg().salt].join('|')) });
  const r = await fetchImpl(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: body.toString(),
    signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });
  const data = await r.json().catch(() => ({}));
  const t = (data.transaction_details || {})[txnid] || {};
  return { status: String(t.status || '').toLowerCase(), amount: Number(t.amt || t.transaction_amount || 0), mihpayid: t.mihpayid || '', raw: t };
}

module.exports = { ready, checkoutForm, verifyResponse, verifyPayment, newTxnId, _fetch: null };
