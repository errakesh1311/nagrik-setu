// Emails about orders: the team hears about every new order and payment, the customer gets a receipt and updates.
const config = require('../config');
const mailer = require('./mailer');
const { STEPS } = require('./progress');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => (Number(n) < 0 ? '-Rs ' : 'Rs ') + Math.abs(Number(n) || 0).toLocaleString('en-IN');
const orderUrl = o => `${config.siteUrl}/my-order?id=${encodeURIComponent(o.id)}`;
const adminUrl = () => `${config.apiUrl || ''}/admin/`;

const wrap = (title, body) => `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e5e8ef;border-radius:12px;color:#1d2939">
<p style="font-size:18px;font-weight:bold;color:#022b50;margin:0 0 4px">BharatScheme</p>
<p style="font-size:20px;font-weight:bold;margin:12px 0 14px">${esc(title)}</p>${body}
<p style="color:#98a2b3;font-size:12px;margin:22px 0 0">BharatScheme is a brand of NEOERA GREEN FUELS PETRO PRIVATE LIMITED (GSTIN 07AALCN4186C1ZD), a private assistance service, not a government website.</p></div>`;
const table = rows => `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows.filter(r => r[1] !== undefined && r[1] !== '' && r[1] !== null)
  .map(([k, v]) => `<tr><td style="padding:6px 0;color:#667085;width:38%">${esc(k)}</td><td style="padding:6px 0;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>`;
const btn = (href, label) => `<p style="margin:20px 0 0"><a href="${esc(href)}" style="display:inline-block;background:#2d4ae8;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${esc(label)}</a></p>`;
const items = o => (o.items || []).map(l => [l.label, inr(l.amount)]);

function toTeam(o, what) {
  if (!config.adminEmails.length) return Promise.resolve(false);
  const c = o.contact || {};
  const rows = [['Order', o.id], ['Service', o.title + (o.state ? ` (${o.state})` : '')], ['Amount', Number(o.amount) > 0 ? inr(o.amount) : 'Free help'],
    ['Payment', o.status], ['Name', c.name], ['Mobile', c.phone && '+91 ' + c.phone], ['Email', c.email], ['Delivery address', o.delivery_address],
    ['Note', o.draft && o.draft.note], ['Payment ref', o.payment_ref]];
  return mailer.send({ to: config.adminEmails, replyTo: c.email || undefined,
    subject: `${what}: ${o.title} ${Number(o.amount) > 0 ? inr(o.amount) : '(free)'} · ${c.name || ''} · ${o.id}`,
    text: `${what}\n\n${rows.filter(r => r[1]).map(r => `${r[0]}: ${r[1]}`).join('\n')}\n\nOpen the dashboard: ${adminUrl()}`,
    html: wrap(what, table(rows) + btn(adminUrl(), 'Open dashboard')) });
}

const orderCreated = o => toTeam(o, Number(o.amount) > 0 ? 'New order, waiting for payment' : 'New free request');

function orderPaid(o) {
  const c = o.contact || {};
  const team = toTeam({ ...o, status: 'paid' }, 'Payment received');
  const cust = c.email ? mailer.send({ to: c.email,
    subject: `Payment received for your ${o.title} · ${o.id}`,
    text: `Hi ${c.name || ''},\n\nWe have received ${inr(o.amount)} for your ${o.title} (order ${o.id}). Our team will start work and keep you updated.\n\n${items(o).map(r => `${r[0]}: ${r[1]}`).join('\n')}\nTotal: ${inr(o.amount)}\n\nTrack your order: ${orderUrl(o)}`,
    html: wrap('Payment received, thank you', `<p style="margin:0 0 14px;line-height:1.5">Hi ${esc(c.name || '')}, we have received your payment for <b>${esc(o.title)}</b>. Our team will start work and keep you updated here and on WhatsApp.</p>`
      + table([['Order', o.id], ...items(o), ['Total paid', inr(o.amount)], ['Payment ref', o.payment_ref]]) + btn(orderUrl(o), 'Track your order')) }) : Promise.resolve(false);
  return Promise.all([team, cust]);
}

function progressUpdate(o, step, note) {
  const c = o.contact || {};
  if (!c.email) return Promise.resolve(false);
  const label = STEPS[step] || step;
  return mailer.send({ to: c.email,
    subject: `${label}: your ${o.title} · ${o.id}`,
    text: `Hi ${c.name || ''},\n\nUpdate on your ${o.title} (order ${o.id}): ${label}.${note ? `\n\n${note}` : ''}\n\nSee details: ${orderUrl(o)}`,
    html: wrap(label, `<p style="margin:0 0 12px;line-height:1.5">Hi ${esc(c.name || '')}, here is an update on your <b>${esc(o.title)}</b> (order ${esc(o.id)}).</p>`
      + (note ? `<p style="margin:0;padding:12px 14px;background:#f5f7fb;border-radius:8px;line-height:1.5">${esc(note)}</p>` : '') + btn(orderUrl(o), 'See your order')) });
}

const upiClaim = o => toTeam(o, 'Customer says they paid by UPI. Check the UTR in your bank app, then mark it paid');

module.exports = { orderCreated, orderPaid, progressUpdate, upiClaim };
