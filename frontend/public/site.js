/* Where this visitor came from (Google Ads click, Google search, social, another site), kept 30 days and sent with
   logins and orders so the team can see which ads bring customers. Only the source, never personal data. */
(function () {
  try {
    const q = new URLSearchParams(location.search), g = k => (q.get(k) || '').slice(0, 60);
    let ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (_) { }
    const external = ref && !/(^|\.)bharatscheme\.com$/.test(ref) && !/^(localhost|127\.0\.0\.1)$/.test(ref);
    const ads = !!(q.get('gclid') || q.get('gbraid') || q.get('wbraid'));
    const s = { ads, s: g('utm_source'), m: g('utm_medium'), c: g('utm_campaign'), t: g('utm_term'), ref: external ? ref : '', land: location.pathname.slice(0, 80), at: Date.now() };
    const cur = (() => { try { return JSON.parse(localStorage.getItem('bs_src') || 'null'); } catch (_) { return null; } })();
    const stale = !cur || Date.now() - (cur.at || 0) > 30 * 864e5;
    // a new ad click, campaign link or outside site replaces the old source; plain visits keep it
    if (ads || s.s || external || stale) localStorage.setItem('bs_src', JSON.stringify(s));
  } catch (_) { }
})();
window.bsSrc = function () {
  try { const s = JSON.parse(localStorage.getItem('bs_src') || 'null'); if (!s || Date.now() - (s.at || 0) > 30 * 864e5) return null; const { at, ...rest } = s; return rest; } catch (_) { return null; }
};
/* ====== Edit these two lines before going live ====== */
const CFG = {
  whatsapp: '918409632354',   // your WhatsApp number with country code, digits only, e.g. 919876543210
  business: 'BharatScheme',
  api: 'https://api.bharatscheme.com'   // backend that saves leads (leave '' to turn off)
};
/* ==================================================== */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const waReady = /^\d{10,15}$/.test(CFG.whatsapp);
const waLink = t => `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(t)}`;

const mb = $('#menuBtn');
if (mb) mb.onclick = () => { const o = $('#nav').classList.toggle('open'); mb.setAttribute('aria-expanded', o); };

$$('[data-wa]').forEach(a => {
  const t = a.dataset.wa || `Hi ${CFG.business}, I need help.`;
  if (waReady) { a.href = waLink(t); a.target = '_blank'; a.rel = 'noopener'; }
  else a.addEventListener('click', e => { e.preventDefault(); alertBox(a, 'WhatsApp number is not set yet. Add it in site.js.'); });
});
function alertBox(el, msg){ let n = el.parentElement.querySelector('.wa-note'); if(!n){ n = document.createElement('p'); n.className = 'note wa-note'; el.parentElement.appendChild(n); } n.textContent = msg; }

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Other'];
$$('select[data-states]').forEach(s => s.innerHTML = '<option value="">' + (document.documentElement.lang === 'hi' ? 'राज्य चुनें' : 'Select state') + '</option>' + STATES.map(x => `<option>${x}</option>`).join(''));

