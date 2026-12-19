/* BharatScheme rent agreement: draft renderer (shared by the landing page and the builder) + builder app.
   All wording here is our own. The output is a draft for review, printed on e-stamp paper only after checking. */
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
const parseD = d => { if (!d) return null; const [y, m, dd] = d.split('-').map(Number); return y ? new Date(y, m - 1, dd) : null; };
const longD = d => { const x = parseD(d); return x ? x.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const endD = (d, mo) => { const x = parseD(d); if (!x || !Number(mo)) return ''; return new Date(x.getFullYear(), x.getMonth() + Number(mo), x.getDate() - 1).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); };
const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const today = new Date(), nextFirst = iso(new Date(today.getFullYear(), today.getMonth() + 1, 1));

const person = () => ({ name: '', rel: 'S/o', father: '', idType: '', idNo: '', address: '' });
const RELS = ['S/o', 'D/o', 'W/o'];
const isPerson = t => t !== 'Company' && t !== 'Partnership';
const relOf = p => RELS.includes(p.rel) ? p.rel : 'S/o';
const withFather = p => p.name ? p.name + (p.father ? ` (${relOf(p)} ${p.father})` : '') : '';
// ID numbers: PAN in full; Aadhaar only its last 4 digits (printed masked, never stored in full)
const ID_HINT = { PAN: ['10 characters, e.g. ABCDE1234F', 10], Aadhaar: ['Last 4 digits only. Printed as XXXX XXXX 1234', 4], 'Voter ID': ['As on the card', 20], 'Driving Licence': ['As on the licence', 20], Passport: ['As on the passport', 12] };
const cleanId = (type, v) => { v = String(v || '').toUpperCase(); return type === 'Aadhaar' ? v.replace(/\D/g, '').slice(-4) : v.replace(/[^A-Z0-9\/-]/g, '').slice(0, (ID_HINT[type] || [0, 20])[1]); };
const idOk = p => { const v = cleanId(p.idType, p.idNo); if (!v) return true; if (p.idType === 'PAN') return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v); if (p.idType === 'Aadhaar') return /^\d{4}$/.test(v); return v.length >= 5; };
const idShown = p => { const v = cleanId(p.idType, p.idNo); return !v ? '' : p.idType === 'Aadhaar' ? 'XXXX XXXX ' + v : v; };
const SAMPLE = {
  kind: 'Residential', agDate: iso(today), city: 'Bengaluru', state: 'Karnataka',
  address: 'Flat 204, Lake View Apartments, 27th Main, HSR Layout, Bengaluru 560102',
  furnished: 'Ceiling fans - 4\nTube lights - 6\nGeyser - 2\nWardrobe - 2\nModular kitchen',
  start: nextFirst, months: '11', rent: '25000', due: '5', deposit: '100000', maint: 'yes', lockin: '6', notice: '1', escalation: '5', latefee: '1.5', bizuse: '', gst: 'extra', fitout: '', signage: 'yes',
  custom: 'The Tenant shall not keep pets in the Premises without the written consent of the Landlord.',
  ltype: 'Individual', landlords: [{ name: 'Ramesh Rao', rel: 'S/o', father: 'Mohan Rao', idType: 'PAN', idNo: 'ABCDE1234F', address: '12, 5th Cross, Jayanagar, Bengaluru 560041' }],
  ttype: 'Individual', tenants: [{ name: 'Priya Sharma', rel: 'D/o', father: 'Anil Sharma', idType: 'Aadhaar', idNo: '1234', address: '45, Civil Lines, Jaipur 302006' }],
  delivery: 'e-Stamped PDF', who: 'tenant', cname: '', cmobile: '', email: '', police: false, consent: false
};

// ---------- state rules ----------
// Uttar Pradesh Regulation of Urban Premises Tenancy Act, 2021: deposit up to 2 months' rent (homes) or 6 (other premises);
// Rent Authority to be informed within two months, except residential tenancies under 12 months.
// Tamil Nadu Regulation of Rights and Responsibilities of Landlords and Tenants Act, 2017: register with the Rent Authority within 90 days.
const depositCap = d => d.state === 'Uttar Pradesh' ? (d.kind === 'Commercial' ? 6 : 2) : 0;
function rentAuthority(d) {
  if (d.state === 'Uttar Pradesh' && (d.kind === 'Commercial' || Number(d.months) >= 12))
    return 'The Landlord and the Tenant shall jointly inform the Rent Authority about this tenancy within two months of signing this Agreement, as required by the Uttar Pradesh Regulation of Urban Premises Tenancy Act, 2021.';
  if (d.state === 'Tamil Nadu')
    return 'The Landlord shall register this Agreement with the Rent Authority within ninety days of signing it, as required by the Tamil Nadu Regulation of Rights and Responsibilities of Landlords and Tenants Act, 2017, and shall give one original of the registered Agreement to the Tenant.';
  return '';
}
function stateNotes(d) {
  const out = [], cap = depositCap(d), r = Number(d.rent), dep = Number(d.deposit);
  if (cap && r > 0 && dep > cap * r) out.push(['dep', `In Uttar Pradesh the security deposit can't be more than ${cap} months' rent for ${d.kind === 'Commercial' ? 'a commercial' : 'a residential'} property (₹${(cap * r).toLocaleString('en-IN')} here).`]);
  if (d.state === 'Maharashtra') out.push(['reg', 'In Maharashtra every leave and licence agreement has to be registered, whatever its length. We help with the online registration.']);
  else if (Number(d.months) >= 12) out.push(['reg', 'An agreement of 12 months or more usually has to be registered with the sub-registrar.']);
  const ra = rentAuthority(d); if (ra) out.push(['reg', d.state === 'Tamil Nadu' ? 'In Tamil Nadu the agreement must be registered with the Rent Authority within 90 days. This is added to the agreement.' : 'In Uttar Pradesh the Rent Authority must be told about this tenancy within two months. This is added to the agreement.']);
  return out;
}

