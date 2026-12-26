// Orders for paid services. MySQL in production, JSON file in development.
const crypto = require('crypto');
const store = require('./store');
const fdb = require('./filedb');

async function db() { await store.need(); return store.getPool(); }
const sql = d => d.toISOString().slice(0, 19).replace('T', ' ');

function newId() {
  const d = new Date(Date.now() + 330 * 60000).toISOString().slice(2, 10).replace(/-/g, '');
  const r = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `BS${d}${r}`;
}

const out = o => o && ({
  id: o.id, service: o.service, title: o.title, state: o.state, status: o.status,
  items: typeof o.items === 'string' ? JSON.parse(o.items) : o.items, amount: Number(o.amount_paise) / 100,
  contact: { name: o.contact_name, phone: o.contact_phone, email: o.contact_email }, delivery_address: o.delivery_address,
  draft: o.draft ? (typeof o.draft === 'string' ? JSON.parse(o.draft) : o.draft) : null,
  created_at: o.created_at, paid_at: o.paid_at, user_id: Number(o.user_id), lead_id: o.lead_id ? Number(o.lead_id) : null,
  progress: o.progress || null, progress_log: parseLog(o.progress_log), payment_ref: o.payment_ref || null, updated_at: o.updated_at || null,
  admin_notes: parseLog(o.admin_notes), src: o.src || null
});
// what a customer may see of their order (never the team's own notes)
const forCustomer = o => { if (!o) return o; const { admin_notes, ...rest } = o; return rest; };
function parseLog(v) { if (!v) return []; if (Array.isArray(v)) return v; try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch (_) { return []; } }

async function create(o) {
  const row = { id: newId(), user_id: o.userId, service: o.service, title: o.title, state: o.state || null, items: JSON.stringify(o.items),
    amount_paise: Math.round(o.amount * 100), status: 'created', contact_name: o.contact.name || null, contact_phone: o.contact.phone || null,
    contact_email: o.contact.email || null, delivery_address: o.deliveryAddress || null, draft: o.draft ? JSON.stringify(o.draft) : null, lead_id: o.leadId || null, src: o.src || null };
  const p = await db();
  if (p) {
    const keys = Object.keys(row);
    await p.execute(`INSERT INTO orders (${keys.join(', ')}, created_at) VALUES (${keys.map(() => '?').join(', ')}, UTC_TIMESTAMP())`, keys.map(k => row[k]));
  } else fdb.insert('orders', { ...row, created_at: sql(new Date()), paid_at: null, payment_ref: null });
  return get(row.id);
}

async function get(id) {
  if (!/^[A-Z0-9]{6,40}$/.test(String(id))) return null;
  const p = await db();
  if (p) { const [[r]] = await p.query('SELECT * FROM orders WHERE id = ?', [id]); return out(r); }
  return out(fdb.find('orders', r => r.id === id));
}

async function listForUser(userId) {
  const p = await db();
  const rows = p ? (await p.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [Number(userId)]))[0]
    : fdb.all('orders').filter(r => Number(r.user_id) === Number(userId)).reverse().slice(0, 50);
  return rows.map(out).map(o => ({ ...forCustomer(o), draft: undefined }));
}

async function setFields(id, f) {
  const allowed = ['status', 'payment_ref', 'lead_id', 'progress', 'progress_log', 'admin_notes'];
  if (Array.isArray(f.progress_log)) f = { ...f, progress_log: JSON.stringify(f.progress_log.slice(-50)) };
  if (Array.isArray(f.admin_notes)) f = { ...f, admin_notes: JSON.stringify(f.admin_notes.slice(-100)) };
  const keys = Object.keys(f).filter(k => allowed.includes(k));
  const p = await db();
  if (p) {
    const extra = f.status === 'paid' ? ', paid_at = COALESCE(paid_at, UTC_TIMESTAMP())' : '';
    await p.execute(`UPDATE orders SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = UTC_TIMESTAMP()${extra} WHERE id = ?`, [...keys.map(k => f[k]), id]);
    return;
  }
  fdb.update('orders', r => r.id === id, r => ({ ...Object.fromEntries(keys.map(k => [k, f[k]])), updated_at: sql(new Date()), ...(f.status === 'paid' && !r.paid_at ? { paid_at: sql(new Date()) } : {}) }));
}

// For the team: newest first, with simple filters
async function listAll({ status = '', progress = '', q = '', limit = 200, internal = false } = {}) {
  limit = Math.min(Math.max(Number(limit) || 200, 1), internal ? 5000 : 500);
  const p = await db();
  let rows;
  if (p) {
    const where = [], args = [];
    if (status) { where.push('status = ?'); args.push(status); }
    if (progress) { where.push('progress = ?'); args.push(progress); }
    if (q) { where.push('(id LIKE ? OR contact_name LIKE ? OR contact_phone LIKE ? OR contact_email LIKE ? OR title LIKE ?)'); const l = `%${q}%`; args.push(l, l, l, l, l); }
    [rows] = await p.query(`SELECT * FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT ${limit}`, args);
  } else {
    const ql = q.toLowerCase();
    rows = fdb.all('orders').filter(r => (!status || r.status === status) && (!progress || r.progress === progress) &&
      (!ql || [r.id, r.contact_name, r.contact_phone, r.contact_email, r.title].some(v => String(v || '').toLowerCase().includes(ql)))).reverse().slice(0, limit);
  }
  return rows.map(out);
}

// IST calendar day of a UTC "YYYY-MM-DD HH:MM:SS" string
const istDay = t => t ? new Date(new Date(String(t).replace(' ', 'T') + (/Z$/.test(String(t)) ? '' : 'Z')).getTime() + 330 * 60000).toISOString().slice(0, 10) : '';

