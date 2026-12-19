# v10: logged-in account area: /dashboard, /my-orders, /my-order?id=  (logic in assets/account.js)

def _app_shell(name, title, active, main):
    nav = [('dashboard.html', 'Home', 'home', _SV('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>')),
           ('my-orders.html', 'My Orders', 'orders', _SV('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'))]
    svc = [('rent-agreement-create.html', 'Rent agreement', RI['live']), ('hsrp.html', 'HSRP number plate', _SV('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h10"/>')),
           ('schemes.html', 'Scheme finder', _SV('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>')), ('tools.html', 'Free tools', _SV('<path d="M14 6l4 4-8 8H6v-4z"/>'))]
    h = head(title, title, name, noindex=True)
    h = h[:h.index('<body')] + '<body class="appb">\n'
    h += f'''<div class="acshell" id="appshell">
 <aside class="appside" id="appside">
  <a class="rlogo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
  <nav class="appnav">
   {''.join(f'<a href="{u}" class="{"on" if k == active else ""}"><i>{ic}</i>{t}</a>' for u, t, k, ic in nav)}
   <span class="appsec">Start a service</span>
   {''.join(f'<a href="{u}"><i>{ic}</i>{t}</a>' for u, t, ic in svc)}
   <span class="appsec">Help</span>
   <a href="#" data-wa="Hi BharatScheme, I need help with my account."><i>{_SV('<path d="M4 19l1.5-4A8 8 0 1 1 9 19z"/>')}</i>Chat on WhatsApp</a>
  </nav>
  <div class="appuser" id="appuser"><button type="button" id="appuserbtn" aria-haspopup="true"><b class="appav" id="appav">··</b><span><b id="appname">Loading…</b><small id="appsub"></small></span><i>{_SV('<path d="M7 14l5-5 5 5"/>')}</i></button>
   <div class="appmenu" id="appmenu" hidden><button type="button" id="appprof">Profile</button><a href="index.html">Go to website</a><button type="button" id="applogout" class="danger">Log out</button></div></div>
 </aside>
 <div class="appmain">
  <div class="apptop"><button type="button" class="appburger" id="appburger" aria-label="Menu">{_SV('<path d="M4 7h16M4 12h16M4 17h16"/>')}</button><a class="rlogo" href="index.html">{LOGO}<span>Bharat<i>Scheme</i></span></a><button type="button" class="appav apptopav" id="apptopav" aria-label="Your profile">··</button></div>
  {main}
 </div>
</div>
<nav class="appbnav" aria-label="Account">
 <a href="dashboard.html" class="{"on" if active == "home" else ""}">{_SV('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>')}Home</a>
 <a href="my-orders.html" class="{"on" if active == "orders" else ""}">{_SV('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>')}Orders</a>
 <button type="button" class="bnew" data-create aria-label="Start a new service"><b>{_SV('<path d="M12 5v14M5 12h14"/>')}</b>New</button>
 <a href="schemes.html">{_SV('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>')}Schemes</a>
 <a href="#" data-wa="Hi BharatScheme, I need help with my account.">{_SV('<path d="M4 19l1.5-4A8 8 0 1 1 9 19z"/>')}Help</a>
</nav>
<div class="appmodal" id="createmodal" hidden><div class="appmbox"><div class="appmh"><b>Search</b><button type="button" data-close aria-label="Close">×</button></div>
 <input id="createq" type="search" placeholder="Search services, e.g. PAN, passport, rent" autocomplete="off"><p class="appsec2" id="createlbl">Popular services</p><div class="createlist" id="createlist"></div></div></div>
<div class="appmodal" id="profmodal" hidden><div class="appmbox"><div class="appmh"><b>Your profile</b><button type="button" data-close aria-label="Close">×</button></div>
 <form id="profform" class="profform" novalidate><label>Full name<input id="pname" autocomplete="name"></label><label>Mobile<input id="pphone" readonly></label><label>Email<input id="pemail" type="email" autocomplete="email" placeholder="you@example.com"></label>
 <p class="coerr" id="perr"></p><button class="btn lbtn" type="submit">Save</button></form></div></div>
<script src="data.js"></script>
<script src="site.js"></script>
<script src="rent.js"></script>
<script src="account.js"></script>
</body>
</html>
'''
    write(name, h)


