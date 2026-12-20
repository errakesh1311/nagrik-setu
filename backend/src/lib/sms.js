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
    if (!r.ok || body.type !== 'success') throw Object.assign(new Error(`MSG91: ${body.message || r.status}`), { provider: body, providerFail: true });
  } else {
    const tpl = s.twoFactorTemplate ? `/${encodeURIComponent(s.twoFactorTemplate)}` : '';
    r = await fetchImpl(`https://2factor.in/API/V1/${encodeURIComponent(s.twoFactorKey)}/SMS/+91${phone}/${code}${tpl}`, { signal: ctl });
    body = await r.json().catch(() => ({}));
    if (!r.ok || body.Status !== 'Success') throw Object.assign(new Error(`2Factor: ${body.Details || r.status}`), { provider: body, providerFail: true });
  }
}

// How the code reaches the phone. 2Factor's OTP route without an approved OTP template delivers it as a voice call.
function channel() {
  const s = config.sms;
  if (s.provider === '2factor' && !s.twoFactorTemplate) return 'call';
  return 'sms';
}

// For the admin "Test SMS" button: account balance where the provider offers it
async function balance(fetchImpl = global.fetch) {
  const s = config.sms;
  if (s.provider === '2factor' && s.twoFactorKey) {
    const r = await fetchImpl(`https://2factor.in/API/V1/${encodeURIComponent(s.twoFactorKey)}/BAL/SMS`, { signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined });
    return await r.json().catch(() => ({ status: r.status }));
  }
  return null;
}

module.exports = { sendOtp, ready, channel, devCodes, balance };