async function stats() {
  const p = await db();
  const all = p ? (await p.query('SELECT status, progress, amount_paise, title, created_at, paid_at FROM orders WHERE created_at > UTC_TIMESTAMP() - INTERVAL 400 DAY'))[0] : fdb.all('orders');
  const paid = all.filter(r => r.status === 'paid');
  const open = all.filter(r => (r.status === 'paid' || (r.status === 'created' && !Number(r.amount_paise))) && r.progress !== 'completed');
  const rs = l => l.reduce((s, r) => s + Number(r.amount_paise), 0) / 100;
  const today = istDay(new Date().toISOString()), month = today.slice(0, 7);
  const payDay = r => istDay(r.paid_at || r.created_at);
  // last 30 days, oldest first, for the chart (the admin shows 7 / 14 / 30)
  const series = [];
  for (let i = 29; i >= 0; i--) {
    const d = istDay(new Date(Date.now() - i * 864e5).toISOString());
    const pd = paid.filter(r => payDay(r) === d);
    series.push({ d, orders: all.filter(r => istDay(r.created_at) === d).length, paid: pd.length, revenue: rs(pd) });
  }
  const recent = paid.filter(r => Date.now() - new Date(String(r.paid_at || r.created_at).replace(' ', 'T') + 'Z') < 30 * 864e5);
  const by = {}, money = {}; recent.forEach(r => { by[r.title] = (by[r.title] || 0) + 1; money[r.title] = (money[r.title] || 0) + Number(r.amount_paise) / 100; });
  const charged = all.filter(r => Number(r.amount_paise) > 0 && r.status !== 'cancelled');
  return { total: all.length, paid: paid.length, open: open.length, waiting: all.filter(r => r.progress === 'waiting' && r.status !== 'cancelled').length,
    unpaid: all.filter(r => ['created', 'pending', 'failed'].includes(r.status) && Number(r.amount_paise) > 0).length,
    completed: all.filter(r => r.progress === 'completed').length,
    fresh: open.filter(r => !r.progress || r.progress === 'received').length,
    today: all.filter(r => istDay(r.created_at) === today).length,
    revenue: rs(paid), revenue_today: rs(paid.filter(r => payDay(r) === today)), revenue_month: rs(paid.filter(r => payDay(r).slice(0, 7) === month)),
    paid_month: paid.filter(r => payDay(r).slice(0, 7) === month).length,
    series, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([title, n]) => ({ title, n })),
    // money per service, last 30 days
    bysvc: Object.entries(money).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([title, revenue]) => ({ title, revenue, n: by[title] })),
    revenue_30: rs(recent), paid_30: recent.length,
    avg: paid.length ? Math.round(rs(paid) / paid.length) : 0,
    // share of paid-service orders that got paid
    conversion: charged.length ? Math.round(charged.filter(r => r.status === 'paid').length / charged.length * 100) : 0,
    refunded: rs(all.filter(r => r.status === 'refunded')), refunded_n: all.filter(r => r.status === 'refunded').length,
    week: rs(paid.filter(r => Date.now() - new Date(String(r.paid_at || r.created_at).replace(' ', 'T') + 'Z') < 7 * 864e5)) };
}

// Everyone who signed up, plus anyone who ordered without an account: orders, money paid,
// when they signed up and last came back. Built from users + orders (no extra table).
const iso = v => v instanceof Date ? v.toISOString().slice(0, 19).replace('T', ' ') : (v ? String(v) : '');
async function customers({ q = '', limit = 300, filter = '' } = {}) {
  const [list, people] = await Promise.all([listAll({ limit: 5000, internal: true }), require('./users').listUsers(5000).catch(() => [])]);
  const m = new Map();
  const blank = () => ({ user_id: null, name: '', phone: '', email: '', orders: 0, paid: 0, spent: 0, last: '', services: [], signed_up: '', last_login: '' });
  for (const u of people) {
    m.set('u' + u.id, Object.assign(blank(), { user_id: Number(u.id), name: u.name || '', phone: u.phone || '', email: u.email || '', signed_up: iso(u.created_at), last_login: iso(u.last_login) }));
  }
  for (const o of list) {
    const c = o.contact || {}, key = o.user_id ? 'u' + o.user_id : (c.phone || c.email || o.id);
    const x = m.get(key) || Object.assign(blank(), { user_id: o.user_id || null });
    x.orders++; if (o.status === 'paid') { x.paid++; x.spent += Number(o.amount) || 0; }
    if (!x.last || String(o.created_at) > String(x.last)) { x.last = o.created_at; x.name = c.name || x.name; x.phone = c.phone || x.phone; x.email = c.email || x.email; x.state = o.state || x.state; }
    if (!x.services.includes(o.title)) x.services.push(o.title);
    m.set(key, x);
  }
  const t = String(q).toLowerCase().trim();
  const recent = x => [x.last, x.last_login, x.signed_up].map(v => String(v || '')).sort().pop(); // latest of last order, last login, sign-up
  return [...m.values()]
    .filter(x => filter === 'ordered' ? x.orders > 0 : filter === 'noorder' ? x.orders === 0 : true)
    .filter(x => !t || [x.name, x.phone, x.email, x.services.join(' ')].join(' ').toLowerCase().includes(t))
    .sort((a, b) => recent(b).localeCompare(recent(a))).slice(0, Math.min(Number(limit) || 300, 1000));
}

module.exports = { forCustomer, customers, create, get, listForUser, setFields, listAll, stats };
