// Sends approved WhatsApp template messages through Meta's WhatsApp Cloud API.
// Needs WHATSAPP_TOKEN, WHATSAPP_PHONE_ID and WHATSAPP_TEMPLATE (set in Hostinger, never in code).
const config = require('../config');

const W = () => config.whatsapp;
const ready = () => !!(W().token && W().phoneId && W().template);
const http = { fetch: (...a) => fetch(...a) }; // tests replace this

// Meta rejects empty variables and variables with new lines or long runs of spaces
const clean = v => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 60);

async function sendTemplate(phone, vars = []) {
  if (!ready()) throw Object.assign(new Error('WhatsApp is not set up'), { status: 503 });
  if (!/^[6-9]\d{9}$/.test(String(phone))) throw new Error('Invalid mobile number');
  const w = W();
  const template = { name: w.template, language: { code: w.lang } };
  const params = vars.slice(0, w.vars).map(v => ({ type: 'text', text: clean(v) || 'there' }));
  if (params.length) template.components = [{ type: 'body', parameters: params }];
  const r = await http.fetch(`https://graph.facebook.com/${encodeURIComponent(w.apiVersion)}/${encodeURIComponent(w.phoneId)}/messages`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + w.token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: '91' + phone, type: 'template', template }),
    signal: AbortSignal.timeout(15000)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw Object.assign(new Error(String(j.error?.message || `WhatsApp API error ${r.status}`).slice(0, 180)), { code: j.error?.code });
  return j.messages?.[0]?.id || null;
}

module.exports = { ready, sendTemplate, http };