// ---------- document ----------
function blocks(d) {
  const B = (x, ph, w) => x ? `<b>${esc(x)}</b>` : `<span class="blank" style="min-width:${w || 90}px">${ph ? `<i>${ph}</i>` : ''}</span>`;
  const res = d.kind !== 'Commercial';
  const ag = parseD(d.agDate);
  const party = (list, type, role) => {
    const ppl = (list || []).filter((p, i) => i === 0 || p.name || p.address);
    const one = (p, i) => {
      const id = `holding ${p.idType ? esc(p.idType) : 'ID'} No. ${B(idShown(p), '', 80)}`;
      if (type === 'Company') return `${B(p.name, 'Company name', 140)}, a company having its registered office at ${B(p.address, 'office address', 200)}, acting through its authorised signatory`;
      if (type === 'Partnership') return `${B(p.name, 'Firm name', 140)}, a partnership firm having its office at ${B(p.address, 'office address', 200)}, acting through its partner`;
      return `${ppl.length > 1 ? `(${i + 1}) ` : ''}${B(p.name, `${role === 'LANDLORD' ? 'Landlord' : 'Tenant'} name`, 140)}, ${relOf(p)} ${B(p.father, "father's name", 120)}, ${id}, residing at ${B(p.address, 'address', 200)}`;
    };
    return ppl.map(one).join('; ');
  };
  const many = arr => (arr || []).filter(p => p.name).length > 1;
  const LL = many(d.landlords) ? 'LANDLORDS' : 'LANDLORD', TT = many(d.tenants) ? 'TENANTS' : 'TENANT';
  const items = String(d.furnished || '').split('\n').map(s => s.trim()).filter(Boolean);
  const out = [];
  out.push(`<h3 class="dt">${res ? '' : 'COMMERCIAL '}RENT AGREEMENT</h3>`);
  out.push(`<p>This Rent Agreement (the "<b>Agreement</b>") is made and executed at ${B(d.city, 'City')}, ${B(d.state, 'State')} on this ${ag ? `<b>${ord(ag.getDate())} day of ${ag.toLocaleDateString('en-IN', { month: 'long' })}, ${ag.getFullYear()}</b>` : B('', 'date')}.</p>`);
  out.push(`<p class="c"><b>BETWEEN:</b></p>`);
  out.push(`<p><b>${LL}:</b> ${party(d.landlords, d.ltype, 'LANDLORD')} (hereinafter called the "<b>LANDLORD</b>", which expression shall, unless repugnant to the context or meaning thereof, include their heirs, legal representatives, successors and permitted assigns) of the <b>FIRST PART</b>;</p>`);
  out.push(`<p class="c"><b>AND</b></p>`);
  out.push(`<p><b>${TT}:</b> ${party(d.tenants, d.ttype, 'TENANT')} (hereinafter called the "<b>TENANT</b>", which expression shall, unless repugnant to the context or meaning thereof, include their heirs, legal representatives, successors and permitted assigns) of the <b>SECOND PART</b>.</p>`);
  out.push(`<p>The Landlord and the Tenant are together referred to as the "<b>Parties</b>" and individually as a "<b>Party</b>".</p>`);
  out.push(`<p class="c"><b>WHEREAS</b></p>`);
  out.push(`<p>The Landlord is the lawful owner of, and is otherwise well and sufficiently entitled to, the ${res ? 'residential' : 'commercial'} premises situated at ${B(d.address, 'property address', 220)} (hereinafter called the "<b>Premises</b>"). The Tenant has approached the Landlord to take the Premises on rent, and the Landlord has agreed to let out the Premises to the Tenant on the terms and conditions set out below.</p>`);
  out.push(`<p class="c"><b>NOW, THEREFORE, THIS AGREEMENT WITNESSES AND THE PARTIES MUTUALLY AGREE AS FOLLOWS:</b></p>`);

  const S = [];
  const lock = Number(d.lockin), notice = Number(d.notice || 1), inc = Number(d.escalation), late = Number(d.latefee);
  const monthsTxt = n => `${n} month${Number(n) > 1 ? 's' : ''}`;
  S.push(['Term of Tenancy', [
    `The tenancy shall be for a period of ${B(d.months ? monthsTxt(d.months) : '', 'months', 60)}, starting on ${B(longD(d.start), 'start date')} and ending on ${B(endD(d.start, d.months), 'end date')} (the "<b>Term</b>").`,
    `The Term may be extended only by a fresh written agreement signed by both Parties.`
  ]]);
  S.push(['Possession and Handover', [
    `The Landlord shall hand over peaceful and vacant possession of the Premises to the Tenant on the start date${items.length ? ', together with the fittings and fixtures listed in Schedule II' : ''}.`,
    `The Tenant has inspected the Premises and accepts them in their present condition.`
  ]]);
  const rent = [
    `The Tenant shall pay a monthly rent of ${d.rent ? `<b>${inr(d.rent)}/- (${words(d.rent)})</b>` : B('', 'monthly rent')} in advance, on or before the ${d.due ? `<b>${ord(d.due)}</b>` : B('', 'due day', 50)} day of every calendar month, by bank transfer, UPI or cheque.`
  ];
  if (late) rent.push(`If the rent is not paid within seven days of the due date, the Tenant shall pay interest at <b>${late}% per month</b> on the unpaid amount for the period of delay.`);
  rent.push(`The Tenant has paid the Landlord an interest-free refundable security deposit of ${d.deposit ? `<b>${inr(d.deposit)}/- (${words(d.deposit)})</b>` : B('', 'deposit amount')}, the receipt of which the Landlord acknowledges.`);
  rent.push(`The security deposit shall be refunded to the Tenant when the Tenant hands back vacant possession of the Premises, after deducting any unpaid rent, unpaid bills and the cost of repairing any damage beyond normal wear and tear.`);
  if (!res) {
    const fit = Number(d.fitout);
    if (fit) rent.splice(1, 0, `The Landlord allows the Tenant a rent-free period of <b>${fit} day${fit > 1 ? 's' : ''}</b> from the start date to fit out the Premises. Rent shall be payable from the day after this period ends.`);
    if (d.gst === 'incl') rent.push('The monthly rent includes GST, if any is payable on it.');
    else if (d.gst !== 'na') rent.push('The monthly rent does not include GST. If GST is payable on the rent, the Tenant shall pay it in addition to the rent against a tax invoice issued by the Landlord.');
    rent.push('If the Tenant is required by law to deduct tax at source (TDS) from the rent, it shall deduct and deposit the tax on time and give the Landlord the TDS certificate within the period allowed by law.');
  }
  if (res && Number(d.rent) > 50000) rent.push('As the monthly rent is more than ₹50,000, the Tenant shall deduct tax at source (TDS) from the rent as required by the income-tax law and give the Landlord the TDS certificate within the period allowed by law.');
  S.push(['Rent and Security Deposit', rent]);
  S.push(['Utilities and Maintenance', [
    res ? 'Charges for electricity, water, cooking gas, internet and similar services used during the Term shall be paid by the Tenant as per the actual bills.' : 'Charges for electricity, water, internet and similar services used during the Term shall be paid by the Tenant as per the actual bills. The Tenant shall not draw electricity beyond the sanctioned load of the Premises.',
    d.maint === 'yes' ? 'The monthly rent includes the society maintenance charges, which shall be paid by the Landlord.' : d.maint === 'no' ? 'Society maintenance charges are not included in the rent and shall be paid by the Tenant directly to the society.' : `Society maintenance charges shall be paid by the ${B('', 'Landlord / Tenant', 110)}.`
  ]]);
  S.push(['Use of Premises', [
    res ? 'The Tenant shall use the Premises only for residential purposes for the Tenant and the Tenant\'s family, and for no other purpose.' : `The Tenant shall use the Premises only for running its business of ${B(d.bizuse, 'business', 160)}, and for no other purpose. The Tenant shall not store any illegal, hazardous or highly inflammable goods on the Premises.`,
    'The Tenant shall not sublet, assign or part with possession of the whole or any part of the Premises without the prior written consent of the Landlord.'
  ]]);
  S.push(['Peaceful Possession', ['As long as the Tenant pays the rent and follows the terms of this Agreement, the Tenant shall be entitled to occupy and use the Premises peacefully during the Term without any interruption by the Landlord or anyone claiming through the Landlord.']]);
  // Left out of the public sample on the landing page (the ad review reads it as a police-verification offer); real agreements keep it.
  if (res && !d._public) S.push(['Police Verification', ['The Tenant shall provide the identity documents and photographs needed for tenant police verification, and the Landlord shall complete the verification with the local police as required by law.']]);
  if (res) S.push(['Society Rules and Common Areas', ['The Tenant shall follow the rules and bye-laws of the housing society or building, and shall use the common areas, parking and amenities in a way that does not cause inconvenience to other occupants.']]);
  else {
    S.push(['Building Rules and Common Areas', ['The Tenant shall follow the rules of the building, market or complex, including its opening hours, and shall use the common areas, parking and amenities in a way that does not cause inconvenience to other occupants.']]);
    S.push(['Business Licences and Compliance', [
      'The Tenant shall obtain and keep valid, at its own cost, all licences, registrations and permissions needed to run its business from the Premises, and shall comply with all laws that apply to its business, including fire safety rules.',
      'The Landlord shall provide copies of ownership documents and any no-objection letter reasonably needed by the Tenant for these licences.'
    ]]);
    if (d.signage !== 'no') S.push(['Signboard', ['The Tenant may put up a signboard for its business on the Premises at its own cost, following the building rules and local laws, and shall remove it and make good any damage when vacating.']]);
    S.push(['Insurance', ['The Tenant shall insure its own stock, goods, furniture and equipment kept in the Premises. The Landlord shall be responsible for insuring the building structure.']]);
  }
  const term = [];
  if (lock) term.push(`Neither Party shall terminate this Agreement during a lock-in period of <b>${monthsTxt(lock)}</b> from the start date, except for a breach of its terms by the other Party.`);
  term.push(`${lock ? 'After the lock-in period, either' : 'Either'} Party may end this Agreement by giving the other Party <b>${monthsTxt(notice)}</b>' notice in writing, or rent in lieu of the notice period.`);
  term.push('On expiry or termination of this Agreement, the Tenant shall hand back vacant and peaceful possession of the Premises in the same condition as received, subject to normal wear and tear.');
  S.push(['Lock-in, Notice and Termination', term]);
  S.push(['Repairs and Alterations', [
    'Day-to-day minor repairs, such as fuses, switches, taps and bulbs, shall be carried out by the Tenant at the Tenant\'s own cost.',
    'Major and structural repairs, including seepage and leakage not caused by the Tenant, shall be carried out by the Landlord.',
    'The Tenant shall not make any structural change or addition to the Premises without the prior written consent of the Landlord.',
    ...(res ? [] : ['With the Landlord\'s prior written consent, the Tenant may carry out non-structural interior work needed for its business, such as partitions, lighting and counters, at its own cost. When vacating, the Tenant may remove these items and shall restore the Premises, subject to normal wear and tear.'])
  ]]);
  S.push(['Inspection by Landlord', ['The Landlord or the Landlord\'s authorised representative may enter the Premises to inspect them or carry out repairs at a reasonable time, after giving at least twenty-four hours\' notice to the Tenant.']]);
  S.push(['Default and Eviction', ['If the Tenant fails to pay rent for two consecutive months, or breaches any material term of this Agreement and does not correct it within fifteen days of written notice, the Landlord may terminate this Agreement and take back possession of the Premises in accordance with law.']]);
  S.push(['Renewal and Rent Increase', [inc ? `If the Parties agree to renew the tenancy after the Term, the monthly rent for the renewed period shall be increased by <b>${inc}%</b>, unless the Parties agree otherwise in writing.` : 'If the Parties agree to renew the tenancy after the Term, the rent and other terms for the renewed period shall be as agreed between them in writing.']]);
  if (res) S.push(['Absence from Premises', ['If the Tenant intends to leave the Premises unoccupied for more than thirty consecutive days, the Tenant shall inform the Landlord in advance.']]);
  if (d.custom && String(d.custom).trim()) S.push(['Additional Terms', String(d.custom).split('\n').map(s => s.trim()).filter(Boolean).map(esc)]);
  S.push(['Dispute Resolution', ['The Parties shall first try to settle any dispute arising out of this Agreement through mutual discussion. If the dispute is not settled within thirty days, either Party may approach the appropriate forum, including the Rent Authority where applicable.']]);
  S.push(['Governing Law and Jurisdiction', [`This Agreement shall be governed by the laws of India and the laws in force in ${B(d.state, 'the State')}. The courts at ${B(d.city, 'the city')} shall have exclusive jurisdiction.`]]);
  const ra = rentAuthority(d);
  if (ra) S.push(['Rent Authority', [ra]]);
  S.push(['Stamp Duty and Registration', ['The stamp duty payable on this Agreement shall be borne as mutually agreed between the Parties. Where registration is required by law, both Parties shall cooperate to get this Agreement registered.']]);
  S.push(['Force Majeure', ['Neither Party shall be liable for any failure or delay in performing its obligations caused by events beyond its reasonable control, such as natural disasters, fire, epidemics or orders of a government authority.']]);
  S.push(['Indemnity', [`The Tenant shall keep the Landlord indemnified against any loss, claim or penalty arising from any unlawful act or negligence of the Tenant in the Premises${res ? '' : ', or from the running of its business'} during the Term.`]]);
  S.push(['Notices', ['Any notice under this Agreement shall be in writing and delivered by hand, registered post, email or WhatsApp to the addresses or numbers last shared between the Parties.']]);

  S.forEach(([h, pts], i) => { out.push(`<p class="sh">${i + 1}. ${h}</p>`); pts.forEach(p => out.push(`<p class="bp">${p}</p>`)); });
  out.push(`<div><p class="c sh2">SCHEDULE I – THE PREMISES</p><p>All that ${res ? 'residential' : 'commercial'} premises situated at ${B(d.address, 'property address', 220)}, together with all rights of access and use of common areas.</p></div>`);
  if (items.length) out.push(`<div><p class="c sh2">SCHEDULE II – FITTINGS AND FIXTURES</p><table class="fxt">${items.map((x, i) => `<tr><td style="width:40px">${i + 1}.</td><td>${esc(x)}</td></tr>`).join('')}</table></div>`);
  const names = arr => (arr || []).map(p => p.name).filter(Boolean).map(esc).join(', ');
  out.push(`<div class="sigblock"><p><b>IN WITNESS WHEREOF</b>, the Parties have signed this Agreement on the date and at the place first written above.</p>
   <div class="sig"><div><span class="ln"></span><b>${LL}</b><br>${names(d.landlords) || '&nbsp;'}</div><div><span class="ln"></span><b>${TT}</b><br>${names(d.tenants) || '&nbsp;'}</div></div>
   <div class="wit"><b>WITNESSES:</b><div class="sig"><div><span class="ln"></span>1. Name and address</div><div><span class="ln"></span>2. Name and address</div></div></div></div>`);
  return out;
}

