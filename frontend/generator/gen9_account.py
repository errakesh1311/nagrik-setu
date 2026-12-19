# v9: login, checkout and order status pages (logic in assets/account.js).

def _app_page(name, title, body, scripts=('data.js', 'site.js', 'rent.js', 'account.js'), header=True):
    h = head(title, title, name, noindex=True)
    h = h[:h.index('<body')] + '<body class="acct">\n'
    h += (f'''<header class="apph"><div class="wrap"><a class="rlogo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
 <a class="apphelp" href="#" data-wa="Hi BharatScheme, I need help with my rent agreement."><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3a.4.4 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg><span>Need help? Chat on WhatsApp</span></a></div></header>
''' if header else '') + body + '\n' + (f'<footer class="cofoot">BharatScheme is a brand of {e(LEGAL_ENTITY)} ({LEGAL_IDS}). Private assistance service, not a government website. · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/refund-policy">Refunds</a></footer>\n' if header else '') + ''.join(f'<script src="{s}"></script>\n' for s in scripts) + '</body>\n</html>\n'
    write(name, h)


def account_pages():
    shutil.copy(os.path.join(here, '..', 'assets', 'account.js'), OUT)
    ic = RI  # icons from gen6_rent

    # ---------------- login ----------------
    _tick = _SV('<path d="M20 6 9 17l-5-5"/>')
    wa_ic = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>'
    login = f"""<main class="lw4" id="login">
 <div class="lbg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="lgridbg"></i></div>
 <header class="ltop">
  <a class="ltlogo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
  <a class="lthelp" href="#" data-wa="Hi BharatScheme, I need help logging in.">{wa_ic}<span>Need help?</span></a>
 </header>
 <div class="lgrid">
  <section class="lhero" id="lhero">
   <p class="lseye"><span></span>Online citizen-services helpdesk</p>
   <h2>Your paperwork, <br><em>sorted</em> from your phone.</h2>
   <p class="lslead">One login for rent agreements, PAN, passport, certificates and 60 services in all. See the fee first, pay online, track everything.</p>
   <ul class="lticks"><li>{_tick}Fee shown upfront</li><li>{_tick}Track every order</li><li>{_tick}Real people on WhatsApp</li></ul>
   <div class="lstage" aria-hidden="true">
    <div class="fdoc">
     <div class="fdh"><b>Rental Agreement</b><span>Draft</span></div>
     <i style="width:92%"></i><i style="width:78%"></i><i style="width:86%"></i><i style="width:60%"></i>
     <div class="fdsig"><svg viewBox="0 0 120 40"><path d="M4 30c10-18 18-22 22-14s-6 18 4 12 14-24 22-16-2 18 8 12 16-14 22-10 6 10 14 6 12-8 16-6" fill="none" stroke="#2d4ae8" stroke-width="2.4" stroke-linecap="round"/></svg><span>Signed</span></div>
    </div>
    <div class="fchip c1"><i class="fi-ok">{_tick}</i><div><b>Code verified</b><span>Logged in securely</span></div></div>
    <div class="fchip c2"><i class="fi-pay">{_SV('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>')}</i><div><b>Paid by UPI</b><span>Receipt in your account</span></div></div>
    <div class="fchip c3"><i class="fi-wa">{wa_ic}</i><div><b>Status update</b><span>Your document is ready</span></div></div>
    <div class="fotp"><span>Your login code</span><div><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
   </div>
  </section>
  <section class="lmain">
   <div class="lcard2">
    <a class="llogo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
    <ol class="lsteps" id="lsteps" hidden><li class="done"><i>✓</i><span id="lstep1lbl">Draft</span></li><li class="now"><i>2</i><span>Login</span></li><li><i>3</i><span>Pay</span></li></ol>
    <h1 id="ltitle">Welcome to BharatScheme</h1>
    <p class="lctx" id="lctx" hidden></p>
    <p class="lnew" id="lnew">New here? <a href="/login?signup=1" id="lsignup">Create a free account</a>. It takes 30 seconds.</p>
    <p class="lnote" id="lnote" hidden>Please log in to continue.</p>
    <p class="lload" id="lload"><span class="lspin"></span></p>
    <div id="lotp" hidden>
     <div class="ltabs" id="ltabs" role="tablist" aria-label="Log in with">
      <button type="button" role="tab" data-m="phone" aria-selected="true">{_SV('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>')}Mobile</button>
      <button type="button" role="tab" data-m="email" aria-selected="false">{_SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>')}Email</button>
      <span class="ltabpill" aria-hidden="true"></span>
     </div>
     <form id="lstep1" novalidate>
      <label for="lphone">Mobile number</label>
      <div class="lph"><span><b class="lflag" aria-hidden="true"></b>+91</span><input id="lphone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="98765 43210" maxlength="10" required></div>
      <small class="lhint">We'll send a 6-digit code to this number.</small>
      <button class="btn lbtn" id="lsend" type="submit">Get OTP<span aria-hidden="true">→</span></button>
      <button type="button" class="lnk lswitch" id="touse_email" hidden>Use email instead</button>
     </form>
     <form id="lemailf" novalidate hidden>
      <label for="lemail">Email address</label>
      <input id="lemail" class="lemail" type="email" autocomplete="email" placeholder="you@example.com" required>
      <small class="lhint">New or existing account, both work. We email you a 6-digit code.</small>
      <button class="btn lbtn" id="lesend" type="submit">Email me a code<span aria-hidden="true">→</span></button>
      <button type="button" class="lnk lswitch" id="touse_phone" hidden>Use mobile number instead</button>
     </form>
     <form id="lstep2" novalidate hidden>
      <div class="lcodeic">{_SV('<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>')}</div>
      <p class="lsent" id="lsent"></p>
      <button type="button" class="lnk ledit" id="lchange">Change</button>
      <p class="lhelp" id="lhelp"></p>
      <div class="otpw"><input class="otp1" id="lcode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="6-digit code"><div class="otpc" id="otpc" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
      <div class="lrow2"><span>Didn't get it?</span><button type="button" class="lnk" id="lresend" disabled>Resend</button></div>
      <button class="btn lbtn" id="lverify" type="submit">Verify and continue<span aria-hidden="true">→</span></button>
     </form>
    </div>
    <div class="lor" id="lor" hidden><span>or</span></div>
    <div id="lgoogle" hidden><div id="gbtn" class="gbtn"></div></div>
    <div id="lnone" hidden class="lnone"><b>Login is being set up</b><p>You can still send us your agreement on WhatsApp and we'll take it from there.</p><a class="btn lbtn" id="lnonewa" href="#">Continue on WhatsApp</a></div>
    <p class="lmsg" id="lmsg" aria-live="polite"></p>
    <p class="lsafe">{_SV('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>')}Secure login · we never share or spam your number</p>
    <p class="lfine">By continuing, you agree to our <a href="terms.html">Terms</a> and <a href="privacy.html">Privacy Policy</a>.</p>
   </div>
  </section>
 </div>
 <footer class="lfoot"><span>BharatScheme is a brand of {e(LEGAL_ENTITY)}, a private service, not a government website.</span><span>We never call to ask for your OTP. Don't share it with anyone.</span></footer>
</main>"""
    _app_page('login.html', 'Log in | BharatScheme', login, scripts=('data.js', 'site.js', 'account.js'), header=False)

    # ---------------- checkout ----------------
    addon = lambda k, icon, title, sub, extra='': f'''<div class="coitem" data-addon="{k}"><i>{icon}</i><div class="cobody"><b>{title}</b><p>{sub}</p>{extra}<button type="button" class="lnk corm" hidden>Remove</button></div><button type="button" class="coadd"></button></div>'''
    esign_ic = _SV('<path d="M4 20h16"/><path d="M6 16l9.5-9.5a2 2 0 0 1 3 3L9 19H6z"/>')
    notary_ic = _SV('<circle cx="12" cy="9" r="5"/><path d="M9 13.5L8 21l4-2 4 2-1-7.5"/>')
    police_ic = _SV('<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>')
    clock_ic = _SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
    co = f'''<main class="cowrap">
 <p class="lload" id="coload">Loading your order…</p>
 <div class="wrap cog" id="checkout" hidden>
  <div class="comain">
   <ol class="costep" aria-label="Steps"><li class="done"><i>✓</i><span class="sl">Agreement details</span></li><li class="on"><i>2</i><span class="sl">Review and pay</span></li><li><i>3</i><span class="sl">We check and stamp</span></li></ol>
   <h1>You're one step away from your <span data-kind>rent agreement</span>.</h1>
   <p class="cosub">Review your order, then pay securely.</p>
   <div class="coeta"><i>{clock_ic}</i><div><b>Usually ready within 1 working day</b><p>We check your draft and the stamp duty for <span data-state></span> first, then share it with you. We work Monday to Saturday.</p></div></div>

   <h2 class="coh">Your details</h2>
   <div class="cocard codet">
    <div class="fld"><label for="coname">Full name</label><input id="coname" autocomplete="name" placeholder="Your name"></div>
    <div class="fld"><label for="cophone">Mobile number <span class="cov" id="cophonev" hidden>✓ Verified</span></label><input id="cophone" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" placeholder="10-digit mobile"></div>
    <div class="fld"><label for="coemail">Email <span class="optl">(optional)</span></label><input id="coemail" type="email" autocomplete="email" placeholder="For the PDF and receipt"></div>
   </div>

   <div class="cohrow"><h2 class="coh">Complete your order</h2><span>All add-ons optional</span></div>
   <div class="coitem on fixed"><i>{ic['stamp']}</i><div class="cobody"><b>e-Stamp paper</b><p>For <span data-state></span>, of the value the law needs for your agreement.</p><small>Stamp duty is paid to the government. We confirm the exact amount and collect it at actual cost, with no markup.</small></div><span class="coinc">✓ Included</span></div>
   {addon('esign', ic['finger'], 'eSign via Aadhaar <span class="cotag">Valid under the IT Act, 2000</span>', 'Everyone signs from their phone with an OTP on their Aadhaar-linked mobile. No printing, no meeting.', '<small>Aadhaar is entered only on the licensed eSign provider&#39;s page, never on our site.</small>')}
   {addon('doorstep', ic['truck'], 'Doorstep delivery', 'Printed on stamp paper and delivered to you for signing.', '<div class="codeliv" id="codeliv" hidden><label for="codaddr">Delivery address</label><textarea id="codaddr" rows="2" placeholder="House no., street, area, city, PIN"></textarea><button type="button" class="lnk" id="cosame">Use the property address</button></div>')}
   {addon('notary', notary_ic, 'Notary', 'Signatures attested by a notary. Common for 11-month agreements.')}
   {addon('police', police_ic, 'Tenant police verification', 'Many cities require it. We prepare and file the form for you.')}

  </div>

  <aside class="coside"><div class="cobox">
   <div class="codoc"><div class="cothw"><div class="pages" id="cothumb"></div></div><div><small>YOUR DOCUMENT</small><b data-kind>Rent Agreement</b><a href="/rent-agreement-create">Preview and edit →</a></div></div>
   <h3 class="cosumh">Order summary</h3>
   <div class="cosum" id="cosum"></div>
   <div class="cpbox" data-cpbox><button type="button" class="cplink">Have a coupon code?</button><div class="cprow" hidden><input class="cpin" maxlength="20" placeholder="Enter code" autocomplete="off" aria-label="Coupon code"><button type="button" class="btn cpbtn">Apply</button></div><p class="cpmsg" aria-live="polite"></p></div>
   <div class="cotot cotot2"><span>Pay now</span><b data-total>₹0</b></div>
   <p class="cogov">+ stamp duty at actual, confirmed by our team before we buy the e-stamp</p>
   <button type="button" class="btn copay" id="copay">{_SV('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>')}<span>Pay <span data-total>₹0</span> securely</span> →</button>
   <p class="coerr" id="coerr" aria-live="polite"></p>
   <p class="copm" id="copaynote">UPI · Cards · Netbanking · Wallets, secure checkout</p>
   <ul class="cobadge"><li>Cancel within 30 minutes of paying for a 50% refund; no refund after that (<a href="/refund-policy">refund policy</a>)</li><li>No OTP or password asked, ever</li><li>Track every step in My Orders</li><li>Help on WhatsApp, Monday to Saturday</li></ul>
   <p class="coacct">Logged in as <b id="cowho"></b> · <button type="button" class="lnk" id="cologout">Log out</button></p>
  </div></aside>
  <div class="comore">
   <div class="cocard conext"><h3>What happens after payment</h3>
    <ol><li><i>1</i><b>Payment confirmed</b><span>You get an order ID straight away.</span></li><li><i>2</i><b>We check and stamp</b><span>Draft review, exact stamp duty, then the e-stamp.</span></li><li><i>3</i><b>You sign</b><span>With Aadhaar eSign, or on a printed copy at your door.</span></li></ol></div>
  </div>
 </div>
 <div class="cobar" id="cobar" hidden><div><small>Pay now</small><b data-total>₹0</b></div><button type="button" class="btn copay" id="copay2">Pay securely →</button></div>
</main>'''
    _app_page('rent-agreement-checkout.html', 'Checkout | BharatScheme', co)

    # ---------------- order status ----------------
    os_ = f'''<main class="cowrap"><div class="wrap osw" id="orderst">
 <p class="lload" id="osload">Checking your payment…</p>
 <div class="oscard" data-os="paid" hidden><div class="osic ok">{ic['check']}</div><h1>Payment received</h1><p>Thank you. Your order <b data-oid></b> for <b data-otitle></b> is confirmed.</p>
  <div class="ositems" id="ositems"></div>
  <div class="osnext"><h3>What happens next</h3><ol><li>Our team checks your order, usually the same working day.</li><li>We call or WhatsApp you for any documents or changes.</li><li>You can follow every step in My Orders.</li></ol></div>
  <div class="osact"><a class="btn y" href="/my-orders">View in My Orders</a><a class="btn gh" data-owa href="#" target="_blank" rel="noopener">Message us on WhatsApp</a></div></div>
 <div class="oscard" data-os="checking" hidden><div class="osic spin"></div><h1>Confirming your payment…</h1><p>This usually takes a few seconds. Please don't close this page.</p></div>
 <div class="oscard" data-os="unpaid" hidden><div class="osic warn">!</div><h1>Payment not completed</h1><p>Your order <b data-oid></b> (<b data-oamt></b>) is saved, but we haven't received the payment yet. If money left your account, it will be updated here automatically, so please don't pay twice.</p>
  <p class="coerr" id="oserr"></p><div class="osact"><button class="btn y" data-retry type="button">Try again</button><a class="btn gh" data-owa href="#" target="_blank" rel="noopener">Ask on WhatsApp</a></div></div>
 <div class="oscard" data-os="failed" hidden><div class="osic bad">×</div><h1>Payment failed</h1><p>The payment link for order <b data-oid></b> has expired. You can place the order again; nothing was charged for this one.</p>
  <div class="osact"><a class="btn y" href="/rent-agreement-checkout">Try again</a><a class="btn gh" data-owa href="#" target="_blank" rel="noopener">Ask on WhatsApp</a></div></div>
 <div class="oscard" data-os="saved" hidden><div class="osic ok">{ic['check']}</div><h1>Order saved</h1><p>We've saved order <b data-oid></b> (<b data-oamt></b>). Online payment is being set up, so our team will call you to complete it.</p>
  <div class="osact"><a class="btn y" data-owa href="#" target="_blank" rel="noopener">Message us on WhatsApp</a><a class="btn gh" href="index.html">Back to home</a></div></div>
 <div class="oscard" data-os="missing" hidden><div class="osic bad">?</div><h1>Order not found</h1><p>We couldn't find this order on your account. Check that you're logged in with the same mobile number or Google account.</p>
  <div class="osact"><a class="btn y" href="/login?next=/rent-agreement-checkout">Log in</a><a class="btn gh" href="index.html">Back to home</a></div></div>
</div></main>'''
    _app_page('rent-agreement-order.html', 'Your order | BharatScheme', os_, scripts=('data.js', 'site.js', 'account.js'))
    app_pages()
    apply_page()


