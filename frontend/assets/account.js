/* BharatScheme: login (mobile OTP or Google), checkout and order status pages. */
(() => {
  /* Firebase phone OTP */
const BS_FB = { apiKey: 'AIzaSyBMREau36B0A5pIkiwYdTd4z7OVGm3dzdQ', authDomain: 'bharat-scheme.firebaseapp.com', projectId: 'bharat-scheme', appId: '1:242128034455:web:9eeef27c565ff4000c27d2' };
let bsFbReady = null, bsFbConfirm = null, bsFbCap = null;
function bsLoadFb() {
  return bsFbReady = bsFbReady || new Promise((ok, no) => {
    const v = '13.5.1';
    const add = s => new Promise((r, j) => { const e = document.createElement('script'); e.src = s; e.onload = r; e.onerror = j; document.head.appendChild(e); });
    add(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`)
      .then(() => add(`https://www.gstatic.com/firebasejs/${v}/firebase-auth-compat.js`))
      .then(() => { firebase.initializeApp(BS_FB); ok(firebase.auth()); })
      .catch(e => { bsFbReady = null; no(e); });
  });
}
async function fbSend(phone) {
  try {
    const auth = await bsLoadFb();
    try { bsFbCap && bsFbCap.clear(); } catch (_) { }
    let box = document.getElementById('bsfbcap');
    if (!box) { box = document.createElement('div'); document.body.appendChild(box); }
    box.remove(); box = document.createElement('div'); box.id = 'bsfbcap'; document.body.appendChild(box);
    bsFbCap = new firebase.auth.RecaptchaVerifier('bsfbcap', { size: 'invisible' });
    bsFbConfirm = await auth.signInWithPhoneNumber('+91' + phone, bsFbCap);
    return { ok: true, resendIn: 30 };
  } catch (e) {
    const c = e && e.code;
    return { ok: false, error: c === 'auth/too-many-requests' ? 'Too many tries. Please wait a few minutes and try again.' : c === 'auth/invalid-phone-number' ? 'Please enter a valid 10-digit mobile number.' : 'Could not send the code. Please try again.' };
  }
}
async function fbVerify(code) {
  try {
    const cred = await bsFbConfirm.confirm(code);
    const idToken = await cred.user.getIdToken();
    const r = await api('/api/auth/firebase', { method: 'POST', body: { idToken, src: window.bsSrc ? window.bsSrc() : null } });
    try { await firebase.auth().signOut(); } catch (_) { }
    return r;
  } catch (e) {
    return { ok: false, error: e && e.code === 'auth/invalid-verification-code' ? 'Wrong code.' : 'This code has expired. Please ask for a new one.' };
  }
}
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => (Number(n) < 0 ? '−₹' : '₹') + Math.abs(Number(n || 0)).toLocaleString('en-IN');
const C = typeof CFG !== 'undefined' ? CFG : {};
let API = (C.api || '').replace(/\/$/, '');
try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('bs_api_override')) API = localStorage.getItem('bs_api_override'); } catch (_) { }

async function api(path, { method = 'GET', body } = {}) {
  let r;
  try { r = await fetch(API + path, { method, credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); }
  catch (_) { return { status: 0, ok: false, error: 'Could not reach our server. Check your internet and try again.' }; }
  const j = await r.json().catch(() => ({}));
  // remember who is logged in so the site header can show "My account" (see site.js)
  try {
    if (/\/api\/auth\/me$/.test(path) && r.ok && j.user) localStorage.setItem('bs_me', JSON.stringify({ name: j.user.name, email: j.user.email }));
    if ((/\/api\/auth\/me$/.test(path) && r.status === 401) || /\/api\/auth\/logout$/.test(path)) localStorage.removeItem('bs_me');
    if (/\/api\/auth\/(me|logout)$/.test(path)) sessionStorage.removeItem('bs_me_chk');
  } catch (_) { }
  return { status: r.status, ...j, ok: r.ok && j.ok !== false };
}
const safeNext = n => (n && /^\/(?!\/)[\w\-/?=&%.]*$/.test(n)) ? n : '/dashboard';
const nextUrl = () => safeNext(new URLSearchParams(location.search).get('next'));
const waLink = text => /^\d{10,15}$/.test(C.whatsapp || '') ? `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}` : '';
function loadScript(src) { return new Promise((ok, no) => { if ($(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); }); }
// PayU: post a form to PayU's payment page; Razorpay: open its window here; Cashfree: open its checkout
async function startPay(p) {
  if (p && p.gateway === 'razorpay') return payWithRazorpay(p);
  if (p && p.gateway === 'payu') {
    const f = document.createElement('form'); f.method = 'POST'; f.action = p.action; f.style.display = 'none';
    Object.entries(p.fields || {}).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
    document.body.appendChild(f); f.submit();
    return new Promise(() => { });
  }
  return payWithCashfree(p);
}
// Razorpay Standard Checkout. Success -> our server checks the signature -> order status page.
// Closing the window (or a failed attempt) rejects, so the caller can show a message and a Try again button.
// Coupon box on the checkout pages. The server checks the code again when the order is placed.
function couponBox(root, service, baseTotal, repaint) {
  const st = { code: '', off: 0, base: 0, recheck() { if (st.code && baseTotal() !== st.base) check(st.code, true); } };
  const box = root && root.querySelector('[data-cpbox]'); if (!box) return st;
  const msg = box.querySelector('.cpmsg'), inp = box.querySelector('.cpin'), link = box.querySelector('.cplink');
  const clear = () => { st.code = ''; st.off = 0; msg.className = 'cpmsg'; msg.textContent = ''; };
  async function check(code, quiet) {
    code = String(code || '').trim(); if (!code) { inp.focus(); return; }
    const btn = box.querySelector('.cpbtn'); btn.disabled = true;
    const base = baseTotal(), r = await api('/api/orders/coupon', { method: 'POST', body: { code, service, total: base } });
    btn.disabled = false;
    if (!r.ok) { clear(); msg.className = 'cpmsg bad'; msg.textContent = r.error || 'This coupon is not valid.'; }
    else { st.code = r.code; st.off = r.discount; st.base = base; msg.className = 'cpmsg ok'; msg.innerHTML = `✓ <b>${esc(r.code)}</b> applied, you save ${inr(r.discount)} <button type="button" class="cprm">Remove</button>`; if (!quiet) inp.blur(); }
    repaint();
  }
  link.addEventListener('click', () => { link.hidden = true; box.querySelector('.cprow').hidden = false; inp.focus(); });
  box.querySelector('.cpbtn').addEventListener('click', () => check(inp.value));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(inp.value); } });
  inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  msg.addEventListener('click', e => { if (e.target.closest('.cprm')) { clear(); inp.value = ''; repaint(); } });
  return st;
}
// a "Coupon" line under the summary, and the totals after the discount
// Government fee rows under the order summary: shown, not charged now
function govRows(sumSel, fee, cp, gov, label, note) {
  const net = Math.max(0, fee - (cp && cp.off || 0));
  $(sumSel).insertAdjacentHTML('beforeend', `<div class="govl"><span>${label}<small>${note}</small></span><b>${gov ? inr(gov) : '—'}</b></div><div class="govt"><span>Total fee</span><b>${inr(net + (gov || 0))}</b></div>`);
}
function paintCoupon(sumSel, base, cp, prefix = '', extra = 0) {
  if (cp && cp.off) $(sumSel).insertAdjacentHTML('beforeend', `<div class="cpline"><span>Coupon ${esc(cp.code)}</span><b>−${inr(cp.off)}</b></div>`);
  $$('[data-total]').forEach(x => { x.textContent = prefix + inr(Math.max(0, base - (cp && cp.off || 0)) + extra); });
}

// closed the payment window: go to the order's status page with the reason
function leftPay(orderId, e) {
  try { if (e && e.message && !/^load /.test(e.message)) sessionStorage.setItem('bs_pay_msg', e.message); } catch (_) { }
  location.href = '/rent-agreement-order?order_id=' + encodeURIComponent(orderId) + '&pay=cancelled';
}
async function payWithRazorpay(p) {
  await loadScript('https://checkout.razorpay.com/v1/checkout.js');
  const bsId = (p.notes || {}).bs_order;
  const statusPage = () => { location.href = '/rent-agreement-order?order_id=' + encodeURIComponent(bsId); };
  return new Promise((resolve, reject) => {
    let lastErr = '';
    const rzp = new window.Razorpay({
      key: p.key, order_id: p.order_id, amount: p.amount, currency: p.currency, name: p.name, description: p.description,
      prefill: p.prefill, notes: p.notes, theme: p.theme,
      handler: async resp => {
        // the status page asks the server again, so even if this call fails the payment is not lost
        try { await api('/api/payments/razorpay/verify', { method: 'POST', body: { order: bsId, razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature } }); } catch (_) { }
        statusPage(); resolve();
      },
      modal: { confirm_close: true, ondismiss: () => reject(Object.assign(new Error(lastErr ? `Payment failed: ${lastErr} You can try again.` : 'Payment was cancelled. You can pay any time from this page.'), { cancelled: !lastErr })) }
    });
    rzp.on('payment.failed', r => { lastErr = ((r && r.error && r.error.description) || 'the bank declined it.').replace(/\.?$/, '.'); });
    rzp.open();
  });
}
async function payWithCashfree(p) {
  await loadScript('https://sdk.cashfree.com/js/v3/cashfree.js');
  const cf = window.Cashfree({ mode: p.mode === 'production' ? 'production' : 'sandbox' });
  return cf.checkout({ paymentSessionId: p.sessionId, redirectTarget: '_self' });
}

