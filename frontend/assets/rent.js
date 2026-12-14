/* BharatScheme rent agreement: draft renderer (shared) + builder app.
   The draft is our own wording. It is a draft for review, printed on stamp paper only after checking. */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => n ? '₹' + Number(n).toLocaleString('en-IN') : '';
const ord = n => { n = Number(n); const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const words = n => {
  n = Math.floor(Number(n) || 0); if (!n) return '';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '');
  const three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  const out = [], cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, r = n % 1000;
  if (cr) out.push(three(cr) + ' Crore'); if (lk) out.push(two(lk) + ' Lakh'); if (th) out.push(two(th) + ' Thousand'); if (r) out.push(three(r));
  return 'Rupees ' + out.join(' ') + ' Only';
};
const parseD = d => { if (!d) return null; const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd); };
const longD = d => { const x = parseD(d); return x ? x.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const endD = (d, mo) => { const x = parseD(d); if (!x || !mo) return ''; return new Date(x.getFullYear(), x.getMonth() + Number(mo), x.getDate() - 1).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); };

const TERMS = {
  pets: 'The TENANT shall not keep any pets in the Premises without the prior written consent of the LANDLORD.',
  smoke: 'Smoking shall not be permitted inside the Premises.',
  paint: 'At the time of vacating, the cost of repainting the Premises shall be borne by the TENANT, not exceeding one month\'s rent.',
  family: 'The Premises shall be occupied only by the TENANT and the members of the TENANT\'s immediate family.',
  parking: 'One parking space is included with the Premises for the use of the TENANT.',
  guests: 'Guests staying overnight for more than seven consecutive days shall be informed to the LANDLORD in advance.'
};
const TERM_LABELS = { pets: 'No pets', smoke: 'No smoking inside', paint: 'Painting at exit', family: 'Family use only', parking: 'Includes parking', guests: 'Long-stay guests to be informed' };

const SAMPLE = {
  kind: 'Residential', agDate: '', city: 'Bengaluru', state: 'Karnataka',
  address: 'Flat 204, Lake View Apartments, 27th Main, HSR Layout, Bengaluru 560102',
  furnished: ['Fans', 'Lights', 'Geyser', 'Wardrobe', 'Modular kitchen'], furnishedOther: '2 ACs',
  start: '', months: '11', rent: '25000', due: '5', deposit: '100000', maint: 'incl', lockin: '6', escalation: '5', latefee: '',
  terms: ['pets', 'paint'], custom: '',
  L: { name: 'Ramesh Rao', father: 'K. Srinivas Rao', mobile: '9876543210', address: '12, 5th Cross, Jayanagar, Bengaluru 560041' },
  T: { name: 'Priya Sharma', father: 'Anil Sharma', mobile: '9123456780', address: '45, Civil Lines, Jaipur 302006' },
  co: [], delivery: 'Printed copy at doorstep', police: false, email: '', consent: false
};

