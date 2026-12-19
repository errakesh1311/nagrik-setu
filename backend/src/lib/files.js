// Documents attached to an order: uploaded by the customer on their order page, or by the team.
// Stored in MySQL (table order_files) so they survive redeploys; in development, JSON rows plus files on disk.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const store = require('./store');
const fdb = require('./filedb');

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 20;

// The file type is decided from the first bytes, never from the name or the browser's Content-Type
const KINDS = [
  { mime: 'application/pdf', ext: 'pdf', ok: b => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  { mime: 'image/jpeg', ext: 'jpg', ok: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/png', ext: 'png', ok: b => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/webp', ext: 'webp', ok: b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
  { mime: 'image/heic', ext: 'heic', ok: b => b.subarray(4, 8).toString('latin1') === 'ftyp' && /^(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(b.subarray(8, 12).toString('latin1')) }
];
const sniff = b => (b && b.length > 12 ? KINDS.find(k => k.ok(b)) : null) || null;

const err = (status, message) => Object.assign(new Error(message), { status });
const sql = d => d.toISOString().slice(0, 19).replace('T', ' ');

function cleanName(name, ext) {
  let s = String(name || '').normalize('NFKC').replace(/[^\p{L}\p{N} ._()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  s = s.replace(/\.[A-Za-z0-9]{1,5}$/, '').trim() || 'document';
  return `${s}.${ext}`;
}

async function db() { await store.need(); return store.getPool(); }
const DIR = () => path.join(store.DATA_DIR, 'order_files');
const pub = r => ({ id: r.id, name: r.name, mime: r.mime, size: Number(r.size) || 0, by: r.uploaded_by, created_at: r.created_at instanceof Date ? sql(r.created_at) : String(r.created_at || '') });

async function list(orderId) {
  const p = await db();
  if (p) { const [rows] = await p.query('SELECT id, name, mime, size, uploaded_by, created_at FROM order_files WHERE order_id = ? ORDER BY created_at, id', [orderId]); return rows.map(pub); }
  return fdb.all('order_files').filter(r => r.order_id === orderId).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).map(pub);
}

async function add(orderId, by, name, buf) {
  if (!Buffer.isBuffer(buf) || !buf.length) throw err(400, 'The file is empty. Please choose the file again.');
  if (buf.length > MAX_BYTES) throw err(413, 'This file is over 5 MB. Please upload a smaller photo or PDF.');
  const k = sniff(buf);
  if (!k) throw err(415, 'Please upload a PDF or a photo (JPG, PNG, WEBP or HEIC).');
  if ((await list(orderId)).length >= MAX_FILES) throw err(400, `You can upload up to ${MAX_FILES} files on one order. Delete one you don't need, or message us.`);
  const row = { id: crypto.randomBytes(9).toString('hex'), order_id: orderId, uploaded_by: by === 'team' ? 'team' : 'customer', name: cleanName(name, k.ext), mime: k.mime, size: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'), created_at: sql(new Date()) };
  const p = await db();
  if (p) {
    await p.execute('INSERT INTO order_files (id, order_id, uploaded_by, name, mime, size, sha256, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
      [row.id, row.order_id, row.uploaded_by, row.name, row.mime, row.size, row.sha256, buf]);
  } else {
    fs.mkdirSync(DIR(), { recursive: true });
    fs.writeFileSync(path.join(DIR(), row.id), buf);
    fdb.insert('order_files', row);
  }
  return pub(row);
}

// One file with its bytes, only if it belongs to this order
async function get(orderId, fileId) {
  if (!/^[a-f0-9]{18}$/.test(String(fileId))) return null;
  const p = await db();
  if (p) { const [[r]] = await p.query('SELECT * FROM order_files WHERE id = ? AND order_id = ?', [fileId, orderId]); return r ? { ...pub(r), data: r.data } : null; }
  const r = fdb.find('order_files', x => x.id === fileId && x.order_id === orderId);
  if (!r) return null;
  try { return { ...pub(r), data: fs.readFileSync(path.join(DIR(), r.id)) }; } catch (_) { return null; }
}

async function remove(orderId, fileId) {
  if (!/^[a-f0-9]{18}$/.test(String(fileId))) return false;
  const p = await db();
  if (p) { const [r] = await p.execute('DELETE FROM order_files WHERE id = ? AND order_id = ?', [fileId, orderId]); return r.affectedRows > 0; }
  const n = fdb.remove('order_files', x => x.id === fileId && x.order_id === orderId);
  try { fs.unlinkSync(path.join(DIR(), fileId)); } catch (_) { }
  return !!n;
}

// Sends a file inline. Content type comes from the stored sniffed type; the name is only a label.
function send(res, f, download) {
  const ascii = f.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  res.set({
    'Content-Type': f.mime, 'Content-Length': f.data.length, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    'Cross-Origin-Resource-Policy': 'same-site'
  });
  res.removeHeader('Content-Security-Policy'); // the browser's own PDF and image viewers need to run on this response
  res.end(f.data);
}

module.exports = { list, add, get, remove, send, sniff, MAX_BYTES, MAX_FILES };