/* ============ LOGIN / CREATE ACCOUNT ============ */
const L = $('#login');
if (L) {
  let target = '', mode = 'phone', timer = null, opts = {};
  const qs0 = new URLSearchParams(location.search);
  const msg = (t, ok) => { const m = $('#lmsg'); m.textContent = t || ''; m.className = 'lmsg' + (ok ? ' ok' : ''); };
  const busy = (b, on, label) => { if (b.dataset.h === undefined) b.dataset.h = b.innerHTML; b.disabled = on; if (on) { b.textContent = label || b.textContent; b.classList.add('isbusy'); } else { b.innerHTML = b.dataset.h; b.classList.remove('isbusy'); } };
  const nx = qs0.get('next') || '';
  if (/rent-agreement-checkout/.test(nx)) {
    let kind = 'Residential'; try { kind = (JSON.parse(localStorage.getItem('bs_rent_builder_v2') || '{}').kind) || kind; } catch (_) { }
    $('#lsteps').hidden = false; $('#ltitle').innerHTML = `Your ${esc(kind)} Rent Agreement is ready <span class="lok">✓</span>`;
    $('#lctx').hidden = false; $('#lctx').textContent = 'Log in to review and complete your order';
  } else if (/^\/apply\?s=/.test(nx)) {
    const sl = new URLSearchParams(nx.split('?')[1]).get('s') || '';
    const t = ((window.SITE_IDX_ALL || {}).en || []).find(x => x.u === '/service-' + sl || (sl === 'hsrp-number-plate' && x.u === '/hsrp'));
    $('#lsteps').hidden = false; $('#lstep1lbl').textContent = 'Service';
    $('#ltitle').textContent = t ? `Apply for ${t.t}` : 'Almost there';
    $('#lctx').hidden = false; $('#lctx').textContent = 'Log in to fill your details and complete your order';
  }
  if (qs0.get('signup')) { if ($('#lsteps').hidden) $('#ltitle').textContent = 'Create your free account'; $('#lnew').innerHTML = 'Already have an account? <a href="/login' + (qs0.get('next') ? '?next=' + encodeURIComponent(qs0.get('next')) : '') + '">Log in</a>. It works the same way.'; document.title = 'Create account | BharatScheme'; }
  else if (qs0.get('next')) { $('#lsignup').href = '/login?signup=1&next=' + encodeURIComponent(qs0.get('next')); }
  // which form shows: 'phone', 'email' or the code step
  const show = which => {
    $('#lstep1').hidden = which !== 'phone'; $('#lemailf').hidden = which !== 'email'; $('#lstep2').hidden = which !== 'code';
    $('#touse_email').hidden = false; $('#touse_phone').hidden = false;
    const tabs = $('#ltabs'); if (tabs) { tabs.hidden = which === 'code'; if (which !== 'code') tabs.dataset.on = which; tabs.querySelectorAll('[data-m]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.m === which))); }
    const code = which === 'code'; $('#lnew').hidden = code; if (opts.google !== undefined) { $('#lor').hidden = code; $('#lgoogle').hidden = code; }
    msg(''); if (code) $('#lcode').focus(); if (which === 'email') $('#lemail').focus();
  };

  (async () => {
    const me = await api('/api/auth/me');
    if (me.ok) { location.replace(nextUrl()); return; }
    const o = await api('/api/auth/options'); opts = o.ok ? o : {}; window.bsUseFb = !!o.firebase;
    $('#lload').hidden = true;
    // Always show every option. Anything not switched on yet explains itself when used.
    opts = { otp: true, email: true, google: !!(o.google && o.googleClientId), live: o };
    $('#lotp').hidden = false; mode = (o.ok && !o.otp && o.email) ? 'email' : 'phone'; show(mode);
    if (o.otpChannel === 'call') { const sb = $('#lsend'); if (sb) sb.innerHTML = 'Get code by phone call<span aria-hidden="true">→</span>'; }
    $('#lor').hidden = false; $('#lgoogle').hidden = false;
    if (!opts.google) $('#gbtn').innerHTML = '<button type="button" class="gfake" id="gfake"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2.1 5-4.4 6.6v5.5h7.1C42.6 36.8 45 31.2 45 24.5z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.8-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10l7.3-5.7z"/><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.1 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>' + (qs0.get('signup') ? 'Sign up with Google' : 'Continue with Google') + '</button>';
    $('#gfake')?.addEventListener('click', () => notReady('Google sign-in'));
    if (o.google && o.googleClientId) {
      $('#lgoogle').hidden = false; $('#lor').hidden = !(o.otp || o.email);
      try {
        await loadScript('https://accounts.google.com/gsi/client');
        google.accounts.id.initialize({ client_id: o.googleClientId, callback: async resp => {
          msg('Signing you in…', true);
          const r = await api('/api/auth/google', { method: 'POST', body: { credential: resp.credential, src: window.bsSrc ? window.bsSrc() : null } });
          if (r.ok) location.replace(nextUrl()); else msg(r.error || 'Google sign-in failed.');
        } });
        google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', shape: 'rectangular', text: qs0.get('signup') ? 'signup_with' : 'continue_with', logo_alignment: 'center', width: Math.min(400, $('#gbtn').clientWidth || 320) });
      } catch (_) { $('#lgoogle').hidden = true; $('#lor').hidden = true; }
    }
  })();

  function notReady(what) {
    const w = waLink('Hi BharatScheme, I want to create an account / place an order.');
    const m = $('#lmsg'); m.className = 'lmsg';
    m.innerHTML = `${esc(what)} is being switched on in the next few days.` + (w ? ` Meanwhile, <a href="${w}" target="_blank" rel="noopener">continue on WhatsApp</a> and we'll help you right away.` : ' Please try again soon.');
  }
  $('#lphone').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); });
  $('#touse_email').addEventListener('click', () => { mode = 'email'; show('email'); });
  $('#touse_phone').addEventListener('click', () => { mode = 'phone'; show('phone'); $('#lphone').focus(); });
  // 6 code boxes drawn over the one real input
  const paintOtp = () => {
    const inp = $('#lcode'), v = inp.value, foc = document.activeElement === inp;
    $$('#otpc i').forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('f', !!v[i]); c.classList.toggle('on', foc && i === Math.min(v.length, 5)); });
  };
  ['input', 'focus', 'blur', 'keyup', 'click'].forEach(ev => $('#lcode').addEventListener(ev, paintOtp));
  new MutationObserver(paintOtp).observe($('#lstep2'), { attributes: true });
  // the floating cards follow the pointer a little
  const stage = $('.lstage'), hero = $('#lhero');
  if (stage && hero && matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    let raf = 0;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { stage.style.setProperty('--mx', x.toFixed(3)); stage.style.setProperty('--my', y.toFixed(3)); });
    });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--mx', 0); stage.style.setProperty('--my', 0); });
  }
  $('#ltabs')?.addEventListener('click', e => { const t = e.target.closest('[data-m]'); if (!t) return; mode = t.dataset.m; show(mode); if (mode === 'phone') $('#lphone').focus(); });
  async function send() {
    let path, body, label;
    if (mode === 'phone') {
      const p = $('#lphone').value.replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(p)) { msg('Please enter a valid 10-digit mobile number.'); $('#lphone').focus(); return; }
      target = p; path = '/api/auth/otp/send'; body = { phone: p }; label = '+91 ' + p.replace(/(\d{5})(\d{5})/, '$1 $2');
    } else {
      const em = $('#lemail').value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { msg('Please enter a valid email address.'); $('#lemail').focus(); return; }
      target = em; path = '/api/auth/email/send'; body = { email: em }; label = em;
    }
    const b = mode === 'phone' ? $('#lsend') : $('#lesend'); busy(b, true, 'Sending…');
    const r = (mode === 'phone' && window.bsUseFb) ? await fbSend(target) : await api(path, { method: 'POST', body });
    busy(b, false);
    if (r.status === 503) { notReady(mode === 'phone' ? 'Login with mobile OTP' : 'Login with email'); return; }
    if (!r.ok) { msg(r.error || 'Could not send the code.'); return; }
    const call = mode === 'phone' && r.channel === 'call';
    $('#lsent').innerHTML = mode === 'email' ? `We've emailed a 6-digit code to <b>${esc(label)}</b>`
      : call ? `📞 We're calling <b>${esc(label)}</b> now. Please answer the call and note the 6-digit code it reads out.`
      : `We've sent a 6-digit code to <b>${esc(label)}</b> by SMS or a phone call. If your phone rings, please answer it: the call reads out your code.`;
    $('#lhelp').textContent = mode === 'email' ? 'Check your inbox and spam folder. No code? Sign in with your phone number instead.'
      : call ? 'The call usually comes within a few seconds. Missed it? Tap resend after the timer, or continue with Google.'
      : 'It can take up to a minute. Missed it? Tap resend after the timer, or continue with Google.';
    $('#lcode').value = ''; show('code'); paintOtp(); countdown(r.resendIn || 30);
  }
  function countdown(s) {
    clearInterval(timer); const b = $('#lresend'); b.disabled = true;
    const tick = () => { b.textContent = s > 0 ? `Resend in ${s}s` : 'Resend code'; if (s-- <= 0) { clearInterval(timer); b.disabled = false; } };
    tick(); timer = setInterval(tick, 1000);
  }
  async function verify() {
    const code = $('#lcode').value.replace(/\D/g, '');
    if (code.length !== 6) { msg('Please enter the 6-digit code.'); $('#lcode').focus(); return; }
    const b = $('#lverify'); busy(b, true, 'Checking…');
    const r = mode === 'phone' ? (window.bsUseFb ? await fbVerify(code) : await api('/api/auth/otp/verify', { method: 'POST', body: { phone: target, code, src: window.bsSrc ? window.bsSrc() : null } }))
      : await api('/api/auth/email/verify', { method: 'POST', body: { email: target, code, src: window.bsSrc ? window.bsSrc() : null } });
    if (r.ok) { msg('Done. Taking you in…', true); location.replace(nextUrl()); return; }
    busy(b, false); msg(r.error || 'Wrong code.'); $('#lcode').value = ''; $('#lcode').focus(); paintOtp(); const w = $('.otpw'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
  }
  $('#lstep1').addEventListener('submit', e => { e.preventDefault(); send(); });
  $('#lemailf').addEventListener('submit', e => { e.preventDefault(); send(); });
  $('#lstep2').addEventListener('submit', e => { e.preventDefault(); verify(); });
  $('#lresend').addEventListener('click', () => send());
  $('#lchange').addEventListener('click', () => { clearInterval(timer); show(mode); });
  $('#lcode').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); msg(''); if (e.target.value.length === 6) verify(); });
}