def _hsrp_apply_link():
    p = os.path.join(OUT, 'hsrp.html')
    if not os.path.exists(p): print('hsrp.html not built yet; apply link skipped'); return
    t = open(p, encoding='utf-8').read()
    if 'apcard' in t: return
    tag = '<!--APCARD-->'
    if tag not in t: print('HSRP booking card not found; apply link skipped'); return
    f = HSRP_FROM
    blk = f'<div class="apcard"><div><small>Complete package</small><b>From ₹{f:,}</b><span>Plate, fitting and our help, all included</span></div></div>'
    t = t.replace(tag, blk, 1)
    t = t.replace('<button class="btn y" type="button" data-open="signin">Sign In</button>', '<a class="btn y" href="/my-orders">Log in</a>')
    t = t.replace('<b data-t="pc2">₹ — set fee</b>', f'<b data-t="pc2">From ₹{f:,}</b>').replace("pc2:'₹ — फीस लिखें'", f"pc2:'₹{f:,} से'")
    rows = ''.join(f'<li><span>{v["label"]}</span><b>₹{v["amount"]:,}</b></li>' for v in HSRP_PACKAGES.values()) + f'<li><span>Colour sticker only (any vehicle)</span><b>₹{HSRP_STICKER:,}</b></li>'
    t = t.replace('<b data-t="pr6">₹ — set your fee</b>', f'<b data-t="pr6">From ₹{f:,}</b><ul class="hpk">{rows}</ul>').replace("pr6:'₹ — अपनी फीस लिखें'", f"pr6:'₹{f:,} से'")
    css = ('<style>.apcard{display:flex;align-items:center;justify-content:space-between;gap:12px;background:linear-gradient(120deg,#eef2ff,#e6edff);'
           'border:1px solid #cdd8fb;border-radius:14px;padding:14px 16px;margin:0 0 6px}.apcard small{display:block;font:700 11.5px inherit;letter-spacing:.06em;'
           'text-transform:uppercase;color:#3b55c9}.apcard b{display:block;font-size:24px;font-weight:800;color:#022b50;line-height:1.15}.apcard span{display:block;'
           'font-size:12.5px;color:#4a5568}.apcard .apbtn{flex:none;background:#2d4ae8;color:#fff;padding:12px 16px;border-radius:12px;font-weight:700;'
           'text-decoration:none;white-space:nowrap}.apor{display:flex;align-items:center;gap:10px;margin:10px 0 12px;color:#6b7280;font-size:12.5px;font-weight:600}'
           '.apor::before,.apor::after{content:"";flex:1;height:1px;background:#e3e8f0}'
           '.bkcard .bkask{margin:14px 0 6px;font-weight:700;color:#022b50}.bkcard .bklist{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:7px}.bkcard .bklist li{position:relative;padding-left:26px;font-size:14.5px;color:#3b4757}.bkcard .bklist li:before{content:"✓";position:absolute;left:0;top:1px;width:18px;height:18px;border-radius:50%;background:#e3f6eb;color:#1f9d55;font-size:11px;font-weight:800;line-height:18px;text-align:center}.bkcard .bkbtn{display:flex;align-items:center;justify-content:center;width:100%;text-decoration:none}.bkcard .bkwa{display:block;text-align:center;margin:12px 0 4px;color:#128c4a;font-weight:700;text-decoration:none}'
           '.hpk{list-style:none;margin:10px 0 12px;padding:0;display:grid;gap:6px}.hpk li{display:flex;justify-content:space-between;gap:12px;font-size:14.5px;padding:7px 10px;border-radius:9px;background:rgba(2,43,80,.05)}.hpk b{font-size:15px!important;display:inline!important;margin:0!important;line-height:1.3!important}.hpk span{line-height:1.3}</style>')
    t = t.replace('</head>', css + '</head>', 1)
    open(p, 'w', encoding='utf-8').write(t)
