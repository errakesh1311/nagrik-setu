// Where a visitor came from (Google Ads, Google search, social, another site, direct), sent by the site with logins
// and orders. It is only for the team's own reporting: the browser can send anything, so it is cleaned and kept short.
const txt = v => String(v ?? '').replace(/[^\w .:\/+-]/g, '').trim().slice(0, 60);

// Returns the JSON to store, or null
function clean(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = {};
  if (v.ads === true) o.ads = true;
  for (const k of ['s', 'm', 'c', 't', 'ref']) { const x = txt(v[k]); if (x) o[k] = x; }
  const land = String(v.land ?? '').replace(/[^\w\-\/.]/g, '').slice(0, 80);
  if (land) o.land = land;
  return Object.keys(o).length ? JSON.stringify(o) : null;
}

const parse = s => { if (!s) return null; if (typeof s === 'object') return s; try { return JSON.parse(s); } catch (_) { return null; } };

// "service-trademark-registration.html" -> "Trademark registration"
function page(land) {
  const p = String(land || '').replace(/^\/+|\.html$|\/+$/g, '').replace(/^hi-/, '');
  if (!p || p === 'index') return 'Home';
  const n = p.replace(/^service-/, '').replace(/^blog-/, 'Blog: ').replace(/-/g, ' ');
  return (n.charAt(0).toUpperCase() + n.slice(1)).slice(0, 40);
}

// { kind: ads | search | social | site | direct, label: "Google Ads", page: "Trademark registration", campaign, term }
function describe(s) {
  const o = parse(s);
  if (!o) return null;
  const ref = String(o.ref || '').toLowerCase(), src = String(o.s || '').toLowerCase(), med = String(o.m || '').toLowerCase();
  let kind = 'direct', label = 'Direct';
  if (o.ads || /^(cpc|ppc|paid|paidsearch|paid_search)$/.test(med)) { kind = 'ads'; label = !src || src === 'google' || o.ads ? 'Google Ads' : `${o.s} ads`; }
  else if (/(^|\.)google\./.test(ref) || src === 'google') { kind = 'search'; label = 'Google search'; }
  else if (/(^|\.)(bing|duckduckgo|yahoo)\./.test(ref)) { kind = 'search'; label = 'Search (' + ref.replace(/^www\./, '').split('.')[0] + ')'; }
  else if (/(facebook|instagram|fb\.|t\.co|twitter|x\.com|linkedin|youtube|whatsapp|wa\.me)/.test(ref + ' ' + src)) { kind = 'social'; label = 'Social (' + (src || ref.replace(/^(www|m|l|lm)\./, '').split('.')[0]) + ')'; }
  else if (ref) { kind = 'site'; label = ref.replace(/^www\./, ''); }
  else if (src) { kind = 'site'; label = o.s; }
  return { kind, label, page: o.land ? page(o.land) : '', campaign: o.c || '', term: o.t || '' };
}

module.exports = { clean, describe, page };
