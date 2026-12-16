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
  created_at: o.created_at, paid_at: o.paid_at, user_id: Number(o.user_id), lead_id: o.lead_id ? Number(o.lead_id) : null
});

async function create(o) {
  const row = { id: newId(), user_id: o.userId, service: o.service, title: o.title, state: o.state || null, items: JSON.stringify(o.items),
    amount_paise: Math.round(o.amount * 100), status: 'created', contact_name: o.contact.name || null, contact_phone: o.contact.phone || null,
    contact_email: o.contact.email || null, delivery_address: o.deliveryAddress || null, draft: o.draft ? JSON.stringify(o.draft) : null, lead_id: o.leadId || null };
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
  return rows.map(out).map(o => ({ ...o, draft: undefined }));
}

async function setFields(id, f) {
  const allowed = ['status', 'payment_ref', 'lead_id'];
  const keys = Object.keys(f).filter(k => allowed.includes(k));
  const p = await db();
  if (p) {
    const extra = f.status === 'paid' ? ', paid_at = COALESCE(paid_at, UTC_TIMESTAMP())' : '';
    await p.execute(`UPDATE orders SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = UTC_TIMESTAMP()${extra} WHERE id = ?`, [...keys.map(k => f[k]), id]);
    return;
  }
  fdb.update('orders', r => r.id === id, r => ({ ...Object.fromEntries(keys.map(k => [k, f[k]])), updated_at: sql(new Date()), ...(f.status === 'paid' && !r.paid_at ? { paid_at: sql(new Date()) } : {}) }));
}

module.exports = { create, get, listForUser, setFields };
