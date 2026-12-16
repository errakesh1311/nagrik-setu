// Sends login codes by SMS. Providers: MSG91, 2Factor, or "console" for local development.
// Indian SMS needs a DLT-approved template; both providers handle that in their dashboard.
const config = require('../config');

const devCodes = new Map(); // development only, read by tests

function ready() {
  const s = config.sms;
  if (s.provider === 'msg91') return !!(s.msg91AuthKey && s.msg91TemplateId);
  if (s.provider === '2factor') return !!s.twoFactorKey;
  if (s.provider === 'console') return !config.isProd;
  return false;
}

async function sendOtp(phone, code, fetchImpl = global.fetch) {
  const s = config.sms;
  if (!ready()) throw Object.assign(new Error('OTP login is not set up yet. Please continue with Google, or try again later.'), { status: 503 });
  if (s.provider === 'console') {
    devCodes.set(phone, code);
    console.log(`[sms:console] OTP for ${phone}: ${code}`);
    return;
  }
  const ctl = AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined;
  let r, body;
  if (s.provider === 'msg91') {
    const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(s.msg91TemplateId)}&mobile=91${phone}&otp=${code}`;
    r = await fetchImpl(url, { method: 'POST', headers: { authkey: s.msg91AuthKey, 'Content-Type': 'application/json' }, body: '{}', signal: ctl });
    body = await r.json().catch(() => ({}));
    if (!r.ok || body.type !== 'success') throw new Error(`MSG91: ${body.message || r.status}`);
  } else {
    const tpl = s.twoFactorTemplate ? `/${encodeURIComponent(s.twoFactorTemplate)}` : '';
    r = await fetchImpl(`https://2factor.in/API/V1/${encodeURIComponent(s.twoFactorKey)}/SMS/+91${phone}/${code}${tpl}`, { signal: ctl });
    body = await r.json().catch(() => ({}));
    if (!r.ok || body.Status !== 'Success') throw new Error(`2Factor: ${body.Details || r.status}`);
  }
}

module.exports = { sendOtp, ready, devCodes };
