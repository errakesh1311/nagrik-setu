// Small settings the team changes from /admin without a redeploy: coupons and fee changes.
// MySQL table `settings` (key -> JSON) in production, a JSON file in development.
// Kept in memory; every write updates the cache. (One app process, so this stays in step.)
const store = require('./store');
const fdb = require('./filedb');

const cache = new Map();
let loaded = null;

async function load() {
  await store.need();
  const p = store.getPool();
  const rows = p ? (await p.query('SELECT k, v FROM settings'))[0] : fdb.all('settings');
  cache.clear();
  for (const r of rows) { try { cache.set(r.k, typeof r.v === 'string' ? JSON.parse(r.v) : r.v); } catch (_) { } }
}
// load once (and again after a failed load), before the first read
const ready = () => (loaded = loaded || load().catch(e => { loaded = null; throw e; }));

async function get(k, dflt) { await ready(); return cache.has(k) ? cache.get(k) : dflt; }
function peek(k, dflt) { return cache.has(k) ? cache.get(k) : dflt; } // sync; empty until the first get()

async function set(k, v) {
  await ready();
  const json = JSON.stringify(v), p = store.getPool();
  if (p) await p.execute('INSERT INTO settings (k, v, updated_at) VALUES (?, ?, UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE v = VALUES(v), updated_at = UTC_TIMESTAMP()', [k, json]);
  else if (fdb.all('settings').some(r => r.k === k)) fdb.update('settings', r => r.k === k, { v: json });
  else fdb.insert('settings', { k, v: json });
  cache.set(k, v);
  return v;
}

module.exports = { get, set, peek, ready };
