const STATES = new Set(['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Other']);

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max);

// Optional extra fields (e.g. vehicle number for HSRP) -> "key: value; key: value", max 1000 chars
function cleanDetails(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return '';
  return Object.entries(d).slice(0, 16)
    .map(([k, v]) => [clean(k, 30), clean(v, 120)])
    .filter(([k, v]) => k && v)
    .map(([k, v]) => `${k}: ${v}`).join('; ').slice(0, 1000);
}

// Returns { lead } or { error }
function validateLead(body) {
  const b = body || {};
  const name = clean(b.name, 80);
  const phone = String(b.phone ?? '').replace(/\D/g, '').slice(-10);
  const state = clean(b.state, 40);
  const service = clean(b.service, 120);
  const lang = b.lang === 'hi' ? 'hi' : 'en';
  const page = clean(b.page, 200);
  if (b.website) return { error: 'Invalid request.' }; // honeypot: real users never fill it
  if (name.length < 2) return { error: 'Please enter your name.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: 'Please enter a valid 10-digit mobile number.' };
  if (!STATES.has(state)) return { error: 'Please select your state.' };
  if (b.consent !== true) return { error: 'Consent is required.' };
  return { lead: { name, phone, state, service: service || 'General enquiry', lang, page, details: cleanDetails(b.details) } };
}

module.exports = { validateLead, cleanDetails };