const PAGE_W = 794;
function render(host, d, label) {
  host.innerHTML = '';
  const mk = n => { const pg = document.createElement('div'); pg.className = 'pg'; pg.innerHTML = `<div class="pgb"></div><div class="pgf"><span>${label || 'Draft for review'}</span><span>Page ${n}</span></div>`; host.appendChild(pg); return pg.querySelector('.pgb'); };
  let n = 1, body = mk(1);
  for (const html of blocks(d)) {
    const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstElementChild; body.appendChild(el);
    if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) { body.removeChild(el); n++; body = mk(n); body.appendChild(el); }
  }
  host.querySelectorAll('.pgf span:last-child').forEach(x => x.textContent += ` of ${n}`);
  return n;
}
function scaleTo(wrap, host, z) { const par = wrap.parentElement, cs = getComputedStyle(par); const avail = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2; if (avail <= 0 && !z) return 1; const sc = z || Math.min(1, avail / PAGE_W); host.style.transform = `scale(${sc})`; wrap.style.height = (host.scrollHeight * sc) + 'px'; wrap.style.width = (PAGE_W * sc) + 'px'; return sc; }

window.BSRent = { render, scaleTo, SAMPLE, KEY: 'bs_rent_builder_v2' };
// Sample shown on the landing page: no police clause and no Aadhaar ID type (see the note above the clause).
const pubSample = () => { const x = JSON.parse(JSON.stringify(SAMPLE)); x._public = true; [...(x.landlords || []), ...(x.tenants || [])].forEach(p => { if (p.idType === 'Aadhaar') { p.idType = 'PAN'; p.idNo = 'ABCDE1234F'; } }); return x; };

