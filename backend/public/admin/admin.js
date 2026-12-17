(() => {
  const $ = s => document.querySelector(s);
  const API = location.origin + '/api/leads';
  const STATUS = { new: 'New', contacted: 'Contacted', in_progress: 'In progress', done: 'Done', closed: 'Closed' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let token = sessionStorage.getItem('bs_tok') || localStorage.getItem('bs_tok') || '';
  let tab = '', q = '', leads = [], timer = null, lastNew = null;

  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 2200); };

  async function api(path, opts = {}) {
    const r = await fetch((path.startsWith('/api/') ? location.origin : API) + path, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) } });
    if (r.status === 401) { logout('Wrong or expired token.'); throw new Error('401'); }
    const ct = r.headers.get('content-type') || '';
    const body = ct.includes('json') ? await r.json() : await r.blob();
    if (!r.ok) throw Object.assign(new Error(body.error || 'Request failed'), { status: r.status });
    return body;
  }

  // "2026-12-14 18:30:00" (UTC from server) -> "5 min ago" in local time
  const ago = s => {
    const d = new Date(String(s).replace(' ', 'T') + 'Z'); if (isNaN(d)) return s;
    const m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  };

  function renderStats(s) {
    const c = [['today', 'Today', true], ['week', 'Last 7 days'], ['new_count', 'New, not called'], ['working', 'In progress'], ['done', 'Done'], ['total', 'All time']];
    $('#stats').innerHTML = c.map(([k, l, hot]) => `<div class="stat${hot ? ' hot' : ''}"><b>${s[k] ?? 0}</b><span>${l}</span></div>`).join('');
    $('#top5').innerHTML = s.top?.length ? '<em>Top services (30 days)</em>' + s.top.map(t => `<span>${esc(t.service)} <b>${t.n}</b></span>`).join('') : '';
    document.title = (s.new_count ? `(${s.new_count}) ` : '') + 'Leads · BharatScheme';
    if (lastNew !== null && s.new_count > lastNew) toast(`${s.new_count - lastNew} new lead${s.new_count - lastNew > 1 ? 's' : ''}`);
    lastNew = s.new_count;
    $('#tabs').innerHTML = [['', 'All'], ...Object.entries(STATUS)].map(([k, l]) =>
      `<button type="button" class="tab${tab === k ? ' on' : ''}" data-tab="${k}">${l}${k === 'new' && s.new_count ? `<span class="c">${s.new_count}</span>` : ''}</button>`).join('');
  }

  function waText(l) {
    return `Hi ${l.name}, this is BharatScheme. You asked for help with ${l.service}. I'm here to help you with the documents and the steps.`;
  }

  function renderList() {
    $('#empty').hidden = leads.length > 0;
    $('#list').innerHTML = leads.map(l => `
      <article class="lead${l.status === 'new' ? ' is-new' : ''}" data-id="${l.id}">
        <div>
          <h3>${esc(l.name)} ${l.lang === 'hi' ? '<span class="pill hi">Hindi</span>' : ''}<span class="pill">#${l.id}</span></h3>
          <div class="meta">${esc(l.state)} · ${esc(ago(l.created_at))}</div>
          <div class="acts">
            <a class="call" href="tel:+91${esc(l.phone)}">📞 ${esc(l.phone)}</a>
            <a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(l.phone)}?text=${encodeURIComponent(waText(l))}">WhatsApp</a>
          </div>
        </div>
        <div>
          <div class="svc">${esc(l.service)}</div>
          ${l.details ? `<div class="det">${esc(l.details)}</div>` : ''}
          ${l.page ? `<div class="pg">from ${esc(l.page)}</div>` : ''}
        </div>
        <div class="side">
          <select data-act="status" class="s-${esc(l.status)}" aria-label="Status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${v}</option>`).join('')}</select>
          <textarea data-act="notes" placeholder="Notes (saved automatically)" aria-label="Notes">${esc(l.notes || '')}</textarea>
        </div>
      </article>`).join('');
  }

  async function load(quiet) {
    try {
      const qs = new URLSearchParams({ limit: 300 }); if (tab) qs.set('status', tab); if (q) qs.set('q', q);
      const [st, ls] = await Promise.all([api('/stats'), api('?' + qs)]);
      $('#dberr').hidden = true;
      renderStats(st.stats); leads = ls.leads; renderList();
      $('#updated').textContent = 'Updated ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      if (e.message === '401') return;
      if (e.status === 503) {
        let db = ''; try { db = (await (await fetch('/api/health', { cache: 'no-store' })).json()).db || ''; } catch (_) {}
        const hint = /ACCESS_DENIED/.test(db) ? 'Wrong DB_USER or DB_PASSWORD, or the user is not added to the database in hPanel.'
          : /BAD_DB/.test(db) ? 'Wrong DB_NAME.'
          : /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EHOSTUNREACH/.test(db) ? 'Wrong DB_HOST. Use 127.0.0.1 and DB_PORT 3306.'
          : /connecting/.test(db) ? 'Still connecting. Refresh in a few seconds.' : 'Check the DB_* settings in Hostinger and redeploy.';
        $('#dberr').hidden = false; $('#dberr').textContent = `Database is not connected (${db || 'unknown'}). ${hint}`;
      }
      else if (!quiet) toast('Could not load leads');
    }
  }

  async function update(id, patch) {
    try { await api('/' + id, { method: 'PATCH', body: JSON.stringify(patch) }); toast('Saved'); const l = leads.find(x => x.id == id); if (l) Object.assign(l, patch); if (patch.status) load(true); }
    catch (e) { if (e.message !== '401') toast('Could not save'); }
  }

  function show(which) { $('#login').hidden = which !== 'login'; $('#app').hidden = which !== 'app'; }

  function logout(msg) {
    token = ''; sessionStorage.removeItem('bs_tok'); localStorage.removeItem('bs_tok'); clearInterval(timer);
    show('login'); $('#lerr').textContent = msg || ''; $('#tok').value = ''; $('#tok').focus();
  }

  function start() { show('app'); load(); loadOrders(true); clearInterval(timer); timer = setInterval(() => { if (document.hidden) return; view === 'orders' ? loadOrders(true) : load(true); }, 60000); }

  // ================= ORDERS =================
  let view = 'leads', otab = 'paid', oprog = '', oq = '', olist = [], STEPS = {};
  const OTABS = [['paid', 'Paid'], ['unpaid', 'Waiting for payment'], ['free', 'Free requests'], ['cancelled', 'Cancelled'], ['', 'All']];
  const PAY = { created: 'Not paid', pending: 'Payment started', paid: 'Paid', failed: 'Payment failed', cancelled: 'Cancelled' };
  const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
  const when = s => { const d = new Date(/Z$|[+-]\d\d:?\d\d$/.test(String(s)) ? s : String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? s : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  const isFree = o => !(Number(o.amount) > 0);
  const owa = o => `Hi ${o.contact?.name || ''}, this is BharatScheme about your ${o.title} (order ${o.id}).`;

  function setView(v) {
    view = v; $('#leadsview').hidden = v !== 'leads'; $('#ordersview').hidden = v !== 'orders';
    document.querySelectorAll('#views [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    $('#export').hidden = v !== 'leads';
    if (v === 'orders') loadOrders(); else load();
  }
  $('#views').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });

  async function loadOrders(quiet) {
    try {
      const qs = new URLSearchParams({ limit: 300 });
      if (otab === 'paid' || otab === 'cancelled') qs.set('status', otab);
      if (oprog) qs.set('progress', oprog); if (oq) qs.set('q', oq);
      const r = await api('/api/admin/orders?' + qs);
      STEPS = r.steps || {};
      if ($('#oprog').options.length === 1) Object.entries(STEPS).forEach(([k, v]) => $('#oprog').insertAdjacentHTML('beforeend', `<option value="${k}">${esc(v)}</option>`));
      let l = r.orders;
      if (otab === 'unpaid') l = l.filter(o => ['created', 'pending', 'failed'].includes(o.status) && !isFree(o));
      if (otab === 'free') l = l.filter(o => isFree(o) && o.status !== 'cancelled');
      olist = l;
      const s = r.stats || {};
      $('#ostats').innerHTML = [['open', 'Open (to do)', true], ['waiting', 'Waiting for customer'], ['unpaid', 'Not paid yet'], ['paid', 'Paid orders'], ['revenue', 'Collected', false, inr(s.revenue)]]
        .map(([k, lab, hot, val]) => `<div class="stat${hot ? ' hot' : ''}"><b>${val ?? (s[k] ?? 0)}</b><span>${lab}</span></div>`).join('');
      $('#opencount').hidden = !s.open; $('#opencount').textContent = s.open || '';
      $('#otabs').innerHTML = OTABS.map(([k, lab]) => `<button type="button" class="tab${otab === k ? ' on' : ''}" data-otab="${k}">${lab}</button>`).join('');
      if (view === 'orders') renderOrders();
    } catch (e) { if (e.message !== '401' && !quiet) toast('Could not load orders: ' + e.message); }
  }

  function renderOrders() {
    $('#oempty').hidden = olist.length > 0;
    $('#olist').innerHTML = olist.map(o => {
      const c = o.contact || {}, unpaid = o.status !== 'paid' && o.status !== 'cancelled' && !isFree(o);
      const log = (o.progress_log || []).slice().reverse();
      return `<article class="lead order${o.status === 'paid' && (!o.progress || o.progress === 'received') ? ' is-new' : ''}" data-oid="${esc(o.id)}">
        <div>
          <h3>${esc(c.name || 'No name')} <span class="pill">#${esc(o.id)}</span></h3>
          <div class="meta">${esc(when(o.created_at))}${o.state ? ' · ' + esc(o.state) : ''}</div>
          <div class="acts">
            ${c.phone ? `<a class="call" href="tel:+91${esc(c.phone)}">📞 ${esc(c.phone)}</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/91${esc(c.phone)}?text=${encodeURIComponent(owa(o))}">WhatsApp</a>` : ''}
            ${c.email ? `<a class="call" href="mailto:${esc(c.email)}">✉ ${esc(c.email)}</a>` : ''}
          </div>
        </div>
        <div>
          <div class="svc">${esc(o.title)} <span class="amt">${isFree(o) ? 'Free' : inr(o.amount)}</span> <span class="pay p-${esc(o.status)}">${isFree(o) && o.status === 'created' ? 'Free request' : PAY[o.status] || o.status}</span></div>
          <div class="det">${(o.items || []).map(i => `${esc(i.label)} ${inr(i.amount)}`).join(' · ')}</div>
          ${o.delivery_address ? `<div class="det">📦 ${esc(o.delivery_address)}</div>` : ''}
          ${o.draft && o.draft.hsrp ? `<div class="det">🚗 <b>${esc(o.draft.hsrp.regNo)}</b> · ${esc({ new: 'new plates', sticker: 'colour sticker only', replacement: 'replacement plate' }[o.draft.hsrp.need] || o.draft.hsrp.need)} · ${esc(o.draft.hsrp.fuel)} · chassis …${esc(o.draft.hsrp.chassis5)} · engine …${esc(o.draft.hsrp.engine5)} · ${o.draft.hsrp.homeFit ? 'home fitment' : 'fitment centre'}</div>` : ''}
          ${o.draft && o.draft.note ? `<div class="det">📝 ${esc(o.draft.note)}</div>` : ''}
          ${o.payment_ref ? `<div class="pg">Payment ref: ${esc(o.payment_ref)}</div>` : ''}
          ${o.has_draft && o.service === 'rent-agreement' ? `<button type="button" class="lnkb" data-act="draft">View agreement details</button><div class="draftbox" hidden></div>` : ''}
          ${log.length ? `<ul class="hist">${log.map(h => `<li><b>${esc(STEPS[h.step] || h.step)}</b> <span>${esc(when(h.at))}${h.by === 'team' ? '' : ' · auto'}</span>${h.note ? `<p>${esc(h.note)}</p>` : ''}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="side">
          ${o.status === 'cancelled' ? '<p class="muted">This order is cancelled.</p>' : `
          <label class="mini">Work step (customer sees this)</label>
          <select data-act="progress" aria-label="Work step">${Object.entries(STEPS).map(([k, v]) => `<option value="${k}"${k === (o.progress || 'received') ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>
          <textarea data-act="msg" maxlength="500" placeholder="Message to the customer (optional), e.g. Please send the tenant's Aadhaar on WhatsApp"></textarea>
          <label class="chk"><input type="checkbox" data-act="notify"${c.email ? ' checked' : ' disabled'}> Email the customer${c.email ? '' : ' (no email)'}</label>
          <button type="button" class="btn y" data-act="save">Save update</button>
          ${unpaid ? `<div class="row2"><button type="button" class="btn gh" data-act="markpaid">Mark paid (offline)</button><button type="button" class="btn gh" data-act="cancel">Cancel order</button></div>` : ''}`}
        </div>
      </article>`;
    }).join('');
  }

  async function patchOrder(id, body, okMsg) {
    try { const r = await api('/api/admin/orders/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(body) }); toast(okMsg + (r.mailed ? ' · email sent' : '')); loadOrders(true); }
    catch (e) { if (e.message !== '401') toast('Could not save: ' + e.message); }
  }
  const DK = [['kind', 'Type'], ['city', 'City'], ['state', 'State'], ['address', 'Property'], ['rent', 'Rent ₹'], ['deposit', 'Deposit ₹'], ['start', 'Start'], ['months', 'Months'], ['due', 'Rent due day'], ['notice', 'Notice (months)'], ['lockin', 'Lock-in (months)'], ['escalation', 'Yearly increase %'], ['furnished', 'Furnishing'], ['custom', 'Extra clauses']];
  $('#olist').addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'TEXTAREA' || b.type === 'checkbox') return;
    const card = b.closest('[data-oid]'), id = card.dataset.oid;
    if (b.dataset.act === 'save') {
      const msg = card.querySelector('[data-act=msg]').value.trim();
      b.disabled = true; await patchOrder(id, { progress: card.querySelector('[data-act=progress]').value, note: msg, notify: card.querySelector('[data-act=notify]').checked }, 'Update saved'); b.disabled = false;
    }
    if (b.dataset.act === 'markpaid') { const ref = prompt('Mark this order as paid. Payment reference (UPI ref / cash / note):', 'UPI '); if (ref === null) return; patchOrder(id, { status: 'paid', ref: ref.trim() || 'manual' }, 'Marked as paid'); }
    if (b.dataset.act === 'cancel') { if (!confirm('Cancel this order? The customer will see it as cancelled.')) return; patchOrder(id, { status: 'cancelled' }, 'Order cancelled'); }
    if (b.dataset.act === 'draft') {
      const box = card.querySelector('.draftbox'); if (!box.hidden) { box.hidden = true; return; }
      try {
        const r = await api('/api/admin/orders/' + encodeURIComponent(id)), d = r.order.draft || {};
        const ppl = (l, t) => (l || []).map((p, i) => `<div><small>${t} ${i + 1}</small><span>${esc(p.name)}${p.idType ? ' · ' + esc(p.idType) + (p.idNo ? ' ' + esc(p.idType === 'Aadhaar' ? 'XXXX XXXX ' + p.idNo : p.idNo) : '') : ''}<br>${esc(p.address || '')}</span></div>`).join('');
        box.innerHTML = DK.filter(([k]) => d[k]).map(([k, lab]) => `<div><small>${lab}</small><span>${esc(d[k])}</span></div>`).join('') + ppl(d.landlords, 'Landlord') + ppl(d.tenants, 'Tenant');
        box.hidden = false;
      } catch (err) { if (err.message !== '401') toast('Could not load details'); }
    }
  });
  $('#otabs').addEventListener('click', e => { const b = e.target.closest('[data-otab]'); if (!b) return; otab = b.dataset.otab; loadOrders(); });
  $('#oprog').addEventListener('change', e => { oprog = e.target.value; loadOrders(); });
  let oqt; $('#oq').addEventListener('input', e => { clearTimeout(oqt); oqt = setTimeout(() => { oq = e.target.value.trim(); loadOrders(); }, 300); });

  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); token = $('#tok').value.trim(); if (!token) return;
    try { await api('/stats'); } catch (err) { if (err.message !== '401' && err.status !== 503) { $('#lerr').textContent = 'Could not reach the server.'; return; } if (err.message === '401') return; }
    ($('#remember').checked ? localStorage : sessionStorage).setItem('bs_tok', token);
    start();
  });
  $('#logout').addEventListener('click', () => logout());
  $('#refresh').addEventListener('click', () => load());
  $('#export').addEventListener('click', async () => {
    try {
      const qs = new URLSearchParams(); if (tab) qs.set('status', tab); if (q) qs.set('q', q);
      const blob = await api('/export.csv?' + qs);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bharatscheme-leads-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { if (e.message !== '401') toast('Export failed'); }
  });
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; load(); });
  let qt; $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { q = e.target.value.trim(); load(); }, 300); });
  $('#list').addEventListener('change', e => {
    const el = e.target, id = el.closest('[data-id]')?.dataset.id; if (!id) return;
    if (el.dataset.act === 'status') { el.className = 's-' + el.value; update(id, { status: el.value }); }
  });
  $('#list').addEventListener('focusout', e => {
    const el = e.target; if (el.dataset.act !== 'notes') return;
    const id = el.closest('[data-id]').dataset.id, l = leads.find(x => x.id == id);
    if (l && (l.notes || '') !== el.value) update(id, { notes: el.value });
  });

  $('#smstest').addEventListener('click', async () => {
    const ph = prompt('Send a test OTP SMS to which mobile number?');
    if (!ph) return;
    try {
      const r = await api('/api/admin/sms-test', { method: 'POST', body: JSON.stringify({ phone: ph }) });
      alert((r.ok ? '✅ ' + r.result : '❌ ' + (r.error || 'Failed')) + '\n\nProvider: ' + r.provider + (r.balance ? '\nBalance: ' + JSON.stringify(r.balance) : '') + (r.provider_reply ? '\nProvider reply: ' + JSON.stringify(r.provider_reply) : ''));
    } catch (e) { if (e.message !== '401') alert('Could not run the test: ' + e.message); }
  });
  token ? start() : show('login');
})();
