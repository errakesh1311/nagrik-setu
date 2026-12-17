(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = n => `<svg><use href="#i-${n}"/></svg>`;
  const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
  let token = sessionStorage.getItem('bs_tok') || localStorage.getItem('bs_tok') || '';
  let view = 'overview', timer = null;

  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2400); };

  async function api(path, opts = {}) {
    const r = await fetch(location.origin + path, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) } });
    if (r.status === 401) { logout('Wrong or expired token.'); throw new Error('401'); }
    const ct = r.headers.get('content-type') || '';
    const body = ct.includes('json') ? await r.json() : await r.blob();
    if (!r.ok) throw Object.assign(new Error(body.error || 'Request failed'), { status: r.status });
    return body;
  }

  // server sends UTC "2026-12-14 18:30:00"
  const toDate = s => new Date(/Z$|[+-]\d\d:?\d\d$/.test(String(s)) ? s : String(s).replace(' ', 'T') + 'Z');
  const ago = s => {
    const d = toDate(s); if (isNaN(d)) return s || '';
    const m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    const dd = Math.round(h / 24); if (dd < 7) return dd + (dd === 1 ? ' day ago' : ' days ago');
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };
  const when = s => { const d = toDate(s); return isNaN(d) ? (s || '') : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  const phoneLinks = (phone, text, email) => `<div class="acts">
    ${phone ? `<a class="call" href="tel:+91${esc(phone)}">${ic('phone')}${esc(phone)}</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(phone)}?text=${encodeURIComponent(text)}">${ic('wa')}WhatsApp</a>` : ''}
    ${email ? `<a class="mail" href="mailto:${esc(email)}">${ic('mail')}Email</a>` : ''}</div>`;

  // ============ shared state ============
  let OS = {}, LS = {}, STEPS = {}, orders = [], leads = [];
  const isFree = o => !(Number(o.amount) > 0);
  const live = o => o.status === 'paid' || (isFree(o) && o.status === 'created');
  const OT = {
    todo: ['To do', o => live(o) && o.progress !== 'completed' && o.progress !== 'waiting'],
    waiting: ['Waiting on customer', o => live(o) && o.progress === 'waiting'],
    unpaid: ['Not paid', o => !isFree(o) && ['created', 'pending', 'failed'].includes(o.status)],
    done: ['Completed', o => o.progress === 'completed' && o.status !== 'cancelled'],
    cancelled: ['Cancelled', o => o.status === 'cancelled'],
    all: ['All', () => true]
  };
  const STEP_CLS = { received: 'info', in_review: 'info', waiting: 'warn', processing: 'vio', ready: 'ok', completed: 'ok' };
  const payChip = o => o.status === 'cancelled' ? '<span class="st bad">Cancelled</span>'
    : isFree(o) ? '<span class="st mute">Free request</span>'
    : utrOf(o) ? '<span class="st vio">UPI paid? Check UTR</span>'
    : ({ paid: '<span class="st ok">Paid</span>', pending: '<span class="st warn">Payment started</span>', failed: '<span class="st bad">Payment failed</span>', created: '<span class="st warn">Not paid</span>' }[o.status] || `<span class="st">${esc(o.status)}</span>`);
  const stepChip = o => live(o) ? `<span class="st ${STEP_CLS[o.progress || 'received']}">${esc(STEPS[o.progress || 'received'] || 'Received')}</span>` : '';
  const fresh = o => live(o) && (!o.progress || o.progress === 'received');
  const utrOf = o => o.status !== 'paid' && /^UTR /.test(o.payment_ref || '') ? o.payment_ref.slice(4) : '';

  async function loadOrders() {
    const qs = new URLSearchParams({ limit: 500 }); if (oq) qs.set('q', oq);
    const r = await api('/api/admin/orders?' + qs);
    STEPS = r.steps || STEPS; OS = r.stats || {}; orders = r.orders || [];
  }
  async function loadLeads() {
    const qs = new URLSearchParams({ limit: 300 }); if (ltab) qs.set('status', ltab); if (lq) qs.set('q', lq); if (kind) qs.set('kind', kind);
    const [st, ls] = await Promise.all([api('/api/leads/stats'), api('/api/leads?' + qs)]);
    LS = st.stats || {}; leads = ls.leads || [];
  }

  async function refresh(quiet) {
    try {
      await Promise.all([loadOrders(), loadLeads()]);
      $('#dberr').hidden = true;
      badges(); render();
      $('#updated').textContent = 'Updated ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      if (e.message === '401') return;
      if (e.status === 503) {
        let db = ''; try { db = (await (await fetch('/api/health', { cache: 'no-store' })).json()).db || ''; } catch (_) { }
        const hint = /ACCESS_DENIED/.test(db) ? 'Wrong DB_USER or DB_PASSWORD, or the user is not added to the database in hPanel.'
          : /BAD_DB/.test(db) ? 'Wrong DB_NAME.'
          : /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EHOSTUNREACH/.test(db) ? 'Wrong DB_HOST. Use 127.0.0.1 and DB_PORT 3306.'
          : /connecting/.test(db) ? 'Still connecting. Refresh in a few seconds.' : 'Check the DB_* settings in Hostinger and redeploy.';
        $('#dberr').hidden = false; $('#dberr').textContent = `Database is not connected (${db || 'unknown'}). ${hint}`;
      } else if (!quiet) toast('Could not load: ' + e.message);
    }
  }

  let lastNew = null;
  function badges() {
    const todo = orders.filter(OT.todo[1]).length, nl = LS.enquiry_new || 0;
    $$('[data-count=orders]').forEach(b => { b.hidden = !todo; b.textContent = todo; });
    $$('[data-count=leads]').forEach(b => { b.hidden = !nl; b.textContent = nl; });
    document.title = (todo + nl ? `(${todo + nl}) ` : '') + 'Admin · BharatScheme';
    const sig = (OS.fresh || 0) + nl;
    if (lastNew !== null && sig > lastNew) toast('New order or enquiry');
    lastNew = sig;
  }

  function render() {
    if (view === 'overview') renderOverview();
    if (view === 'orders') renderOrders();
    if (view === 'leads') renderLeads();
    if (view === 'customers') loadCustomers();
  }

  function setView(v) {
    view = v;
    ['overview', 'orders', 'leads', 'customers'].forEach(k => { $('#v-' + k).hidden = k !== v; });
    $$('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    try { history.replaceState(null, '', '#' + v); } catch (_) { }
    scrollTo(0, 0); render();
  }
  document.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'); if (v) { setView(v.dataset.view); return; }
    if (e.target.closest('[data-refresh]')) { refresh(); toast('Refreshed'); }
  });

  // ============ OVERVIEW ============
  function renderOverview() {
    const h = new Date().getHours();
    $('#hello').textContent = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
    $('#today').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const todoN = orders.filter(OT.todo[1]).length, waitN = orders.filter(OT.waiting[1]).length, unpaidN = orders.filter(OT.unpaid[1]).length;
    const ser = OS.series || [], last14 = ser.slice(-14).map(s => s.revenue);
    const spark = vals => { const mx = Math.max(1, ...vals), w = 90, h = 34; const pts = vals.map((v, i) => `${(i / Math.max(1, vals.length - 1) * w).toFixed(1)},${(h - 3 - v / mx * (h - 6)).toFixed(1)}`); return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M${pts.join(' L')}"/></svg>`; };
    $('#money').innerHTML = [
      ['hero', 'Collected today', inr(OS.revenue_today), `${(ser[ser.length - 1] || {}).paid || 0} paid today`, spark(last14)],
      ['', 'Last 7 days', inr(OS.week), `${inr(OS.revenue_month)} this month`, ''],
      ['', 'All time', inr(OS.revenue), `${OS.paid || 0} paid orders`, ''],
      ['', 'Average order', OS.avg ? inr(OS.avg) : '–', `${OS.conversion || 0}% of orders get paid`, '']
    ].map(([c, l, v, s2, sp]) => `<div class="mcard ${c}"><small>${l}</small><b>${v}</b><span>${s2}</span>${sp}</div>`).join('');
    const k = [
      ['k-todo', 'orders', 'Orders to do', todoN, `${OS.fresh || 0} not started yet`, 'orders:todo'],
      ['k-wait', 'refresh', 'Waiting on customer', waitN, 'They owe us a document', 'orders:waiting'],
      ['k-unpaid', 'rupee', 'Not paid yet', unpaidN, 'Follow up on WhatsApp', 'orders:unpaid'],
      ['k-lead', 'leads', 'New enquiries', LS.enquiry_new || 0, `${LS.enquiry_today || 0} today`, 'leads:new']
    ];
    $('#kpis').innerHTML = k.map(([c, icn, l, v, s2, go]) => `<button type="button" class="kpi ${c}" data-go="${go}"><i>${ic(icn)}</i><div><small>${l}</small><b>${v}</b><span>${s2}</span></div></button>`).join('');

    // to do: fresh paid orders, then waiting, then new enquiries
    const rows = [
      ...orders.filter(utrOf).map(o => ({ t: 'w', ic: 'orders', title: `Check UPI payment · ${inr(o.amount)}`, sub: `${o.contact?.name || ''} · ${o.title} · UTR ${utrOf(o)}`, at: o.updated_at || o.created_at, id: o.id })),
      ...orders.filter(fresh).slice(0, 6).map(o => ({ t: 'o', ic: 'orders', title: `${o.title} · ${isFree(o) ? 'Free' : inr(o.amount)}`, sub: `${o.contact?.name || 'No name'} · start work`, at: o.paid_at || o.created_at, id: o.id })),
      ...orders.filter(OT.waiting[1]).slice(0, 3).map(o => ({ t: 'w', ic: 'orders', title: `${o.title} · waiting`, sub: `${o.contact?.name || ''} · check if they replied`, at: o.updated_at || o.created_at, id: o.id })),
      ...leads.filter(l => l.status === 'new' && !/\(order\)$/.test(l.service)).slice(0, 6).map(l => ({ t: 'l', ic: 'leads', title: `${l.name} wants ${l.service}`, sub: `${l.phone} · ${l.state || ''} · call back`, at: l.created_at, lead: l.id }))
    ];
    $('#todo').innerHTML = rows.length ? rows.map(r => `<button type="button" class="trow" ${r.id ? `data-oid="${esc(r.id)}"` : `data-lead="${r.lead}"`}><span class="tic ${r.t}">${ic(r.ic)}</span><span class="tx"><b>${esc(r.title)}</b><small>${esc(r.sub)}</small></span><span class="tm">${esc(ago(r.at))}</span>${ic('chev')}</button>`).join('')
      : '<div class="none"><b>All caught up 🎉</b>No new paid orders or enquiries waiting.</div>';

    drawChart(ser.slice(-range));
    const top = OS.bysvc || [], mx = Math.max(1, ...top.map(t => t.revenue));
    $('#topsvc').innerHTML = top.length ? top.map(t => `<div class="tsr"><span>${esc(t.title)}</span><b>${inr(t.revenue)}<small>${t.n} order${t.n > 1 ? 's' : ''}</small></b><i><em style="width:${Math.max(4, Math.round(t.revenue / mx * 100))}%"></em></i></div>`).join('') : '<p class="muted" style="margin:6px 0">No paid orders in the last 30 days yet.</p>';
  }
  let range = 14;
  $('#rng').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; range = Number(b.dataset.r); $$('#rng button').forEach(x => x.classList.toggle('on', x === b)); drawChart((OS.series || []).slice(-range)); });
  $('#v-overview').addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { const [v, t] = g.dataset.go.split(':'); if (v === 'orders') otab = t; else { ltab = t; kind = 'enquiry'; } setView(v); return; }
    const o = e.target.closest('[data-oid]'); if (o) { openOrder(o.dataset.oid); return; }
    const l = e.target.closest('[data-lead]'); if (l) { ltab = ''; kind = 'enquiry'; setView('leads'); setTimeout(() => { const el = document.querySelector(`.lead[data-id="${l.dataset.lead}"]`); if (el) { el.scrollIntoView({ block: 'center' }); el.animate([{ boxShadow: '0 0 0 3px #2f5bd8' }, { boxShadow: '0 0 0 0 transparent' }], 1400); } }, 50); }
  });

  function drawChart(series) {
    const W = 520, H = 170, L = 34, B = 22, T = 10, n = series.length || 14;
    const max = Math.max(...series.map(s => s.revenue), 0);
    const nice = max <= 0 ? 1000 : Math.pow(10, Math.floor(Math.log10(max))) * [1, 2, 2.5, 5, 10].find(m => m * Math.pow(10, Math.floor(Math.log10(max))) >= max);
    const y = v => T + (H - T - B) * (1 - v / nice), slot = (W - L) / n, bw = Math.min(22, slot * .62);
    const short = v => v >= 1e5 ? (v / 1e5).toFixed(v % 1e5 ? 1 : 0) + 'L' : v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(v);
    const grid = [0, .5, 1].map(f => `<line class="gl" x1="${L}" x2="${W}" y1="${y(nice * f)}" y2="${y(nice * f)}"/><text x="${L - 6}" y="${y(nice * f) + 4}" text-anchor="end">${f ? '₹' + short(nice * f) : '0'}</text>`).join('');
    const every = n > 20 ? 4 : n > 10 ? 2 : 1;
    const bars = series.map((s, i) => {
      const x = L + slot * i + (slot - bw) / 2, h = Math.max(0, y(0) - y(s.revenue)), d = new Date(s.d + 'T00:00:00');
      const lab = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const r = Math.min(4, h / 2, bw / 2);
      const path = h > 0 ? `M${x},${y(0)} V${y(0) - h + r} Q${x},${y(0) - h} ${x + r},${y(0) - h} H${x + bw - r} Q${x + bw},${y(0) - h} ${x + bw},${y(0) - h + r} V${y(0)} Z` : `M${x},${y(0) - 1} h${bw} v1 h-${bw} Z`;
      return `<g data-tip="${esc(`${lab}: ${inr(s.revenue)} · ${s.paid} paid, ${s.orders} new`)}"><rect class="hit" x="${L + slot * i}" y="${T}" width="${slot}" height="${H - T - B}"/><path class="bar${i === n - 1 ? ' today' : ''}" d="${path}"/>${(n - 1 - i) % every === 0 ? `<text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${i === n - 1 ? 'Today' : d.getDate()}</text>` : ''}</g>`;
    }).join('');
    const tot = series.reduce((a, s) => a + s.revenue, 0), cnt = series.reduce((a, s) => a + s.paid, 0);
    $('#chart').innerHTML = `<div class="csum"><div><small>${n}-day total</small><b>${inr(tot)}</b></div><div><small>Paid orders</small><b>${cnt}</b></div><div><small>Average order</small><b>${cnt ? inr(Math.round(tot / cnt)) : '–'}</b></div></div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Money collected per day, last ${n} days"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b9bff"/><stop offset="1" stop-color="#4f5de8"/></linearGradient></defs>${grid}${bars}</svg>`;
  }
  // hover tooltips for the chart
  document.addEventListener('mousemove', e => {
    const g = e.target.closest && e.target.closest('[data-tip]'), tip = $('#tip');
    if (!g) { tip.hidden = true; return; }
    tip.textContent = g.dataset.tip; tip.hidden = false;
    const x = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 12); tip.style.left = x + 'px'; tip.style.top = (e.clientY - 36) + 'px';
  });

  // ============ ORDERS ============
  let otab = 'todo', oq = '';
  function renderOrders() {
    $('#otabs').innerHTML = Object.entries(OT).map(([k, [lab, f]]) => `<button type="button" data-otab="${k}" class="${otab === k ? 'on' : ''}">${lab}<span class="c">${orders.filter(f).length}</span></button>`).join('');
    const l = orders.filter(OT[otab][1]);
    const empty = { todo: ['Nothing to do right now', 'Paid orders that need work show up here.'], waiting: ['No one to chase', 'Orders where you asked the customer for something show up here.'], unpaid: ['No unpaid orders', 'People who started checkout but did not pay show up here.'] }[otab] || ['No orders here', ''];
    $('#olist').innerHTML = l.length ? `<div class="lhead"><span>Order</span><span>Customer</span><span>Amount</span><span>Status</span><span></span></div>` + l.map(o => {
      const c = o.contact || {};
      const wa = c.phone ? `https://wa.me/91${esc(c.phone)}?text=${encodeURIComponent(`Hi ${c.name || ''}, this is BharatScheme about your ${o.title} (order ${o.id}).`)}` : '';
      return `<div class="orow${fresh(o) ? ' fresh' : ''}" data-oid="${esc(o.id)}" role="button" tabindex="0">
        <span class="t"><b>${esc(o.title)}${o.state ? ` · ${esc(o.state)}` : ''}</b><small>#${esc(o.id)} · ${esc(ago(o.created_at))}</small></span>
        <span class="c"><b>${esc(c.name || 'No name')}</b><small>${esc(c.phone || c.email || '')}</small></span>
        <span class="a">${isFree(o) ? 'Free' : inr(o.amount)}<small>${o.status === 'paid' ? 'paid' : ''}</small></span>
        <span class="s">${o.status === 'paid' || o.status === 'cancelled' ? '' : payChip(o)}${stepChip(o) || (o.status === 'cancelled' ? payChip(o) : '')}</span>
        <span class="qa">${c.phone ? `<a href="tel:+91${esc(c.phone)}" title="Call" data-stop>${ic('phone')}</a><a class="wa" href="${wa}" target="_blank" rel="noopener" title="WhatsApp" data-stop>${ic('wa')}</a>` : ''}<button type="button" title="Open">${ic('chev')}</button></span></div>`;
    }).join('') : `<div class="none"><b>${empty[0]}</b>${empty[1]}</div>`;
  }
  $('#otabs').addEventListener('click', e => { const b = e.target.closest('[data-otab]'); if (b) { otab = b.dataset.otab; renderOrders(); } });
  $('#olist').addEventListener('click', e => { if (e.target.closest('[data-stop]')) return; const r = e.target.closest('[data-oid]'); if (r) openOrder(r.dataset.oid); });
  $('#olist').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.orow')) openOrder(e.target.dataset.oid); });
  let oqt; $('#oq').addEventListener('input', e => { clearTimeout(oqt); oqt = setTimeout(async () => { oq = e.target.value.trim(); try { await loadOrders(); renderOrders(); } catch (_) { } }, 300); });

  // ---- order panel ----
  let cur = null;
  const DK = [['kind', 'Type'], ['city', 'City'], ['state', 'State'], ['address', 'Property', 1], ['rent', 'Rent ₹'], ['deposit', 'Deposit ₹'], ['start', 'Start'], ['months', 'Months'], ['due', 'Rent due day'], ['notice', 'Notice (months)'], ['lockin', 'Lock-in (months)'], ['escalation', 'Yearly increase %'], ['furnished', 'Furnishing'], ['custom', 'Extra clauses', 1]];
  const QUICK = ['Please send the documents on WhatsApp.', 'We have started work on your application.', 'Application submitted. We will share the receipt soon.', 'Your document is ready.'];

  async function openOrder(id) {
    $('#scrim').hidden = false; const d = $('#drawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    $('#did').textContent = '#' + id; $('#dtitle').textContent = 'Loading…'; $('#dbody').innerHTML = '<div class="skel"></div><div class="skel"></div>';
    try { cur = (await api('/api/admin/orders/' + encodeURIComponent(id))).order; drawOrder(); }
    catch (e) { if (e.message !== '401') $('#dbody').innerHTML = `<p class="err">Could not load this order: ${esc(e.message)}</p>`; }
  }
  function closeOrder() { $('#scrim').hidden = true; const d = $('#drawer'); d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); cur = null; }
  $('#dclose').addEventListener('click', closeOrder); $('#scrim').addEventListener('click', closeOrder);
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur) closeOrder(); });

  function drawOrder() {
    const o = cur, c = o.contact || {}, d = o.draft || {}, h = d.hsrp, unpaid = OT.unpaid[1](o);
    $('#dtitle').textContent = o.title + (o.state ? ' · ' + o.state : '');
    const log = (o.progress_log || []).slice().reverse();
    const ppl = (l, t) => (l || []).map((p, i) => `<div class="w"><small>${t} ${i + 1}</small><span>${esc(p.name)}${p.idType ? ' · ' + esc(p.idType) + (p.idNo ? ' ' + esc(p.idType === 'Aadhaar' ? 'XXXX XXXX ' + p.idNo : p.idNo) : '') : ''}</span><br><span style="font-weight:400">${esc(p.address || '')}</span></div>`).join('');
    const stepNow = o.progress || 'received', keys = Object.keys(STEPS), nxt = keys[keys.indexOf(stepNow) + 1];
    $('#dbody').innerHTML = `
      <div class="chips">${payChip(o)}${stepChip(o)}<span class="st mute">Placed ${esc(when(o.created_at))}</span></div>
      ${o.service === 'rent-agreement' && o.draft ? `<a class="agopen" href="agreement.html?id=${encodeURIComponent(o.id)}" data-agopen><span class="agpg"><i></i><i></i><i></i></span><span><b>View the full rent agreement</b><small>Same format the customer made · print or save as PDF</small></span>${ic('chev')}</a>` : ''}
      <div class="dsec"><h3>Customer</h3>
        <div class="dl"><div><small>Name</small><span>${esc(c.name || '—')}</span></div><div><small>Mobile</small><span>${c.phone ? '+91 ' + esc(c.phone) : '—'}</span></div>
        ${c.email ? `<div class="w"><small>Email</small><span>${esc(c.email)}</span></div>` : ''}${o.delivery_address ? `<div class="w"><small>Delivery / fitment address</small><span>${esc(o.delivery_address)}</span></div>` : ''}</div>
        ${phoneLinks(c.phone, `Hi ${c.name || ''}, this is BharatScheme about your ${o.title} (order ${o.id}).`, c.email)}
      </div>
      ${live(o) && nxt ? `<div class="nextbox"><div><small>Next step for this order</small><b>${esc(STEPS[nxt])}</b></div><button type="button" class="btn indigo" id="dnext" data-next="${nxt}">${ic('next')}Move to next</button></div>` : ''}
      ${o.status === 'cancelled' ? '' : `<div class="dsec"><h3>Update the customer</h3>
        <div class="steps" id="dsteps">${Object.entries(STEPS).map(([k, v]) => `<button type="button" data-step="${k}" class="${k === stepNow ? 'on' : ''}">${esc(v)}</button>`).join('')}</div>
        ${unpaid ? '<p class="muted" style="font-size:12.5px;margin:8px 0 0">Not paid yet. The customer sees steps only after payment.</p>' : ''}
        <label class="fld"><span>Message to the customer (optional)</span><textarea id="dmsg" maxlength="500" placeholder="e.g. Please send the tenant's Aadhaar on WhatsApp"></textarea></label>
        <div class="quick">${QUICK.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <label class="chk" style="margin:12px 0 0!important"><input type="checkbox" id="dnotify"${c.email ? ' checked' : ' disabled'}> Email the customer${c.email ? '' : ' (no email on this order)'}</label>
        <div class="drow"><button type="button" class="btn pri" id="dsave">Save update</button></div>
      </div>`}
      ${h ? `<div class="dsec"><h3>Vehicle</h3><div class="dl">${[['Number', h.regNo], ['Service', { new: 'New HSRP plates', sticker: 'Colour sticker only', replacement: 'Replacement plate' }[h.need] || h.need], ['Fuel', h.fuel], ['Fitment', h.homeFit ? 'At home' : 'Fitment centre'], ['Chassis (last 5)', h.chassis5], ['Engine (last 5)', h.engine5]].map(([k, v]) => `<div><small>${k}</small><span>${esc(v || '—')}</span></div>`).join('')}</div></div>` : ''}
      ${o.service === 'rent-agreement' && o.draft ? `<div class="dsec"><h3>Agreement details</h3><div class="dl">${DK.filter(([k]) => d[k]).map(([k, lab, w]) => `<div${w ? ' class="w"' : ''}><small>${lab}</small><span>${esc(d[k])}</span></div>`).join('')}${ppl(d.landlords, 'Landlord')}${ppl(d.tenants, 'Tenant')}</div></div>` : ''}
      ${d.note ? `<div class="dsec"><h3>Customer's note</h3><p style="margin:0">${esc(d.note)}</p></div>` : ''}
      <div class="dsec"><h3>Payment</h3><div class="items">${(o.items || []).map(i => `<div><span>${esc(i.label)}</span><span>${inr(i.amount)}</span></div>`).join('')}<div class="tot"><span>Total</span><span>${isFree(o) ? 'Free' : inr(o.amount)}</span></div></div>
        ${o.payment_ref ? `<p class="muted" style="font-size:12.5px;margin:8px 0 0">Payment ref: ${esc(o.payment_ref)}${o.paid_at ? ' · ' + esc(when(o.paid_at)) : ''}</p>` : ''}
        ${utrOf(o) ? `<div class="utrbox"><b>Customer says they paid by UPI</b>UTR <code>${esc(utrOf(o))}</code> for ${inr(o.amount)}. Find this number in your bank or UPI app first. Mark paid only if the money has arrived.</div>` : ''}
        ${unpaid ? `<div class="drow"><button type="button" class="btn ok" id="dpaid">Mark as paid (cash / UPI)</button><button type="button" class="btn danger" id="dcancel">Cancel order</button></div>` : ''}
      </div>
      ${log.length ? `<div class="dsec"><h3>History</h3><ul class="hist">${log.map(x => `<li><b>${esc(STEPS[x.step] || x.step)}</b><span>${esc(when(x.at))}${x.by === 'team' ? '' : ' · auto'}</span>${x.note ? `<p>${esc(x.note)}</p>` : ''}</li>`).join('')}</ul></div>` : ''}`;
  }

  $('#dbody').addEventListener('click', async e => {
    if (!cur) return;
    const s = e.target.closest('[data-step]'); if (s) { $$('#dsteps button').forEach(b => b.classList.toggle('on', b === s)); return; }
    const q = e.target.closest('[data-q]'); if (q) { const m = $('#dmsg'); m.value = q.dataset.q; m.focus(); return; }
    // open in a new tab with window.open, so the tab gets this tab's login (sessionStorage is copied to it)
    const ag = e.target.closest('[data-agopen]'); if (ag) { e.preventDefault(); if (!window.open(ag.getAttribute('href'), '_blank')) location.href = ag.getAttribute('href'); return; }
    const id = cur.id;
    const nb = e.target.closest('#dnext');
    if (nb) {
      nb.disabled = true;
      const msg = { in_review: 'We are checking your details and documents.', waiting: 'We need a document from you. We will message you on WhatsApp.', processing: 'We have started work on your application.', ready: 'Your document is ready.', completed: 'Your order is complete. Thank you for choosing BharatScheme.' }[nb.dataset.next] || '';
      await patchOrder(id, { progress: nb.dataset.next, note: msg, notify: !!(cur.contact && cur.contact.email) }, 'Moved to ' + STEPS[nb.dataset.next]);
      return;
    }
    if (e.target.closest('#dsave')) {
      const b = $('#dsave'); b.disabled = true;
      await patchOrder(id, { progress: $('#dsteps .on')?.dataset.step || 'received', note: $('#dmsg').value.trim(), notify: $('#dnotify').checked }, 'Update saved');
      b.disabled = false;
    }
    if (e.target.closest('#dpaid')) { const ref = prompt('Mark this order as paid. Payment reference (UPI ref / cash / note):', /^UTR /.test(cur.payment_ref || '') ? cur.payment_ref : 'UPI '); if (ref === null) return; patchOrder(id, { status: 'paid', ref: ref.trim() || 'manual' }, 'Marked as paid'); }
    if (e.target.closest('#dcancel')) { if (!confirm('Cancel this order? The customer will see it as cancelled.')) return; patchOrder(id, { status: 'cancelled' }, 'Order cancelled'); }
  });
  async function patchOrder(id, body, okMsg) {
    try {
      const r = await api('/api/admin/orders/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(body) });
      toast(okMsg + (r.mailed ? ' · email sent' : ''));
      if (cur && cur.id === id) { cur = r.order; drawOrder(); }
      refresh(true);
    } catch (e) { if (e.message !== '401') toast('Could not save: ' + e.message); }
  }

  // ============ CUSTOMERS ============
  let cq = '', customersList = [];
  async function loadCustomers() {
    if (!customersList.length) $('#clist').innerHTML = '<div class="skel"></div><div class="skel"></div>';
    try { customersList = (await api('/api/admin/customers?' + new URLSearchParams({ q: cq }))).customers || []; renderCustomers(); }
    catch (e) { if (e.message !== '401') $('#clist').innerHTML = `<div class="none"><b>Could not load customers</b>${esc(e.message)}</div>`; }
  }
  function renderCustomers() {
    const l = customersList, spent = l.reduce((a, x) => a + x.spent, 0), rep2 = l.filter(x => x.orders > 1).length;
    $('#cstats').innerHTML = [['Customers', l.length], ['Paid in total', inr(spent)], ['Came back', rep2]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    $('#clist').innerHTML = l.length ? l.map(x => `<div class="crow">
      <span class="av">${esc(initials(x.name))}</span>
      <span><b>${esc(x.name || 'No name')}</b><small>${esc(x.phone ? '+91 ' + x.phone : x.email || '')}${x.state ? ' · ' + esc(x.state) : ''}</small></span>
      <span class="svcs"><small>${esc(x.services.slice(0, 3).join(', '))}${x.services.length > 3 ? ' +' + (x.services.length - 3) : ''}</small></span>
      <span class="n"><b>${x.orders}</b><small>${x.paid} paid</small></span>
      <span class="n spent"><b>${inr(x.spent)}</b><small class="last">${esc(ago(x.last))}</small></span>
      <span class="qa">${x.phone ? `<a href="tel:+91${esc(x.phone)}" title="Call">${ic('phone')}</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(x.phone)}?text=${encodeURIComponent(`Hi ${x.name || ''}, this is BharatScheme.`)}" title="WhatsApp">${ic('wa')}</a>` : ''}${x.email ? `<a href="mailto:${esc(x.email)}" title="Email">${ic('mail')}</a>` : ''}</span>
    </div>`).join('') : `<div class="none"><b>No customers yet</b>${cq ? 'Try another search.' : 'People who place an order show up here.'}</div>`;
  }
  let cqt; $('#cq').addEventListener('input', e => { clearTimeout(cqt); cqt = setTimeout(() => { cq = e.target.value.trim(); loadCustomers(); }, 300); });

  // ============ LEADS ============
  const STATUS = { new: 'New', contacted: 'Contacted', in_progress: 'In progress', done: 'Done', closed: 'Closed' };
  let ltab = '', lq = '', kind = 'enquiry';
  const KINDS = [['enquiry', 'Callback requests'], ['order', 'Auto-saved from orders'], ['', 'Everything']];
  const waText = l => `Hi ${l.name}, this is BharatScheme. You asked for help with ${l.service.replace(/ \(order\)$/, '')}. I'm here to help you with the documents and the steps.`;
  // "amount: Rs 299; note: x" -> chips
  const kv = s => String(s || '').split(/;\s*/).filter(Boolean).map(p => { const i = p.indexOf(':'); return i > 0 ? `<span><em>${esc(p.slice(0, i))}:</em> ${esc(p.slice(i + 1).trim())}</span>` : `<span>${esc(p)}</span>`; }).join('');

  function renderLeads() {
    const cnt = { '': LS.total, new: kind === 'enquiry' ? LS.enquiry_new : LS.new_count };
    $('#tabs').innerHTML = [['', 'All'], ...Object.entries(STATUS)].map(([k, l]) => `<button type="button" data-tab="${k}" class="${ltab === k ? 'on' : ''}">${l}${k === 'new' && cnt.new ? `<span class="c">${cnt.new}</span>` : ''}</button>`).join('');
    $('#kinds').innerHTML = KINDS.map(([k, l]) => `<button type="button" data-kind="${k}" class="${kind === k ? 'on' : ''}">${l}</button>`).join('');
    $('#list').innerHTML = leads.length ? leads.map(l => {
      const ord = /\(order\)$/.test(l.service);
      return `<article class="lead${l.status === 'new' ? ' is-new' : ''}" data-id="${l.id}">
        <div>
          <h3>${esc(l.name)}${l.lang === 'hi' ? '<span class="tag hi">Hindi</span>' : ''}${ord ? '<span class="tag ord">From order</span>' : ''}</h3>
          <div class="meta">${esc(l.state || '')}${l.state ? ' · ' : ''}${esc(ago(l.created_at))} · #${l.id}</div>
          ${phoneLinks(l.phone, waText(l))}
        </div>
        <div>
          <div class="svc">${esc(l.service.replace(/ \(order\)$/, ''))}</div>
          ${l.details ? `<div class="kv">${kv(l.details)}</div>` : ''}
          ${l.page ? `<div class="pg">From ${esc(l.page)}</div>` : ''}
        </div>
        <div class="side2">
          <select data-act="status" class="s-${esc(l.status)}" aria-label="Status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${v}</option>`).join('')}</select>
          <textarea data-act="notes" placeholder="Notes (saved when you click away)" aria-label="Notes">${esc(l.notes || '')}</textarea>
        </div>
      </article>`;
    }).join('') : `<div class="card none"><b>No enquiries here</b>${lq ? 'Try another search.' : 'When someone asks for a callback on the website, it shows up here.'}</div>`;
  }
  async function reloadLeads() { try { await loadLeads(); badges(); renderLeads(); } catch (e) { if (e.message !== '401') toast('Could not load enquiries'); } }
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { ltab = b.dataset.tab; reloadLeads(); } });
  $('#kinds').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (b) { kind = b.dataset.kind; reloadLeads(); } });
  let qt; $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { lq = e.target.value.trim(); reloadLeads(); }, 300); });
  $('#list').addEventListener('change', e => {
    const el = e.target, id = el.closest('[data-id]')?.dataset.id; if (!id || el.dataset.act !== 'status') return;
    el.className = 's-' + el.value; updateLead(id, { status: el.value }, true);
  });
  $('#list').addEventListener('focusout', e => {
    const el = e.target; if (el.dataset.act !== 'notes') return;
    const id = el.closest('[data-id]').dataset.id, l = leads.find(x => x.id == id);
    if (l && (l.notes || '') !== el.value) updateLead(id, { notes: el.value });
  });
  async function updateLead(id, patch, reload) {
    try { await api('/api/leads/' + id, { method: 'PATCH', body: JSON.stringify(patch) }); toast('Saved'); const l = leads.find(x => x.id == id); if (l) Object.assign(l, patch); if (reload) { const s = await api('/api/leads/stats'); LS = s.stats; badges(); } }
    catch (e) { if (e.message !== '401') toast('Could not save'); }
  }
  $('#export').addEventListener('click', async () => {
    try {
      const qs = new URLSearchParams(); if (ltab) qs.set('status', ltab); if (lq) qs.set('q', lq); if (kind) qs.set('kind', kind);
      const blob = await api('/api/leads/export.csv?' + qs);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bharatscheme-enquiries-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { if (e.message !== '401') toast('Export failed'); }
  });

  // ============ login, SMS test ============
  function show(which) { $('#login').hidden = which !== 'login'; $('#app').hidden = which !== 'app'; }
  function logout(msg) {
    token = ''; sessionStorage.removeItem('bs_tok'); localStorage.removeItem('bs_tok'); clearInterval(timer); closeOrder();
    show('login'); $('#lerr').textContent = msg || ''; $('#tok').value = ''; $('#tok').focus();
  }
  // what is switched on (from /api/health), so you can see your keys worked after a redeploy
  async function setupStatus() {
    try {
      const h = await (await fetch('/api/health', { cache: 'no-store' })).json();
      const pay = String(h.payments || 'not set up'), live = /production/.test(pay);
      const rows = [
        ['Payments', /not set/.test(pay) ? (h.upi === 'set' ? 'UPI only (no gateway)' : 'Off') : pay.replace('payu', 'PayU').replace('cashfree', 'Cashfree').replace('razorpay', 'Razorpay').replace('production', 'live').replace(/sandbox|test/, 'test mode'), /not set/.test(pay) ? (h.upi === 'set' ? 'warn' : 'bad') : live ? 'ok' : 'warn'],
        ['SMS OTP', h.login && h.login.otp !== 'not set up' ? h.login.otp : 'Off', h.login && h.login.otp !== 'not set up' ? 'ok' : 'bad'],
        ['Emails', h.login && h.login.email === 'smtp' ? 'On' : 'Off', h.login && h.login.email === 'smtp' ? 'ok' : 'warn'],
        ['Order emails to you', h.team_email === 'set' ? 'On' : 'Off (set ADMIN_EMAIL)', h.team_email === 'set' ? 'ok' : 'warn']
      ];
      $('#setup').innerHTML = rows.map(([k, v, c]) => `<div><span>${k}</span><b class="${c}">${esc(v)}</b></div>`).join('');
    } catch (_) { }
  }
  function start() {
    setupStatus();
    show('app');
    const h = location.hash.slice(1); if (['overview', 'orders', 'leads', 'customers'].includes(h)) view = h;
    setView(view); refresh();
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden && !cur) refresh(true); }, 60000);
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); token = $('#tok').value.trim(); if (!token) return;
    try { await api('/api/leads/stats'); } catch (err) { if (err.message === '401') return; if (err.status !== 503) { $('#lerr').textContent = 'Could not reach the server.'; return; } }
    ($('#remember').checked ? localStorage : sessionStorage).setItem('bs_tok', token);
    start();
  });
  $('#logout').addEventListener('click', () => logout()); $('#mout').addEventListener('click', () => logout());
  async function smsTest() {
    const ph = prompt('Send a test OTP SMS to which mobile number?'); if (!ph) return;
    try {
      const r = await api('/api/admin/sms-test', { method: 'POST', body: JSON.stringify({ phone: ph }) });
      alert((r.ok ? '✅ ' + r.result : '❌ ' + (r.error || 'Failed')) + '\n\nProvider: ' + r.provider + (r.balance ? '\nBalance: ' + JSON.stringify(r.balance) : '') + (r.provider_reply ? '\nProvider reply: ' + JSON.stringify(r.provider_reply) : ''));
    } catch (e) { if (e.message !== '401') alert('Could not run the test: ' + e.message); }
  }
  $('#smstest').addEventListener('click', smsTest); $('#msms').addEventListener('click', smsTest);
  token ? start() : show('login');
})();