// ---------- landing page: sample in the side card and in the sample section ----------
$$('.rcardpg').forEach(sideHost => {
  render(sideHost, pubSample(), 'Sample'); [...sideHost.children].slice(1).forEach(x => x.remove());
  const w = sideHost.parentElement; const fit = () => { if (!w.clientWidth) return; const sc = w.clientWidth / PAGE_W; sideHost.style.transform = `scale(${sc})`; w.style.height = Math.round(1123 * sc * .62) + 'px'; }; fit(); addEventListener('resize', fit);
});
const sw = $('#rsamplewrap');
if (sw) {
  const host = $('#rsample'); const n = render(host, pubSample(), 'Sample – made-up names'); const fit = () => scaleTo(sw, host); fit(); addEventListener('resize', fit);
  const box = $('#rsampbox'), more = $('#rsampmore');
  if (box && more) { more.textContent = `Show all ${n} pages ↓`; more.addEventListener('click', () => { const open = box.classList.toggle('open'); more.textContent = open ? 'Show less ↑' : `Show all ${n} pages ↓`; if (!open) box.scrollIntoView({ block: 'start' }); }); }
}
const stk = $('.rsticky');
if (stk && 'IntersectionObserver' in window) {
  const seen = new Set();
  const io = new IntersectionObserver(es => { es.forEach(en => en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)); stk.classList.toggle('off', seen.size > 0); });
  $$('.rmcard [data-rgo], footer').forEach(x => io.observe(x));
}
const heroEl = $('.rh2'), asd = $('.rasd');
if (heroEl && asd) { const place = () => { asd.style.marginTop = innerWidth > 1000 ? -(heroEl.offsetHeight - 34) + 'px' : ''; }; place(); addEventListener('resize', place); }
// Booking card: the chosen type and city ride along on every start button, and prefill the builder
const bookQ = { type: 'Residential', city: '', state: '' };
const syncGo = () => { const p = new URLSearchParams({ type: bookQ.type }); if (bookQ.city) { p.set('city', bookQ.city); p.set('state', bookQ.state); } $$('[data-rgo]').forEach(a => { a.href = a.getAttribute('href').split('?')[0] + '?' + p; }); };
$$('.rbook').forEach(c => {
  c.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { bookQ.type = b.dataset.kind; $$('.rbook [data-kind]').forEach(x => { const on = x.dataset.kind === bookQ.type; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); syncGo(); }));
  const sel = c.querySelector('[data-rcity]');
  if (sel) sel.addEventListener('change', () => { const o = sel.selectedOptions[0]; bookQ.city = sel.value; bookQ.state = sel.value ? o.dataset.st : ''; $$('.rbook [data-rcity]').forEach(x => { if (x !== sel) x.value = sel.value; }); syncGo(); });
});
if ($('.rbook')) syncGo();

