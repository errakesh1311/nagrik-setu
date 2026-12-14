# v6: rent agreement landing page with a step-by-step builder and a live draft preview.

# Our service fees, in rupees. Leave as None to show "Set your fee" until you decide.
RENT_FEES = {'pdf': None, 'doorstep': None, 'registered': None}
fee = lambda k: f"₹{RENT_FEES[k]:,}" if RENT_FEES.get(k) else '₹ —'
RENT_FAQS = [
 ("Is an online rent agreement legally valid?", "Yes, as long as it's printed on stamp paper (or e-stamp) of the right value for your state and signed by both parties and two witnesses. Where registration is compulsory, it must also be registered with the sub-registrar."),
 ("Why are most rent agreements for 11 months?", "Under the Registration Act, a lease of 12 months or more has to be registered, which means more stamp duty, registration fees and a visit to the sub-registrar. An 11-month agreement usually avoids compulsory registration. Some states, like Maharashtra, require registration of leave and licence agreements whatever the term."),
 ("How much stamp duty will I pay?", "It depends on your state, the rent, the deposit and the length of the agreement. Some states charge a fixed amount for short agreements; others charge a percentage. We tell you the exact amount for your case before you pay anything."),
 ("Is a notarised agreement enough?", "Notarisation only confirms who signed. It doesn't replace stamp duty, and it doesn't replace registration where registration is compulsory."),
 ("Can there be more than one tenant?", "Yes. Add every adult tenant as a party so each one is bound by the agreement. Flatmates often prefer this."),
 ("Can I change the clauses?", "Yes. You'll see a draft before anything is stamped. Ask for changes to rent increase, notice period, lock-in, pets, painting charges or anything else both sides agree on."),
 ("Do I need to share my Aadhaar number here?", "No. This form only asks for names, mobile numbers and rent details. We collect ID details later, only for the people who sign, and never ask for OTPs or passwords."),
 ("Is police verification of the tenant needed?", "Many cities require landlords to get tenant police verification. It's a separate process, and we can help with it too."),
]

RENT_CLAUSES = [
 ("Rent and due date", "Monthly rent, the day it's due, and how it's paid"),
 ("Security deposit", "Amount, and when and how it's refunded"),
 ("Term and renewal", "Start date, duration and how to renew"),
 ("Rent increase", "Increase on renewal, if agreed"),
 ("Lock-in period", "Minimum stay before either side can exit"),
 ("Notice period", "How much notice each side gives to leave"),
 ("Maintenance and bills", "Who pays society maintenance, electricity and water"),
 ("Repairs", "Who handles minor and major repairs"),
 ("Use of property", "Residential or commercial use only"),
 ("Subletting", "Not allowed without the landlord's written consent"),
 ("Fixtures list", "Fans, lights, ACs, furniture handed over"),
 ("Handover", "Condition at move-out and deductions, if any"),
]

TERMS = [
 ('pets', 'No pets', 'The Tenant shall not keep pets in the Premises without the Landlord\'s written consent.'),
 ('smoke', 'No smoking inside', 'Smoking is not allowed inside the Premises.'),
 ('paint', 'Painting at exit', 'At the end of the tenancy, the cost of repainting the Premises shall be borne by the Tenant, limited to one month\'s rent.'),
 ('family', 'Family use only', 'The Premises shall be occupied only by the Tenant and the Tenant\'s immediate family.'),
 ('parking', 'Includes parking', 'One parking space is included with the Premises.'),
 ('noalter', 'No changes to structure', 'The Tenant shall not make structural changes to the Premises without the Landlord\'s written consent.'),
]

CREATE = 'rent-agreement-create.html'