/* ============ CHECKOUT ============ */
const CO = $('#checkout');
if (CO) {
  const FALLBACK = { title: 'Rent Agreement', base: [{ key: 'drafting', label: 'Drafting and legal check', amount: 349 }, { key: 'platform', label: 'Platform fee', amount: 49 }],
    addons: { doorstep: { label: 'Doorstep delivery', amount: 149 }, notary: { label: 'Notary', amount: 199 }, police: { label: 'Tenant police verification', amount: 299 } } };
  let P = FALLBACK, user = null, payReady = false;
  let draft = null; try { draft = JSON.parse(localStorage.getItem('bs_rent_builder_v2') || 'null'); } catch (_) { }
  const chosen = new Set(); try { (JSON.parse(sessionStorage.getItem('bs_co_addons') || '[]')).forEach(k => chosen.add(k)); } catch (_) { }
  const qs = new URLSearchParams(location.search);
  if (/doorstep/i.test(qs.get('delivery') || '') || /Printed/i.test(draft?.delivery || '')) chosen.add('doorstep');
  if (draft?.police) chosen.add('police');

  const signers = () => Math.max(2, ((draft?.landlords || []).filter(p => p.name).length + (draft?.tenants || []).filter(p => p.name).length));
  const line = k => { const a = P.addons[k]; return a.perSigner ? a.amount * signers() : a.amount; };
  const total = () => P.base.reduce((s, b) => s + b.amount, 0) + [...chosen].reduce((s, k) => s + (P.addons[k] ? line(k) : 0), 0);

  let cp = { off: 0 };
  function render() {
    $$('[data-addon]').forEach(card => {
      const k = card.dataset.addon, a = P.addons[k], on = chosen.has(k);
      if (!a) { card.hidden = true; return; }
      card.classList.toggle('on', on);
      card.querySelector('.coadd').innerHTML = on ? '✓ Added' : `+ Add ${inr(a.amount)}${a.perSigner ? '/signer' : ''}`;
      card.querySelector('.corm').hidden = !on;
    });
    $('#codeliv').hidden = !chosen.has('doorstep');
    const rows = [...P.base.map(b => [b.label, inr(b.amount)]), ...[...chosen].filter(k => P.addons[k]).map(k => [P.addons[k].label + (P.addons[k].perSigner ? ` × ${signers()}` : ''), inr(line(k))])];
    rows.push([`Stamp duty (${esc(draft.state || 'your state')})`, '<em>At actual, later</em>']);
    $('#cosum').innerHTML = rows.map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join('');
    paintCoupon('#cosum', total(), cp);
    try { sessionStorage.setItem('bs_co_addons', JSON.stringify([...chosen])); } catch (_) { }
  }

  (async () => {
    if (!draft || !draft.address || !draft.rent) { location.replace('/rent-agreement-create'); return; }
    const me = await api('/api/auth/me');
    if (me.status === 401) { location.replace('/login?next=' + encodeURIComponent('/rent-agreement-checkout' + location.search)); return; }
    if (!me.ok) { $('#coerr').textContent = me.error || 'Could not reach our server. Please refresh the page.'; }
    user = me.user || null;
    const pr = await api('/api/orders/prices');
    if (pr.ok && pr.prices?.['rent-agreement']) { P = pr.prices['rent-agreement']; payReady = !!pr.payments; }
    $('#coload').hidden = true; CO.hidden = false; $('#cobar').hidden = false;
    const kind = `${draft.kind || 'Residential'} Rent Agreement`;
    $$('[data-kind]').forEach(x => { x.textContent = kind; });
    $$('[data-state]').forEach(x => { x.textContent = draft.state || 'your state'; });
    // contact
    const tenant = (draft.tenants || [])[0] || {};
    $('#coname').value = user?.name || tenant.name || '';
    if (user?.phone) { $('#cophone').value = user.phone; $('#cophone').readOnly = true; $('#cophonev').hidden = false; }
    $('#coemail').value = user?.email || '';
    $('#cowho').textContent = user?.phone ? '+91 ' + user.phone : (user?.email || '');
    $('#codaddr').value = sessionStorage.getItem('bs_co_addr') || '';
    // thumbnail of page 1
    if (window.BSRent) { const host = $('#cothumb'); window.BSRent.render(host, draft, 'Draft'); [...host.children].slice(1).forEach(x => x.remove()); const sc = host.parentElement.clientWidth / 794; host.style.transform = `scale(${sc})`; }
    cp = couponBox(CO, 'rent-agreement', total, render);
    if (!payReady) $('#copaynote').textContent = pr.upi ? 'Place the order, then pay by UPI (PhonePe, Google Pay, Paytm) on the next page.' : 'Online payment is being set up. Place the order and we will call you to complete payment.';
    render();
  })();

  CO.addEventListener('click', e => {
    const card = e.target.closest('[data-addon]');
    if (!card || e.target.closest('textarea,input')) return;
    const k = card.dataset.addon;
    if (e.target.closest('.corm')) chosen.delete(k); else if (e.target.closest('.coadd')) chosen.has(k) ? chosen.delete(k) : chosen.add(k); else return;
    render(); cp.recheck && cp.recheck();
  });
  $('#copay2').addEventListener('click', () => { $('#copay').scrollIntoView({ block: 'center' }); $('#copay').click(); });
  $('#codaddr').addEventListener('input', e => { try { sessionStorage.setItem('bs_co_addr', e.target.value); } catch (_) { } });
  $('#cosame')?.addEventListener('click', () => { $('#codaddr').value = draft.address || ''; $('#codaddr').dispatchEvent(new Event('input')); });
  $('#cologout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); location.replace('/login?next=' + encodeURIComponent('/rent-agreement-checkout')); });

  $('#copay').addEventListener('click', async () => {
    const err = $('#coerr'); err.textContent = '';
    const name = $('#coname').value.trim(), phone = $('#cophone').value.replace(/\D/g, '').slice(-10), email = $('#coemail').value.trim();
    if (name.length < 2) { err.textContent = 'Please enter your name.'; $('#coname').focus(); return; }
    if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = 'Please enter a valid 10-digit mobile number.'; $('#cophone').focus(); return; }
    if (chosen.has('doorstep') && $('#codaddr').value.trim().length < 10) { err.textContent = 'Please enter the delivery address.'; $('#codaddr').focus(); return; }
    const b = $('#copay'); b.disabled = true; const old = b.innerHTML; b.textContent = 'Creating your order…';
    const r = await api('/api/orders', { method: 'POST', body: { service: 'rent-agreement', draft, addons: [...chosen], coupon: cp.code || '', contact: { name, phone, email }, deliveryAddress: $('#codaddr').value, src: window.bsSrc ? window.bsSrc() : null } });
    if (!r.ok) { b.disabled = false; b.innerHTML = old; err.textContent = r.error || 'Could not create the order.'; if (r.status === 401) location.replace('/login?next=/rent-agreement-checkout'); return; }
    if (!r.payment) { location.href = '/rent-agreement-order?order_id=' + encodeURIComponent(r.order.id); return; }
    b.textContent = 'Opening secure payment…';
    try { await startPay(r.payment); }
    catch (e) { leftPay(r.order.id, e); }
  });
}

/* ============ ORDER STATUS ============ */
const OS = $('#orderst');
if (OS) {
  const qsO = new URLSearchParams(location.search), id = qsO.get('order_id') || '';
  const left = qsO.get('pay') === 'cancelled'; // came back from a closed payment window
  let tries = left ? 6 : 0;
  async function load() {
    const r = await api('/api/orders/' + encodeURIComponent(id));
    if (r.status === 401) { location.replace('/login?next=' + encodeURIComponent(location.pathname + location.search)); return; }
    $('#osload').hidden = true;
    if (!r.ok) { show('missing', {}); return; }
    const o = r.order;
    if (o.status === 'paid') { adsConversion(o); return show('paid', o); }
    if (o.status === 'created' && !r.canPay) return show('saved', o);
    if ((o.status === 'pending' || o.status === 'created') && tries < 6) { show('checking', o); tries++; setTimeout(load, 4000); return; }
    show(r.canPay ? 'unpaid' : 'failed', o, r);
    if (left) $('#oserr').textContent = sessionStorage.getItem('bs_pay_msg') || 'Payment was not completed. You can try again.';
    sessionStorage.removeItem('bs_pay_msg');
  }
  // Google Ads purchase conversion: once per paid order, with the real amount.
  function adsConversion(o) {
    try {
      const amt = Number(o.amount) || 0, key = 'bs_conv_' + o.id;
      if (!(amt > 0) || !window.gtag || !window.BS_ADS || localStorage.getItem(key)) return;
      [].concat(window.BS_ADS.purchase).forEach(to => window.gtag('event', 'conversion', { send_to: to, value: amt, currency: 'INR', transaction_id: String(o.id) }));
      localStorage.setItem(key, '1');
    } catch (e) { /* tracking must never break the page */ }
  }
  function show(kind, o) {
    $$('[data-os]').forEach(x => { x.hidden = x.dataset.os !== kind; });
    $$('[data-oid]').forEach(x => { x.textContent = o.id || id; });
    $$('[data-oamt]').forEach(x => { x.textContent = inr(o.amount); });
    $$('[data-os=failed] a.btn.y').forEach(a => { a.href = o.service && o.service !== 'rent-agreement' ? '/apply?s=' + encodeURIComponent(o.service) : '/rent-agreement-checkout'; });
    $$('[data-otitle]').forEach(x => { x.textContent = o.title || 'Rent Agreement'; });
    $$('[data-oup]').forEach(a => { if (o.id) a.href = '/my-order?id=' + encodeURIComponent(o.id) + '&upload=1'; });
    if (o.items) $('#ositems').innerHTML = o.items.map(l => `<div><span>${esc(l.label)}</span><b>${inr(l.amount)}</b></div>`).join('') + `<div class="tot"><span>Total paid</span><b>${inr(o.amount)}</b></div>`;
    const w = waLink(`Hi BharatScheme, about my order ${o.id || id}.`);
    $$('[data-owa]').forEach(a => { if (w) a.href = w; else a.hidden = true; });
  }
  $$('[data-retry]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true; b.textContent = 'Opening payment…';
    const r = await api(`/api/orders/${encodeURIComponent(id)}/pay`, { method: 'POST' });
    if (r.paid) return load();
    if (!r.ok) { b.disabled = false; b.textContent = 'Try again'; $('#oserr').textContent = r.error || 'Could not open payment.'; return; }
    try { await startPay(r.payment); } catch (e) { b.disabled = false; b.textContent = 'Try again'; if (e && e.message && !/^load /.test(e.message)) $('#oserr').textContent = e.message; }
  }));
  if (!id) show('missing', {}); else load();
}

