// Tiny JSON-file tables for local development (when DB_HOST is not set). Not for production use.
const fs = require('fs');
const path = require('path');

const DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data');
const file = t => path.join(DIR, `${t}.json`);

function all(table) {
  try { return JSON.parse(fs.readFileSync(file(table), 'utf8')); } catch (_) { return []; }
}
function save(table, rows) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file(table), JSON.stringify(rows, null, 1));
}
const find = (table, pred) => all(table).find(pred) || null;
function insert(table, row) { const rows = all(table); rows.push(row); save(table, rows); return row; }
function update(table, pred, patch) {
  const rows = all(table); let n = 0;
  rows.forEach(r => { if (pred(r)) { Object.assign(r, typeof patch === 'function' ? patch(r) : patch); n++; } });
  if (n) save(table, rows); return n;
}
function remove(table, pred) { const rows = all(table); const keep = rows.filter(r => !pred(r)); if (keep.length !== rows.length) save(table, keep); return rows.length - keep.length; }
function nextId(table) { return all(table).reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1; }

module.exports = { all, find, insert, update, remove, nextId };