// ---------- builder ----------
const app = $('#rbuild');
if (!app) return;
const KEY = 'bs_rent_builder_v2';
const blankData = () => ({ kind: 'Residential', agDate: iso(today), city: '', state: '', address: '', furnished: '', start: nextFirst, months: '11', rent: '', due: '', deposit: '', maint: '', lockin: '', notice: '1', escalation: '', latefee: '', bizuse: '', gst: 'extra', fitout: '', signage: 'yes', custom: '', ltype: '', landlords: [person()], ttype: '', tenants: [person()], delivery: 'e-Stamped PDF', who: '', cname: '', cmobile: '', email: '', police: false, consent: false });
let D; try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { }
D = Object.assign(blankData(), D || {});
const qs = new URLSearchParams(location.search);
if (/^(Residential|Commercial)$/.test(qs.get('type') || '')) { D.kind = qs.get('type'); if (D.kind === 'Commercial' && String(D.notice) === '1') D.notice = '3'; }
if (qs.get('delivery')) D.delivery = qs.get('delivery');
if (qs.get('city')) D.city = qs.get('city').slice(0, 60);
if (qs.get('state') && $$('select[data-states] option').some(o => o.value && o.value === qs.get('state'))) D.state = qs.get('state');

const okPh = p => /^[6-9]\d{9}$/.test(String(p || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''));
const STEPS = [
  { title: 'Agreement', req: ['agDate', 'city', 'state'] },
  { title: 'Property', req: ['address'] },
  { title: 'Terms & rent', req: ['start', 'months', 'rent', 'due', 'deposit', 'maint'] },
  { title: 'Landlord(s)', req: ['ltype', 'landlords'] },
  { title: 'Tenant(s)', req: ['ttype', 'tenants'] },
  { title: 'Review', req: ['consent'] }
];
const filled = k => {
  const v = D[k];
  if (k === 'landlords' || k === 'tenants') { const ind = isPerson(D[k === 'landlords' ? 'ltype' : 'ttype']); return v.every(p => p.name.trim() && (!ind || String(p.father || '').trim()) && p.idType && idOk(p) && p.address.trim().length >= 6); }
  if (k === 'cmobile') return okPh(v);
  if (k === 'address') return String(v || '').trim().length >= 8;
  if (k === 'months') return Number(v) > 0 && Number(v) <= 120;
  return typeof v === 'boolean' ? v : String(v ?? '').trim() !== '';
};
const reqOf = i => STEPS[i].req.concat(i === 2 && D.kind === 'Commercial' ? ['bizuse'] : []);
const stepDone = i => reqOf(i).every(filled);
const allReqNow = () => STEPS.flatMap((_, i) => reqOf(i));
let cur = 0;
const tried = new Set();