// ---------- document ----------
function blocks(d) {
  const blank = (x, ph, w) => x ? `<b>${esc(x)}</b>` : `<span class="blank" style="min-width:${w || 110}px"><i>${ph || ''}</i></span>`;
  const res = d.kind !== 'Commercial';
  const ag = parseD(d.agDate || d.start);
  const tenants = [d.T.name, ...(d.co || []).filter(Boolean)];
  const many = tenants.filter(Boolean).length > 1;
  const items = [...(d.furnished || []), ...String(d.furnishedOther || '').split(/\n|,/).map(s => s.trim()).filter(Boolean)];
  const out = [];
  out.push(`<div class="stampbox"><b>e-Stamp paper</b><span>Stamp duty as applicable in ${esc(d.state) || 'the State'} will be paid on the e-stamp attached here</span></div>`);
  out.push(`<h3 class="dt">${res ? '' : 'COMMERCIAL '}RENT AGREEMENT</h3>`);
  out.push(`<p>This Rent Agreement (the "<b>Agreement</b>") is made and executed at ${blank(d.city, 'City')}, ${blank(d.state, 'State')} on this ${ag ? `<b>${ord(ag.getDate())}</b> day of <b>${ag.toLocaleDateString('en-IN', { month: 'long' })}, ${ag.getFullYear()}</b>` : blank('', 'date')}.</p>`);
  out.push(`<p class="c"><b><u>BETWEEN</u></b></p>`);
  out.push(`<p><b>LANDLORD:</b> ${blank(d.L.name, 'Landlord name', 150)}, son/daughter/wife of ${blank(d.L.father, 'father/husband', 140)}, residing at ${blank(d.L.address, 'address', 220)} (hereinafter referred to as the "<b>LANDLORD</b>", which expression shall, unless repugnant to the context, include their heirs, legal representatives, successors and assigns) of the <b>ONE PART</b>;</p>`);
  out.push(`<p class="c"><b>AND</b></p>`);
  const tlist = many ? tenants.map((n, i) => `${i + 1}. ${blank(n, 'Tenant name', 150)}`).join('; ') : blank(d.T.name, 'Tenant name', 150);
  out.push(`<p><b>TENANT${many ? 'S' : ''}:</b> ${tlist}${many ? '' : `, son/daughter/wife of ${blank(d.T.father, 'father/husband', 140)}`}, permanently residing at ${blank(d.T.address, 'permanent address', 220)} (hereinafter ${many ? 'jointly and severally ' : ''}referred to as the "<b>TENANT</b>", which expression shall, unless repugnant to the context, include their heirs, legal representatives, successors and assigns) of the <b>OTHER PART</b>.</p>`);
  out.push(`<p class="c"><b><u>WHEREAS</u></b></p>`);
  out.push(`<p>The LANDLORD is the lawful owner of the ${res ? 'residential' : 'commercial'} premises situated at ${blank(d.address, 'property address', 220)}, more fully described in Schedule I below (hereinafter referred to as the "<b>Premises</b>"). The TENANT has requested the LANDLORD to let out the Premises, and the LANDLORD has agreed to do so on the terms and conditions set out below.</p>`);
  out.push(`<p class="c"><b>NOW, THIS AGREEMENT WITNESSETH AND THE PARTIES AGREE AS FOLLOWS:</b></p>`);

  const S = [];
  S.push(['Term of Tenancy', [
    `The tenancy shall be for a period of ${blank(d.months ? d.months + ' months' : '', 'months', 60)}, commencing from ${blank(longD(d.start), 'start date')} and ending on ${blank(endD(d.start, d.months), 'end date')}.`,
    `The tenancy may be renewed for a further period on mutual written consent of both parties${Number(d.escalation) ? `, with an increase of <b>${d.escalation}%</b> in the monthly rent at each renewal` : ''}.`
  ]]);
  S.push(['Possession and Handover', [
    `The LANDLORD shall hand over vacant possession of the Premises to the TENANT on the commencement date${items.length ? ', along with the fittings and furnishings listed in Schedule II' : ''}.`,
    `On expiry or earlier termination of this Agreement, the TENANT shall hand back vacant and peaceful possession of the Premises in the same condition as received, subject to normal wear and tear.`
  ]]);
  const rent = [
    `The TENANT shall pay a monthly rent of ${d.rent ? `<b>${inr(d.rent)}/-</b> (${words(d.rent)})` : blank('', 'rent amount')}, in advance, on or before the <b>${ord(d.due || 5)}</b> day of each calendar month, by bank transfer, UPI or cheque.`,
    `The TENANT has paid an interest-free refundable security deposit of ${d.deposit ? `<b>${inr(d.deposit)}/-</b> (${words(d.deposit)})` : blank('', 'deposit amount')}. It shall be refunded at the time the TENANT vacates, after deducting unpaid rent, bills or the cost of any damage beyond normal wear and tear.`
  ];
  if (Number(d.latefee)) rent.splice(1, 0, `Rent paid more than seven days after the due date shall carry interest at <b>${d.latefee}% per month</b> on the delayed amount.`);
  S.push(['Rent and Security Deposit', rent]);
  S.push(['Maintenance and Utilities', [
    d.maint === 'incl' ? 'The monthly rent includes society maintenance charges.' : d.maint === 'tenant' ? 'Society maintenance charges shall be paid by the TENANT directly to the society.' : 'Society maintenance charges shall be paid by the LANDLORD.',
    'Electricity, water, gas and internet charges for the period of occupation shall be paid by the TENANT as per actual use.'
  ]]);
  S.push(['Use of Premises', [
    `The Premises shall be used only for ${res ? 'residential' : 'lawful commercial'} purposes.`,
    'The TENANT shall not sublet, assign or part with possession of the Premises or any part of it without the prior written consent of the LANDLORD.',
    'The TENANT shall not do anything in the Premises that is unlawful or that causes nuisance to the neighbours.'
  ]]);
  S.push(['Repairs and Alterations', [
    'Minor day-to-day repairs, such as fuses, taps, switches and bulbs, shall be done by the TENANT at their own cost.',
    'Major and structural repairs shall be the responsibility of the LANDLORD.',
    'The TENANT shall not make any structural changes to the Premises without the prior written consent of the LANDLORD.'
  ]]);
  const term = [];
  if (Number(d.lockin)) term.push(`There shall be a lock-in period of <b>${d.lockin} months</b> from the commencement date, during which neither party shall terminate this Agreement, except for a breach of its terms.`);
  term.push(`${Number(d.lockin) ? 'After the lock-in period, either' : 'Either'} party may terminate this Agreement by giving <b>${d.notice || 1} month${Number(d.notice || 1) > 1 ? 's\'' : '\'s'}</b> notice in writing to the other party.`);
  term.push('If the TENANT fails to pay rent for two consecutive months or breaches any term of this Agreement, the LANDLORD may terminate it after giving written notice.');
  S.push(['Lock-in and Termination', term]);
  S.push(['Inspection', ['The LANDLORD or their authorised representative may inspect the Premises at a reasonable time after giving prior notice to the TENANT.']]);
  const extra = (d.terms || []).map(k => TERMS[k]).filter(Boolean);
  if (d.custom) extra.push(esc(d.custom));
  if (extra.length) S.push(['Additional Terms', extra]);
  S.push(['Governing Law', [`This Agreement shall be governed by the laws in force in ${blank(d.state, 'the State')}, and the courts at ${blank(d.city, 'the city')} shall have jurisdiction over any dispute arising from it.`]]);

  S.forEach(([h, pts], i) => {
    out.push(`<p class="sh">${i + 1}. ${h}</p>`);
    pts.forEach(p => out.push(`<p class="bp">${p}</p>`));
  });
  out.push(`<div><p class="c sh2">SCHEDULE I · THE PREMISES</p><p>All that ${res ? 'residential' : 'commercial'} premises situated at ${blank(d.address, 'property address', 220)}.</p></div>`);
  if (items.length) out.push(`<div><p class="c sh2">SCHEDULE II · FITTINGS AND FURNISHINGS</p><table class="fxt"><tr>${items.map((x, i) => `<td>${i + 1}. ${esc(x)}</td>${(i + 1) % 3 === 0 && i + 1 < items.length ? '</tr><tr>' : ''}`).join('')}</tr></table></div>`);
  out.push(`<div class="sigblock"><p><b>IN WITNESS WHEREOF</b>, the parties have signed this Agreement on the date and at the place first written above.</p>
   <div class="sig"><div><span class="ln"></span><b>LANDLORD</b><br>${esc(d.L.name) || '&nbsp;'}</div><div><span class="ln"></span><b>TENANT${many ? 'S' : ''}</b><br>${tenants.filter(Boolean).map(esc).join(', ') || '&nbsp;'}</div></div>
   <div class="wit"><b>WITNESSES</b><div class="sig"><div><span class="ln"></span>1. Name, address and signature</div><div><span class="ln"></span>2. Name, address and signature</div></div></div></div>`);
  return out;
}