// service picker (contact and about pages): the button goes to the chosen service's booking page
const bkp = $('#bkpick');
if (bkp) bkp.addEventListener('change', () => { const go = $('#bkgo'); go.href = bkp.value || '/services'; go.textContent = bkp.value ? 'Book now →' : 'See all services →'; });
const lf = $('#lead');
if (lf) lf.addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#lname').value.trim(), ph = $('#lphone').value.replace(/\D/g,'').slice(-10), st = $('#lstate').value, svc = lf.dataset.svc;
  const out = $('#lout');
  const HI = document.documentElement.lang === 'hi';
  const M = HI ? ['कृपया अपना नाम लिखें।','कृपया सही 10 अंकों का मोबाइल नंबर लिखें।','कृपया अपना राज्य चुनें।','आगे बढ़ने के लिए बॉक्स पर टिक करें।'] : ['Please enter your name.','Please enter a valid 10-digit mobile number.','Please select your state.','Please tick the box to continue.'];
  const err = !name ? M[0] : !/^[6-9]\d{9}$/.test(ph) ? M[1] : !st ? M[2] : !$('#lagree').checked ? M[3] : '';
  if (err) { out.innerHTML = `<span class="err">${err}</span>`; return; }
  if (CFG.api) fetch(CFG.api.replace(/\/$/, '') + '/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone: ph, state: st, service: svc, lang: HI ? 'hi' : 'en', page: location.pathname, consent: true }) }).catch(() => {});
  const msg = `Hi ${CFG.business}, I need help with ${svc}.\nName: ${name}\nMobile: ${ph}\nState: ${st}`;
  if (waReady) {
    out.innerHTML = `<div class="ok">${HI ? 'बस एक कदम। अनुरोध WhatsApp पर भेजने के लिए नीचे दबाएं।' : 'Almost done. Tap below to send your request on WhatsApp.'}<br><a class="btn wa" style="margin-top:10px" href="${waLink(msg)}" target="_blank" rel="noopener">${HI ? 'WhatsApp पर भेजें' : 'Send on WhatsApp'}</a></div>`;
  } else {
    out.innerHTML = `<div class="ok">${HI ? 'धन्यवाद, ' + esc(name) + '! आपका अनुरोध तैयार है।' : 'Thanks, ' + esc(name) + '! Your request is ready.'} <span class="note">(Set your WhatsApp number in site.js to receive it.)</span></div>`;
  }
});

const cat = $('#catalog');
if (cat) {
  let f = 'All', q = '';
  const cards = $$('#catalog .card');
  const draw = () => cards.forEach(c => { const okc = f === 'All' || c.dataset.cat === f; const okq = !q || c.dataset.k.includes(q); c.style.display = okc && okq ? '' : 'none'; });
  $('#cfilt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.c; $$('#cfilt button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#cq').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
  const hc = decodeURIComponent(location.hash.slice(1)).toLowerCase(); const hb = $$('#cfilt button').find(b => b.dataset.c.toLowerCase() === hc); if (hb) hb.click();
}
const y = $('#yr'); if (y) y.textContent = new Date().getFullYear();
}