const kindName = () => `${D.kind} Rent Agreement`;
function saveLocal(flash) {
  D._ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (_) { }
  if (flash) $$('[data-save]').forEach(b => { b.textContent = 'Saved ✓'; b.classList.add('ok'); setTimeout(() => { b.textContent = 'Save draft'; b.classList.remove('ok'); }, 1600); });
}

// party lists
function partyHTML(role) {
  const list = D[role], R = role === 'landlords' ? 'Landlord' : 'Tenant', ind = isPerson(D[role === 'landlords' ? 'ltype' : 'ttype']);
  return list.map((p, i) => `<div class="pbox" data-role="${role}" data-i="${i}"><div class="pboxh"><span>${R.toUpperCase()} ${i + 1}</span>${i ? `<button type="button" class="lnk rm" data-rm="${role}:${i}">Remove</button>` : ''}</div>
    <div class="fld"><label>${R} ${i + 1} — Full name <i class="req">*</i></label><input data-p="name" value="${esc(p.name)}" placeholder="As written on their ID" autocomplete="off"><small class="rq">Required</small></div>
    ${ind ? `<div class="fld frel"><label>${R} ${i + 1} — Father's name <i class="req">*</i> <span class="optl">(husband's name if married woman, W/o)</span></label><div class="relrow"><select data-p="rel" aria-label="Relation">${RELS.map(x => `<option value="${x}"${relOf(p) === x ? ' selected' : ''}>${x}</option>`).join('')}</select><input data-p="father" value="${esc(p.father || '')}" placeholder="e.g. Mohan Rao" autocomplete="off"></div><small class="hint">S/o = son of, D/o = daughter of, W/o = wife of</small><small class="rq">Required</small></div>` : ''}
    <div class="fld"><label>${R} ${i + 1} — ID type <i class="req">*</i></label><select data-p="idType">${['', 'Aadhaar', 'PAN', 'Voter ID', 'Driving Licence', 'Passport'].map(x => `<option value="${x}"${p.idType === x ? ' selected' : ''}>${x || 'Select…'}</option>`).join('')}</select><small class="rq">Required</small></div>
    ${p.idType ? `<div class="fld"><label>${R} ${i + 1} — ${esc(p.idType)} number <span class="optl">(optional)</span></label><input data-p="idNo" value="${esc(p.idNo || '')}" maxlength="${p.idType === 'Aadhaar' ? 14 : (ID_HINT[p.idType] || [0, 20])[1]}" ${p.idType === 'Aadhaar' ? 'inputmode="numeric" placeholder="Last 4 digits"' : 'autocapitalize="characters" placeholder="' + esc((ID_HINT[p.idType] || [''])[0]) + '"'} autocomplete="off"><small class="hint">${esc((ID_HINT[p.idType] || [''])[0])}. Leave blank to write it by hand at signing.</small><small class="rq">${p.idType === 'PAN' ? 'Enter a valid PAN, e.g. ABCDE1234F, or leave it blank' : p.idType === 'Aadhaar' ? 'Enter the last 4 digits, or leave it blank' : 'Check the number, or leave it blank'}</small></div>` : ''}
    <div class="fld"><label>${R} ${i + 1} — Current address <i class="req">*</i></label><textarea data-p="address" rows="2" placeholder="House no., street, city, PIN">${esc(p.address)}</textarea><small class="rq">Required</small></div></div>`).join('')
    + (list.length < 4 ? `<button type="button" class="addp" data-add="${role}">+ Add another ${R.toLowerCase()}</button>` : '');
}
function drawParties() { $('#rland').innerHTML = partyHTML('landlords'); $('#rten').innerHTML = partyHTML('tenants'); markReq(); }