const PAGE_W = 794;
function render(host, d, label) {
  host.innerHTML = '';
  const mk = n => { const pg = document.createElement('div'); pg.className = 'pg' + (n === 1 ? ' first' : ''); pg.innerHTML = `<div class="pgb"></div><div class="pgf"><span>${label || 'Draft for review · BharatScheme'}</span><span>Page ${n}</span></div>`; host.appendChild(pg); return pg.querySelector('.pgb'); };
  let n = 1, body = mk(1);
  for (const html of blocks(d)) {
    const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstElementChild; body.appendChild(el);
    if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) { body.removeChild(el); n++; body = mk(n); body.appendChild(el); }
  }
  host.querySelectorAll('.pgf span:last-child').forEach(x => x.textContent += ` of ${n}`);
  return n;
}
function scaleTo(wrap, host, z) { const sc = z || Math.min(1, (wrap.clientWidth - 2) / PAGE_W); host.style.transform = `scale(${sc})`; wrap.style.height = (host.scrollHeight * sc) + 'px'; return sc; }

window.BSRent = { render, scaleTo, SAMPLE, TERM_LABELS };

// ---------- landing page sample ----------
const sw = $('#rsamplewrap');
if (sw) {
  const host = $('#rsample'); const d = { ...SAMPLE, start: new Date().toISOString().slice(0, 8) + '01' };
  render(host, d, 'Sample · BharatScheme'); const fit = () => scaleTo(sw, host); fit(); addEventListener('resize', fit);
}
const thumb = $('#rthumb');
if (thumb) {
  const d = { ...SAMPLE, start: new Date().toISOString().slice(0, 8) + '01' };
  render(thumb, d, 'Sample'); const keep = [...thumb.children].slice(0, 1); thumb.innerHTML = ''; keep.forEach(x => thumb.appendChild(x));
  const w = thumb.parentElement; const fit = () => { const sc = w.clientWidth / PAGE_W; thumb.style.transform = `scale(${sc})`; w.style.height = Math.min(1123 * sc, 460) + 'px'; }; fit(); addEventListener('resize', fit);
}

