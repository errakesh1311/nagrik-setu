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
  <div class="apptop"><button type="button" class="appburger" id="appburger" aria-label="Menu">{_SV('<path d="M4 7h16M4 12h16M4 17h16"/>')}</button><a class="rlogo" href="index.html">{LOGO}<span>Bharat<i>Scheme</i></span></a></div>
  {main}
 </div>
</div>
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
    plus = _SV('<path d="M12 5v14M5 12h14"/>')
    cr = f'<button type="button" class="btn appcreate" data-create>{plus}Create document</button>'
    _app_shell('dashboard.html', 'Dashboard | BharatScheme', 'home', f'''<main class="appc" id="apphome">
  <div class="apph1"><div><h1>Citizen services made easy</h1><p>Start a rent agreement, apply for documents and track your orders, all in one place.</p></div></div>
  <div class="appcard appsearch">
   <label class="appsbox">{_SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>')}<input id="homeq" type="search" placeholder="Search for a service, e.g. rent agreement" autocomplete="off"></label>
   <div class="appres" id="homeres" hidden></div>
   <div id="homedef">
    <p class="appsec2">Important links</p>
    <div class="appquick">
     <a href="rent-agreement-create.html"><i>{RI['live']}</i><span><b>Make a <em>rent agreement</em></b><small>Live draft, e-stamp, Aadhaar eSign</small></span>{_SV('<path d="M9 6l6 6-6 6"/>')}</a>
     <a href="hsrp.html"><i>{_SV('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h10"/>')}</i><span><b>Book an <em>HSRP number plate</em></b><small>High security plates for your vehicle</small></span>{_SV('<path d="M9 6l6 6-6 6"/>')}</a>
     <a href="schemes.html"><i>{_SV('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>')}</i><span><b>Find <em>government schemes</em></b><small>Check which schemes you qualify for</small></span>{_SV('<path d="M9 6l6 6-6 6"/>')}</a>
    </div>
    <p class="appsec2">Popular services</p>
    <div class="applist" id="homepop"></div>
   </div>
  </div>
  <div class="appcard appmini" id="homeorders" hidden><div class="appmh2"><b>Recent orders</b><a href="my-orders.html">See all →</a></div><div id="homeolist"></div></div>
 </main>''')

    _app_shell('my-orders.html', 'My orders | BharatScheme', 'orders', f'''<main class="appc" id="apporders">
  <div class="apph1"><div><h1>My Orders</h1><p>Manage your orders and receipts.</p></div>{cr}</div>
  <div class="appbanner" id="appbanner"><i>{RI['finger']}</i><div><b>Sign without meeting</b><p>Add Aadhaar eSign to your rent agreement at checkout, so the landlord and tenant can sign from their own phones.</p></div><a class="btn rgen" href="rent-agreement-create.html">Make a rent agreement →</a><button type="button" class="appx" id="bannerx" aria-label="Dismiss">×</button></div>
  <div class="appcard" id="drafts" hidden><div class="appdh"><b>Drafts in progress</b><small>Pick up where you left off. Drafts are saved on this device.</small></div><div id="draftlist"></div></div>
  <label class="appsbox appsbox2">{_SV('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>')}<input id="oq" type="search" placeholder="Search orders…" autocomplete="off"></label>
  <div class="appfil"><select id="otype"><option value="">All types</option></select><select id="ostat"><option value="">All statuses</option><option value="paid">Paid</option><option value="pending">Payment pending</option><option value="failed">Failed</option><option value="created">Saved</option></select><select id="osort"><option value="new">Newest first</option><option value="old">Oldest first</option></select></div>
  <p class="appcount" id="ocount">Loading…</p>
  <div class="appcard apptbl"><div class="appth"><span>Order</span><span>Date</span><span>Status</span><span></span></div><div id="olist"></div>
   <div class="appempty" id="oempty" hidden><i>{_SV('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>')}</i><b>No orders yet</b><p>When you place an order, it shows up here.</p><button type="button" class="btn rgen" data-create>Create document</button></div></div>
 </main>''')

    _app_shell('my-order.html', 'Order details | BharatScheme', 'orders', f'''<main class="appc" id="apporder">
  <a class="appback" href="my-orders.html">← My Orders</a>
  <p class="lload" id="odload">Loading order…</p>
  <div id="odwrap" hidden>
   <div class="apph1"><div><h1 id="odtitle"></h1><p>Order <b id="odid"></b> · placed <span id="oddate"></span></p></div><span class="appst" id="odstat"></span></div>
   <div class="odg">
    <div>
     <div class="odwait" id="odwait" hidden><b>We need something from you</b><p></p><a class="btn" data-owa href="#">Reply on WhatsApp</a></div>
     <div class="appcard"><b class="appct">Progress</b><ol class="odtl" id="odtl"></ol></div>
     <div class="appcard" id="odupc" hidden><b class="appct">Updates from our team</b><ul class="odup" id="odup"></ul></div>
     <div class="appcard" id="odnotec" hidden><b class="appct">Your note</b><p class="odnotep" id="odnote"></p></div>
     <div class="appcard" id="oddraftc"><b class="appct">Your draft</b><div class="oddoc"><div class="pgwrap" id="odpw"><div class="pages" id="odpages"></div></div></div>
      <div class="odact2"><button class="btn gh" type="button" id="odpdf">Download draft PDF</button><a class="btn gh" href="rent-agreement-create.html">Edit in builder</a></div></div>
    </div>
    <div>
     <div class="appcard" id="odpaycard"><b class="appct">Payment</b><div class="cosum" id="oditems"></div><div class="cotot"><span>Total</span><b id="odamt"></b></div><p class="odnote" id="odgovnote">Stamp duty is confirmed by our team and collected separately at actual cost.</p>
      <button class="btn copay" type="button" id="odpay" hidden>Pay now</button><p class="coerr" id="oderr"></p></div>
     <div class="appcard"><b class="appct">Contact</b><div class="odkv" id="odcontact"></div></div>
     <a class="btn y odwa" data-owa href="#" target="_blank" rel="noopener">Ask about this order on WhatsApp</a>
    </div>
   </div>
  </div>
  <div class="appcard appempty" id="odmissing" hidden><b>Order not found</b><p>We couldn't find this order on your account.</p><a class="btn rgen" href="my-orders.html">Back to My Orders</a></div>
 </main>''')