function bindForm() {
  $$('#rbform [data-k]').forEach(el => {
    const v = D[el.dataset.k];
    if (el.type === 'checkbox') el.checked = !!v; else if (el.type === 'radio') el.checked = v === el.value; else el.value = v ?? '';
  });
  drawParties();
}
function readEl(el) {
  const pb = el.closest('.pbox');
  if (pb && el.dataset.p) {
    const p = D[pb.dataset.role][Number(pb.dataset.i)];
    if (el.dataset.p === 'idNo') { const c = cleanId(p.idType, el.value); if (c !== el.value) { const pos = el.selectionStart; el.value = c; try { el.setSelectionRange(pos, pos); } catch (_) { } } p.idNo = c; return; }
    if (el.dataset.p === 'idType' && p.idType !== el.value) { p.idType = el.value; p.idNo = ''; drawParties(); return; }
    p[el.dataset.p] = el.value; return;
  }
  const k = el.dataset.k; if (!k) return;
  if (el.type === 'checkbox') D[k] = el.checked; else if (el.type === 'radio') { if (el.checked) D[k] = el.value; } else D[k] = el.value;
  if ((k === 'ltype' || k === 'ttype') && $('#rland')) drawParties();
  if (k === 'kind') { // homes usually give 1 month's notice, shops and offices 3
    const n = $('#rbform [data-k="notice"]');
    if (D.kind === 'Commercial' && String(D.notice) === '1') D.notice = '3';
    else if (D.kind === 'Residential' && String(D.notice) === '3') D.notice = '1';
    if (n) n.value = D.notice;
  }
}
function markReq() {
  // "Required" shows only after the person has tried to move on from that step
  $$('#rbform .rstep').forEach((s, i) => s.classList.toggle('tried', tried.has(i)));
  $$('#rbform [data-k]').forEach(el => { const f = el.closest('.fld,.chk'); if (f && allReqNow().includes(el.dataset.k)) f.classList.toggle('bad', !filled(el.dataset.k)); });
  $$('#rbform .pbox [data-p]').forEach(el => { const f = el.closest('.fld'); const v = el.value.trim(); const pb = el.closest('.pbox'); f.classList.toggle('bad', el.dataset.p === 'idNo' ? !idOk(D[pb.dataset.role][Number(pb.dataset.i)]) : el.dataset.p === 'address' ? v.length < 6 : el.dataset.p === 'rel' ? false : !v); });
}
function progress() {
  const req = allReqNow(), n = req.filter(filled).length, pct = Math.round(n / req.length * 100);
  $$('[data-com]').forEach(x => { x.hidden = D.kind !== 'Commercial'; });
  const notes = stateNotes(D);
  $$('[data-note]').forEach(box => { const t = notes.filter(n => n[0] === box.dataset.note).map(n => n[1]); box.hidden = !t.length; box.innerHTML = t.map(x => `<span>${esc(x)}</span>`).join(''); });
  $('#rpct').textContent = pct + '%'; $('#rpbar').style.width = pct + '%';
  const ready = STEPS.slice(0, 5).every((_, i) => stepDone(i));
  $('#rstatus').textContent = ready ? 'Ready' : 'In progress'; $('#rstatus').classList.toggle('ok', ready);
  $$('#rsteps button').forEach((b, i) => { b.classList.toggle('on', i === cur); b.classList.toggle('done', stepDone(i) && i !== cur); });
  $$('[data-kindname]').forEach(x => x.textContent = kindName());
}
let zoom = 0;
function preview() {
  const n = render($('#rpages'), D);
  const sc = scaleTo($('#rpwrap'), $('#rpages'), zoom || 0); $('#rzoom').textContent = Math.round(sc * 100) + '%';
  $('#rpcount').textContent = `${n} page${n > 1 ? 's' : ''}`;
}
function review() {
  const row = (l, v) => `<div><span>${l}</span><b>${v ? esc(v) : '<em>Missing</em>'}</b></div>`;
  const nm = a => a.map(withFather).filter(Boolean).join(', ');
  $('#rsummary').innerHTML = row('Agreement', kindName()) + row('Executed at', [D.city, D.state].filter(Boolean).join(', ')) + row('Property', D.address) + row('Term', D.start && D.months ? `${longD(D.start)}, ${D.months} months` : '') + row('Monthly rent', inr(D.rent)) + row('Security deposit', inr(D.deposit)) + row('Landlord', nm(D.landlords)) + row('Tenant', nm(D.tenants));
}
function show(i) {
  cur = Math.max(0, Math.min(STEPS.length - 1, i));
  $$('#rbform .rstep').forEach((s, j) => s.hidden = j !== cur);
  $$('.rhead').forEach((h, j) => h.hidden = j !== cur);
  $('#rback').hidden = cur === 0; $('#rnext').hidden = cur === STEPS.length - 1; $('#rsend').hidden = cur !== STEPS.length - 1;
  $('#rmnext').textContent = cur === STEPS.length - 1 ? 'Checkout →' : 'Next';
  if (cur === STEPS.length - 1) review();
  markReq(); progress(); $('.rcenter').scrollTop = 0; scrollTo(0, 0);
}
function next() {
  if (!stepDone(cur)) {
    tried.add(cur); markReq();
    $('#rbform .rstep:not([hidden]) .bad :is(input,select,textarea)')?.focus();
    return;
  }
  if (cur === STEPS.length - 1) return send();
  show(cur + 1);
}

