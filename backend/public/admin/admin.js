(() => {
  const $ = s => document.querySelector(s);
  const API = location.origin + '/api/leads';
  const STATUS = { new: 'New', contacted: 'Contacted', in_progress: 'In progress', done: 'Done', closed: 'Closed' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let token = sessionStorage.getItem('bs_tok') || localStorage.getItem('bs_tok') || '';
  let tab = '', q = '', leads = [], timer = null, lastNew = null;

  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 2200); };

  async function api(path, opts = {}) {
    const r = await fetch(API + path, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) } });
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

  function start() { show('app'); load(); clearInterval(timer); timer = setInterval(() => document.hidden || load(true), 60000); }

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