// ---------- builder ----------
const app = $('#rbuild');
if (!app) return;
const KEY = 'bs_rent_builder_v1';
const today = new Date(); const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const nextFirst = iso(new Date(today.getFullYear(), today.getMonth() + 1, 1));
const blankData = () => ({ kind: 'Residential', agDate: iso(today), city: '', state: '', address: '', furnished: [], furnishedOther: '', start: nextFirst, months: '11', rent: '', due: '5', deposit: '', maint: 'incl', lockin: '0', notice: '1', escalation: '0', latefee: '', terms: [], custom: '', L: { name: '', father: '', mobile: '', address: '' }, T: { name: '', father: '', mobile: '', address: '' }, co: [], delivery: 'e-Stamped PDF', police: false, who: 'tenant', email: '', consent: false });
let D; try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
D = Object.assign(blankData(), D || {});
const qs = new URLSearchParams(location.search);
if (qs.get('type') === 'Commercial' || qs.get('type') === 'Residential') D.kind = qs.get('type');
if (qs.get('delivery')) D.delivery = qs.get('delivery');

const get = p => p.split('.').reduce((o, k) => o?.[k], D);
const set = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], D)[last] = v; };
const okPh = p => /^[6-9]\d{9}$/.test(String(p || '').replace(/\D/g, '').slice(-10));
const STEPS = [
  { id: 'agreement', title: 'Agreement', req: ['agDate', 'city', 'state'] },
  { id: 'property', title: 'Property', req: ['address'] },
  { id: 'terms', title: 'Terms & rent', req: ['start', 'months', 'rent', 'deposit'] },
  { id: 'landlord', title: 'Landlord', req: ['L.name'] },
  { id: 'tenant', title: 'Tenant(s)', req: ['T.name'] },
  { id: 'review', title: 'Review & send', req: ['consent'] }
];
const filled = p => { const v = get(p); return p === 'address' ? String(v || '').trim().length >= 8 : (typeof v === 'boolean' ? v : String(v ?? '').trim() !== ''); };
const stepDone = i => STEPS[i].req.every(filled) && (i !== 4 || okPh(D.L.mobile) || okPh(D.T.mobile));
const allReq = STEPS.flatMap(s => s.req);
let cur = 0;

