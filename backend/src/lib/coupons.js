// Discount coupons, made in /admin. Stored as one list in settings ('coupons').
// { code, kind: 'percent'|'flat', value, cap (max ₹ off, percent only), min (order ₹), max (uses), used,
//   expires 'YYYY-MM-DD' (IST, last valid day), services [] (empty = every service), active }
const settings = require('./settings');

const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
const istToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const err = m => Object.assign(new Error(m), { status: 400 });

const list = () => settings.get('coupons', []);
const save = l => settings.set('coupons', l);

// ₹ off for this coupon on this order, or an error that says why not
function discountFor(c, total, service) {
  if (!c || !c.active) throw err('This coupon is not valid.');
  if (c.expires && c.expires < istToday()) throw err('This coupon has expired.');
  if (c.max && (c.used || 0) >= c.max) throw err('This coupon has been used up.');
  if (c.services && c.services.length && !c.services.includes(service)) throw err('This coupon is not for this service.');
  if (c.min && total < c.min) throw err(`This coupon works on orders of ₹${c.min} or more.`);
  let off = c.kind === 'percent' ? Math.round(total * Number(c.value) / 100) : Number(c.value);
  if (c.kind === 'percent' && c.cap) off = Math.min(off, Number(c.cap));
  off = Math.max(0, Math.min(off, total - 1)); // always at least ₹1 left to pay
  if (!off) throw err('This coupon does not apply to this order.');
  return off;
}

async function check(code, service, total) {
  const k = norm(code);
  if (!k) throw err('Enter a coupon code.');
  const c = (await list()).find(x => x.code === k);
  if (!c) throw err('This coupon is not valid.');
  return { code: k, discount: discountFor(c, total, service) };
}

// adds a "Coupon" line (negative) to the order lines
async function apply(lines, code, service) {
  const total = lines.reduce((t, l) => t + l.amount, 0);
  if (!norm(code) || total <= 1) return { lines, total, coupon: null };
  const { code: k, discount } = await check(code, service, total);
  const out = [...lines, { key: 'coupon', label: `Coupon ${k}`, amount: -discount }];
  return { lines: out, total: total - discount, coupon: k };
}

// counted when the order is paid
async function markUsed(code) {
  const k = norm(code); if (!k) return;
  const l = await list(), c = l.find(x => x.code === k);
  if (c) { c.used = (c.used || 0) + 1; await save(l); }
}

function clean(b) {
  const code = norm(b.code);
  if (code.length < 3) throw err('Code needs at least 3 letters or numbers.');
  const kind = b.kind === 'flat' ? 'flat' : 'percent', value = Number(b.value);
  if (!(value > 0) || (kind === 'percent' && value > 90) || (kind === 'flat' && value > 50000)) throw err(kind === 'percent' ? 'Percent must be between 1 and 90.' : 'Enter the ₹ off.');
  const n = (v, mx) => { const x = Math.floor(Number(v)); return x > 0 && x <= mx ? x : 0; };
  return { code, kind, value, cap: kind === 'percent' ? n(b.cap, 50000) : 0, min: n(b.min, 1e6), max: n(b.max, 1e6),
    expires: /^\d{4}-\d{2}-\d{2}$/.test(String(b.expires || '')) ? b.expires : '',
    services: Array.isArray(b.services) ? b.services.map(String).filter(s => /^[a-z0-9-]{2,60}$/.test(s)).slice(0, 80) : [],
    active: b.active !== false, note: String(b.note || '').slice(0, 120) };
}

module.exports = { list, save, check, apply, markUsed, clean, norm };