$('#rbform').addEventListener('input', e => { readEl(e.target); saveLocal(); markReq(); progress(); preview(); });
$('#rbform').addEventListener('change', e => { readEl(e.target); saveLocal(); markReq(); progress(); preview(); });
$('#rbform').addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), r = e.target.closest('[data-rm]');
  if (a) { const role = a.dataset.add; D[role].push(person()); drawParties(); saveLocal(); progress(); preview(); $$(`.pbox[data-role="${role}"] input`).pop()?.focus(); }
  if (r) { const [role, i] = r.dataset.rm.split(':'); D[role].splice(Number(i), 1); drawParties(); saveLocal(); progress(); preview(); }
});
$('#rnext').addEventListener('click', next); $('#rmnext').addEventListener('click', next); $('#rsend').addEventListener('click', next);
$('#rback').addEventListener('click', () => show(cur - 1));
$('#rsteps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = Number(b.dataset.i); for (let j = 0; j < i; j++) if (!stepDone(j)) { show(j); tried.add(j); markReq(); return; } show(i); });
$$('[data-save]').forEach(b => b.addEventListener('click', () => saveLocal(true)));
const zoomBy = dz => { zoom = Math.min(1.6, Math.max(0.3, (zoom || parseInt($('#rzoom').textContent) / 100) + dz)); preview(); };
$('#rzin').addEventListener('click', () => zoomBy(0.1)); $('#rzout').addEventListener('click', () => zoomBy(-0.1));
$('#rzoom').addEventListener('click', () => { zoom = 0; preview(); });
const full = on => { $('.rpanel').classList.toggle('full', on); document.body.classList.toggle('rfullon', on); zoom = 0; preview(); };
$('#rfull').addEventListener('click', () => full(!$('.rpanel').classList.contains('full')));
$('#rmprev').addEventListener('click', () => full(true)); $('#rclose').addEventListener('click', () => full(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && $('.rpanel.full')) full(false); });
addEventListener('resize', () => { if (!zoom) preview(); });
$('#rpdf').addEventListener('click', () => { const z = zoom; zoom = 0; document.body.classList.add('printing'); preview(); window.print(); setTimeout(() => { document.body.classList.remove('printing'); zoom = z; preview(); }, 600); });
$('#rfill').addEventListener('click', () => { D = Object.assign(blankData(), JSON.parse(JSON.stringify(SAMPLE)), { kind: D.kind }); if (D.kind === 'Commercial') Object.assign(D, { notice: '3', bizuse: 'Retail shop for readymade garments', fitout: '15' }); saveLocal(); bindForm(); progress(); preview(); });
$('#rclear').addEventListener('click', e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to clear everything'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start over'; }, 2500); return; } delete b.dataset.sure; b.textContent = 'Start over'; const k = D.kind; D = blankData(); D.kind = k; tried.clear(); saveLocal(); bindForm(); show(0); preview(); });

function send() {
  saveLocal();
  const btn = $('#rsend'); btn.disabled = true; btn.textContent = 'Opening checkout…';
  location.href = '/rent-agreement-checkout';
}

bindForm(); show(0); preview();
})();
