// Sends login codes by email over SMTP (a Hostinger mailbox works: smtp.hostinger.com, port 465).
const config = require('../config');

const devCodes = new Map(); // development only, read by tests
const devMails = [];         // development only, read by tests
let transport = null;
const tx = () => {
  const nodemailer = require('nodemailer');
  return (transport = transport || nodemailer.createTransport({ host: config.smtp.host, port: config.smtp.port, secure: config.smtp.port === 465,
    auth: { user: config.smtp.user, pass: config.smtp.pass }, connectionTimeout: 10000 }));
};
const canSend = () => !!(config.smtp.host && config.smtp.user && config.smtp.pass);

// Any other email (orders, updates). Never throws: a failed email must not break an order.
async function send({ to, subject, text, html, replyTo }) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!list.length) return false;
  if (!canSend()) { if (!config.isProd) { devMails.push({ to: list, subject, text }); console.log(`[mail:console] to ${list.join(', ')}: ${subject}`); } return false; }
  try { await tx().sendMail({ from: `BharatScheme <${config.smtp.from}>`, to: list.join(', '), subject, text, html, replyTo }); return true; }
  catch (e) { console.error('[mail] send failed:', e.message); return false; }
}

const ready = () => !!(config.smtp.host && config.smtp.user && config.smtp.pass) || !config.isProd;

async function sendLoginCode(email, code) {
  if (!config.smtp.host) {
    if (config.isProd) throw Object.assign(new Error('Email login is not set up yet.'), { status: 503 });
    devCodes.set(email, code); console.log(`[mail:console] code for ${email}: ${code}`); return;
  }
  await tx().sendMail({
    from: `BharatScheme <${config.smtp.from}>`, to: email,
    subject: `${code} is your BharatScheme login code`,
    text: `Your BharatScheme login code is ${code}.\n\nIt works for 10 minutes. Don't share it with anyone. BharatScheme staff will never ask for it.\n\nIf you didn't ask for this code, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:460px;margin:auto;padding:24px;border:1px solid #e5e8ef;border-radius:12px">
      <p style="font-size:18px;font-weight:bold;color:#022b50;margin:0 0 12px">BharatScheme</p>
      <p style="margin:0 0 8px;color:#333">Your login code is</p>
      <p style="font-size:32px;letter-spacing:6px;font-weight:bold;color:#2d4ae8;margin:0 0 16px">${code}</p>
      <p style="color:#555;font-size:14px;margin:0">It works for 10 minutes. Don't share it with anyone. BharatScheme staff will never ask for it.</p>
      <p style="color:#999;font-size:12px;margin:16px 0 0">If you didn't ask for this code, you can ignore this email.</p></div>`
  });
}

module.exports = { ready, sendLoginCode, send, devCodes, devMails };
