// Checks a booking form against its schema (forms.json, written by the site build from
// frontend/generator/forms_data.py). Returns clean values, a readable view for /admin and
// My Orders, and the first error, if any.
let FORMS = {};
try { FORMS = require('./forms.json'); } catch (_) { console.warn('[forms] forms.json missing: no booking forms'); }

const STATES = new Set(require('./states'));
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const optVal = o => (Array.isArray(o) ? o[0] : o);
const optLabel = o => (Array.isArray(o) ? o[1] : o);

function ageOn(dob, now = new Date()) {
  const d = new Date(dob + 'T00:00:00Z'); if (isNaN(d)) return null;
  let a = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) a--;
  return a;
}

function clean(slug, input) {
  const form = FORMS[slug];
  if (!form) return { values: null, view: null, error: '' };
  const raw = input && typeof input === 'object' ? input : {};
  const values = {}, view = [];
  const fields = form.sections.flatMap(s => s.f.map(f => ({ ...f, sec: s.h })));
  // defaults first, so "show" conditions can read them
  for (const f of fields) {
    let v = raw[f.k];
    const max = f.max || 200;
    switch (f.t) {
      case 'radio': case 'select': {
        const ok = (f.o || []).map(optVal);
        v = ok.includes(String(v ?? '')) ? String(v) : (f.t === 'radio' && f.d !== undefined ? String(f.d) : '');
        break;
      }
      case 'date': v = /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v + 'T00:00:00Z')) ? String(v) : ''; break;
      case 'month': v = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v || '')) ? String(v) : ''; break;
      case 'pin': v = String(v ?? '').replace(/\D/g, '').slice(0, 6); break;
      case 'mobile': v = String(v ?? '').replace(/\D/g, '').slice(-10); break;
      case 'state': v = String(v ?? ''); if (!STATES.has(v) && v !== 'Outside India') v = ''; break;
      default: v = str(v, max); if (f.up) v = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
    }
    values[f.k] = v;
  }
  const shown = f => !f.show || values[f.show[0]] === f.show[1];
  let error = '';
  for (const f of fields) {
    if (!shown(f)) { values[f.k] = ''; continue; }
    const v = values[f.k];
    if (!error && f.req && !v) error = `Please fill in: ${f.l}.`;
    if (!error && v && f.t === 'pin' && !/^[1-9]\d{5}$/.test(v)) error = `Please enter a valid 6-digit ${f.l}.`;
    if (!error && v && f.t === 'mobile' && !/^[6-9]\d{9}$/.test(v)) error = `${f.sec}: please enter a valid 10-digit mobile number.`;
    if (v) view.push([f.sec, f.l, f.o ? optLabel((f.o || []).find(o => optVal(o) === v)) || v : v]);
  }
  // Rules that need more than one field
  if (!error && form.kind === 'passport') {
    const age = ageOn(values.dob);
    const today = new Date().toISOString().slice(0, 10);
    if (age === null || values.dob > today || age > 120) error = 'Please check the date of birth.';
    else if (values.prevExp && values.prevExp < values.dob) error = 'Please check the old passport expiry date.';
    else if (values.since && values.since > today.slice(0, 7)) error = "Please check the 'Living here since' month.";
  }
  return { values, view, error };
}

// Official passport fee (Passports (Amendment) Rules, 2026), shown as an estimate only.
function passportFee(v) {
  const age = v.dob ? ageOn(v.dob) : null;
  const minor = age !== null && age < 18 && v.pages !== '60';
  if (minor) return v.scheme === 'tatkaal' ? 4250 : 1750;
  if (v.pages === '60') return v.scheme === 'tatkaal' ? 6000 : 3500;
  return v.scheme === 'tatkaal' ? 5000 : 2500;
}

module.exports = { clean, passportFee, has: slug => !!FORMS[slug], ageOn };