function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (_) { } $('#rsaved').textContent = 'Saved on this device'; }
function bindForm() {
  $$('#rbform [data-k]').forEach(el => {
    const k = el.dataset.k;
    if (el.type === 'checkbox' && el.dataset.list) { el.checked = (get(k) || []).includes(el.value); }
    else if (el.type === 'checkbox') el.checked = !!get(k);
    else if (el.type === 'radio') el.checked = get(k) === el.value;
    else el.value = get(k) ?? '';
  });
  $$('#rbform [data-co]').forEach(el => { el.value = D.co[Number(el.dataset.co)] || ''; });
}
function readEl(el) {
  const k = el.dataset.k;
  if (el.dataset.co !== undefined) { D.co[Number(el.dataset.co)] = el.value.trim(); return; }
  if (!k) return;
  if (el.type === 'checkbox' && el.dataset.list) { const arr = new Set(get(k) || []); el.checked ? arr.add(el.value) : arr.delete(el.value); set(k, [...arr]); }
  else if (el.type === 'checkbox') set(k, el.checked);
  else if (el.type === 'radio') { if (el.checked) set(k, el.value); }
  else set(k, el.value);
}
function progress() {
  const n = allReq.filter(filled).length + ((okPh(D.L.mobile) || okPh(D.T.mobile)) ? 1 : 0), t = allReq.length + 1;
  const pct = Math.round(n / t * 100); $('#rpct').textContent = pct + '%'; $('#rpbar').style.width = pct + '%';
  $$('#rsteps button').forEach((b, i) => { b.classList.toggle('on', i === cur); b.classList.toggle('done', stepDone(i)); });
}
let zoom = 0;
function preview() {
  const n = render($('#rpages'), D);
  $('#rpcount').textContent = `${n} page${n > 1 ? 's' : ''}`;
  const sc = scaleTo($('#rpwrap'), $('#rpages'), zoom || 0); $('#rzoom').textContent = Math.round(sc * 100) + '%';
}
function review() {
  const row = (l, v) => `<div><span>${l}</span><b>${v ? esc(v) : '<em>Missing</em>'}</b></div>`;
  $('#rsummary').innerHTML = row('Type', D.kind) + row('Place', [D.city, D.state].filter(Boolean).join(', ')) + row('Property', D.address) + row('Start', longD(D.start)) + row('Duration', D.months && D.months + ' months') + row('Rent', inr(D.rent)) + row('Deposit', inr(D.deposit)) + row('Landlord', D.L.name) + row('Tenant', [D.T.name, ...D.co.filter(Boolean)].filter(Boolean).join(', '));
}
function show(i) {
  cur = Math.max(0, Math.min(STEPS.length - 1, i));
  $$('#rbform .rstep').forEach((s, j) => s.hidden = j !== cur);
  $('#rback').hidden = cur === 0; $('#rnext').hidden = cur === STEPS.length - 1; $('#rsend').hidden = cur !== STEPS.length - 1;
  $('#rerr').textContent = '';
  if (cur === STEPS.length - 1) review();
  progress(); app.scrollTo?.({ top: 0 }); $('.rcenter').scrollTop = 0;
}
function check(i) {
  const s = STEPS[i];
  const miss = s.req.filter(p => !filled(p));
  if (i === 4 && !okPh(D.L.mobile) && !okPh(D.T.mobile)) return 'Add a valid 10-digit mobile number for the landlord or the tenant, so we can send the draft.';
  if (miss.length) { const el = $(`#rbform [data-k="${miss[0]}"]`); el?.focus(); return 'Please fill the required fields marked *.'; }
  return '';
}