def app_pages():
    import shutil as _sh, os as _os
    _sh.copy(_os.path.join(here, '..', 'assets', 'qrcode.js'), OUT)
    plus = _SV('<path d="M12 5v14M5 12h14"/>')
    cr = f'<button type="button" class="btn appcreate" data-create>{plus}Start a new service</button>'
    chev = _SV('<path d="M9 6l6 6-6 6"/>')
    hs_from = globals().get('HSRP_FROM', 1199)
    tiles = [('rent-agreement-create.html', RI['live'], 'Rent agreement', 'Draft online, e-stamp paper, doorstep delivery', 't1'),
             ('apply.html?s=hsrp-number-plate', _SV('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h10"/>'), 'HSRP number plate', f'All-inclusive from ₹{hs_from:,}, fitted for you', 't2'),
             ('service-pan-card-new.html', _SV('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h3"/>'), 'New PAN card', 'Apply with our help, card at your address', 't3'),
             ('schemes.html', _SV('<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>'), 'Scheme finder', 'See which government schemes you qualify for', 't4')]
    _app_shell('dashboard.html', 'Dashboard | BharatScheme', 'home', f'''<main class="appc dash" id="apphome">
  <section class="dhero">
   <div class="dhero-tx"><p class="dkick" id="dgreet">Namaste</p><h1 id="dname">Welcome to BharatScheme</h1><p id="dsum">Track your orders and start a new service, all in one place.</p>
    <button type="button" class="dhsearch" data-create>{_SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>')}<span>Search 60+ services: PAN, passport, rent agreement…</span><kbd>/</kbd></button></div>
   <button type="button" class="btn dnew" data-create>{plus}Start a new service</button>
  </section>
  <div class="dalerts" id="dalerts"></div>
  <div class="dstats" id="dstats" hidden></div>
  <div class="dgrid">
   <div class="dcol">
    <div class="appcard dcard" id="homeorders">
     <div class="dch"><b>Your orders</b><a href="my-orders.html" id="dall" hidden>See all {chev}</a></div>
     <div id="homeolist"><div class="dskel"></div><div class="dskel"></div></div>
    </div>
    <div class="appcard dcard">
     <div class="dch"><b>Popular right now</b></div>
     <div class="dtiles">{''.join(f'<a class="dtile {c}" href="{u}"><i>{ic}</i><span><b>{t}</b><small>{d}</small></span>{chev}</a>' for u, ic, t, d, c in tiles)}</div>
    </div>
    <div class="appcard dcard dall" id="dall2">
     <div class="dch"><b>All services</b><span class="dcount">{len(S)} services</span></div>
     <div class="dcats" role="tablist">{''.join(f'<button type="button" role="tab" data-cat="{e(c)}" class="{"on" if i == 0 else ""}">{icon(c, 16)}{e(c)}</button>' for i, c in enumerate(CATS))}</div>
     <div class="dsvcs" id="dsvcs">{''.join(f'<a href="{href(x)}" data-cat="{e(x["cat"])}"{"" if x["cat"] == CATS[0] else " hidden"}><i>{icon(x["cat"], 18)}</i><span><b>{e(x["name"])}</b><small>{e(x["hi"])}</small></span><em>{(lambda f: ("₹" + format(f, ",")) if f else "Free")(svc_fee(x["slug"], x["cat"]) if "svc_fee" in globals() else 0)}</em></a>' for x in S)}</div>
     <label class="appsbox dsbox">{_SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>')}<input id="homeq" type="search" placeholder="Or search, e.g. passport, driving licence" autocomplete="off"></label>
     <div class="appres" id="homeres" hidden></div>
     <div id="homedef" hidden><div class="dchips" id="homepop"></div></div>
    </div>
   </div>
   <aside class="dcol">
    <div class="appcard dcard dme" id="dme">
     <div class="dmeh"><b class="appav dmeav" id="dmeav">··</b><span><b id="dmename">Your account</b><small id="dmesub"></small></span></div>
     <div class="dmekv" id="dmekv"></div>
     <button type="button" class="btn dmebtn" id="dmeedit">Edit profile</button>
    </div>
    <div class="appcard dcard dhelp">
     <b>Need help?</b>
     <p>Real people, {CONTACT_HOURS}. Ask about any service or your order.</p>
     <a class="btn dwa" href="#" data-wa="Hi BharatScheme, I need help.">{_SV('<path d="M4 19l1.5-4A8 8 0 1 1 9 19z"/>')}Chat on WhatsApp</a>
     <a class="btn dcall" href="tel:{CONTACT_TEL}">{_SV('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>')}Call {CONTACT_PHONE}</a>
    </div>
    <div class="appcard dcard dsafe">
     <b>Stay safe</b>
     <ul><li>We never ask for your OTP or passwords.</li><li>Government fees are paid on official portals, at actual cost.</li><li>Pay only from your order page on bharatscheme.com, and check the name before you pay.</li></ul>
    </div>
   </aside>
  </div>
 </main>''')

    _app_shell('my-orders.html', 'My orders | BharatScheme', 'orders', f'''<main class="appc" id="apporders">
  <div class="apph1"><div><h1>My Orders</h1><p>Manage your orders and receipts.</p></div>{cr}</div>
  <div class="appbanner" id="appbanner"><i>{_SV('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h10"/>')}</i><div><b>HSRP number plate, all included</b><p>Official plate fee, booking and fitting in one price, from ₹{globals().get('HSRP_FROM', 1199):,}. Fitted at the centre or at your home.</p></div><a class="btn rgen" href="apply.html?s=hsrp-number-plate">Book HSRP →</a><button type="button" class="appx" id="bannerx" aria-label="Dismiss">×</button></div>
  <div class="appcard" id="drafts" hidden><div class="appdh"><b>Drafts in progress</b><small>Pick up where you left off. Drafts are saved on this device.</small></div><div id="draftlist"></div></div>
  <label class="appsbox appsbox2">{_SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>')}<input id="oq" type="search" placeholder="Search orders…" autocomplete="off"></label>
  <div class="appfil"><select id="otype"><option value="">All types</option></select><select id="ostat"><option value="">All statuses</option><option value="paid">Paid</option><option value="pending">Payment pending</option><option value="failed">Failed</option><option value="created">Payment due</option></select><select id="osort"><option value="new">Newest first</option><option value="old">Oldest first</option></select></div>
  <p class="appcount" id="ocount">Loading…</p>
  <div class="appcard apptbl"><div class="appth"><span>Order</span><span>Date</span><span>Status</span><span></span></div><div id="olist"></div>
   <div class="appempty" id="oempty" hidden><i>{_SV('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>')}</i><b>No orders yet</b><p>When you place an order, it shows up here.</p><button type="button" class="btn rgen" data-create>Start a new service</button></div></div>
 </main>''')

    import json as _jd
    _docs = _jd.dumps({x['slug']: x.get('docs', [])[:8] for x in S if x.get('docs')}, ensure_ascii=False).replace('</', '<\\/')
    _app_shell('my-order.html', 'Order details | BharatScheme', 'orders', f'''<main class="appc" id="apporder">
  <script>window.BS_DOCS={_docs};</script>
  <a class="appback" href="my-orders.html">← My Orders</a>
  <p class="lload" id="odload">Loading order…</p>
  <div id="odwrap" hidden>
   <div class="apph1"><div><h1 id="odtitle"></h1><p>Order <b id="odid"></b> · placed <span id="oddate"></span></p></div><span class="appst" id="odstat"></span></div>
   <div class="odg">
    <div>
     <div class="odwait" id="odwait" hidden><b>We need something from you</b><p></p><a class="btn" href="#oddocs" data-oddgo>Upload it here ↓</a></div>
     <div class="appcard"><b class="appct">Progress</b><ol class="odtl" id="odtl"></ol></div>
     <div class="appcard oddocs" id="oddocs" hidden>
      <div class="oddh"><div><b class="appct">Your documents</b><p class="oddsub" id="oddsub">Upload them here. No need to send anything on WhatsApp.</p></div>
       <label class="btn rgen oddup"><input type="file" id="oddfile" multiple accept=".pdf,image/*" hidden>Upload documents</label></div>
      <ul class="oddneed" id="oddneed" hidden></ul>
      <p class="oddmsg" id="oddmsg" aria-live="polite"></p>
      <ul class="oddlist" id="oddlist"></ul>
      <p class="oddhint">PDF or photo (JPG, PNG), up to 5 MB each. Only you and our team can see these files.</p>
     </div>
     <div class="appcard" id="odupc" hidden><b class="appct">Updates from our team</b><ul class="odup" id="odup"></ul></div>
     <div class="appcard" id="odnotec" hidden><b class="appct">Your note</b><p class="odnotep" id="odnote"></p></div>
     <div class="appcard" id="oddraftc"><b class="appct">Your draft</b><div class="oddoc"><div class="pgwrap" id="odpw"><div class="pages" id="odpages"></div></div></div>
      <div class="odact2"><button class="btn gh" type="button" id="odpdf">Download draft PDF</button><a class="btn gh" href="rent-agreement-create.html">Edit in builder</a></div></div>
    </div>
    <div>
     <div class="appcard" id="odpaycard"><b class="appct">Payment</b><div class="cosum" id="oditems"></div><div class="cotot"><span>Total</span><b id="odamt"></b></div><p class="odnote" id="odgovnote">Stamp duty is confirmed by our team and collected separately at actual cost.</p>
      <button class="btn copay" type="button" id="odpay" hidden>Pay now</button><p class="coerr" id="oderr"></p>
      <button class="btn odrcpt" type="button" id="odreceipt" hidden>{_SV('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}Download receipt</button></div>
     <div class="appcard"><b class="appct">Contact</b><div class="odkv" id="odcontact"></div></div>
     <a class="btn y odwa" data-owa href="#" target="_blank" rel="noopener">Ask about this order on WhatsApp</a>
    </div>
   </div>
  </div>
  <div class="appcard appempty" id="odmissing" hidden><b>Order not found</b><p>We couldn't find this order on your account.</p><a class="btn rgen" href="my-orders.html">Back to My Orders</a></div>
 </main>''')
