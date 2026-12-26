(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = n => `<svg><use href="#i-${n}"/></svg>`;
  const inr = n => (Number(n) < 0 ? '−₹' : '₹') + Math.abs(Number(n || 0)).toLocaleString('en-IN');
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
    refunded: ['Refunded', o => o.status === 'refunded'],
    all: ['All', () => true]
  };
  const STEP_CLS = { received: 'info', in_review: 'info', waiting: 'warn', processing: 'vio', ready: 'ok', completed: 'ok' };
  const payChip = o => o.status === 'cancelled' ? '<span class="st bad">Cancelled</span>'
    : o.status === 'refunded' ? '<span class="st mute">Refunded</span>'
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

  let LG = { logins: [], today: 0, new_today: 0 }, lgReady = false;
  async function loadLogins() {
    try { LG = await api('/api/admin/logins?limit=60'); lgReady = true; }
    catch (e) { if (e.message === '401') throw e; }
  }
  let RM = null;
  async function loadReminders() {
    try { RM = await api('/api/admin/reminders'); }
    catch (e) { if (e.message === '401') throw e; RM = null; }
  }
  async function refresh(quiet) {
    try {
      await Promise.all([loadOrders(), loadLeads(), loadLogins(), loadReminders()]);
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

  // ---- alerts: a sound and a browser notification for new paid orders, UPI payments and enquiries ----
  let alertsOn = localStorage.getItem('bs_alerts') === '1', seen = null;
  const paintAlerts = () => $$('[data-alerts]').forEach(b => { b.classList.toggle('alon', alertsOn); const t = b.querySelector('span'); if (t) t.textContent = 'Alerts: ' + (alertsOn ? 'on' : 'off'); });
  const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .18].forEach((d, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(.0001, a.currentTime + d); g.gain.exponentialRampToValueAtTime(.25, a.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d + .16); o.connect(g).connect(a.destination); o.start(a.currentTime + d); o.stop(a.currentTime + d + .18); }); } catch (_) { } };
  function checkNew() {
    const now = new Map();
    orders.filter(o => fresh(o) || utrOf(o)).forEach(o => now.set('o' + o.id + (utrOf(o) ? 'u' : ''), utrOf(o) ? `UPI payment to check · ${inr(o.amount)} · ${o.contact?.name || ''}` : `New paid order · ${o.title} · ${isFree(o) ? 'Free' : inr(o.amount)}`));
    leads.filter(l => l.status === 'new' && !/\(order\)$/.test(l.service)).forEach(l => now.set('l' + l.id, `New enquiry · ${l.name} · ${l.service}`));
    if (lgReady) (LG.stuck || []).forEach(x => now.set('s' + x.id, `Order not paid for 15 min · ${x.title} · ${x.name || ('+91 ' + x.phone)} · call now`));
    if (lgReady) (LG.logins || []).filter(x => x.today).forEach(x => now.set('g' + x.user_id + '@' + x.last_login, `${x.first_time ? 'New sign-up' : 'Login'} · ${who(x)} · ${x.method}`));
    if (seen && alertsOn) {
      const fresh2 = [...now.keys()].filter(k => !seen.has(k));
      if (fresh2.length) {
        beep();
        const title = fresh2.length > 1 ? `${fresh2.length} new things on BharatScheme` : now.get(fresh2[0]);
        try { if ('Notification' in window && Notification.permission === 'granted') { const n = new Notification(title, { body: fresh2.length > 1 ? fresh2.slice(0, 3).map(k => now.get(k)).join('\n') : 'Open the admin to start.', tag: 'bs-admin', icon: document.querySelector('link[rel=icon]').href }); n.onclick = () => { focus(); n.close(); }; } } catch (_) { }
        toast(title);
      }
    }
    seen = new Set(now.keys());
  }
  $$('[data-alerts]').forEach(b => b.addEventListener('click', async () => {
    alertsOn = !alertsOn; localStorage.setItem('bs_alerts', alertsOn ? '1' : '0');
    if (alertsOn && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (_) { } }
    if (alertsOn) beep();
    paintAlerts(); toast(alertsOn ? 'Alerts on: keep this tab open' : 'Alerts off');
    clearInterval(timer); timer = setInterval(() => { if ((alertsOn || !document.hidden) && !cur) refresh(true); }, 10000);
  }));
  paintAlerts();

  // where someone came from: Google Ads, Google search, social, another site, direct
  const srcChip = (f, full) => !f ? '' : `<em class="srct sk-${esc(f.kind)}" title="${esc([f.label, f.page && 'landed on ' + f.page, f.campaign && 'campaign ' + f.campaign, f.term && 'keyword ' + f.term].filter(Boolean).join(' · '))}">${esc(f.label)}${full && f.page ? ' · ' + esc(f.page) : ''}</em>`;
  const who = x => x.name || (x.phone ? '+91 ' + x.phone : x.email) || 'Someone';
  let lgTop = null;
  function loginToast() {
    if (!lgReady) return;
    const l = LG.logins || [], top = l[0] ? l[0].last_login : '';
    if (lgTop !== null && top > lgTop && !alertsOn) {
      const fresh3 = l.filter(x => x.last_login > lgTop);
      toast(fresh3.length > 1 ? `${fresh3.length} new logins` : `${fresh3[0].first_time ? 'New sign-up' : 'Login'}: ${who(fresh3[0])} · ${fresh3[0].method}`);
    }
    lgTop = top;
  }
  let lastNew = null;
  function badges() {
    checkNew(); loginToast();
    const todo = orders.filter(OT.todo[1]).length, nl = LS.enquiry_new || 0;
    $$('[data-count=orders]').forEach(b => { b.hidden = !todo; b.textContent = todo; });
    $$('[data-count=leads]').forEach(b => { b.hidden = !nl; b.textContent = nl; });
    document.title = (todo + nl ? `(${todo + nl}) ` : '') + 'Admin · BharatScheme';
    const sig = (OS.fresh || 0) + nl;
    if (lastNew !== null && sig > lastNew && !alertsOn) toast('New order or enquiry');
    lastNew = sig;
  }

  function render() {
    if (view === 'overview') renderOverview();
    if (view === 'orders') renderOrders();
    if (view === 'leads') renderLeads();
    if (view === 'customers') loadCustomers();
    if (view === 'settings') loadSettings();
  }

  function setView(v) {
    view = v;
    ['overview', 'orders', 'leads', 'customers', 'settings'].forEach(k => { $('#v-' + k).hidden = k !== v; });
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

    // today at a glance
    const D = LG.day;
    $('#dayline').innerHTML = !D ? '' : [
      ['Logins today', D.logins, `${D.signups} new sign-up${D.signups === 1 ? '' : 's'}`],
      ['From Google Ads', D.from_ads, `of ${D.logins} logins · ${D.orders_from_ads} order${D.orders_from_ads === 1 ? '' : 's'}`],
      ['Orders made', D.orders, `${D.unpaid} not paid yet`],
      ['Paid today', D.paid, D.revenue ? inr(D.revenue) : '₹0']
    ].map(([l, v, sub]) => `<div class="dcell"><small>${l}</small><b>${v}</b><span>${esc(sub)}</span></div>`).join('');

    // to do: unpaid 15+ minutes (call them), payments to check, fresh paid orders, waiting, new enquiries
    const handled = JSON.parse(localStorage.getItem('bs_stuck_done') || '[]');
    const stuck = (LG.stuck || []).filter(x => !handled.includes(x.id));
    const rows = [
      ...stuck.slice(0, 5).map(x => ({ t: 'u', ic: 'rupee', title: `Not paid · ${x.title} · ${inr(x.amount)}`, sub: `${x.name || 'No name'}${x.phone ? ' · +91 ' + x.phone : ''}${x.src ? ' · ' + x.src.label : ''} · call or WhatsApp now`, at: x.created_at, id: x.id, stuck: x })),
      ...orders.filter(utrOf).map(o => ({ t: 'w', ic: 'orders', title: `Check UPI payment · ${inr(o.amount)}`, sub: `${o.contact?.name || ''} · ${o.title} · UTR ${utrOf(o)}`, at: o.updated_at || o.created_at, id: o.id })),
      ...orders.filter(fresh).slice(0, 6).map(o => ({ t: 'o', ic: 'orders', title: `${o.title} · ${isFree(o) ? 'Free' : inr(o.amount)}`, sub: `${o.contact?.name || 'No name'} · start work`, at: o.paid_at || o.created_at, id: o.id })),
      ...orders.filter(OT.waiting[1]).slice(0, 3).map(o => ({ t: 'w', ic: 'orders', title: `${o.title} · waiting`, sub: `${o.contact?.name || ''} · check if they replied`, at: o.updated_at || o.created_at, id: o.id })),
      ...leads.filter(l => l.status === 'new' && !/\(order\)$/.test(l.service)).slice(0, 6).map(l => ({ t: 'l', ic: 'leads', title: `${l.name} wants ${l.service}`, sub: `${l.phone} · ${l.state || ''} · call back`, at: l.created_at, lead: l.id }))
    ];
    const stuckActs = x => `<span class="sact">${x.phone ? `<a href="tel:+91${esc(x.phone)}" title="Call" data-stop>${ic('phone')}</a><a class="wa" target="_blank" rel="noopener" data-stop href="https://wa.me/91${esc(x.phone)}?text=${encodeURIComponent(`Hi${x.name ? ' ' + x.name.split(' ')[0] : ''}, this is BharatScheme. Your ${x.title} order (${x.id}) is saved but not paid yet. Need any help? You can pay here: https://bharatscheme.com/my-order?id=${x.id}`)}" title="WhatsApp">${ic('wa')}</a>` : ''}<span class="sdone" role="button" tabindex="0" data-stuckdone="${esc(x.id)}" title="Hide: I have followed up">Done</span></span>`;
    $('#todo').innerHTML = rows.length ? rows.map(r => `<div class="trow${r.stuck ? ' stuck' : ''}" role="button" tabindex="0" ${r.id ? `data-oid="${esc(r.id)}"` : `data-lead="${r.lead}"`}><span class="tic ${r.t}">${ic(r.ic)}</span><span class="tx"><b>${esc(r.title)}</b><small>${esc(r.sub)}</small></span>${r.stuck ? stuckActs(r.stuck) : ''}<span class="tm">${esc(ago(r.at))}</span>${ic('chev')}</div>`).join('')
      : '<div class="none"><b>All caught up 🎉</b>No new paid orders or enquiries waiting.</div>';

    renderLogins(); renderReminders();
    drawChart(ser.slice(-range));
    const top = OS.bysvc || [], mx = Math.max(1, ...top.map(t => t.revenue));
    $('#topsvc').innerHTML = top.length ? top.map(t => `<div class="tsr"><span>${esc(t.title)}</span><b>${inr(t.revenue)}<small>${t.n} order${t.n > 1 ? 's' : ''}</small></b><i><em style="width:${Math.max(4, Math.round(t.revenue / mx * 100))}%"></em></i></div>`).join('') : '<p class="muted" style="margin:6px 0">No paid orders in the last 30 days yet.</p>';
  }
  function renderLogins() {
    const box = $('#logins'); if (!box) return;
    if (!lgReady) { box.innerHTML = '<div class="none"><b>Login list not available yet</b>It starts working after the latest backend update is deployed.</div>'; return; }
    const l = (LG.logins || []).slice(0, 12);
    $('#lgsub').textContent = `${LG.today || 0} today · ${LG.new_today || 0} new sign-ups · updates every 10 seconds`;
    const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const ord = x => !x.latest ? '<i class="nochip">No order yet</i>'
      : `${esc(x.latest.title)} · ${x.latest.amount ? inr(x.latest.amount) : 'Free'} · <em class="st ${x.latest.status === 'paid' ? 'ok' : x.latest.status === 'cancelled' ? 'bad' : 'warn'}">${x.latest.status === 'paid' ? 'paid' : x.latest.status === 'cancelled' ? 'cancelled' : 'not paid'}</em>${x.orders > 1 ? ` <small>+${x.orders - 1} more</small>` : ''}`;
    box.innerHTML = l.length ? l.map(x => `<div class="lgrow${x.today && (Date.now() - toDate(x.last_login)) < 15 * 60e3 ? ' hot' : ''}">
      <span class="av">${esc(x.name ? initials(x.name) : x.phone ? x.phone.slice(-2) : (x.email || '?')[0].toUpperCase())}</span>
      <span class="lgwho"><b>${esc(x.name || (x.phone ? '+91 ' + x.phone : x.email) || 'No details')}</b><small>${esc([x.name && x.phone ? '+91 ' + x.phone : '', x.email && (x.name || x.phone) ? x.email : ''].filter(Boolean).join(' · '))}</small></span>
      <span class="lgtag">${srcChip(x.src)}<em class="mtag">${esc(x.method)}</em><em class="ntag ${x.first_time ? 'new' : ''}">${x.first_time ? 'New sign-up' : 'Returning'}</em></span>
      <span class="lgord">${x.latest ? `<button type="button" class="lnk" data-oid="${esc(x.latest.id)}">${ord(x)}</button>` : ord(x)}</span>
      <span class="lgtm" title="${esc(toDate(x.last_login).toLocaleString('en-IN'))}">${esc(ago(x.last_login))}</span>
      <span class="qa">${x.phone ? `<a href="tel:+91${esc(x.phone)}" title="Call">${ic('phone')}</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(x.phone)}?text=${encodeURIComponent(`Hi ${x.name || ''}, this is BharatScheme. We saw you on our website. How can we help?`)}" title="WhatsApp">${ic('wa')}</a>` : ''}${x.email ? `<a href="mailto:${esc(x.email)}" title="Email">${ic('mail')}</a>` : ''}</span>
    </div>`).join('') + (LG.logins.length > 12 ? '<button type="button" class="lgall" data-view="customers">See everyone in Customers →</button>' : '')
      : '<div class="none"><b>No logins yet</b>People who log in on the website show up here within a few seconds.</div>';
  }
  // People who logged in but did not book: one WhatsApp reminder each (automatic once WhatsApp API is set up)
  function renderReminders() {
    const box = $('#reminders'); if (!box) return;
    if (!RM) { $('#remauto').innerHTML = ''; box.innerHTML = '<div class="none"><b>Reminders not available yet</b>They start working after the latest backend update is deployed.</div>'; return; }
    const due = RM.due || [], rec = RM.recent || [];
    $('#remsub').textContent = `${due.length} to message · logged in ${RM.delay_min} min+ ago, no order`;
    $('#remauto').innerHTML = RM.auto
      ? '<span class="st ok">Automatic: on</span> People who ticked the WhatsApp box get the message by itself. Others: message them by hand below.'
      : '<span class="st warn">Automatic: off</span> WhatsApp API is not connected yet, so tap WhatsApp to send each one yourself. It sends by itself once WHATSAPP_TOKEN, WHATSAPP_PHONE_ID and WHATSAPP_TEMPLATE are set in Hostinger.';
    const name = x => x.name || '+91 ' + x.phone;
    const rows = due.map(x => `<div class="lgrow remrow">
      <span class="av">${esc(x.name ? x.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() : x.phone.slice(-2))}</span>
      <span class="lgwho"><b>${esc(name(x))}</b><small>${esc(x.name ? '+91 ' + x.phone : '')}</small></span>
      <span class="lgtag">${x.optin ? '<em class="ntag new">Ticked WhatsApp box</em>' : '<em class="mtag">Did not tick box</em>'}${x.failed ? `<em class="st bad" title="${esc(x.failed.error)}">Auto send failed ×${x.failed.tries}</em>` : ''}</span>
      <span class="lgord">${x.latest ? `${esc(x.latest.title)} · <em class="st warn">not paid</em>` : '<i class="nochip">No order yet</i>'}</span>
      <span class="lgtm" title="Logged in ${esc(toDate(x.last_login).toLocaleString('en-IN'))}">${esc(ago(x.last_login))}</span>
      <span class="qa"><a class="wa" target="_blank" rel="noopener" data-remsend="${x.user_id}" href="https://wa.me/91${esc(x.phone)}?text=${encodeURIComponent(x.text)}" title="Send on WhatsApp (marks as sent)">${ic('wa')}</a><button type="button" class="remskip" data-remskip="${x.user_id}" title="Don't message">Skip</button></span>
    </div>`).join('');
    const label = r => r.status === 'sent' ? 'Sent automatically' : r.status === 'manual' ? 'Sent by hand' : r.status === 'failed' ? 'Failed' : 'Skipped';
    const done = rec.slice(0, 8).map(r => `<li><b>${esc(r.name || '+91 ' + r.phone)}</b> <em class="st ${r.status === 'failed' ? 'bad' : r.status === 'skipped' ? '' : 'ok'}">${label(r)}</em> <small>${esc(ago(r.at))}${r.error ? ' · ' + esc(r.error) : ''}</small></li>`).join('');
    box.innerHTML = (rows || '<div class="none"><b>Nobody to remind right now</b>People who log in and do not book show up here after ' + RM.delay_min + ' minutes.</div>')
      + (done ? `<details class="remdone"><summary>Done in the last 7 days (${rec.length})</summary><ul>${done}</ul></details>` : '');
  }
  $('#reminders')?.addEventListener('click', async e => {
    const s = e.target.closest('[data-remsend]'), k = e.target.closest('[data-remskip]');
    if (!s && !k) return;
    const uid = (s || k).dataset[s ? 'remsend' : 'remskip'];
    try {
      await api('/api/admin/reminders/' + uid, { method: 'POST', body: JSON.stringify({ action: s ? 'manual' : 'skip' }) });
      RM.due = RM.due.filter(x => String(x.user_id) !== uid); renderReminders();
      toast(s ? 'Marked as sent. Press Send in WhatsApp.' : 'Skipped');
    } catch (err) { if (err.message !== '401') toast('Could not save: ' + err.message); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !cur && typeof timer !== 'undefined' && timer) refresh(true); });
  let range = 14;
  $('#rng').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; range = Number(b.dataset.r); $$('#rng button').forEach(x => x.classList.toggle('on', x === b)); drawChart((OS.series || []).slice(-range)); });
  $('#v-overview').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.trow,[data-stuckdone]')) e.target.click(); });
  $('#v-overview').addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { const [v, t] = g.dataset.go.split(':'); if (v === 'orders') otab = t; else { ltab = t; kind = 'enquiry'; } setView(v); return; }
    const sd = e.target.closest('[data-stuckdone]');
    if (sd) { const h = JSON.parse(localStorage.getItem('bs_stuck_done') || '[]'); h.push(sd.dataset.stuckdone); localStorage.setItem('bs_stuck_done', JSON.stringify(h.slice(-200))); renderOverview(); toast('Hidden from To do'); return; }
    if (e.target.closest('[data-stop]')) return;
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
        <span class="c"><b>${esc(c.name || 'No name')}</b><small>${esc(c.phone || c.email || '')}</small>${srcChip(o.from)}</span>
        <span class="a">${isFree(o) ? 'Free' : inr(o.amount)}<small>${o.status === 'paid' ? 'paid' : ''}</small></span>
        <span class="s">${o.status === 'paid' || o.status === 'cancelled' ? '' : payChip(o)}${stepChip(o) || (o.status === 'cancelled' ? payChip(o) : '')}</span>
        <span class="qa">${c.phone ? `<a href="tel:+91${esc(c.phone)}" title="Call" data-stop>${ic('phone')}</a><a class="wa" href="${wa}" target="_blank" rel="noopener" title="WhatsApp" data-stop>${ic('wa')}</a>` : ''}<button type="button" title="Open">${ic('chev')}</button></span></div>`;
    }).join('') : `<div class="none"><b>${empty[0]}</b>${empty[1]}</div>`;
  }
  $('#xcsv').addEventListener('click', async () => {
    const d = new Date(Date.now() + 330 * 60000), y = d.getUTCFullYear(), m = d.getUTCMonth(), pad = n => String(n).padStart(2, '0');
    const r = $('#xrange').value, qs = new URLSearchParams();
    if (r === 'month') { qs.set('from', `${y}-${pad(m + 1)}-01`); }
    if (r === 'last') { const lm = new Date(Date.UTC(y, m - 1, 1)), end = new Date(Date.UTC(y, m, 0)); qs.set('from', lm.toISOString().slice(0, 10)); qs.set('to', end.toISOString().slice(0, 10)); }
    try { const blob = await api('/api/admin/export/orders.csv?' + qs); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bharatscheme-orders-${r}.csv`; a.click(); URL.revokeObjectURL(a.href); toast('Report downloaded'); }
    catch (e) { if (e.message !== '401') toast('Could not download: ' + e.message); }
  });
  $('#otabs').addEventListener('click', e => { const b = e.target.closest('[data-otab]'); if (b) { otab = b.dataset.otab; renderOrders(); } });
  $('#olist').addEventListener('click', e => { if (e.target.closest('[data-stop]')) return; const r = e.target.closest('[data-oid]'); if (r) openOrder(r.dataset.oid); });
  $('#olist').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.orow')) openOrder(e.target.dataset.oid); });
  let oqt; $('#oq').addEventListener('input', e => { clearTimeout(oqt); oqt = setTimeout(async () => { oq = e.target.value.trim(); try { await loadOrders(); renderOrders(); } catch (_) { } }, 300); });

  // ---- order panel ----
  let cur = null;
  const DK = [['kind', 'Type'], ['city', 'City'], ['state', 'State'], ['address', 'Property', 1], ['rent', 'Rent ₹'], ['deposit', 'Deposit ₹'], ['start', 'Start'], ['months', 'Months'], ['due', 'Rent due day'], ['notice', 'Notice (months)'], ['lockin', 'Lock-in (months)'], ['escalation', 'Yearly increase %'], ['furnished', 'Furnishing'], ['custom', 'Extra clauses', 1]];
  const waTemplates = o => {
    const n = (o.contact || {}).name ? ' ' + o.contact.name.split(' ')[0] : '', t = o.title, id = o.id, site = 'https://bharatscheme.com/my-order?id=' + encodeURIComponent(id);
    const list = [];
    if (OT.unpaid[1](o)) list.push(['Payment reminder', `Hi${n}, this is BharatScheme. Your ${t} order (${id}) is saved but not paid yet. You can pay ₹${Number(o.amount).toLocaleString('en-IN')} here: ${site}`]);
    list.push(['Ask for documents', `Hi${n}, this is BharatScheme about your ${t} (${id}). Please upload clear photos or PDFs of your documents on your order page so we can start: ${site}&upload=1`]);
    list.push(['Work started', `Hi${n}, we have started work on your ${t} (${id}). We will update you here. You can also track it: ${site}`]);
    list.push(['Application submitted', `Hi${n}, your ${t} application (${id}) has been submitted on the official portal. We will share the receipt soon.`]);
    list.push(['Ready', `Hi${n}, good news! Your ${t} (${id}) is ready. Thank you for choosing BharatScheme.`]);
    list.push(['Ask for a review', `Hi${n}, thank you for using BharatScheme for your ${t}. If we helped, a short Google review would mean a lot to us.`]);
    return list;
  };
  const QUICK = ['Please upload the documents on your order page.', 'We have started work on your application.', 'Application submitted. We will share the receipt soon.', 'Your document is ready.'];

  let curFiles = [];
  const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const filesHtml = () => `<div class="dsec" id="dfiles"><h3>Documents <span class="muted" style="font-weight:500">(${curFiles.length})</span></h3>
    ${curFiles.length ? `<ul class="dfl">${curFiles.map(f => `<li class="${f.by === 'team' ? 'team' : ''}"><span class="dfic${f.mime === 'application/pdf' ? ' pdf' : ''}">${f.mime === 'application/pdf' ? 'PDF' : 'IMG'}</span><span class="dfnm"><b>${esc(f.name)}</b><small>${kb(f.size)} · ${f.by === 'team' ? 'uploaded by team' : 'uploaded by customer'} · ${esc(when(f.created_at))}</small></span><button type="button" class="btn sec sm" data-fopen="${esc(f.id)}">Open</button><button type="button" class="btn ghost sm" data-fdl="${esc(f.id)}">Download</button></li>`).join('')}</ul>`
      : '<p class="muted" style="margin:0 0 10px">No documents yet. The customer uploads them on their order page.</p>'}
    <label class="btn sec sm dfup"><input type="file" id="dfin" multiple accept=".pdf,image/*" hidden>Upload a file for the customer</label><p class="muted" id="dfmsg" style="margin:8px 0 0;font-size:12.5px"></p></div>`;
  async function fileBlob(fid) { return api(`/api/admin/orders/${encodeURIComponent(cur.id)}/files/${encodeURIComponent(fid)}`, { headers: { 'Content-Type': 'text/plain' } }); }
  async function openOrder(id) {
    $('#scrim').hidden = false; const d = $('#drawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    $('#did').textContent = '#' + id; $('#dtitle').textContent = 'Loading…'; $('#dbody').innerHTML = '<div class="skel"></div><div class="skel"></div>';
    try { const r0 = await api('/api/admin/orders/' + encodeURIComponent(id)); cur = r0.order; curFiles = r0.files || []; drawOrder(); }
    catch (e) { if (e.message !== '401') $('#dbody').innerHTML = `<p class="err">Could not load this order: ${esc(e.message)}</p>`; }
  }
  function closeOrder() { $('#scrim').hidden = true; const d = $('#drawer'); d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); cur = null; }
  $('#dbody').addEventListener('change', async e => {
    if (e.target.id !== 'dfin' || !cur) return;
    const list = [...e.target.files], id = cur.id; e.target.value = '';
    for (const f of list) {
      $('#dfmsg').textContent = `Uploading ${f.name}…`;
      try { const r = await api(`/api/admin/orders/${encodeURIComponent(id)}/files?name=${encodeURIComponent(f.name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: f }); if (cur && cur.id === id) curFiles = r.files || curFiles; }
      catch (err) { if (err.message === '401') return; toast(`${f.name}: ${err.message}`); }
    }
    if (cur && cur.id === id) { drawOrder(); toast('Uploaded. The customer can see it on their order page.'); }
  });
  $('#dclose').addEventListener('click', closeOrder); $('#scrim').addEventListener('click', closeOrder);
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur) closeOrder(); });

  function drawOrder() {
    const o = cur, c = o.contact || {}, d = o.draft || {}, h = d.hsrp, ll = d.ll, unpaid = OT.unpaid[1](o);
    $('#dtitle').textContent = o.title + (o.state ? ' · ' + o.state : '');
    const log = (o.progress_log || []).slice().reverse();
    const ppl = (l, t) => (l || []).map((p, i) => `<div class="w"><small>${t} ${i + 1}</small><span>${esc(p.name)}${p.idType ? ' · ' + esc(p.idType) + (p.idNo ? ' ' + esc(p.idType === 'Aadhaar' ? 'XXXX XXXX ' + p.idNo : p.idNo) : '') : ''}</span><br><span style="font-weight:400">${esc(p.address || '')}</span></div>`).join('');
    const stepNow = o.progress || 'received', keys = Object.keys(STEPS), nxt = keys[keys.indexOf(stepNow) + 1];
    $('#dbody').innerHTML = `
      <div class="chips">${payChip(o)}${stepChip(o)}<span class="st mute">Placed ${esc(when(o.created_at))}</span></div>
      ${o.service === 'rent-agreement' && o.draft ? `<a class="agopen" href="agreement.html?id=${encodeURIComponent(o.id)}" data-agopen><span class="agpg"><i></i><i></i><i></i></span><span><b>View the full rent agreement</b><small>Same format the customer made · print or save as PDF</small></span>${ic('chev')}</a>` : ''}
      ${filesHtml()}
      <div class="dsec"><h3>Customer</h3>
        <div class="dl"><div><small>Name</small><span>${esc(c.name || '—')}</span></div><div><small>Mobile</small><span>${c.phone ? '+91 ' + esc(c.phone) : '—'}</span></div>
        ${c.email ? `<div class="w"><small>Email</small><span>${esc(c.email)}</span></div>` : ''}${o.delivery_address ? `<div class="w"><small>Delivery / fitment address</small><span>${esc(o.delivery_address)}</span></div>` : ''}${o.from ? `<div class="w"><small>Came from</small><span>${srcChip(o.from)} ${esc([o.from.page && 'landed on ' + o.from.page, o.from.campaign && 'campaign ' + o.from.campaign, o.from.term && 'keyword ' + o.from.term].filter(Boolean).join(' · '))}</span></div>` : ''}</div>
        ${phoneLinks(c.phone, `Hi ${c.name || ''}, this is BharatScheme about your ${o.title} (order ${o.id}).`, c.email)}
      </div>
      ${live(o) && nxt ? `<div class="nextbox"><div><small>Next step for this order</small><b>${esc(STEPS[nxt])}</b></div><button type="button" class="btn indigo" id="dnext" data-next="${nxt}">${ic('next')}Move to next</button></div>` : ''}
      ${o.status === 'cancelled' ? '' : `<div class="dsec"><h3>Update the customer</h3>
        <div class="steps" id="dsteps">${Object.entries(STEPS).map(([k, v]) => `<button type="button" data-step="${k}" class="${k === stepNow ? 'on' : ''}">${esc(v)}</button>`).join('')}</div>
        ${unpaid ? '<p class="muted" style="font-size:12.5px;margin:8px 0 0">Not paid yet. The customer sees steps only after payment.</p>' : ''}
        <label class="fld"><span>Message to the customer (optional)</span><textarea id="dmsg" maxlength="500" placeholder="e.g. Please upload the tenant's ID proof on your order page"></textarea></label>
        <div class="quick">${QUICK.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <label class="chk" style="margin:12px 0 0!important"><input type="checkbox" id="dnotify"${c.email ? ' checked' : ' disabled'}> Email the customer${c.email ? '' : ' (no email on this order)'}</label>
        <div class="drow"><button type="button" class="btn pri" id="dsave">Save update</button></div>
      </div>`}
      ${Array.isArray(d.formView) && d.formView.length ? (() => { const g = {}; d.formView.forEach(([sec, l, v]) => { (g[sec] = g[sec] || []).push([l, v]); }); return Object.entries(g).map(([sec, rows]) => `<div class="dsec"><h3>${esc(sec)}</h3><div class="dl">${rows.map(([k, v]) => `<div><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div></div>`).join(''); })() : ''}
      ${d.govFee ? `<div class="dsec"><h3>Government fee to collect later</h3><p style="margin:0"><b>₹${Number(d.govFee).toLocaleString('en-IN')}</b> at the time of booking on the official portal. Not included in this payment.</p></div>` : ''}
      ${ll ? `<div class="dsec"><h3>Learner licence details</h3><div class="dl">${[['Licence for', (ll.cov || []).join(' + ')], ['Relation', `${ll.rel || ''} ${ll.father || ''}`], ['Date of birth', ll.dob], ['Gender', ll.gender], ['City / RTO', ll.rto], ['PIN', ll.pin], ['Address', ll.address], ['Mobile linked to Aadhaar', { yes: 'Yes', no: 'No', unsure: 'Not sure' }[ll.aadhaarMobile] || ll.aadhaarMobile], ['Blood group', ll.blood], ['Education', ll.edu], ['Test language', ll.lang]].map(([k, v]) => `<div><small>${k}</small><span>${esc(v || '—')}</span></div>`).join('')}</div></div>` : ''}
      ${h ? `<div class="dsec"><h3>Vehicle</h3><div class="dl">${[['Number', h.regNo], ['Service', { new: 'New HSRP plates', sticker: 'Colour sticker only', replacement: 'Replacement plate' }[h.need] || h.need], ['Fuel', h.fuel], ['Fitment', h.homeFit ? 'At home' : 'Fitment centre'], ['Chassis (last 5)', h.chassis5], ['Engine (last 5)', h.engine5]].map(([k, v]) => `<div><small>${k}</small><span>${esc(v || '—')}</span></div>`).join('')}</div></div>` : ''}
      ${o.service === 'rent-agreement' && o.draft ? `<div class="dsec"><h3>Agreement details</h3><div class="dl">${DK.filter(([k]) => d[k]).map(([k, lab, w]) => `<div${w ? ' class="w"' : ''}><small>${lab}</small><span>${esc(d[k])}</span></div>`).join('')}${ppl(d.landlords, 'Landlord')}${ppl(d.tenants, 'Tenant')}</div></div>` : ''}
      ${d.note ? `<div class="dsec"><h3>Customer's note</h3><p style="margin:0">${esc(d.note)}</p></div>` : ''}
      <div class="dsec"><h3>Payment</h3><div class="items">${(o.items || []).map(i => `<div><span>${esc(i.label)}</span><span>${inr(i.amount)}</span></div>`).join('')}<div class="tot"><span>Total</span><span>${isFree(o) ? 'Free' : inr(o.amount)}</span></div></div>
        ${o.payment_ref ? `<p class="muted" style="font-size:12.5px;margin:8px 0 0">Payment ref: ${esc(o.payment_ref)}${o.paid_at ? ' · ' + esc(when(o.paid_at)) : ''}</p>` : ''}
        ${utrOf(o) ? `<div class="utrbox"><b>Customer says they paid by UPI</b>UTR <code>${esc(utrOf(o))}</code> for ${inr(o.amount)}. Find this number in your bank or UPI app first. Mark paid only if the money has arrived.</div>` : ''}
        ${unpaid ? `<div class="drow"><button type="button" class="btn ok" id="dpaid">Mark as paid (cash / UPI)</button><button type="button" class="btn danger" id="dcancel">Cancel order</button></div>` : ''}
      </div>
      ${c.phone ? `<div class="dsec"><h3>WhatsApp messages</h3><div class="wtpl">${waTemplates(o).map(([lab, txt]) => `<a target="_blank" rel="noopener" href="https://wa.me/91${esc(c.phone)}?text=${encodeURIComponent(txt)}">${ic('wa')}<span><b>${esc(lab)}</b><small>${esc(txt.slice(0, 70))}…</small></span></a>`).join('')}</div></div>` : ''}
      <div class="dsec"><h3>Team notes <small class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">· only you see these</small></h3>
        ${(o.admin_notes || []).length ? `<ul class="tnotes">${o.admin_notes.slice().reverse().map(n => `<li><p>${esc(n.text)}</p><span>${esc(when(n.at))}</span></li>`).join('')}</ul>` : '<p class="muted" style="margin:0 0 8px;font-size:13px">No notes yet.</p>'}
        <div class="tnadd"><textarea id="tnote" maxlength="1000" placeholder="e.g. Called at 4 pm, will send Aadhaar tonight"></textarea><button type="button" class="btn sec" id="tnsave">${ic('note')}Add note</button></div>
      </div>
      ${o.status === 'paid' ? `<div class="dsec"><h3>Refund</h3><p class="muted" style="margin:0 0 10px;font-size:13px">Send the money back from your payment gateway's dashboard first, then mark it here so it leaves your earnings.</p><button type="button" class="btn danger" id="drefund">Mark as refunded</button></div>` : ''}
      ${log.length ? `<div class="dsec"><h3>History</h3><ul class="hist">${log.map(x => `<li><b>${esc(STEPS[x.step] || x.step)}</b><span>${esc(when(x.at))}${x.by === 'team' ? '' : ' · auto'}</span>${x.note ? `<p>${esc(x.note)}</p>` : ''}</li>`).join('')}</ul></div>` : ''}`;
  }

  $('#dbody').addEventListener('click', async e => {
    const fo = e.target.closest('[data-fopen]'), fd = e.target.closest('[data-fdl]');
    if (fo || fd) {
      const fid = (fo || fd).dataset.fopen || (fo || fd).dataset.fdl, f = curFiles.find(x => x.id === fid) || {};
      const w = fo ? window.open('', '_blank') : null;
      try {
        const b = await fileBlob(fid), url = URL.createObjectURL(b);
        if (w) w.location = url; else { const a = document.createElement('a'); a.href = url; a.download = f.name || 'document'; document.body.appendChild(a); a.click(); a.remove(); }
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (err) { if (w) w.close(); if (err.message !== '401') toast('Could not open the file: ' + err.message); }
      return;
    }
    if (!cur) return;
    const s = e.target.closest('[data-step]'); if (s) { $$('#dsteps button').forEach(b => b.classList.toggle('on', b === s)); return; }
    const q = e.target.closest('[data-q]'); if (q) { const m = $('#dmsg'); m.value = q.dataset.q; m.focus(); return; }
    // open in a new tab with window.open, so the tab gets this tab's login (sessionStorage is copied to it)
    const ag = e.target.closest('[data-agopen]'); if (ag) { e.preventDefault(); if (!window.open(ag.getAttribute('href'), '_blank')) location.href = ag.getAttribute('href'); return; }
    const id = cur.id;
    const nb = e.target.closest('#dnext');
    if (nb) {
      nb.disabled = true;
      const msg = { in_review: 'We are checking your details and documents.', waiting: 'We need a document from you. Please upload it on your order page.', processing: 'We have started work on your application.', ready: 'Your document is ready.', completed: 'Your order is complete. Thank you for choosing BharatScheme.' }[nb.dataset.next] || '';
      await patchOrder(id, { progress: nb.dataset.next, note: msg, notify: !!(cur.contact && cur.contact.email) }, 'Moved to ' + STEPS[nb.dataset.next]);
      return;
    }
    if (e.target.closest('#dsave')) {
      const b = $('#dsave'); b.disabled = true;
      await patchOrder(id, { progress: $('#dsteps .on')?.dataset.step || 'received', note: $('#dmsg').value.trim(), notify: $('#dnotify').checked }, 'Update saved');
      b.disabled = false;
    }
    if (e.target.closest('#tnsave')) { const t = $('#tnote').value.trim(); if (!t) { $('#tnote').focus(); return; } patchOrder(id, { admin_note: t }, 'Note saved'); return; }
    if (e.target.closest('#drefund')) { const ref = prompt('Mark this order as refunded? Add the refund reference (optional):', ''); if (ref === null) return; patchOrder(id, { status: 'refunded', ref: ref.trim() }, 'Marked refunded'); return; }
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
  let cq = '', cf = '', customersList = [];
  async function loadCustomers() {
    if (!customersList.length) $('#clist').innerHTML = '<div class="skel"></div><div class="skel"></div>';
    try { customersList = (await api('/api/admin/customers?' + new URLSearchParams({ q: cq, filter: cf }))).customers || []; renderCustomers(); }
    catch (e) { if (e.message !== '401') $('#clist').innerHTML = `<div class="none"><b>Could not load customers</b>${esc(e.message)}</div>`; }
  }
  function renderCustomers() {
    const l = customersList, spent = l.reduce((a, x) => a + x.spent, 0), rep2 = l.filter(x => x.orders > 1).length, none = l.filter(x => !x.orders).length;
    $('#cstats').innerHTML = [['People', l.length], ['No order yet', none], ['Paid in total', inr(spent)], ['Came back', rep2]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    $('#clist').innerHTML = l.length ? l.map((x, i) => `<div class="crow" data-i="${i}" role="button" tabindex="0">
      <span class="av">${esc(initials(x.name))}</span>
      <span><b>${esc(x.name || 'No name')}</b><small>${esc(x.phone ? '+91 ' + x.phone : x.email || '')}${x.state ? ' · ' + esc(x.state) : ''}</small></span>
      <span class="svcs"><small>${x.services.length ? esc(x.services.slice(0, 3).join(', ')) + (x.services.length > 3 ? ' +' + (x.services.length - 3) : '') : '<i class="nochip">Signed up, no order yet</i>'}</small></span>
      <span class="n"><b>${x.orders}</b><small>${x.orders ? x.paid + ' paid' : 'no order'}</small></span>
      <span class="n spent"><b>${x.orders ? inr(x.spent) : '—'}</b><small class="last">${x.orders ? esc(ago(x.last)) : x.last_login ? 'logged in ' + esc(ago(x.last_login)) : x.signed_up ? 'joined ' + esc(ago(x.signed_up)) : ''}</small></span>
      <span class="qa">${x.phone ? `<a href="tel:+91${esc(x.phone)}" title="Call">${ic('phone')}</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(x.phone)}?text=${encodeURIComponent(`Hi ${x.name || ''}, this is BharatScheme.`)}" title="WhatsApp">${ic('wa')}</a>` : ''}${x.email ? `<a href="mailto:${esc(x.email)}" title="Email">${ic('mail')}</a>` : ''}</span>
    </div>`).join('') : `<div class="none"><b>No customers yet</b>${cq ? 'Try another search.' : 'People who sign up or place an order show up here.'}</div>`;
  }
  // click a customer: their orders and how to reach them
  $('#clist').addEventListener('click', e => {
    if (e.target.closest('.qa a')) return;
    const row = e.target.closest('.crow'); if (!row) return;
    const x = customersList[Number(row.dataset.i)]; if (!x) return;
    const mine = orders.filter(o => (x.user_id && o.user_id === x.user_id) || (x.phone && (o.contact || {}).phone === x.phone));
    cur = { customer: true };
    $('#scrim').hidden = false; const d = $('#drawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    $('#did').textContent = 'Customer'; $('#dtitle').textContent = x.name || 'No name';
    $('#dbody').innerHTML = `<div class="chips"><span class="st info">${x.orders} order${x.orders === 1 ? '' : 's'}</span>${x.orders ? `<span class="st ok">${inr(x.spent)} paid</span><span class="st mute">Last order ${esc(ago(x.last))}</span>` : '<span class="st warn">No order yet</span>'}${x.signed_up ? `<span class="st mute">Joined ${esc(when(x.signed_up))}</span>` : ''}${x.last_login ? `<span class="st mute">Last login ${esc(ago(x.last_login))}</span>` : ''}</div>
      <div class="dsec"><h3>Contact</h3><div class="dl"><div><small>Mobile</small><span>${x.phone ? '+91 ' + esc(x.phone) : '—'}</span></div><div><small>State</small><span>${esc(x.state || '—')}</span></div>${x.email ? `<div class="w"><small>Email</small><span>${esc(x.email)}</span></div>` : ''}</div>
      ${phoneLinks(x.phone, x.orders ? `Hi ${x.name || ''}, this is BharatScheme.` : `Hi ${x.name || ''}, this is BharatScheme. You signed up with us recently. Can we help you with any service?`, x.email)}</div>
      <div class="dsec"><h3>Orders</h3><div class="chist">${mine.length ? mine.map(o => `<button type="button" data-hoid="${esc(o.id)}"><span><b>${esc(o.title)}</b><small>#${esc(o.id)} · ${esc(when(o.created_at))}</small></span><span class="r"><b>${isFree(o) ? 'Free' : inr(o.amount)}</b>${payChip(o)}</span></button>`).join('') : (x.orders ? '<p class="muted">Orders older than the latest 500 are not shown here.</p>' : '<p class="muted">No orders yet.</p>')}</div></div>`;
  });
  $('#dbody').addEventListener('click', e => { const h = e.target.closest('[data-hoid]'); if (h) openOrder(h.dataset.hoid); });

  $('#cfilt').addEventListener('click', e => { const b = e.target.closest('[data-cf]'); if (!b) return; cf = b.dataset.cf; $$('#cfilt [data-cf]').forEach(x => x.classList.toggle('on', x === b)); customersList = []; loadCustomers(); });
  let cqt; $('#cq').addEventListener('input', e => { clearTimeout(cqt); cqt = setTimeout(() => { cq = e.target.value.trim(); loadCustomers(); }, 300); });

  // ============ COUPONS & FEES ============
  let fees = [], couponsL = [];
  async function loadSettings() {
    try {
      const [c, f] = await Promise.all([api('/api/admin/coupons'), api('/api/admin/fees')]);
      couponsL = c.coupons || []; fees = f.fees || [];
      if (!$('#csvc').options.length) $('#csvc').innerHTML = '<option value="rent-agreement">Rent agreement</option><option value="hsrp-number-plate">HSRP number plate</option>' + fees.map(x => `<option value="${esc(x.slug)}">${esc(x.title)}</option>`).join('');
      renderCoupons(); renderFees();
    } catch (e) { if (e.message !== '401') toast('Could not load: ' + e.message); }
  }
  const title = slug => (fees.find(f => f.slug === slug) || {}).title || ({ 'rent-agreement': 'Rent agreement', 'hsrp-number-plate': 'HSRP' }[slug]) || slug;
  function renderCoupons() {
    const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    $('#clist2').innerHTML = couponsL.length ? couponsL.map(c => {
      const dead = !c.active || (c.expires && c.expires < today) || (c.max && c.used >= c.max);
      return `<div class="cpn${dead ? ' off' : ''}"><div class="cpc"><b>${esc(c.code)}</b><span>${c.kind === 'percent' ? c.value + '% off' + (c.cap ? ` (max ₹${c.cap})` : '') : '₹' + c.value + ' off'}</span></div>
        <div class="cpm"><small>${[c.min ? `Min ₹${c.min}` : '', c.max ? `${c.used || 0}/${c.max} used` : `${c.used || 0} used`, c.expires ? `till ${c.expires}` : 'no end date', c.services && c.services.length ? 'Only: ' + c.services.map(title).join(', ') : 'All services'].filter(Boolean).map(esc).join(' · ')}</small></div>
        <div class="cpa"><button type="button" class="btn ghost" data-ctog="${esc(c.code)}">${c.active ? 'Turn off' : 'Turn on'}</button><button type="button" class="btn danger" data-cdel="${esc(c.code)}">Delete</button></div></div>`;
    }).join('') : '<div class="none"><b>No coupons yet</b>Make one above, e.g. NEW50 for ₹50 off.</div>';
  }
  $('#cform').addEventListener('submit', async e => {
    e.preventDefault(); $('#cerr').textContent = '';
    const body = { code: $('#ccode').value, kind: $('#ckind').value, value: $('#cval').value, cap: $('#ccap').value, min: $('#cmin').value, max: $('#cmax').value, expires: $('#cexp').value, services: [...$('#csvc').selectedOptions].map(o => o.value) };
    try { couponsL = (await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(body) })).coupons; renderCoupons(); e.target.reset(); toast('Coupon saved'); }
    catch (err) { if (err.message !== '401') $('#cerr').textContent = err.message; }
  });
  $('#clist2').addEventListener('click', async e => {
    const t = e.target.closest('[data-ctog]'), d = e.target.closest('[data-cdel]');
    try {
      if (t) { const c = couponsL.find(x => x.code === t.dataset.ctog); couponsL = (await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify({ ...c, active: !c.active }) })).coupons; renderCoupons(); toast(c.active ? 'Coupon turned off' : 'Coupon turned on'); }
      if (d && confirm(`Delete coupon ${d.dataset.cdel}?`)) { couponsL = (await api('/api/admin/coupons/' + encodeURIComponent(d.dataset.cdel), { method: 'DELETE' })).coupons; renderCoupons(); toast('Coupon deleted'); }
    } catch (err) { if (err.message !== '401') toast(err.message); }
  });
  function renderFees() {
    const q = ($('#fq').value || '').toLowerCase().trim();
    const l = fees.filter(f => !q || (f.title + ' ' + f.cat).toLowerCase().includes(q));
    $('#flist').innerHTML = l.map(f => `<div class="frow${f.changed ? ' chg' : ''}" data-slug="${esc(f.slug)}"><span><b>${esc(f.title)}</b><small>${esc(f.cat)}${f.changed ? ` · was ₹${f.base}` : ''}</small></span>
      <label class="fin">₹<input type="number" min="0" max="100000" value="${f.fee}" aria-label="Fee for ${esc(f.title)}"></label>
      <button type="button" class="btn sec" data-fsave>Save</button>${f.changed ? '<button type="button" class="btn ghost" data-freset title="Back to the original fee">Reset</button>' : '<span class="fsp"></span>'}</div>`).join('') || '<div class="none">No service found.</div>';
  }
  $('#fq').addEventListener('input', renderFees);
  $('#flist').addEventListener('click', async e => {
    const row = e.target.closest('[data-slug]'); if (!row) return;
    const save = e.target.closest('[data-fsave]'), reset = e.target.closest('[data-freset]'); if (!save && !reset) return;
    const slug = row.dataset.slug, fee = reset ? null : row.querySelector('input').value;
    try { const r = await api('/api/admin/fees', { method: 'PUT', body: JSON.stringify({ slug, fee }) }); const f = fees.find(x => x.slug === slug); f.fee = r.fee; f.changed = r.changed; renderFees(); toast(`${f.title}: ₹${r.fee}`); }
    catch (err) { if (err.message !== '401') toast(err.message); }
  });
  $('#flist').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.closest('[data-slug]').querySelector('[data-fsave]').click(); });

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
    const h = location.hash.slice(1); if (['overview', 'orders', 'leads', 'customers', 'settings'].includes(h)) view = h;
    setView(view); refresh();
    clearInterval(timer); timer = setInterval(() => { if ((alertsOn || !document.hidden) && !cur) refresh(true); }, 10000);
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