def rent_page():
    ld = [{"@context":"https://schema.org","@type":"Service","name":"Rent agreement drafting and e-stamping","provider":{"@type":"Organization","name":"BharatScheme"},"areaServed":"IN"},
          {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in RENT_FAQS]}]
    h = head('Rent agreement online: drafted, e-stamped and delivered | BharatScheme',
             'Make a residential or commercial rent agreement online. Fill a short form, watch your draft build page by page, and get it e-stamped and delivered. Private service.',
             'rent-agreement.html', ''.join(f'<script type="application/ld+json">{json.dumps(x)}</script>' for x in ld), active='services')
    h += f'''<section class="hx rhero"><div class="wrap">
 <div>
  <nav class="crumb"><a href="index.html">Home</a> › <a href="services.html">Services</a> › <span>Rent agreement</span></nav>
  <span class="hin">Residential and commercial · All states</span>
  <h1>Rent agreement online, <em>without the running around</em></h1>
  <p class="lede">Answer a few questions and watch your agreement build itself, page by page. When it looks right, we get it e-stamped for your state and delivered.</p>
  <ul class="ticks"><li>Live draft as you type</li><li>e-Stamp of the right value</li><li>Free changes before stamping</li><li>PDF or doorstep copy</li></ul>
  <div class="rstart">
   <p class="rbt">What are you renting out?</p>
   <div class="seg" role="radiogroup" aria-label="Agreement type"><label><input type="radio" name="kind0" value="Residential" checked><span>🏠 Home / flat</span></label><label><input type="radio" name="kind0" value="Commercial"><span>🏢 Shop / office</span></label></div>
   <a class="btn y big" id="rgo" href="{CREATE}">Start my rent agreement →</a>
   <div class="safe"><span>✓ Takes about 3 minutes</span><span>✓ No Aadhaar or OTP asked</span><span>✓ Saved on your device</span></div>
  </div>
  <div class="pricechip"><div><small>Our fee</small><b>{fee('pdf')}</b></div><span>+ stamp duty as per your state, paid to the government</span></div>
 </div>
 <div class="rthumbcard" aria-hidden="true"><div class="rthumbw"><div class="pages" id="rthumb"></div></div><span class="rthtag">Sample draft</span></div>
</div></section>

<section class="sky sec"><div class="wrap">
 <div class="ctr"><span class="kick">How the builder works</span><h2 class="bar">Fill on the left, read on the right</h2><p class="sub">Five short sections. Each answer drops straight into the agreement, so you can read exactly what you're agreeing to before anything is stamped.</p></div>
 <div class="how4 how5">
  <div><b>1</b><h3>Agreement</h3><p>Date, city and state. The state decides the stamp duty.</p></div>
  <div><b>2</b><h3>Property</h3><p>Address, plus the fittings you're handing over.</p></div>
  <div><b>3</b><h3>Terms and rent</h3><p>Rent, deposit, due day, lock-in, notice and increase.</p></div>
  <div><b>4</b><h3>Landlord</h3><p>Owner's name and address. No ID numbers needed.</p></div>
  <div><b>5</b><h3>Tenants</h3><p>One or more tenants, then send it to us.</p></div>
 </div>
 <div class="ctr" style="margin-top:26px"><a class="btn y big" href="{CREATE}">Open the builder →</a></div>
</div></section>

<section class="wrap sec rprev" id="sample">
 <div class="rph"><div><span class="kick">Sample</span><h2>What your agreement will look like</h2><p class="sub">A filled example with made-up names. Yours follows the same structure, with your details and the terms you pick.</p></div>
  <div class="rpact"><a class="btn y" href="{CREATE}">Make mine →</a></div></div>
 <div class="pgwrap" id="rsamplewrap"><div class="pages" id="rsample"></div></div>
</section>
''' + '<section class="sky sec" id="plans"><div class="wrap">\n <div class="ctr"><span class="kick">Pricing</span><h2 class="bar">Pick how you want it</h2><p class="sub">Our fee covers drafting, checking and coordination. Stamp duty and any registration fee go to the government, at actual cost, and we tell you the exact amount first.</p></div>\n <div class="plans">\n  <div class="plan"><span class="ptag">Quickest</span><h3>e-Stamped PDF</h3><div class="pfee">{fee(\'pdf\')}<small> + stamp duty</small></div><ul><li>Drafted by our team</li><li>e-Stamp of the right value</li><li>Signed copy as PDF</li><li>Unlimited changes before stamping</li></ul><a class="btn gh" href="#rb" data-plan="e-Stamped PDF">Choose</a></div>\n  <div class="plan pop"><span class="ptag">Most chosen</span><h3>Printed copy at your door</h3><div class="pfee">{fee(\'doorstep\')}<small> + stamp duty</small></div><ul><li>Everything in e-Stamped PDF</li><li>Printed on stamp paper</li><li>Delivered to you for signing</li><li>Good for banks and offices that want paper</li></ul><a class="btn y" href="#rb" data-plan="Printed copy at doorstep">Choose</a></div>\n  <div class="plan"><span class="ptag">12+ months</span><h3>Registered agreement</h3><div class="pfee">{fee(\'registered\')}<small> + duty + registration fee</small></div><ul><li>Everything in the printed copy</li><li>Sub-registrar appointment</li><li>Help on the day of registration</li><li>Needed for longer leases and in some states</li></ul><a class="btn gh" href="#rb" data-plan="Registered agreement">Choose</a></div>\n </div>\n</div></section>\n\n<section class="wrap sec">\n <div class="ctr"><span class="kick">Who it\'s for</span><h2 class="bar">Made for every kind of rental</h2></div>\n <div class="who4">\n  <div><b>🏠</b><h3>Tenants</h3><p>Address proof for Aadhaar, bank and gas, and HRA proof for your employer.</p></div>\n  <div><b>🔑</b><h3>Landlords</h3><p>Clear terms on rent, deposit, notice and repairs, so there\'s less to argue about later.</p></div>\n  <div><b>🏢</b><h3>Shops and offices</h3><p>Commercial leases with lock-in, rent increase and use clauses.</p></div>\n  <div><b>🎓</b><h3>Flatmates and students</h3><p>Up to 5 tenants on one agreement, each named and bound by it.</p></div>\n </div>\n</section>\n\n<section class="sky sec"><div class="wrap">\n <div class="ctr"><span class="kick">How it works</span><h2 class="bar">Done in four steps</h2></div>\n <div class="how4">\n  <div><b>1</b><h3>Fill the form</h3><p>Rent, deposit, dates and who\'s signing. About two minutes.</p></div>\n  <div><b>2</b><h3>Review the draft</h3><p>We send it on WhatsApp or email. Ask for any change.</p></div>\n  <div><b>3</b><h3>e-Stamp and sign</h3><p>Printed on stamp paper of the right value for your state, signed by both sides and two witnesses.</p></div>\n  <div><b>4</b><h3>Get your copy</h3><p>PDF, a printed copy at your door, or registration where it\'s needed.</p></div>\n </div>\n</div></section>\n\n<section class="wrap sec">\n <div class="ctr"><span class="kick">Which one do you need?</span><h2 class="bar">e-Stamped, notarised or registered</h2></div>\n <div class="scroll"><table class="cmp"><thead><tr><th></th><th>e-Stamped</th><th>Notarised</th><th>Registered</th></tr></thead><tbody>\n  <tr><td>What it means</td><td>Printed on stamp paper (or e-stamp) with stamp duty paid</td><td>Signatures attested by a notary</td><td>Recorded at the sub-registrar\'s office</td></tr>\n  <tr><td>Stamp duty paid</td><td>Yes</td><td>Not by itself</td><td>Yes, plus registration fee</td></tr>\n  <tr><td>When it\'s enough</td><td>Most 11-month residential agreements</td><td>Only alongside proper stamping</td><td>12+ months, and in states like Maharashtra for leave and licence</td></tr>\n  <tr><td>Visit needed</td><td>No, with doorstep or PDF delivery</td><td>Usually yes</td><td>Yes, or biometric e-registration where available</td></tr>\n </tbody></table></div>\n <p class="note" style="margin-top:12px">Rules differ by state. We confirm what applies to your property before you pay.</p>\n</section>\n\n<section class="wrap sec" style="padding-top:0">\n <div class="ctr"><span class="kick">Your choice</span><h2 class="bar">Do it yourself, or let us handle it</h2></div>\n <div class="vs"><div><h3>On your own</h3><ul class="list dot"><li>Find the right format and clauses</li><li>Work out the stamp duty for your state</li><li>Buy e-stamp from a vendor or portal</li><li>Get it printed, signed and witnessed</li></ul><p class="note">Completely possible, and free apart from government charges.</p></div>\n <div class="us"><h3>With BharatScheme</h3><ul class="list"><li>Fill a 2-minute form, see the draft instantly</li><li>We confirm the exact stamp duty for your case</li><li>We arrange the e-stamp and printing</li><li>PDF or doorstep copy, plus registration help if needed</li></ul><a class="btn y" href="#rb">Start now →</a></div></div>\n</section>\n\n<section class="sky sec"><div class="wrap">\n <div class="ctr"><span class="kick">Clauses</span><h2 class="bar">What your agreement covers</h2><p class="sub">Standard clauses, in plain words. Add or remove anything both sides agree on.</p></div>\n <div class="cl12">{\'\'.join(f\'<div><b>{e(a)}</b><span>{e(b)}</span></div>\' for a,b in RENT_CLAUSES)}</div>\n</div></section>\n\n<section class="wrap sec"><div class="two" style="align-items:start;gap:clamp(24px,4vw,56px)">\n <div><span class="kick">Documents</span><h2>What you\'ll need</h2>\n  <ul class="list"><li>ID and address proof of the landlord and each tenant</li><li>Full property address with PIN code</li><li>Rent, deposit and start date</li><li>Names and addresses of two witnesses</li><li>For registration: both parties present (in person or by e-registration where available)</li></ul>\n  <p class="note" style="margin-top:12px">Moving in? Many cities also need tenant police verification. <a href="{href(BY[\'tenant-police-verification\']) if \'tenant-police-verification\' in BY else \'services.html\'}">We can help with that too →</a></p></div>\n <div><span class="kick">FAQs</span><h2>Questions people ask</h2>{\'\'.join(f\'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>\' for q,a in RENT_FAQS)}</div>\n</div></section>\n\n<section class="wrap sec" style="padding-top:0"><h2>Read before you sign</h2><div class="agrid">{\'\'.join(acard(x) for x in [a for a in A if a[\'svc\'] in (\'rent-agreement\',\'tenant-police-verification\',\'affidavit\')][:3])}</div></section>\n\n'.replace('href="#rb" data-plan="', f'href="{CREATE}?delivery=').replace('href="#rb"', f'href="{CREATE}"') + f'''
<div class="rsticky"><a class="btn y" href="{CREATE}">Make my rent agreement →</a></div>
<section class="cta"><div class="wrap"><div><h2>Need it today? <em>Talk to us.</em></h2><p>Share your details on WhatsApp and we'll start the draft right away.</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, I need a rent agreement.">WhatsApp us</a></div></section>
'''
    import re as _re, urllib.parse as _up
    h = _re.sub(r'\?delivery=([^"]+)"', lambda m: '?delivery=' + _up.quote(m.group(1)) + '"', h)
    h += foot()
    h = h.replace('</body>', '<script src="rent.js"></script>\n<script>(()=>{const b=document.getElementById("rgo");const u=()=>{const v=document.querySelector("input[name=kind0]:checked").value;b.href=b.getAttribute("href").split("?")[0]+"?type="+v;};document.querySelectorAll("input[name=kind0]").forEach(x=>x.addEventListener("change",u));u();})();</script>\n</body>', 1)
    write('rent-agreement.html', h)
    shutil.copy(os.path.join(here, '..', 'assets', 'rent.js'), OUT)
    builder_page()