$('#rbform').addEventListener('input', e => { readEl(e.target); saveLocal(); progress(); preview(); });
$('#rbform').addEventListener('change', e => { readEl(e.target); saveLocal(); progress(); preview(); });
$('#rnext').addEventListener('click', () => { const m = check(cur); if (m) { $('#rerr').textContent = m; return; } show(cur + 1); });
$('#rback').addEventListener('click', () => show(cur - 1));
$('#rsteps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = Number(b.dataset.i); for (let j = 0; j < i; j++) { if (!stepDone(j)) { show(j); $('#rerr').textContent = check(j); return; } } show(i); });
$('#rzin').addEventListener('click', () => { zoom = Math.min(1.5, (zoom || Number($('#rzoom').textContent.replace('%', '')) / 100) + 0.1); preview(); });
$('#rzout').addEventListener('click', () => { zoom = Math.max(0.3, (zoom || Number($('#rzoom').textContent.replace('%', '')) / 100) - 0.1); preview(); });
$('#rzfit').addEventListener('click', () => { zoom = 0; preview(); });
$('#rzoom').addEventListener('click', () => { zoom = 0; preview(); });
addEventListener('resize', () => { if (!zoom) preview(); });
$('#rpdf').addEventListener('click', () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); });
$('#rclear').addEventListener('click', () => { if (!confirmClear()) return; D = blankData(); saveLocal(); bindForm(); show(0); preview(); });
function confirmClear() { const b = $('#rclear'); if (b.dataset.sure) { delete b.dataset.sure; b.textContent = 'Start over'; return true; } b.dataset.sure = '1'; b.textContent = 'Tap again to clear'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start over'; }, 2500); return false; }
$('#rfill').addEventListener('click', () => { D = Object.assign(blankData(), JSON.parse(JSON.stringify(SAMPLE)), { agDate: iso(today), start: nextFirst, notice: '1' }); saveLocal(); bindForm(); preview(); progress(); });
$$('.rmtab').forEach(b => b.addEventListener('click', () => { app.dataset.view = b.dataset.view; $$('.rmtab').forEach(x => x.classList.toggle('on', x === b)); if (b.dataset.view === 'preview') preview(); }));

$('#rsend').addEventListener('click', () => {
  for (let i = 0; i < STEPS.length; i++) { const m = check(i); if (m) { show(i); $('#rerr').textContent = m; return; } }
  const who = D.who === 'landlord' ? D.L : D.T, other = D.who === 'landlord' ? D.T : D.L;
  const phone = (okPh(who.mobile) ? who.mobile : other.mobile).replace(/\D/g, '').slice(-10);
  const det = { type: D.kind, city: D.city, start: `${D.start}, ${D.months} months`, rent: D.rent, deposit: D.deposit, address: D.address,
    landlord: `${D.L.name} ${D.L.mobile}`.trim(), tenant: `${D.T.name} ${D.T.mobile}`.trim(), cotenants: D.co.filter(Boolean).join(', '),
    terms: `lock-in ${D.lockin}m, notice ${D.notice}m, increase ${D.escalation}%, late ${D.latefee || 0}%`, special: [...D.terms, D.custom].filter(Boolean).join(', ').slice(0, 110),
    delivery: D.delivery, police_verification: D.police ? 'yes' : '', email: D.email };
  const lead = { name: who.name || other.name, phone, state: D.state, service: 'Rent agreement', lang: 'en', page: location.pathname, consent: true, details: det };
  const C = typeof CFG !== 'undefined' ? CFG : {};
  if (C.api) fetch(C.api.replace(/\/$/, '') + '/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) }).catch(() => { });
  const waOk = /^\d{10,15}$/.test(C.whatsapp || '');
  const msg = `Hi BharatScheme, I've filled my ${D.kind.toLowerCase()} rent agreement on your website.\nProperty: ${D.address}\nRent: ${inr(D.rent)}, Deposit: ${inr(D.deposit)}\nStart: ${longD(D.start)}, ${D.months} months\nLandlord: ${D.L.name}\nTenant: ${D.T.name}\nDelivery: ${D.delivery}${D.police ? '\nAlso need tenant police verification' : ''}`;
  $('#rdone').hidden = false; $$('#rbform .rstep').forEach(x => x.hidden = true); $('.rnav').hidden = true; $('#rerr').textContent = '';
  $('#rdone').innerHTML = `<div class="okbig">✓</div><h2>Got it, ${esc(lead.name)}!</h2><p>Our team will check your draft, confirm the exact stamp duty for ${esc(D.state)} and contact you on <b>${esc(phone)}</b>.</p>
   <div class="rdact">${waOk ? `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}">Send on WhatsApp for a faster reply</a>` : ''}<button class="btn gh2" type="button" id="rpdf2">Download draft PDF</button><button class="btn gh2" type="button" id="redit">Edit details</button></div>`;
  $('#rpdf2').onclick = () => $('#rpdf').click();
  $('#redit').onclick = () => { $('#rdone').hidden = true; $('.rnav').hidden = false; show(0); };
});

bindForm(); show(0); preview();
})();
