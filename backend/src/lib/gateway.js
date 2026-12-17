// Which payment gateway takes payments right now.
// PAYMENT_GATEWAY=cashfree|payu|razorpay picks one; otherwise the first one with keys, in this order.
const config = require('../config');
const GW = { cashfree: require('./cashfree'), payu: require('./payu'), razorpay: require('./razorpay') };
const ORDER = ['cashfree', 'payu', 'razorpay'];

function active() {
  const want = config.paymentGateway;
  if (want && GW[want] && GW[want].ready()) return want;
  return ORDER.find(g => GW[g].ready()) || null;
}
const mode = () => {
  const g = active();
  if (g === 'cashfree') return config.cashfree.env;
  if (g === 'payu') return config.payu.env;
  if (g === 'razorpay') return GW.razorpay.live() ? 'production' : 'test';
  return null;
};

module.exports = { active, mode };