def builder_page():
    items = ['Fans', 'Lights', 'AC', 'Geyser', 'Bed', 'Wardrobe', 'Sofa', 'Dining table', 'Fridge', 'Washing machine', 'Modular kitchen', 'Curtains', 'RO water purifier', 'Inverter']
    terms = [('pets','No pets'),('smoke','No smoking inside'),('paint','Painting cost at exit'),('family','Family use only'),('parking','Includes parking'),('guests','Long-stay guests to be informed')]
    def fld(label, inp, hint='', req=False):
        return f'<div class="fld"><label>{label}{" <i class=req>*</i>" if req else ""}</label>{inp}{f"<small class=hint>{hint}</small>" if hint else ""}</div>'
    def inp(k, ph='', t='text', extra=''):
        return f'<input type="{t}" data-k="{k}" placeholder="{ph}" {extra}>'
    def sel(k, opts):
        return f'<select data-k="{k}">' + ''.join(f'<option value="{v}">{l}</option>' for v,l in opts) + '</select>'
    sfx = lambda i: 'st' if i in (1,21,31) else 'nd' if i in (2,22) else 'rd' if i in (3,23) else 'th'
    days = [(str(i), f'{i}{sfx(i)} of the month') for i in range(1,32)]
    def party(p, who):
        return (fld('Full name', inp(p+'.name', 'As on their ID', extra='autocomplete="off"'), req=True)
          + '<div class="row2">' + fld("Father's / husband's name", inp(p+'.father', 'e.g. Suresh Kumar'))
          + fld('Mobile number', inp(p+'.mobile', '10-digit mobile', 'tel', 'inputmode="numeric" maxlength="14"'), 'Used only to send you the draft. Not printed.') + '</div>'
          + fld(who, f'<textarea data-k="{p}.address" rows="2" placeholder="House no., street, city, PIN"></textarea>'))
    steps = ['Agreement','Property','Terms & rent','Landlord','Tenant(s)','Review & send']
    h = head('Create your rent agreement | BharatScheme', 'Fill in the details and see your rent agreement build live, page by page.', CREATE, noindex=True, active='services')
    h = h.replace('<body>', '<body class="rbapp">', 1)
    h += f'''<main class="rbuild" id="rbuild" data-view="form">
 <aside class="rside">
  <div class="rsidehd"><b>Rent agreement</b><span id="rsaved">Your answers stay on this device</span></div>
  <div class="rprog"><div><span>Progress</span><b id="rpct">0%</b></div><i><em id="rpbar"></em></i></div>
  <nav id="rsteps">{''.join(f'<button type="button" data-i="{i}"><span class="dot"></span>{t}</button>' for i,t in enumerate(steps))}</nav>
  <div class="rsidefoot"><button type="button" class="lnk" id="rfill">Fill with sample data</button><button type="button" class="lnk" id="rclear">Start over</button></div>
 </aside>

 <section class="rcenter">
  <div class="rmtabs"><button type="button" class="rmtab on" data-view="form">✎ Fill details</button><button type="button" class="rmtab" data-view="preview">▤ Preview draft</button></div>
  <form class="rcard" id="rbform" novalidate onsubmit="return false">
   <div class="rstep" data-s="agreement"><span class="rstepn">Step 1 of 6</span><h1>Agreement details</h1><p class="sub">Where and when the agreement is signed. The state decides the stamp duty.</p>
    <div class="seg" role="radiogroup" aria-label="Agreement type"><label><input type="radio" data-k="kind" name="kind" value="Residential"><span>🏠 Residential</span></label><label><input type="radio" data-k="kind" name="kind" value="Commercial"><span>🏢 Commercial</span></label></div>
    {fld('Date of signing', inp('agDate', t='date'), 'You can change it later if the signing date moves.', True)}
    <div class="row2">{fld('City where it is signed', inp('city','e.g. Noida', extra='autocomplete="address-level2"'), req=True)}{fld('State', '<select data-k="state" data-states></select>', 'Stamp duty is paid as per this state.', True)}</div>
   </div>

   <div class="rstep" data-s="property" hidden><span class="rstepn">Step 2 of 6</span><h1>Property</h1><p class="sub">The place being rented out.</p>
    {fld('Full property address','<textarea data-k="address" rows="3" placeholder="Flat/house no., building, street, area, city, PIN"></textarea>', req=True)}
    <div class="fld"><label>Fittings and furniture handed over <span class="note">(optional)</span></label><div class="chips">{''.join(f'<label><input type="checkbox" data-k="furnished" data-list="1" value="{x}"><span>{x}</span></label>' for x in items)}</div></div>
    {fld('Anything else handed over?', '<textarea data-k="furnishedOther" rows="2" placeholder="One per line, e.g. 2 ACs"></textarea>', 'These are listed in a schedule at the end of the agreement.')}
   </div>

   <div class="rstep" data-s="terms" hidden><span class="rstepn">Step 3 of 6</span><h1>Terms and rent</h1><p class="sub">Money, dates and the rules both sides agree on.</p>
    <div class="row2">{fld('Tenancy starts on', inp('start', t='date'), req=True)}{fld('Period', sel('months', [('11','11 months'),('12','12 months'),('24','24 months'),('36','36 months'),('6','6 months')]), '12 months or more usually needs registration.', True)}</div>
    <div class="row2">{fld('Monthly rent (₹)', inp('rent','e.g. 18000','number','inputmode="numeric" min="0"'), req=True)}{fld('Rent due by', sel('due', days))}</div>
    <div class="row2">{fld('Security deposit (₹)', inp('deposit','e.g. 36000','number','inputmode="numeric" min="0"'), req=True)}{fld('Society maintenance', sel('maint', [('incl','Included in rent'),('tenant','Paid by tenant'),('owner','Paid by landlord')]))}</div>
    <div class="row3">{fld('Lock-in', sel('lockin', [('0','None'),('3','3 months'),('6','6 months'),('11','11 months')]))}{fld('Notice period', sel('notice', [('1','1 month'),('2','2 months'),('3','3 months')]))}{fld('Increase on renewal', sel('escalation', [('0','None'),('5','5%'),('8','8%'),('10','10%')]))}</div>
    {fld('Late payment interest (% per month)', inp('latefee','Leave empty for none','number','inputmode="decimal" min="0" max="5" step="0.5"'), 'Applies only if rent is more than 7 days late.')}
    <div class="fld"><label>Extra rules <span class="note">(optional)</span></label><div class="chips">{''.join(f'<label><input type="checkbox" data-k="terms" data-list="1" value="{k}"><span>{l}</span></label>' for k,l in terms)}</div></div>
    {fld('Any other clause?', '<textarea data-k="custom" rows="2" maxlength="400" placeholder="e.g. Tenant will get the AC serviced every summer"></textarea>')}
   </div>

   <div class="rstep" data-s="landlord" hidden><span class="rstepn">Step 4 of 6</span><h1>Landlord</h1><p class="sub">The owner of the property. No Aadhaar or PAN number needed here.</p>
    {party('L', "Landlord's address")}
   </div>

   <div class="rstep" data-s="tenant" hidden><span class="rstepn">Step 5 of 6</span><h1>Tenant(s)</h1><p class="sub">The main tenant, plus anyone else who'll sign. We need at least one mobile number, the landlord's or the tenant's, to send you the draft.</p>
    {party('T', "Tenant's permanent address")}
    <details class="fix"><summary>Add more tenants <span class="note">(flatmates, up to 4 more)</span></summary>
     <div class="row2" style="margin-top:10px">{''.join(f'<div class="fld"><label>Tenant {i+2} name</label><input data-co="{i}" placeholder="Full name"></div>' for i in range(4))}</div></details>
   </div>

   <div class="rstep" data-s="review" hidden><span class="rstepn">Step 6 of 6</span><h1>Review and send</h1><p class="sub">Check the summary and the draft. We'll confirm the exact stamp duty for your state before you pay anything.</p>
    <div class="rsum" id="rsummary"></div>
    <p class="rbt">How do you want it?</p>
    <div class="opts">
     <label class="opt"><input type="radio" name="delivery" data-k="delivery" value="e-Stamped PDF"><span><b>e-Stamped PDF</b><small>Signed copy as PDF. Quickest.</small></span></label>
     <label class="opt"><input type="radio" name="delivery" data-k="delivery" value="Printed copy at doorstep"><span><b>Printed copy at your door</b><small>On stamp paper, delivered for signing</small></span></label>
     <label class="opt"><input type="radio" name="delivery" data-k="delivery" value="Registered agreement"><span><b>Registered agreement</b><small>For 12+ months, and some states always</small></span></label>
    </div>
    <div class="row2">{fld('You are the', sel('who', [('tenant','Tenant'),('landlord','Landlord')]))}{fld('Email for the draft (optional)', inp('email','you@example.com','email','autocomplete="email"'))}</div>
    <label class="chk addon"><input type="checkbox" data-k="police"><span><b>Add tenant police verification</b> · many cities require it</span></label>
    <label class="chk"><input type="checkbox" data-k="consent"><span>I understand BharatScheme is a private service. Stamp duty and any registration fee are paid to the government separately. <i class="req">*</i></span></label>
   </div>
   <div id="rdone" hidden></div>
   <p class="rerr" id="rerr" aria-live="polite"></p>
   <div class="rnav"><button class="btn gh" type="button" id="rback">← Back</button><span></span><button class="btn y" type="button" id="rnext">Next →</button><button class="btn y" type="button" id="rsend" hidden>Send to BharatScheme →</button></div>
  </form>
  <p class="rfine">This is a draft for review, not a stamped document. Never share OTPs or passwords with anyone, including us.</p>
 </section>

 <div class="rpanel">
  <div class="rptool"><span id="rpcount">1 page</span><div class="rzm"><button type="button" id="rzout" aria-label="Zoom out">−</button><button type="button" id="rzoom" class="z" title="Fit to panel">100%</button><button type="button" id="rzin" aria-label="Zoom in">+</button></div><button type="button" class="btn gh sm" id="rpdf">⤓ Save as PDF</button></div>
  <div class="rpscroll" id="preview"><div class="pgwrap" id="rpwrap"><div class="pages" id="rpages"></div></div></div>
 </div>
</main>
<button type="button" id="rzfit" hidden></button>
<script src="data.js"></script>
<script src="site.js"></script>
<script src="rent.js"></script>
</body>
</html>
'''
    write(CREATE, h)

rent_entry = BY.get('rent-agreement')
if rent_entry is not None:
    rent_entry['link'] = 'rent-agreement.html'
    rent_entry['keep_pages'] = True