/* ============ APPLY ONLINE (any service) ============ */
const AP = $('#applyw');
if (AP) {
  const DATA = window.BS_SVC || { s: {}, d: {} };
  const qsA = new URLSearchParams(location.search);
  const slug = (qsA.get('s') || qsA.get('service') || '').trim().toLowerCase(); // ?service= also works
  const svc = DATA.s[slug];
  const ICON = { Identity: '🪪', Transport: '🚗', Passport: '🛂', Business: '🏢', Money: '💰', Legal: '⚖️', Certificates: '📜', Schemes: '🏛️', Safety: '🛡️' };
  (async () => {
    if (!svc) { $('#coload').hidden = true; $('#apmissing').hidden = false; return; }
    if (slug === 'rent-agreement') { location.replace('/rent-agreement-create'); return; }
    const [me, pr] = await Promise.all([api('/api/auth/me'), api('/api/orders/prices')]);
    if (me.status === 401) { location.replace('/login?next=' + encodeURIComponent('/apply?s=' + slug)); return; }
    const user = me.user || {};
    const live = pr.ok && pr.services && pr.services[slug] ? pr.services[slug] : svc; // the server's price wins
    const payReady = pr.ok && pr.payments;
    const fee = Number(live.fee) || 0;
    const svcUrl = slug === 'hsrp-number-plate' ? '/hsrp' : '/service-' + slug;
    $('#coload').hidden = true; AP.hidden = false; $('#apbar').hidden = false;
    document.title = `Apply for ${svc.title} | BharatScheme`;
    $$('[data-st]').forEach(x => { x.textContent = svc.title; });
    $('#apback').href = svcUrl; $('#aplink').href = svcUrl;
    $('#apic').textContent = ICON[svc.cat] || '📄';
    $$('[data-total]').forEach(x => { x.textContent = fee ? inr(fee) : 'Free'; });
    const rows = (fee ? [[`Our service fee`, inr(fee)]] : [['Our help', 'Free']]).concat([['Government fee, if any', '<em>At actual, later</em>']]);
    const paintSvc = () => { $('#apsum').innerHTML = rows.map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join(''); if (fee) paintCoupon('#apsum', fee, apCp); };
    paintSvc();
    if (fee) apCp = couponBox(AP, slug, () => HS ? hsrpTotal : fee, () => HS ? hsrpPrice() : llPaint ? llPaint() : fmPaint ? fmPaint() : paintSvc()); else { const cb = AP.querySelector('[data-cpbox]'); if (cb) cb.hidden = true; }
    if (slug === 'hsrp-number-plate' && live.packages) setupHsrp(live);
    if (slug === 'learner-licence') setupLL(fee, paintSvc);
    if (slug === 'gst-registration') $('#apgov').textContent = 'No government fee: GST registration is free on the GST portal';
    if ((window.BS_FORMS || {})[slug]) setupForm(window.BS_FORMS[slug], fee);
    if (!fee) { $('#aptotl').textContent = 'Total'; $('#apbarl').textContent = 'Total'; $('#apstep2').textContent = 'Submit request'; $('.cosub').textContent = 'Share a few details. Our help for this is free.'; $('#appaytxt').textContent = 'Submit request'; $('#appay2').textContent = 'Submit →'; $('#appm').textContent = 'No payment needed. We call you to help.'; $('#apgov').textContent = 'We help you file it, no charge'; }
    else if (!payReady) $('#appm').textContent = pr.upi ? 'Place the order, then pay by UPI (PhonePe, Google Pay, Paytm) on the next page.' : 'Online payment is being set up. Place the order and we will call you to complete payment.';
    const docs = DATA.d[slug] || [];
    if (docs.length) { $('#apdocs').hidden = false; $('#apdoclist').innerHTML = docs.map(d => `<li>${esc(d)}</li>`).join(''); }
    $('#apname').value = user.name || '';
    if (user.phone) { $('#apphone').value = user.phone; $('#apphone').readOnly = true; $('#apphonev').hidden = false; }
    $('#apemail').value = user.email || '';
    if (slug === 'trademark-registration') { try { const b = sessionStorage.getItem('bs_tm_brand'); if (b && !$('#apnote').value) $('#apnote').value = 'Brand name: ' + b; } catch (_) { } }
    $('#apwho').textContent = user.phone ? '+91 ' + user.phone : (user.email || '');
  })();
  // Shows a problem next to the field it is about, and as a short message on screen
  let toastT;
  function fieldErr(msg, el) {
    $('#aperr').textContent = msg;
    const t = $('#aptoast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4000);
    const e = typeof el === 'string' ? AP.querySelector(el) : el;
    if (!e) return;
    const f = e.closest('.fld');
    if (f) { f.classList.add('bad'); let m = f.querySelector(':scope > .fmsg'); if (!m) { m = document.createElement('small'); m.className = 'fmsg'; f.appendChild(m); } m.textContent = msg; }
    (f || e).scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(() => { try { e.focus({ preventScroll: true }); } catch (_) { } }, 350);
  }
  const clearBad = e => { const f = e.target.closest && e.target.closest('.fld.bad'); if (f) { f.classList.remove('bad'); const m = f.querySelector(':scope > .fmsg'); if (m) m.remove(); $('#aperr').textContent = ''; } };
  AP.addEventListener('input', clearBad); AP.addEventListener('change', clearBad);
  async function go() {
    const err = $('#aperr'); err.textContent = '';
    const name = $('#apname').value.trim(), phone = $('#apphone').value.replace(/\D/g, '').slice(-10), state = $('#apstate').value, email = $('#apemail').value.trim();
    if (name.length < 2) return fieldErr('Please enter your name.', '#apname');
    if (!/^[6-9]\d{9}$/.test(phone)) return fieldErr('Please enter a valid 10-digit mobile number.', '#apphone');
    if (!state) return fieldErr('Please select your state.', '#apstate');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fieldErr('Please enter a valid email, or leave it empty.', '#apemail');
    let form;
    if (FM) { form = formValues(); if (form.error) return fieldErr(form.error, form.el); form = form.values; }
    let ll;
    if (LL) { ll = llDetails(); if (ll.error) return fieldErr(ll.error, ll.el); delete ll.error; }
    let hsrp;
    if (HS) { hsrp = hsrpDetails(); if (hsrp.error) return fieldErr(hsrp.error, hsrp.el); delete hsrp.error; }
    const b = $('#appay'); b.disabled = true; const old = b.innerHTML; b.textContent = 'Placing your order…';
    const r = await api('/api/orders', { method: 'POST', body: { service: slug, state, note: $('#apnote').value, coupon: apCp.code || '', contact: { name, phone, email }, ...(hsrp ? { hsrp } : {}), ...(ll ? { ll } : {}), ...(form ? { form } : {}), src: window.bsSrc ? window.bsSrc() : null } });
    if (!r.ok) { b.disabled = false; b.innerHTML = old; err.textContent = r.error || 'Could not place the order.'; if (r.status === 401) location.replace('/login?next=' + encodeURIComponent('/apply?s=' + slug)); return; }
    if (!r.payment) { location.href = '/my-order?id=' + encodeURIComponent(r.order.id) + '&new=1&upload=1'; return; }
    b.textContent = 'Opening secure payment…';
    try { await startPay(r.payment); } catch (e) { leftPay(r.order.id, e); }
  }
  // ---- Booking forms built from a schema (frontend/generator/forms_data.py) ----
  let FM = null, fmPaint = null;
  const STATE_LIST = [...document.querySelectorAll('#apstate option')].map(o => o.value).filter(Boolean);
  const oV = o => Array.isArray(o) ? o[0] : o, oL = o => Array.isArray(o) ? o[1] : o, oS = o => Array.isArray(o) ? o[2] || '' : '';
  function fieldHTML(f) {
    const id = 'fm_' + f.k, req = f.req || f.t === 'radio' ? '' : ' <span class="optl">(optional)</span>', ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
    let inp;
    if (f.t === 'radio') inp = `<div class="hopts${f.o.length === 2 ? ' h2' : ''}">${f.o.map(o => `<label class="hopt"><input type="radio" name="${id}" value="${esc(oV(o))}"${String(f.d) === oV(o) ? ' checked' : ''}><span><b>${esc(oL(o))}</b>${oS(o) ? `<small>${esc(oS(o))}</small>` : ''}</span></label>`).join('')}</div>`;
    else if (f.t === 'select' || f.t === 'state') inp = `<select id="${id}"><option value="">Select</option>${(f.t === 'state' ? STATE_LIST.concat(['Outside India']) : f.o).map(o => `<option value="${esc(oV(o))}">${esc(oL(o))}</option>`).join('')}</select>`;
    else if (f.t === 'textarea') inp = `<textarea id="${id}" rows="2" maxlength="${f.max || 200}"${ph}></textarea>`;
    else {
      const type = f.t === 'date' ? 'date' : f.t === 'month' ? 'month' : f.t === 'mobile' ? 'tel' : 'text';
      const extra = f.t === 'pin' ? ' inputmode="numeric" maxlength="6" placeholder="6 digits"' : f.t === 'mobile' ? ' inputmode="numeric" maxlength="10" placeholder="10-digit mobile"' : ` maxlength="${f.max || 80}"${ph}${f.up ? ' autocapitalize="characters"' : ''}`;
      inp = `<input id="${id}" type="${type}" autocomplete="off"${extra}>`;
    }
    const lab = f.t === 'radio' ? `<label>${esc(f.l)}${req}</label>` : `<label for="${id}">${esc(f.l)}${req}</label>`;
    return `<div class="fld${f.full || f.t === 'radio' || f.t === 'textarea' ? ' apfull' : ''}" data-fk="${f.k}"${f.show ? ' hidden' : ''}>${lab}${inp}${f.hint ? `<small class="hint">${esc(f.hint)}</small>` : ''}</div>`;
  }
  const fmFields = () => FM.sections.flatMap(sec => sec.f.map(f => ({ ...f, sec: sec.h })));
  function fmVal(f) {
    if (f.t === 'radio') return (document.querySelector(`input[name="fm_${f.k}"]:checked`) || {}).value || '';
    const el = $('#fm_' + f.k); if (!el) return '';
    let v = el.value.trim();
    if (f.t === 'pin' || f.t === 'mobile') v = v.replace(/\D/g, '');
    if (f.up) v = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return v;
  }
  function fmSync() {
    const vals = {}; fmFields().forEach(f => { vals[f.k] = fmVal(f); });
    fmFields().forEach(f => { if (f.show) { const w = AP.querySelector(`[data-fk="${f.k}"]`); if (w) w.hidden = vals[f.show[0]] !== f.show[1]; } });
    return vals;
  }
  const ageFrom = v => { if (!v) return null; const d = new Date(v + 'T00:00:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
  function passportFee(v) {
    const age = ageFrom(v.dob), minor = age !== null && age < 18 && v.pages !== '60';
    if (minor) return v.scheme === 'tatkaal' ? 4250 : 1750;
    if (v.pages === '60') return v.scheme === 'tatkaal' ? 6000 : 3500;
    return v.scheme === 'tatkaal' ? 5000 : 2500;
  }
  function setupForm(form, fee) {
    FM = form;
    const box = $('#apform'); box.hidden = false;
    box.innerHTML = `<h2 class="coh">${esc(form.title)}</h2><p class="cohint">${esc(form.intro)}</p>` + form.sections.map((sec, i) => `<div class="fmsec"><h3 class="fmh"><i>${i + 1}</i>${esc(sec.h)}</h3><div class="cocard codet">${sec.f.map(fieldHTML).join('')}</div></div>`).join('');
    $$('#apform input[type=date]').forEach(x => { x.max = new Date().toISOString().slice(0, 10); });
    $$('#apform input[type=month]').forEach(x => { x.max = new Date().toISOString().slice(0, 7); });
    if (form.kind === 'passport') {
      $('.cosub').textContent = 'Fill your details once. We check them, fill the Passport Seva form with you and book your appointment.';
      $('.coeta b').textContent = 'We start the same working day';
      $('.coeta p').textContent = 'We check your details and the documents you upload, fill the Passport Seva form with you and book your PSK or POPSK slot. You pay only our fee now. The government fee is collected later, at the time of appointment booking.';
      $('.conext ol').innerHTML = '<li><i>1</i><b>Booking confirmed</b><span>You get an order ID and can track it in My Orders.</span></li><li><i>2</i><b>We check and submit</b><span>Documents uploaded on your order page, form on Passport Seva, appointment booked.</span></li><li><i>3</i><b>Your PSK visit</b><span>Carry originals. Then police verification and the passport comes by post.</span></li>';
      $('#apnote').placeholder = 'e.g. name spelling differs on two documents, need it before a trip date…';
    }
    const paint = () => {
      const v = fmSync();
      if (form.kind !== 'passport') return;
      const gov = passportFee(v);
      $('#apgov').textContent = `Only our fee now. Government fee ${inr(gov)} is collected later, at the time of appointment booking.`;
      $('#apsum').innerHTML = `<div><span>Our service fee</span><b>${inr(fee)}</b></div>`;
      paintCoupon('#apsum', fee, apCp);
      govRows('#apsum', fee, apCp, gov, `Government fee (${v.scheme === 'tatkaal' ? 'Tatkaal' : 'Normal'}, ${v.pages || 36} pages${ageFrom(v.dob) !== null && ageFrom(v.dob) < 18 && v.pages !== '60' ? ', minor' : ''})`, 'Pay later, at the time of appointment booking');
    };
    fmPaint = paint;
    box.addEventListener('change', paint); box.addEventListener('input', e => { if (e.target.matches('[inputmode=numeric]')) e.target.value = e.target.value.replace(/\D/g, ''); });
    paint();
  }
  function formValues() {
    const vals = fmSync();
    for (const f of fmFields()) {
      const shown = !f.show || vals[f.show[0]] === f.show[1];
      if (!shown) { vals[f.k] = ''; continue; }
      const v = vals[f.k], el = f.t === 'radio' ? AP.querySelector(`input[name="fm_${f.k}"]`) : $('#fm_' + f.k);
      if (f.req && !v) return { error: `Please fill in: ${f.l}.`, el };
      if (v && f.t === 'pin' && !/^[1-9]\d{5}$/.test(v)) return { error: `Please enter a valid 6-digit ${f.l}.`, el };
      if (v && f.t === 'mobile' && !/^[6-9]\d{9}$/.test(v)) return { error: `${f.sec}: please enter a valid 10-digit mobile number.`, el };
    }
    if (FM.kind === 'passport') {
      const a = ageFrom(vals.dob);
      if (a === null || a < 0 || a > 120) return { error: 'Please check the date of birth.', el: $('#fm_dob') };
    }
    return { values: vals };
  }
  // ---- Learner licence: the details Sarathi's Form 2 asks for ----
  let LL = false, llPaint = null;
  const LLFEE = 150, LLTEST = 50; // official Sarathi fees per class + one test fee, paid at actual
  const llCov = () => $$('input[name="llcov"]:checked').map(x => x.value);
  const ageOf = v => { if (!v) return null; const d = new Date(v + 'T00:00:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
  function setupLL(fee, paintSvc) {
    LL = true; $('#apll').hidden = false;
    $('.cosub').textContent = 'Tell us what licence you need. We fill the Sarathi form for you and guide you to the test.';
    $('.coeta b').textContent = 'We start the same working day';
    $('.coeta p').textContent = 'We check your details, fill the form on Sarathi with you and book the test. You pay only our fee now. The government fee is collected later, at the time of booking.';
    $('.conext ol').innerHTML = '<li><i>1</i><b>Booking confirmed</b><span>You get an order ID and can track it in My Orders.</span></li><li><i>2</i><b>We fill the form with you</b><span>On WhatsApp, we check your documents and apply on Sarathi.</span></li><li><i>3</i><b>You take the test</b><span>Online from home where allowed, or at the RTO. We tell you how.</span></li>';
    const paint = () => {
      const n = llCov().length, gov = n ? LLFEE * n + LLTEST : 0;
      $('#apgov').textContent = n ? `Only our fee now. Government fee ${inr(gov)} is collected later, at the time of booking on Sarathi.` : 'Only our fee now. The government fee is collected later, at the time of booking on Sarathi.';
      $('#apsum').innerHTML = `<div><span>Our service fee</span><b>${inr(fee)}</b></div>`;
      paintCoupon('#apsum', fee, apCp);
      govRows('#apsum', fee, apCp, gov, `Government fee${n ? ` (${n} class${n > 1 ? 'es' : ''} + test)` : ''}`, 'Pay later, at the time of booking on Sarathi');
      const age = ageOf($('#lldob').value), c = llCov(), m = $('#llmsg'), notes = [];
      if (age !== null && age < 16) notes.push(['bad', 'You must be at least 16 to apply for a learner licence.']);
      else if (age !== null && age < 18 && c.some(x => x !== 'MCWOG')) notes.push(['bad', 'Under 18, you can only apply for a gearless two-wheeler up to 50cc, with a parent\'s consent.']);
      else if (age !== null && age < 18) notes.push(['ok', 'Under 18: gearless up to 50cc only, and a parent signs the consent.']);
      if (age !== null && age >= 40) notes.push(['ok', 'Age 40 or above: a medical certificate (Form 1A) signed by a registered doctor is needed. We tell you how.']);
      m.hidden = !notes.length; m.innerHTML = notes.map(([k, t]) => `<span class="${k}">${t}</span>`).join('');
    };
    llPaint = paint;
    $$('input[name="llcov"]').forEach(x => x.addEventListener('change', paint));
    $('#lldob').addEventListener('change', paint);
    $('#lldob').max = new Date().toISOString().slice(0, 10);
    $('#llpin').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
    paint();
  }
  function llDetails() {
    const cov = llCov(), rel = $('#llrel').value, father = $('#llfather').value.trim(), dob = $('#lldob').value, age = ageOf(dob), gender = $('#llgender').value,
      rto = $('#llrto').value.trim(), pin = $('#llpin').value.trim(), address = $('#lladdr').value.trim(), aadhaarMobile = (document.querySelector('input[name="llaad"]:checked') || {}).value || 'unsure';
    const e = !cov.length ? ['Please choose the licence you need: scooty, bike or car.', 'input[name="llcov"]']
      : father.length < 2 ? ["Please enter your father's name (husband's for W/o).", '#llfather']
      : !dob || age === null ? ['Please enter your date of birth.', '#lldob']
      : age < 16 ? ['You must be at least 16 to apply for a learner licence.', '#lldob']
      : age < 18 && cov.some(x => x !== 'MCWOG') ? ['Under 18, only a gearless two-wheeler (MCWOG) is allowed.', 'input[name="llcov"]']
      : age > 100 ? ['Please check your date of birth.', '#lldob']
      : !gender ? ['Please select your gender.', '#llgender']
      : rto.length < 2 ? ['Please enter your city or nearest RTO.', '#llrto']
      : !/^[1-9]\d{5}$/.test(pin) ? ['Please enter a valid 6-digit PIN code.', '#llpin']
      : address.length < 10 ? ['Please enter your current address.', '#lladdr'] : null;
    return e ? { error: e[0], el: e[1] } : { cov, rel, father, dob, gender, rto, pin, address, aadhaarMobile, blood: $('#llblood').value, edu: $('#lledu').value, lang: $('#lllang').value };
  }
  // ---- HSRP: all-inclusive package priced by vehicle type ----
  let HS = null, hsrpTotal = 0, apCp = { off: 0 };
  const hval = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
  function setupHsrp(live) {
    HS = live; $('#aphsrp').hidden = false;
    $('.cosub').textContent = 'Tell us about your vehicle and pay one fixed price. We book it on the official portal for you.';
    $('.coeta b').textContent = 'We book your plate within one working day';
    $('.coeta p').textContent = 'We pay the official fee on the portal, book the fitment slot, and send you the receipt and slot details on WhatsApp.';
    $('.conext ol').innerHTML = '<li><i>1</i><b>Order confirmed</b><span>You get an order ID and can track it in My Orders.</span></li><li><i>2</i><b>We book on the official portal</b><span>We pay the official plate fee and pick the fitment slot with you.</span></li><li><i>3</i><b>Plate fitted</b><span>At the fitment centre, or at home if you chose it.</span></li>';
    $('#apgov').textContent = 'All included: official plate fee, fitting and our help';
    $('#apdocs').hidden = true;
    ['hneed', 'hfit'].forEach(n => $$(`input[name="${n}"]`).forEach(x => x.addEventListener('change', hsrpPrice)));
    $('#hveh').addEventListener('change', hsrpPrice);
    try { const pre = JSON.parse(sessionStorage.getItem('bs_hsrp') || 'null'); if (pre) { if (pre.reg && !$('#hreg').value) $('#hreg').value = pre.reg; if (pre.veh && live.packages[pre.veh] && !$('#hveh').value) $('#hveh').value = pre.veh; } } catch (_) { }
    ['#hreg', '#hch', '#hen'].forEach(id => $(id).addEventListener('input', e => { const p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''); try { e.target.setSelectionRange(p, p); } catch (_) { } }));
    hsrpPrice();
  }
  function hsrpPrice() {
    const need = hval('hneed'), home = hval('hfit') === 'home' && need !== 'sticker', v = HS.packages[$('#hveh').value];
    $('#hfitw').hidden = need === 'sticker'; $('#haddrw').hidden = !home;
    const lines = [];
    if (v) lines.push([need === 'sticker' ? `Colour sticker only (${v.label})` : `${need === 'replacement' ? 'Replacement plate' : 'New HSRP plates'}, ${v.label}`, need === 'sticker' ? HS.sticker : v.amount]);
    else lines.push([need === 'sticker' ? 'Colour sticker only' : `HSRP package, from`, need === 'sticker' ? HS.sticker : HS.fee]);
    if (home) lines.push(['Home fitment', HS.homeFit]);
    const total = lines.reduce((t, l) => t + l[1], 0);
    $('#apsum').innerHTML = lines.map(([l, a]) => `<div><span>${esc(l)}</span><b>${inr(a)}</b></div>`).join('') + '<div><span>Official plate fee, fitting, our help</span><b><em>Included</em></b></div>';
    hsrpTotal = total;
    paintCoupon('#apsum', total, apCp, !v && need !== 'sticker' ? 'From ' : '');
    if (apCp.recheck) apCp.recheck();
  }
  function hsrpDetails() {
    const need = hval('hneed'), vehicle = $('#hveh').value, fuel = $('#hfuel').value, regNo = $('#hreg').value.replace(/\s/g, ''), chassis5 = $('#hch').value.trim(), engine5 = $('#hen').value.trim(), homeFit = hval('hfit') === 'home' && need !== 'sticker', address = $('#haddr').value.trim();
    const e = !vehicle ? ['Please choose your vehicle type.', '#hveh'] : !fuel ? ['Please choose the fuel type.', '#hfuel']
      : !/^[A-Z]{2}[0-9A-Z]{4,10}$/.test(regNo) ? ['Please enter the registration number as on the RC, e.g. DL3CAB1234.', '#hreg']
      : chassis5.length !== 5 ? ['Please enter the last 5 characters of the chassis number.', '#hch'] : engine5.length !== 5 ? ['Please enter the last 5 characters of the engine number.', '#hen']
      : homeFit && address.length < 10 ? ['Please enter the full address for home fitment.', '#haddr'] : null;
    return e ? { error: e[0], el: e[1] } : { need, vehicle, fuel, regNo, chassis5, engine5, homeFit, address: homeFit ? address : '' };
  }
  $('#appay').addEventListener('click', go);
  $('#appay2').addEventListener('click', () => { $('#appay').scrollIntoView({ block: 'center' }); go(); });
}

/* ============ ACCOUNT AREA (dashboard, my orders, order details) ============ */
const APP = $('.appb');
if (APP) {
  const STAT = { paid: ['Paid', 'ok'], pending: ['Payment pending', 'warn'], created: ['Payment due', 'warn'], failed: ['Payment failed', 'bad'], cancelled: ['Cancelled', 'bad'], refunded: ['Refunded', 'info'] };
  const badge = st => { const [t, c] = STAT[st] || [st, 'info']; return `<span class="appst ${c}">${t}</span>`; };
  const PSTEP = { received: 'Order received', in_review: 'Checking your details', waiting: 'Waiting for you', processing: 'Work in progress', ready: 'Ready', completed: 'Completed' };
  const fmtD = t => { if (!t) return ''; const d = new Date(String(t).replace(' ', 'T') + (String(t).includes('Z') ? '' : 'Z')); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const ago = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const IDX = ((window.SITE_IDX_ALL || {}).en || window.SITE_IDX || []).filter(x => x && x.t && x.u);
  const svcUrl = x => /rent/i.test(x.t) && x.y === 'Service' ? '/rent-agreement-create' : x.u;
  let me = null;

  // who is logged in
  (async () => {
    const r = await api('/api/auth/me');
    if (r.status === 401) { location.replace('/login?next=' + encodeURIComponent(location.pathname + location.search)); return; }
    me = r.user || {};
    const label = me.name || (me.phone ? '+91 ' + me.phone : me.email) || 'My account';
    $('#appname').textContent = label;
    $('#appsub').textContent = me.name ? (me.phone ? '+91 ' + me.phone : me.email || '') : (me.email || '');
    $('#appav').textContent = (me.name || label).replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'Me';
    const tav = $('#apptopav'); if (tav) tav.textContent = $('#appav').textContent;
    document.dispatchEvent(new Event('bs:me'));
  })();

  // sidebar, user menu, modals
  $('#appburger').addEventListener('click', () => document.body.classList.toggle('navopen'));
  APP.addEventListener('click', e => { if (document.body.classList.contains('navopen') && !e.target.closest('.appside,.appburger')) document.body.classList.remove('navopen'); });
  $('#appuserbtn').addEventListener('click', e => { e.stopPropagation(); $('#appmenu').hidden = !$('#appmenu').hidden; });
  document.addEventListener('click', e => { if (!e.target.closest('#appuser')) $('#appmenu').hidden = true; });
  $('#applogout').addEventListener('click', async () => { await api('/api/auth/logout', { method: 'POST' }); location.replace('/login'); });
  const open = m => { m.hidden = false; const f = m.querySelector('input:not([readonly])'); f && setTimeout(() => f.focus(), 30); };
  $$('.appmodal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.hidden = true; }));
  addEventListener('keydown', e => { if (e.key === 'Escape') $$('.appmodal').forEach(m => { m.hidden = true; }); });

  // "Create document" search over our services
  const item = x => `<a href="${esc(svcUrl(x))}"><i>${x.y === 'Tool' ? '🧮' : x.y === 'Scheme' ? '🏛️' : x.y === 'Guide' ? '📘' : '📄'}</i><span><b>${esc(x.t)}</b>${x.d ? `<small>${esc(x.d.slice(0, 90))}</small>` : ''}</span></a>`;
  const popular = () => { const p = IDX.filter(x => x.y === 'Service' && x.p); return (p.length ? p : IDX.filter(x => x.y === 'Service')).slice(0, 10); };
  const search = q => { q = q.trim().toLowerCase(); return q ? IDX.filter(x => (x.k || (x.t + ' ' + x.d).toLowerCase()).includes(q) || x.t.toLowerCase().includes(q)).slice(0, 12) : popular(); };
  const fillCreate = () => { const q = $('#createq').value; const list = search(q); $('#createlbl').textContent = q.trim() ? `${list.length} result${list.length === 1 ? '' : 's'}` : 'Popular services'; $('#createlist').innerHTML = list.map(item).join('') || '<p class="appnone">Nothing found. Try another word, or ask us on WhatsApp.</p>'; };
  $('#createq').addEventListener('input', fillCreate);
  APP.addEventListener('click', e => { if (e.target.closest('[data-create]')) { fillCreate(); open($('#createmodal')); } });

  // profile
  const tav = $('#apptopav'); if (tav) tav.addEventListener('click', () => $('#appprof').click());
  $('#appprof').addEventListener('click', () => { $('#appmenu').hidden = true; $('#pname').value = me?.name || ''; $('#pphone').value = me?.phone ? '+91 ' + me.phone : 'Not added (logged in with Google)'; $('#pemail').value = me?.email || ''; $('#perr').textContent = ''; open($('#profmodal')); });
  $('#profform').addEventListener('submit', async e => {
    e.preventDefault();
    const r = await api('/api/auth/me', { method: 'PATCH', body: { name: $('#pname').value, email: $('#pemail').value } });
    if (!r.ok) { $('#perr').textContent = r.error || 'Could not save.'; return; }
    location.reload();
  });

  // local draft (the builder saves it on this device)
  const draft = (() => { try { return JSON.parse(localStorage.getItem('bs_rent_builder_v2') || 'null'); } catch (_) { return null; } })();
  const hasDraft = draft && (draft.address || draft.city || draft.rent || (draft.landlords || []).some(p => p.name));

  const stOf = o => (o.status === 'paid' || (!(Number(o.amount) > 0) && o.status === 'created')) && o.progress
    ? `<span class="appst ${o.progress === 'completed' ? 'ok' : o.progress === 'waiting' ? 'warn' : 'info'}">${esc(PSTEP[o.progress] || 'In progress')}</span>`
    : !(Number(o.amount) > 0) && o.status === 'created' ? '<span class="appst info">Request received</span>' : badge(o.status);
  const orderRow = o => `<a class="approw" href="/my-order?id=${encodeURIComponent(o.id)}"><span class="appdoc"><i></i><span><b>${esc(o.title)}${o.state ? ` · ${esc(o.state)}` : ''}</b><small>#${esc(o.id)} · ${Number(o.amount) > 0 ? '₹' + Number(o.amount).toLocaleString('en-IN') : 'Free'}</small></span></span><span class="appdate">${fmtD(o.created_at)}</span><span>${stOf(o)}</span><span class="appgo">${needPay(o) ? 'Pay' : 'View'} →</span></a>`;
  const needPay = o => Number(o.amount) > 0 && ['created', 'pending', 'failed'].includes(o.status);
  const isLive = o => o.status === 'paid' || (!(Number(o.amount) > 0) && o.status === 'created');

  // ---- dashboard home ----
  if ($('#apphome')) {
    const inr = n => (Number(n) < 0 ? '−₹' : '₹') + Math.abs(Number(n || 0)).toLocaleString('en-IN');
    const PCT = { received: 15, in_review: 35, waiting: 45, processing: 65, ready: 88, completed: 100 };
    $('#homepop').innerHTML = popular().slice(0, 8).map(x => `<a href="${esc(svcUrl(x))}">${esc(x.t)}</a>`).join('');
    $('#homeq').addEventListener('input', e => { const q = e.target.value.trim(); $('#dsvcs').hidden = !!q; $('.dcats').hidden = !!q; $('#homeres').hidden = !q; if (q) { const l = search(q); $('#homeres').innerHTML = l.map(item).join('') || '<p class="appnone">Nothing found. Try another word, or ask us on WhatsApp.</p>'; } });
    // all services: category tabs
    $('.dcats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; $$('.dcats button').forEach(x => x.classList.toggle('on', x === b)); $$('#dsvcs a').forEach(a => { a.hidden = a.dataset.cat !== b.dataset.cat; }); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
    addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); document.querySelector('[data-create]').click(); } });
    $('#dmeedit').addEventListener('click', () => $('#appprof').click());
    const h = new Date().getHours();
    $('#dgreet').textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const card = o => {
      const live = isLive(o), pay = needPay(o), done = o.progress === 'completed';
      const pct = o.status === 'cancelled' ? 0 : pay ? 5 : live ? (PCT[o.progress] ?? 10) : 0;
      const step = o.status === 'cancelled' ? 'Cancelled' : pay ? 'Pay to start' : live ? (PSTEP[o.progress] || 'Order received') : (STAT[o.status] || [o.status])[0];
      const cls = o.status === 'cancelled' ? 'bad' : pay || o.progress === 'waiting' ? 'warn' : done ? 'ok' : 'info';
      return `<a class="dord dk-${cls}" href="/my-order?id=${encodeURIComponent(o.id)}">
        <span class="dordt"><b>${esc(o.title)}</b><small>#${esc(o.id)} · ${fmtD(o.created_at)}${o.state ? ' · ' + esc(o.state) : ''}</small></span>
        <span class="dorda">${Number(o.amount) > 0 ? inr(o.amount) : 'Free'}</span>
        <span class="dprog"><span class="dprogl"><em>${esc(step)}</em><i>${pct}%</i></span><span class="ddots">${Object.keys(PCT).map(k => `<b class="${pct >= PCT[k] ? 'on' : ''}${live && (o.progress || 'received') === k ? ' now' : ''}"></b>`).join('')}</span></span>
        <span class="dgo">${pay ? `Pay ${inr(o.amount)}` : 'View'} →</span></a>`;
    };
    document.addEventListener('bs:me', async () => {
      const first = (me.name || '').trim().split(/\s+/)[0];
      $('#dname').textContent = first ? `Namaste, ${first}` : 'Welcome to BharatScheme';
      // account card
      $('#dmeav').textContent = $('#appav').textContent;
      $('#dmename').textContent = me.name || 'Add your name';
      $('#dmesub').textContent = me.phone ? '+91 ' + me.phone : (me.email || '');
      $('#dmekv').innerHTML = [['Mobile', me.phone ? '+91 ' + me.phone : 'Not added'], ['Email', me.email || 'Not added. Add it to get receipts.']].map(([k, v]) => `<div><small>${k}</small><span class="${/Not added/.test(v) ? 'dmiss' : ''}">${esc(v)}</span></div>`).join('');

      const r = await api('/api/orders/mine');
      const all = r.ok ? r.orders : [];
      // needs attention
      const al = [];
      all.filter(needPay).slice(0, 2).forEach(o => al.push(['warn', 'Payment pending', `${o.title} is saved. Pay ${inr(o.amount)} to start work.`, `/my-order?id=${encodeURIComponent(o.id)}`, 'Pay now']));
      all.filter(o => isLive(o) && o.progress === 'waiting').forEach(o => al.push(['warn', 'We need something from you', `For your ${o.title}. Open the order to see what to send.`, `/my-order?id=${encodeURIComponent(o.id)}`, 'See what']));
      all.filter(o => isLive(o) && o.progress === 'ready').forEach(o => al.push(['ok', 'Ready', `Your ${o.title} is ready.`, `/my-order?id=${encodeURIComponent(o.id)}`, 'View']));
      if (hasDraft) al.push(['info', 'Rent agreement draft saved', `${[draft.city, draft.state].filter(Boolean).join(', ') || 'Not finished yet'}${draft._ts ? ' · last edited ' + ago(draft._ts) : ''}. It is saved on this device.`, '/rent-agreement-create', 'Resume']);
      if (!me.email && all.length) al.push(['info', 'Add your email', 'Get payment receipts and order updates by email.', '#profile', 'Add email']);
      $('#dalerts').innerHTML = al.map(([c, t, d, u, b]) => `<a class="dalert dk-${c}" href="${u}"><i></i><span><b>${esc(t)}</b><small>${esc(d)}</small></span><em>${b} →</em></a>`).join('');
      $$('#dalerts a[href="#profile"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#appprof').click(); }));

      if (all.length) {
        const active = all.filter(o => isLive(o) && o.progress !== 'completed').length, act = all.filter(o => needPay(o) || (isLive(o) && o.progress === 'waiting')).length;
        const doneN = all.filter(o => o.progress === 'completed').length, spent = all.filter(o => o.status === 'paid').reduce((a, o) => a + Number(o.amount), 0);
        $('#dstats').hidden = false;
        $('#dstats').innerHTML = [['In progress', active, 'info'], ['Needs your action', act, act ? 'warn' : ''], ['Completed', doneN, 'ok'], ['Total paid', inr(spent), '']].map(([l, v, c]) => `<div class="dstat${c ? ' dk-' + c : ''}"><small>${l}</small><b>${v}</b></div>`).join('');
        $('#dsum').textContent = active ? `You have ${active} order${active > 1 ? 's' : ''} in progress.` : 'Track your orders and start a new service, all in one place.';
        $('#dall').hidden = all.length <= 4;
        $('#homeolist').innerHTML = all.slice(0, 4).map(card).join('');
      } else {
        $('#homeolist').innerHTML = `<div class="dempty"><i>${'📄'}</i><b>No orders yet</b><p>Pick a service below. We check your details, file the application with you and keep you updated here.</p></div>`;
      }
    });
  }

  // ---- my orders ----
  if ($('#apporders')) {
    try { if (localStorage.getItem('bs_banner_x')) $('#appbanner').hidden = true; } catch (_) { }
    $('#bannerx').addEventListener('click', () => { $('#appbanner').hidden = true; try { localStorage.setItem('bs_banner_x', '1'); } catch (_) { } });
    if (hasDraft) {
      $('#drafts').hidden = false;
      $('#draftlist').innerHTML = `<a class="approw drow" href="/rent-agreement-create"><span class="appdoc"><i></i><span><b>${esc((draft.kind || 'Residential') + ' Rent Agreement')}</b><small>${esc([draft.city, draft.state].filter(Boolean).join(', ') || 'Not finished')}${draft._ts ? ' · last edited ' + ago(draft._ts) : ''}</small></span></span><span class="appgo">Resume →</span></a>`;
    }
    let all = [];
    const draw = () => {
      const q = $('#oq').value.trim().toLowerCase(), t = $('#otype').value, st = $('#ostat').value, so = $('#osort').value;
      let l = all.filter(o => (!q || (o.title + ' ' + o.id + ' ' + (o.state || '')).toLowerCase().includes(q)) && (!t || o.title === t) && (!st || o.status === st));
      if (so === 'old') l = l.slice().reverse();
      $('#ocount').textContent = `${l.length} order${l.length === 1 ? '' : 's'}`;
      $('#olist').innerHTML = l.map(orderRow).join('');
      $('#oempty').hidden = all.length > 0;
      if (all.length && !l.length) $('#olist').innerHTML = '<p class="appnone">No orders match these filters.</p>';
    };
    ['#oq', '#otype', '#ostat', '#osort'].forEach(s2 => $(s2).addEventListener('input', draw));
    document.addEventListener('bs:me', async () => {
      const r = await api('/api/orders/mine');
      if (!r.ok) { $('#ocount').textContent = r.error || 'Could not load orders.'; return; }
      all = r.orders;
      [...new Set(all.map(o => o.title))].forEach(t => { const o = document.createElement('option'); o.value = o.textContent = t; $('#otype').appendChild(o); });
      draw();
    });
  }

  // ---- order details ----
  if ($('#apporder')) {
    // printable payment receipt (opens the print dialog; "Save as PDF" downloads it)
    const receipt = o => {
      const c = o.contact || {}, w = window.open('', '_blank');
      if (!w) { alert('Please allow pop-ups to download the receipt.'); return; }
      const rows = (o.items || []).map(i => `<tr><td>${esc(i.label)}</td><td class="r">${inr(i.amount)}</td></tr>`).join('');
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(o.id)} · BharatScheme</title><style>
        body{font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111827;margin:0;padding:40px;background:#fff}
        .w{max-width:640px;margin:0 auto}.h{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #022b50;padding-bottom:16px}
        .b{font:800 22px system-ui;color:#022b50}.b i{font-style:normal;color:#2d4ae8}.h small{display:block;color:#6b7280;font:500 12px system-ui}
        h1{font-size:18px;margin:24px 0 4px}.m{color:#6b7280;margin:0 0 18px}.g{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 20px}
        .g div{background:#f6f7fb;border-radius:8px;padding:10px 12px}.g small{display:block;color:#6b7280;font-size:12px}
        table{width:100%;border-collapse:collapse}td{padding:10px 0;border-bottom:1px solid #eef0f4}.r{text-align:right}
        tr.t td{font-weight:800;font-size:16px;border-bottom:0;border-top:2px solid #111827}.paid{display:inline-block;background:#ecfdf3;color:#15803d;font-weight:700;padding:3px 10px;border-radius:99px;font-size:12px}
        .f{margin-top:28px;color:#6b7280;font-size:12px;line-height:1.6}@media print{body{padding:0}.np{display:none}}</style></head><body><div class="w">
        <div class="h"><div class="b">Bharat<i>Scheme</i><small>Private citizen-services helpdesk · bharatscheme.com</small></div><div style="text-align:right"><span class="paid">PAID</span><small>Receipt for order #${esc(o.id)}</small></div></div>
        <h1>Payment receipt</h1><p class="m">${esc(o.title)}${o.state ? ' · ' + esc(o.state) : ''}</p>
        <div class="g"><div><small>Billed to</small>${esc(c.name || '')}<br>${c.phone ? '+91 ' + esc(c.phone) : ''}${c.email ? '<br>' + esc(c.email) : ''}</div>
        <div><small>Paid on</small>${fmtD(o.paid_at || o.created_at)}<br><small style="margin-top:6px">Payment reference</small>${esc(o.payment_ref || '')}</div></div>
        <table>${rows}<tr class="t"><td>Total paid</td><td class="r">${inr(o.amount)}</td></tr></table>
        <p class="f">This is our service fee. Government fees, if any, are paid separately on the official portal at actual cost. BharatScheme is a private service and is not a government website.<br>Questions: WhatsApp +91 84096 32354 · help@bharatscheme.com</p>
        <p class="np" style="margin-top:20px"><button onclick="print()" style="padding:10px 18px;border:0;border-radius:8px;background:#022b50;color:#fff;font-weight:700;cursor:pointer">Print or save as PDF</button></p>
        </div><script>setTimeout(function(){print()},300)</script></body></html>`);
      w.document.close();
    };
    const upiBox = (o, u) => {
      const amt = Number(o.amount), box = document.createElement('div'); box.className = 'upibox'; box.id = 'upibox';
      $('#oderr').insertAdjacentElement('beforebegin', box);
      const link = `upi://pay?pa=${encodeURIComponent(u.id)}&pn=${encodeURIComponent(u.name)}&am=${amt.toFixed(2)}&cu=INR&tn=${encodeURIComponent('BharatScheme order ' + o.id)}`;
      const sent = /^UTR /.test(o.payment_ref || '');
      const form = again => {
        box.innerHTML = `<b class="upih">Pay ₹${amt.toLocaleString('en-IN')} by UPI</b>
          <a class="btn upiapp" href="${link}">Pay with PhonePe, Google Pay or Paytm</a>
          <div class="upigrid"><div class="upiqr" id="upiqr" aria-label="UPI QR code"></div>
           <div class="upitx"><small>Or scan this QR with any UPI app</small>
            <div class="upiid"><span>${esc(u.id)}</span><button type="button" id="upicopy">Copy</button></div>
            <p>The app should show <b>${esc(u.name)}</b>. Check the name and the amount before you pay.</p></div></div>
          <form id="utrform" class="utrform" novalidate><label for="utr">After paying, enter the 12-digit UPI reference number (UTR)</label>
           <div class="utrrow"><input id="utr" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="e.g. 412345678901"><button class="btn" type="submit">I have paid</button></div>
           <small>You'll find it on the payment success screen, or in your UPI app's history, as UTR or UPI Ref No.</small><p class="coerr" id="utrerr"></p></form>`;
        const s2 = document.createElement('script'); s2.src = '/qrcode.js';
        s2.onload = () => { try { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('#upiqr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (_) { $('#upiqr').hidden = true; } };
        document.head.appendChild(s2);
        $('#upicopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(u.id); $('#upicopy').textContent = 'Copied'; } catch (_) { } });
        $('#utrform').addEventListener('submit', async e => {
          e.preventDefault(); const utr = $('#utr').value.replace(/\s/g, '');
          if (!/^\d{12}$/.test(utr)) { $('#utrerr').textContent = 'Please enter the 12-digit number. It has only digits.'; $('#utr').focus(); return; }
          const b = e.submitter || $('#utrform button'); b.disabled = true;
          const p = await api(`/api/orders/${encodeURIComponent(o.id)}/upi-ref`, { method: 'POST', body: { utr } });
          b.disabled = false; if (!p.ok) { $('#utrerr').textContent = p.error || 'Could not send. Please try again.'; return; }
          o.payment_ref = 'UTR ' + utr; done();
        });
      };
      const done = () => {
        box.innerHTML = `<b class="upih">Thank you. We are checking your payment</b><p class="upidone">UPI reference <b>${esc(o.payment_ref.slice(4))}</b>. We usually confirm within a few working hours, and this page will show <b>Paid</b>. If the money left your account, you don't need to pay again.</p><button type="button" class="lnkb" id="upiagain">Entered the wrong number? Enter it again</button>`;
        $('#upiagain').addEventListener('click', () => form(true));
      };
      sent ? done() : form();
    };
    const id = new URLSearchParams(location.search).get('id') || '';
    // ---- documents: upload on the order page instead of WhatsApp ----
    const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
    const fileUrl = f => `${API}/api/orders/${encodeURIComponent(id)}/files/${encodeURIComponent(f.id)}`;
    function paintFiles(list) {
      $('#oddlist').innerHTML = list.map(f => `<li class="${f.by === 'team' ? 'team' : ''}"><span class="oddic${f.mime === 'application/pdf' ? ' pdf' : ''}">${f.mime === 'application/pdf' ? 'PDF' : 'IMG'}</span>
        <span class="oddnm"><b>${esc(f.name)}</b><small>${kb(f.size)} · ${esc(fmtD(f.created_at))}${f.by === 'team' ? ' · From BharatScheme' : ''}</small></span>
        <a class="lnk" href="${fileUrl(f)}" target="_blank" rel="noopener">View</a>${f.by === 'customer' ? `<button type="button" class="lnk oddel" data-fdel="${esc(f.id)}">Delete</button>` : ''}</li>`).join('');
      $('#oddlist').hidden = !list.length;
    }
    // big phone photos are shrunk in the browser so they fit under 5 MB
    async function shrink(file) {
      if (file.size <= 4.8 * 1048576 || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
      try {
        const bmp = await createImageBitmap(file), sc = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
        cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
        const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.85));
        return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
      } catch (_) { return file; }
    }
    async function upload(files) {
      const msg = $('#oddmsg'), lbl = $('.oddup'); let done = 0, last = null;
      lbl.classList.add('isbusy');
      for (const raw of files) {
        msg.className = 'oddmsg'; msg.textContent = files.length > 1 ? `Uploading ${done + 1} of ${files.length}…` : `Uploading ${raw.name}…`;
        const f = await shrink(raw);
        if (f.size > 5 * 1048576) { msg.className = 'oddmsg bad'; msg.textContent = `${raw.name} is over 5 MB. Please upload a smaller photo or PDF.`; continue; }
        let r, j = {};
        try { r = await fetch(`${API}/api/orders/${encodeURIComponent(id)}/files?name=${encodeURIComponent(f.name)}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/octet-stream' }, body: f }); j = await r.json().catch(() => ({})); }
        catch (_) { msg.className = 'oddmsg bad'; msg.textContent = 'Could not reach our server. Check your internet and try again.'; continue; }
        if (!r.ok || !j.ok) { msg.className = 'oddmsg bad'; msg.textContent = `${raw.name}: ${j.error || 'Upload failed. Please try again.'}`; continue; }
        done++; last = j.files;
      }
      lbl.classList.remove('isbusy');
      if (last) paintFiles(last);
      if (done && !/bad/.test(msg.className)) { msg.className = 'oddmsg ok'; msg.textContent = done > 1 ? `${done} files uploaded. Our team will check them.` : 'Uploaded. Our team will check it.'; }
    }
    function docsCard(o, list) {
      const card = $('#oddocs'); card.hidden = false;
      const need = ((window.BS_DOCS || {})[o.service] || []);
      if (need.length) { $('#oddneed').hidden = false; $('#oddneed').innerHTML = need.map(d => `<li>${esc(d)}</li>`).join(''); }
      if (o.service === 'rent-agreement') $('#oddsub').textContent = 'Optional: upload anything our team asks for. No need to send it on WhatsApp.';
      paintFiles(list);
      $('#oddfile').addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) upload(fs); });
      $('#oddlist').addEventListener('click', async e => {
        const b = e.target.closest('[data-fdel]'); if (!b || !confirm('Delete this file?')) return;
        b.disabled = true;
        const r = await api(`/api/orders/${encodeURIComponent(id)}/files/${encodeURIComponent(b.dataset.fdel)}/delete`, { method: 'POST' });
        if (r.ok) paintFiles(r.files || []); else { b.disabled = false; $('#oddmsg').className = 'oddmsg bad'; $('#oddmsg').textContent = r.error || 'Could not delete. Please try again.'; }
      });
      document.addEventListener('click', e => { if (e.target.closest('[data-oddgo]')) { e.preventDefault(); card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
      if (new URLSearchParams(location.search).get('upload')) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
    document.addEventListener('bs:me', async () => {
      const r = await api('/api/orders/' + encodeURIComponent(id));
      $('#odload').hidden = true;
      if (!r.ok) { $('#odmissing').hidden = false; return; }
      const o = r.order; $('#odwrap').hidden = false;
      $('#odtitle').textContent = o.title; $('#odid').textContent = '#' + o.id; $('#oddate').textContent = fmtD(o.created_at);
      $('#odstat').outerHTML = badge(o.status).replace('class="appst', 'id="odstat" class="appst stbig');
      const paid = o.status === 'paid';
      const rent = o.service === 'rent-agreement', free = !(Number(o.amount) > 0);
      if (paid) { const rb = $('#odreceipt'); rb.hidden = false; rb.addEventListener('click', () => receipt(o)); }
      const steps = rent ? [['Order placed', fmtD(o.created_at), true], ['Payment', paid ? `Paid ${fmtD(o.paid_at)}` : (STAT[o.status] || [o.status])[0], paid],
        ['Draft check and stamp duty', paid ? 'Our team is on it. We\'ll WhatsApp you if anything needs a change.' : 'Starts after payment', false], ['Ready to sign', 'PDF on WhatsApp and email, or delivered to your door', false]]
        : [['Request placed', fmtD(o.created_at), true], ...(free ? [] : [['Payment', paid ? `Paid ${fmtD(o.paid_at)}` : (STAT[o.status] || [o.status])[0], paid]]),
        ['We call you', (paid || free) ? 'Usually the same working day. Upload your documents on this page.' : 'After payment', false],
        ['Application filed', (o.draft && o.draft.govFee ? 'On the official portal, with you. The government fee is collected at this step.' : 'On the official portal, with you. Government fees are paid at actual.'), false], ['Done', 'You get the receipt or document, and we close the order', false]];
      // the team's work step (set in /admin) moves the timeline forward
      const PG = { received: 0, in_review: 1, waiting: 1, processing: 2, ready: 3, completed: 4 }, pr = o.progress && (paid || free) ? PG[o.progress] ?? 0 : -1;
      const log = (o.progress_log || []).filter(h => h.by === 'team' || h.note);
      const lastNote = (log[log.length - 1] || {}).note;
      if (pr >= 0) {
        const base = steps.findIndex(x => !x[2]); // first step after payment
        const rest = steps.length - base;
        // spread the 5 work steps over the remaining timeline steps
        const doneN = o.progress === 'completed' ? rest : Math.min(rest - 1, Math.floor(pr * rest / 4));
        for (let i = 0; i < doneN; i++) steps[base + i][2] = true;
        const curI = base + doneN;
        if (steps[curI]) steps[curI][1] = (PSTEP[o.progress] || '') + (lastNote ? ` · ${lastNote}` : '') || steps[curI][1];
      }
      const cur = steps.findIndex(x => !x[2]);
      $('#odtl').innerHTML = steps.map(([t, sub, done], i) => `<li class="${done ? 'done' : i === cur ? 'now' : ''}"><i></i><b>${t}</b><small>${esc(sub)}</small></li>`).join('');
      if (log.length) { $('#odupc').hidden = false; $('#odup').innerHTML = log.slice().reverse().map(h => `<li><b>${esc(PSTEP[h.step] || h.step)}</b><small>${esc(fmtD(h.at))}</small>${h.note ? `<p>${esc(h.note)}</p>` : ''}</li>`).join(''); }
      if (o.progress === 'waiting') { const wb = $('#odwait'); wb.hidden = false; wb.querySelector('p').textContent = lastNote || 'We need a document from you to continue. Please upload it below.'; }
      if (o.status !== 'cancelled') docsCard(o, r.files || []);
      if ((paid || free) && o.progress && o.status !== 'cancelled') $('#odstat').outerHTML = `<span id="odstat" class="appst stbig ${o.progress === 'completed' ? 'ok' : o.progress === 'waiting' ? 'warn' : 'info'}">${esc(PSTEP[o.progress] || '')}</span>`;
      $('#oditems').innerHTML = (o.items || []).map(l => `<div><span>${esc(l.label)}</span><b>₹${Number(l.amount).toLocaleString('en-IN')}</b></div>`).join('');
      $('#odamt').textContent = '₹' + Number(o.amount).toLocaleString('en-IN');
      const c = o.contact || {};
      $('#odcontact').innerHTML = [['Name', c.name], ['Mobile', c.phone && '+91 ' + c.phone], ['Email', c.email], ['Delivery address', o.delivery_address]].filter(x => x[1]).map(([k, v]) => `<div><small>${k}</small><span>${esc(v)}</span></div>`).join('');
      const w = waLink(`Hi BharatScheme, about my order ${o.id}.`); $$('[data-owa]').forEach(a => { if (w) a.href = w; else a.hidden = true; });
      if (r.upi && !paid) upiBox(o, r.upi);
      if (!r.canPay && !r.upi && !paid && !free && o.status !== 'cancelled') {
        $('#oderr').className = 'odsoon';
        $('#oderr').innerHTML = r.payments === false ? '<b>Online payment is starting soon.</b> Your order is saved. Our team will call you to confirm it and help you pay. You can also message us on WhatsApp.' : '<b>This payment link has expired.</b> Message us on WhatsApp and we will help you pay.';
      }
      if (r.canPay && !paid) {
        const b = $('#odpay'); b.hidden = false; b.textContent = `Pay ₹${Number(o.amount).toLocaleString('en-IN')} now`;
        b.addEventListener('click', async () => { b.disabled = true; const p = await api(`/api/orders/${encodeURIComponent(o.id)}/pay`, { method: 'POST' }); if (p.paid) return location.reload(); if (!p.ok) { b.disabled = false; $('#oderr').textContent = p.error || 'Could not open payment.'; return; } try { await startPay(p.payment); } catch (e) { b.disabled = false; $('#oderr').textContent = (e && e.message && !/^load /.test(e.message)) ? e.message : 'Could not open payment. Please try again.'; } });
      }
      if (!rent) $('#odgovnote').textContent = o.draft && o.draft.govFee ? `Government fee of ${inr(o.draft.govFee)} is not included. It is collected later, at the time of booking on the official portal.` : 'Government fee, if any, is paid at actual on the official portal.';
      if (free) $('#odpaycard').hidden = true;
      if (!rent) { $('#oddraftc').hidden = true; if (o.draft && o.draft.note) { $('#odnotec').hidden = false; $('#odnote').textContent = o.draft.note; } }
      if (o.draft && o.draft.hsrp) {
        const h = o.draft.hsrp, need = { new: 'New HSRP plates', sticker: 'Colour sticker only', replacement: 'Replacement plate' }[h.need] || h.need;
        $('#odnotec').hidden = false;
        $('#odnotec').innerHTML = `<b class="appct">Your vehicle</b><div class="odkv">${[['Vehicle number', h.regNo], ['Service', need], ['Fuel', h.fuel], ['Chassis (last 5)', h.chassis5], ['Engine (last 5)', h.engine5], ['Fitment', h.homeFit ? 'At home: ' + h.address : 'At the fitment centre']].map(([k, v]) => `<div><small>${k}</small><span>${esc(v || '')}</span></div>`).join('')}</div>${o.draft.note ? `<p class="odnotep">${esc(o.draft.note)}</p>` : ''}`;
        $('#odgovnote').textContent = 'All included: official plate fee, fitting and our help.';
      }
      if (o.draft && Array.isArray(o.draft.formView) && o.draft.formView.length) {
        const v = o.draft.formView, first = v.slice(0, 8), rest = v.slice(8);
        const kv = rows => `<div class="odkv">${rows.map(([, k, x]) => `<div><small>${esc(k)}</small><span>${esc(x)}</span></div>`).join('')}</div>`;
        $('#odnotec').hidden = false;
        $('#odnotec').innerHTML = `<b class="appct">Your application details</b>${kv(first)}${rest.length ? `<details class="odmore"><summary>Show all details</summary>${kv(rest)}</details>` : ''}${o.draft.govFee ? `<p class="odnotep">Government fee to pay later, at the time of appointment booking: <b>${inr(o.draft.govFee)}</b>.</p>` : ''}<p class="odnotep">Something wrong? Tell us on WhatsApp before we submit it.</p>`;
      }
      if (o.draft && o.draft.ll) {
        const l = o.draft.ll, COV = { MCWOG: 'Scooty, gearless (MCWOG)', MCWG: 'Bike with gear (MCWG)', LMV: 'Car (LMV)' };
        $('#odnotec').hidden = false;
        $('#odnotec').innerHTML = `<b class="appct">Your learner licence details</b><div class="odkv">${[['Licence for', (l.cov || []).map(x => COV[x] || x).join(', ')], ['Name', o.contact && o.contact.name], ['Relation', `${l.rel || ''} ${l.father || ''}`], ['Date of birth', l.dob], ['City / RTO', l.rto], ['Address', `${l.address || ''}${l.pin ? ', ' + l.pin : ''}`]].map(([k, v]) => `<div><small>${k}</small><span>${esc(v || '')}</span></div>`).join('')}</div>${o.draft.govFee ? `<p class="odnotep">Government fee to pay later, at the time of booking on Sarathi: <b>${inr(o.draft.govFee)}</b>.</p>` : ''}<p class="odnotep">Something wrong? Tell us on WhatsApp before we submit it on Sarathi.</p>`;
      }
      if (free && !paid && !o.progress) $('#odstat').outerHTML = '<span id="odstat" class="appst stbig info">Request received</span>';
      if (rent && o.draft && window.BSRent) {
        const host = $('#odpages'), wrap = $('#odpw');
        window.BSRent.render(host, o.draft, `Order ${o.id}`);
        const fit = () => window.BSRent.scaleTo(wrap, host); fit(); addEventListener('resize', fit);
        $('#odpdf').addEventListener('click', () => { document.body.classList.add('printing'); host.style.transform = 'none'; window.print(); setTimeout(() => { document.body.classList.remove('printing'); fit(); }, 600); });
      } else $('#odpdf').hidden = true;
    });
  }
}
})();