/* ===== v2: mega menu, search, typing hero ===== */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dd = $('.dd'), ddb = dd && dd.querySelector('button');
if (ddb) {
  ddb.addEventListener('click', e => { e.stopPropagation(); const o = dd.classList.toggle('open'); ddb.setAttribute('aria-expanded', o); });
  document.addEventListener('click', e => { if (!e.target.closest('.mega') && !e.target.closest('.dd')) { dd.classList.remove('open'); ddb.setAttribute('aria-expanded', false); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') { dd.classList.remove('open'); ddb.setAttribute('aria-expanded', false); } });
}
const IDX = window.SITE_IDX || [];
const find = q => { q = q.trim().toLowerCase(); if (!q) return IDX.filter(x => x.p).slice(0, 8); const w = q.split(/\s+/); return IDX.filter(x => w.every(t => x.k.includes(t))).slice(0, 10); };
const render = (box, q) => { const r = find(q); box.innerHTML = r.length ? r.map((x, i) => `<a href="${x.u}" class="${i ? '' : 'hl'}"><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><span class="ty">${x.y}</span></a>`).join('') : (document.documentElement.lang === 'hi' ? '<p>कुछ नहीं मिला। "पैन", "लाइसेंस", "GST" या "एफिडेविट" खोजें, या WhatsApp पर पूछें।</p>' : '<p>No match. Try "PAN", "licence", "GST" or "affidavit", or ask us on WhatsApp.</p>'); };
const kbd = (inp, box) => inp.addEventListener('keydown', e => { const links = [...box.querySelectorAll('a')]; if (!links.length) return; let i = links.findIndex(a => a.classList.contains('hl'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); links[i]?.classList.remove('hl'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length; links[i].classList.add('hl'); links[i].scrollIntoView({block:'nearest'}); }
  if (e.key === 'Enter') { e.preventDefault(); location.href = links[Math.max(i,0)].getAttribute('href'); } });
const sov = $('#sov'), sq = $('#sq'), sres = $('#sres');
if (sov) {
  const open = () => { sov.classList.add('on'); sq.value = ''; render(sres, ''); setTimeout(() => sq.focus(), 20); };
  const close = () => sov.classList.remove('on');
  $$('[data-search]').forEach(b => b.addEventListener('click', open));
  sov.addEventListener('click', e => { if (e.target === sov || e.target.closest('.x')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });
  sq.addEventListener('input', () => render(sres, sq.value)); kbd(sq, sres);
}
const hq = $('#hq'), hres = $('#hres');
if (hq) {
  hq.addEventListener('input', () => { render(hres, hq.value); hres.classList.add('on'); });
  hq.addEventListener('focus', () => { render(hres, hq.value); hres.classList.add('on'); });
  document.addEventListener('click', e => { if (!e.target.closest('.hsearch')) hres.classList.remove('on'); });
  kbd(hq, hres);
  $('#hform').addEventListener('submit', e => { e.preventDefault(); const a = hres.querySelector('a'); if (a) location.href = a.getAttribute('href'); });
  const words = (hq.dataset.words || '').split('|').filter(Boolean);
  if (words.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let wi = 0, ci = 0, del = false; const ph0 = hq.placeholder;
    const tick = () => { if (document.activeElement === hq || hq.value) { hq.placeholder = ph0; return setTimeout(tick, 1200); }
      const w = words[wi]; ci += del ? -1 : 1; hq.placeholder = (hq.dataset.pre || '') + w.slice(0, ci);
      if (!del && ci === w.length) { del = true; return setTimeout(tick, 1400); }
      if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; }
      setTimeout(tick, del ? 40 : 80); };
    tick();
  }
}
}

// "Continue editing your rent agreement" bar, like the reference site, when a draft is saved on this device
(() => {
  try {
    if (/rent-agreement(-create|-checkout)?(\.html)?$|\/login|\/my-order|\/dashboard|\/apply/.test(location.pathname)) return;
    const d = JSON.parse(localStorage.getItem('bs_rent_builder_v2') || 'null');
    if (!d || !(d.address || d.city || d.rent) || sessionStorage.getItem('bs_resume_x')) return;
    const ann = document.querySelector('.ann'); if (!ann) return;
    const hi = document.documentElement.lang === 'hi';
    ann.classList.add('resume');
    ann.innerHTML = (hi ? 'अपना रेंट एग्रीमेंट पूरा करें ' : `Continue editing your ${d.kind === 'Commercial' ? 'commercial' : 'residential'} rent agreement `) +
      `<a href="/rent-agreement-create">${hi ? 'यहां क्लिक करें' : 'Click here'}</a><button type="button" aria-label="Close">×</button>`;
    ann.querySelector('button').addEventListener('click', () => { sessionStorage.setItem('bs_resume_x', '1'); location.reload(); });
  } catch (_) { }
})();

// Header: show the account button instead of "Log in" when the visitor is logged in
(() => {
  const btn = document.querySelector('.hlogin'); if (!btn || !CFG.api) return;
  let API = CFG.api.replace(/\/$/, '');
  try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('bs_api_override')) API = localStorage.getItem('bs_api_override'); } catch (_) { }
  const hi = document.documentElement.lang === 'hi';
  const ml = [...document.querySelectorAll('#nav .mlogin')], sign = document.querySelector('.hsign');
  const orig = { html: btn.innerHTML, label: btn.getAttribute('aria-label'), m0: ml[0] && ml[0].textContent };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const paint = u => {
    const first = (u.name || '').trim().split(/\s+/)[0];
    const label = first || (hi ? 'मेरा अकाउंट' : 'My account');
    const ini = (first || (u.email || '')[0] || '').slice(0, 1).toUpperCase();
    btn.classList.add('in'); btn.href = '/dashboard';
    btn.setAttribute('aria-label', hi ? 'मेरा अकाउंट' : 'My account');
    btn.innerHTML = (ini ? `<i class="hav" aria-hidden="true">${esc(ini)}</i>` : orig.html.replace(/<span>.*<\/span>/, '')) + `<span>${esc(label)}</span>`;
    if (sign) sign.hidden = true;
    if (ml[0]) ml[0].textContent = hi ? 'मेरा अकाउंट / ऑर्डर' : 'My account / orders';
    if (ml[1]) ml[1].hidden = true;
  };
  const unpaint = () => {
    btn.classList.remove('in'); btn.innerHTML = orig.html; btn.setAttribute('aria-label', orig.label);
    if (sign) sign.hidden = false; if (ml[0]) ml[0].textContent = orig.m0; if (ml[1]) ml[1].hidden = false;
  };
  let hint = null, checked = null;
  try { hint = JSON.parse(localStorage.getItem('bs_me') || 'null'); checked = sessionStorage.getItem('bs_me_chk'); } catch (_) { }
  if (hint) paint(hint);
  if (!hint && checked) return; // checked this visit already: not logged in
  fetch(API + '/api/auth/me', { credentials: 'include' }).then(r => r.json().then(j => [r.status, j])).then(([st, j]) => {
    try { sessionStorage.setItem('bs_me_chk', '1'); } catch (_) { }
    if (j && j.ok && j.user) { try { localStorage.setItem('bs_me', JSON.stringify({ name: j.user.name, email: j.user.email })); } catch (_) { } paint(j.user); }
    else if (st === 401) { try { localStorage.removeItem('bs_me'); } catch (_) { } if (hint) unpaint(); }
  }).catch(() => { });
})();

// Trademark landing: the brand name typed in the hero shows in the sample preview and rides along to the booking form
(() => {
  const f = document.querySelector('[data-tmform]'); if (!f) return;
  const inp = f.querySelector('[data-tmin]'), names = document.querySelectorAll('[data-tmname]');
  const paint = () => { const v = inp.value.trim().slice(0, 40); names.forEach(n => { n.textContent = v || 'YOUR BRAND'; }); };
  inp.addEventListener('input', paint);
  f.addEventListener('submit', ev => {
    ev.preventDefault();
    try { const v = inp.value.trim().slice(0, 60); if (v) sessionStorage.setItem('bs_tm_brand', v); else sessionStorage.removeItem('bs_tm_brand'); } catch (_) { }
    location.href = window.bsBookHref ? window.bsBookHref(f.getAttribute('action')) : f.getAttribute('action');
  });
})();

// HSRP landing: the vehicle number shows on the sample plate, and number + vehicle type ride along to the booking form
(() => {
  const f = document.querySelector('[data-hsform]'); if (!f) return;
  const inp = f.querySelector('[data-hsin]'), sel = f.querySelector('[data-hsveh]');
  const fmt = v => { const m = v.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{0,4})$/); return m ? m.slice(1).filter(Boolean).join(' ') : v; };
  const paint = () => {
    const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    document.querySelectorAll('[data-hsnum]').forEach(n => { n.textContent = v ? fmt(v) : 'DL 3C AB 1234'; });
    const o = sel.selectedOptions[0];
    document.querySelectorAll('[data-hsvt]').forEach(n => { n.textContent = sel.value && o ? o.textContent.split(' · ')[0] : 'Your vehicle'; });
    document.querySelectorAll('[data-hsprice]').forEach(n => { if (!n.dataset.from) n.dataset.from = n.textContent; n.textContent = sel.value && o ? o.textContent.split(' · ')[1] || n.dataset.from : n.dataset.from; });
  };
  inp.addEventListener('input', () => { const p = inp.selectionStart; inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''); try { inp.setSelectionRange(p, p); } catch (_) { } paint(); });
  sel.addEventListener('change', paint);
  f.addEventListener('submit', ev => {
    ev.preventDefault();
    try { sessionStorage.setItem('bs_hsrp', JSON.stringify({ reg: inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14), veh: sel.value })); } catch (_) { }
    location.href = window.bsBookHref ? window.bsBookHref(f.getAttribute('action')) : f.getAttribute('action');
  });
})();

// Booking links: if this browser has not logged in before, open the login page straight away,
// instead of loading the booking page only to be sent on to login (that hop looked like a blank page)
window.bsBookHref = href => {
  try {
    const u = new URL(href, location.href);
    if (u.origin !== location.origin || !/^\/apply(\.html)?$/.test(u.pathname) || !u.searchParams.get('s')) return href;
    if (localStorage.getItem('bs_me')) return href;
    return '/login?next=' + encodeURIComponent('/apply?s=' + u.searchParams.get('s'));
  } catch (_) { return href; }
};
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('a[href]');
  if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || a.target === '_blank') return;
  const to = window.bsBookHref(a.getAttribute('href'));
  if (to !== a.getAttribute('href')) { ev.preventDefault(); location.href = to; }
});
