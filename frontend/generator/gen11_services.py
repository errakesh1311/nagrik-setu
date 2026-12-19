# v11: online apply + pay for every service.
# Our service fees in rupees. Government fees are separate and paid at actual.
# This file is the single source: the build writes backend/src/lib/services.json from it,
# and the API charges only what is in that file.

FEE_BY_CAT = {'Identity': 149, 'Transport': 299, 'Passport': 499, 'Business': 999, 'Money': 499,
              'Legal': 299, 'Certificates': 299, 'Schemes': 99, 'Safety': 0}
FEE_BY_SLUG = {
    'rent-agreement': 398,  # drafting ₹349 + platform ₹49, as charged in backend/src/lib/pricing.js
    'learner-licence': 499,
    'pan-aadhaar-link': 99, 'aadhaar-pvc-card': 99, 'abha-health-card': 99, 'aadhaar-bank-seeding': 99, 'apaar-id': 99,
    'aadhaar-mobile-update': 99, 'echallan-payment': 99, 'fastag-kyc': 99, 'hsrp-number-plate': 1199,
    'international-driving-permit': 499, 'police-clearance-certificate': 399,
    'udyam-registration': 499, 'gst-registration': 999, 'fssai-registration': 999, 'import-export-code': 999,
    'shop-establishment-licence': 999, 'digital-signature': 1499, 'startup-india-dpiit': 1999, 'trademark-registration': 1999,
    'llp-registration': 4999, 'company-registration': 6999,
    'itr-filing': 999, 'pf-withdrawal': 299,
    'affidavit': 299, 'gazette-name-change': 1499, 'tenant-police-verification': 299, 'e-stamp-paper': 99,
    'legal-heir-certificate': 499,
    'cyber-crime-complaint': 0, 'lost-mobile-block': 0,
}
APPLY = 'apply.html'

# HSRP is sold as an all-inclusive package: the official plate fee (we pay it on the
# official portal), fitting at the centre and our help. Price by vehicle type, in rupees.
HSRP_PACKAGES = {
    'two': {'label': 'Two-wheeler (bike / scooter)', 'amount': 1199},
    'four': {'label': 'Car / SUV', 'amount': 1349},
    'three': {'label': 'Three-wheeler (auto / e-rickshaw)', 'amount': 1349},
    'tractor': {'label': 'Tractor', 'amount': 1349},
    'commercial': {'label': 'Commercial (truck / bus / taxi)', 'amount': 1349},
}
HSRP_STICKER = 899      # colour-coded sticker only, any vehicle
HSRP_HOME_FIT = 199     # extra for home fitment, where the maker offers it
HSRP_FROM = min(v['amount'] for v in HSRP_PACKAGES.values())

def svc_fee(slug, cat=None):
    if slug in FEE_BY_SLUG: return FEE_BY_SLUG[slug]
    if cat is None:
        x = BY.get(slug); cat = x['cat'] if x else None
    return FEE_BY_CAT.get(cat, 299)

def svc_catalog():
    out = {}
    for s in S:
        if s['slug'] == 'rent-agreement': continue
        out[s['slug']] = {'title': s['name'], 'hi': s.get('hi', ''), 'cat': s['cat'], 'fee': svc_fee(s['slug'], s['cat'])}
    if 'hsrp-number-plate' in out:
        out['hsrp-number-plate'].update({'fee': HSRP_FROM, 'packages': HSRP_PACKAGES, 'sticker': HSRP_STICKER, 'homeFit': HSRP_HOME_FIT})
    return out

# Services whose page shows a full booking card instead of the callback form
BOOKING = {
  'passport-fresh': {
    'en': dict(h='Book your passport application', p='Takes about 5 minutes. We check everything, fill the Passport Seva form with you and book your PSK appointment.',
               ask=['Fresh or re-issue, normal or Tatkaal', "Your details as on your documents, and your parents' names", 'Present address and police station', 'An emergency contact'],
               btn='Book now →', note='✓ No OTP or password asked · ✓ Pay securely online', wa='Questions first? Chat on WhatsApp'),
    'hi': dict(h='पासपोर्ट आवेदन बुक करें', p='लगभग 5 मिनट लगते हैं। हम सब जांचते हैं, Passport Seva का फॉर्म आपके साथ भरते हैं और PSK अपॉइंटमेंट बुक करते हैं।',
               ask=['नया या री-इश्यू, नॉर्मल या तत्काल', 'आपकी जानकारी दस्तावेज़ों के अनुसार, और माता-पिता के नाम', 'मौजूदा पता और पुलिस स्टेशन', 'एक इमरजेंसी संपर्क'],
               btn='अभी बुक करें →', note='✓ OTP या पासवर्ड नहीं मांगते · ✓ सुरक्षित ऑनलाइन भुगतान', wa='पहले सवाल पूछें? WhatsApp पर बात करें'),
  },
  'learner-licence': {
    'en': dict(h='Book your learner licence', p='Takes about 2 minutes. We fill the Sarathi (Parivahan) form for you and guide you to the test.',
               ask=['Licence type: scooty, bike with gear or car', "Your name, father's name and date of birth", 'Current address, PIN and nearest RTO', 'Whether your mobile is linked with Aadhaar'],
               btn='Book now →', note='✓ No OTP or password asked · ✓ Pay securely online', wa='Questions first? Chat on WhatsApp'),
    'hi': dict(h='लर्नर लाइसेंस बुक करें', p='लगभग 2 मिनट लगते हैं। Sarathi (परिवहन) का फॉर्म हम भरते हैं और टेस्ट तक गाइड करते हैं।',
               ask=['लाइसेंस किसका: स्कूटी, गियर वाली बाइक या कार', 'आपका नाम, पिता का नाम और जन्मतिथि', 'मौजूदा पता, PIN और नज़दीकी RTO', 'मोबाइल आधार से लिंक है या नहीं'],
               btn='अभी बुक करें →', note='✓ OTP या पासवर्ड नहीं मांगते · ✓ सुरक्षित ऑनलाइन भुगतान', wa='पहले सवाल पूछें? WhatsApp पर बात करें'),
  },
}
BOOKING['passport-renewal'] = {k: dict(v, h=('Book your passport renewal' if k == 'en' else 'पासपोर्ट रिन्यूअल बुक करें')) for k, v in BOOKING['passport-fresh'].items()}


from forms_data import svc_extra

# Services where we collect the official fee with the booking and pay it on the portal ourselves
GOV_COLLECT = {
  'learner-licence': {
    'en': dict(chip='+ government Sarathi fee (₹150 per vehicle + ₹50 test), paid later at booking',
               off='₹150 per vehicle class + ₹50 test', offsub="Not part of the booking payment. It's collected later, at the time of booking on Sarathi. If your state's fee is different, we tell you first."),
    'hi': dict(chip='+ सरकारी Sarathi फीस (₹150 प्रति वाहन + ₹50 टेस्ट), बाद में बुकिंग के समय',
               off='₹150 प्रति वाहन क्लास + ₹50 टेस्ट', offsub='बुकिंग पेमेंट में शामिल नहीं। यह बाद में Sarathi पर बुकिंग के समय लिया जाता है। अगर आपके राज्य की फीस अलग है, तो पहले बता देंगे।'),
  },
  'passport-fresh': {
    'en': dict(chip='+ government passport fee (₹2,500 for most adults), paid later at appointment booking',
               off='₹2,500 for most adults (36 pages, Normal)', offsub="Not part of the booking payment. It's collected later, at the time of appointment booking. The full fee table is above."),
    'hi': dict(chip='+ सरकारी पासपोर्ट फीस (ज़्यादातर वयस्कों के लिए ₹2,500), बाद में अपॉइंटमेंट बुकिंग के समय',
               off='ज़्यादातर वयस्कों के लिए ₹2,500 (36 पेज, नॉर्मल)', offsub='बुकिंग पेमेंट में शामिल नहीं। यह बाद में अपॉइंटमेंट बुकिंग के समय लिया जाता है। पूरी फीस टेबल ऊपर है।'),
  },
}
GOV_COLLECT['passport-renewal'] = GOV_COLLECT['passport-fresh']

# Services where the official application itself is free. Say so plainly instead of
# "official fee, if any", so nobody thinks part of our fee goes to the government.
NO_GOV_FEE = {
  'gst-registration': {
    'en': dict(chip='No government fee: GST registration is free on the GST portal',
               off='₹0 (free)', offsub='GST registration has no government fee. You can apply yourself on the GST portal for free; our fee is only for our help.',
               we=['We check your documents before you apply', 'We guide you field by field on the GST portal', 'We follow up till your GSTIN is issued', 'Updates on WhatsApp till it is done']),
    'hi': dict(chip='कोई सरकारी फीस नहीं: GST पोर्टल पर रजिस्ट्रेशन मुफ्त है',
               off='₹0 (मुफ्त)', offsub='GST रजिस्ट्रेशन की कोई सरकारी फीस नहीं है। आप GST पोर्टल पर खुद मुफ्त में आवेदन कर सकते हैं; हमारी फीस सिर्फ हमारी मदद के लिए है।',
               we=['आवेदन से पहले हम आपके दस्तावेज़ जांचते हैं', 'GST पोर्टल पर हर स्टेप में हम साथ रहते हैं', 'GSTIN जारी होने तक हम फॉलो-अप करते हैं', 'काम पूरा होने तक WhatsApp पर अपडेट']),
  },
}


def booking_info(s, L='en'):
    """What the booking card says: a service's own text, or the general one every service gets."""
    if s['slug'] in BOOKING:
        return BOOKING[s['slug']][L]
    hi = L == 'hi'
    nm = sname(s, L)
    free = svc_fee(s['slug'], s['cat']) == 0
    if s['slug'] == 'rent-agreement':
        return dict(h='रेंट एग्रीमेंट ऑनलाइन बनाएं' if hi else 'Create your rent agreement online',
                    p='लगभग 5 मिनट में जानकारी भरें, पूरा ड्राफ्ट देखें, फिर भुगतान करें।' if hi else 'Fill the details in about 5 minutes, see the full draft, then pay.',
                    ask=(['मकान मालिक और किरायेदार की जानकारी', 'प्रॉपर्टी का पता, किराया और डिपॉज़िट', 'अवधि, लॉक-इन और नोटिस'] if hi else ['Landlord and tenant details', 'Property address, rent and deposit', 'Duration, lock-in and notice period']),
                    btn='एग्रीमेंट बनाएं →' if hi else 'Create agreement →',
                    note='✓ OTP या पासवर्ड नहीं मांगते · ✓ भुगतान से पहले पूरा ड्राफ्ट देखें' if hi else '✓ No OTP or password asked · ✓ See the full draft before you pay',
                    wa='पहले सवाल पूछें? WhatsApp पर बात करें' if hi else 'Questions first? Chat on WhatsApp')
    if hi:
        return dict(h=f'{nm}: ऑनलाइन बुक करें',
                    p=('हमारी मदद मुफ्त है। ' if free else '') + 'लगभग 2 मिनट लगते हैं। हम आपका केस देखते हैं, WhatsApp पर दस्तावेज़ लेते हैं और आधिकारिक पोर्टल पर आपके साथ आवेदन करते हैं।',
                    ask=['आपका नाम, मोबाइल नंबर और राज्य', 'आपके केस की कोई खास बात (वैकल्पिक)', 'दस्तावेज़: बुकिंग के बाद WhatsApp पर'],
                    btn='मुफ्त मदद लें →' if free else 'अभी बुक करें →',
                    note='✓ OTP या पासवर्ड नहीं मांगते · ✓ उसी कार्यदिवस में संपर्क' if free else '✓ OTP या पासवर्ड नहीं मांगते · ✓ सुरक्षित ऑनलाइन भुगतान',
                    wa='पहले सवाल पूछें? WhatsApp पर बात करें')
    return dict(h=f'Book {nm} online' if not free else f'Get free help: {nm}',
                p=('Our help for this is free. ' if free else '') + 'Takes about 2 minutes. We check your case, you upload the documents on your order page, and we apply with you on the official portal.',
                ask=['Your name, mobile number and state', 'Anything special about your case (optional)', 'Documents: you upload them on your order page after booking'],
                btn='Get free help →' if free else 'Book now →',
                note='✓ No OTP or password asked · ✓ We contact you the same working day' if free else '✓ No OTP or password asked · ✓ Pay securely online',
                wa='Questions first? Chat on WhatsApp')


def booking_card(s, L='en'):
    b = booking_info(s, L)
    slug = s['slug']
    hi = L == 'hi'
    rent = slug == 'rent-agreement'
    f = 398 if rent else svc_fee(slug, s['cat'])
    if slug in GOV_COLLECT:
        sub = GOV_COLLECT[slug][L]['chip']
    elif rent:
        sub = '+ स्टांप ड्यूटी असल दर पर' if hi else '+ stamp duty at actual'
    elif f == 0:
        sub = 'हमारी मदद मुफ्त' if hi else 'Our help is free'
    elif slug in NO_GOV_FEE:
        sub = NO_GOV_FEE[slug][L]['chip']
    else:
        sub = '+ सरकारी फीस, अगर हो, असल दर पर' if hi else '+ government fee, if any, at actual'
    price = ('मुफ्त' if hi else 'Free') if f == 0 else (('₹' + format(f, ',') + (' से' if hi else '')) if rent and hi else (('From ₹' + format(f, ',')) if rent else '₹' + format(f, ',')))
    url = '/rent-agreement-create' if rent else f'/apply?s={slug}'
    return f'''<div class="fcard bkcard" id="lead">
  <h2>{b['h']}</h2><p class="s2">{b['p']}</p>
  <div class="apcard"><div><small>{'हमारी सर्विस फीस' if hi else 'Our service fee'}</small><b>{price}</b><span>{sub}</span></div></div>
  <p class="bkask">{'बुकिंग में हम पूछेंगे:' if hi else "What we'll ask when you book:"}</p>
  <ul class="bklist">{''.join(f'<li>{x}</li>' for x in b['ask'])}</ul>
  <a class="btn y big bkbtn" href="{url}">{b['btn']}</a>
  <a class="bkwa" href="#" data-wa="Hi BharatScheme, I have a question about {s['name']}.">{b['wa']}</a>
  <p class="note" style="text-align:center;margin:10px 0 0">{b['note']}</p>
 </div>'''


def apply_block(s, L='en'):
    """Card shown at the top of each service page's form."""
    if s['slug'] == 'rent-agreement': return ''
    f = svc_fee(s['slug'], s['cat'])
    hi = L == 'hi'
    url = f"/apply?s={s['slug']}"
    if s['slug'] == 'hsrp-number-plate':
        price = (f'₹{HSRP_FROM:,} से' if hi else f'From ₹{HSRP_FROM:,}')
        sub = 'प्लेट, फिटिंग और हमारी मदद, सब शामिल' if hi else 'Plate, fitting and our help, all included'
    elif f == 0:
        price = 'मुफ्त' if hi else 'Free'
        sub = 'हम शिकायत दर्ज करने में मदद करेंगे' if hi else 'We help you file it, no charge'
    else:
        price = f'₹{f:,}'
        sub = '+ सरकारी फीस, अगर हो, असल दर पर' if hi else '+ government fee, if any, at actual'
    return f'''<div class="apcard"><div><small>{'ऑनलाइन आवेदन करें' if hi else 'Apply online'}</small><b>{price}</b><span>{sub}</span></div>
   <a class="btn apbtn" href="{url}">{'अभी आवेदन करें →' if hi else 'Apply now →'}</a></div>
  <div class="apor"><span>{'या मुफ्त कॉलबैक मांगें' if hi else 'or ask for a free callback'}</span></div>'''


def apply_page():
    import json as _j
    cat = svc_catalog()
    docs = {s['slug']: s.get('docs', [])[:8] for s in S if s['slug'] in cat}
    data = _j.dumps({'s': cat, 'd': docs}, ensure_ascii=False).replace('</', '<\\/')
    from forms_data import FORMS
    forms = _j.dumps(FORMS, ensure_ascii=False).replace('</', '<\\/')
    clock_ic = _SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
    lock_ic = _SV('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>')
    body = f'''<main class="cowrap">
 <p class="lload" id="coload">Opening your booking…</p>
 <div class="wrap cog" id="applyw" hidden>
  <div class="comain">
   <a class="appback" id="apback" href="services.html">← Back to the service</a>
   <ol class="costep" aria-label="Steps"><li class="on"><i>1</i><span class="sl">Your details</span></li><li><i>2</i><span class="sl" id="apstep2">Secure payment</span></li><li><i>3</i><span class="sl">We start work</span></li></ol>
   <h1>Apply for <span data-st></span></h1>
   <p class="cosub">Share a few details and pay our service fee. We take it from there.</p>
   <div class="coeta"><i>{clock_ic}</i><div><b>We call you, usually the same working day</b><p>Our team checks what you need. You upload the documents on your order page, and we file the application with you. We work Monday to Saturday.</p></div></div>

   <h2 class="coh">Your details</h2>
   <div class="cocard codet" id="apdet">
    <div class="fld"><label for="apname">Full name</label><input id="apname" autocomplete="name" placeholder="As on your ID"></div>
    <div class="fld"><label for="apphone">Mobile number <span class="cov" id="apphonev" hidden>✓ Verified</span></label><input id="apphone" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" placeholder="10-digit mobile"></div>
    <div class="fld"><label for="apstate">State</label><select id="apstate" data-states></select></div>
    <div class="fld"><label for="apemail">Email <span class="optl">(optional)</span></label><input id="apemail" type="email" autocomplete="email" placeholder="For the receipt"></div>
    <div class="fld apfull"><label for="apnote">Anything we should know? <span class="optl">(optional)</span></label><textarea id="apnote" rows="3" maxlength="500" placeholder="e.g. Tatkaal needed, name spelling differs on two documents…"></textarea><small class="hint">Please don't type Aadhaar, PAN or bank numbers here. We collect documents securely later.</small></div>
   </div>

   <div id="aphsrp" hidden>
    <h2 class="coh">Your vehicle</h2>
    <div class="cocard codet">
     <div class="fld apfull"><label>What do you need?</label><div class="hopts">
      <label class="hopt"><input type="radio" name="hneed" value="new" checked><span><b>New HSRP plates</b><small>Front and rear plates, with the colour sticker</small></span></label>
      <label class="hopt"><input type="radio" name="hneed" value="sticker"><span><b>Colour sticker only</b><small>Your vehicle already has HSRP plates</small></span></label>
      <label class="hopt"><input type="radio" name="hneed" value="replacement"><span><b>Replacement plate</b><small>Damaged, lost or stolen plate</small></span></label>
     </div></div>
     <div class="fld"><label for="hveh">Vehicle type</label><select id="hveh"><option value="">Select vehicle type</option>{{hveh}}</select></div>
     <div class="fld"><label for="hfuel">Fuel type</label><select id="hfuel"><option value="">Select fuel</option>{{hfuel}}</select></div>
     <div class="fld"><label for="hreg">Registration number</label><input id="hreg" maxlength="14" autocapitalize="characters" autocomplete="off" placeholder="e.g. DL3CAB1234"></div>
     <div class="fld"><label for="hch">Chassis number, last 5</label><input id="hch" maxlength="5" autocapitalize="characters" autocomplete="off" placeholder="Last 5 characters"></div>
     <div class="fld"><label for="hen">Engine number, last 5</label><input id="hen" maxlength="5" autocapitalize="characters" autocomplete="off" placeholder="Last 5 characters"></div>
     <div class="fld apfull" id="hfitw"><label>Fitment</label><div class="hopts h2">
      <label class="hopt"><input type="radio" name="hfit" value="centre" checked><span><b>At the fitment centre</b><small>Included in the package</small></span></label>
      <label class="hopt"><input type="radio" name="hfit" value="home"><span><b>At home</b><small>+₹{{hhome}} where the maker offers it</small></span></label>
     </div></div>
     <div class="fld apfull" id="haddrw" hidden><label for="haddr">Address for home fitment</label><textarea id="haddr" rows="2" maxlength="300" placeholder="House, street, area, city, PIN"></textarea></div>
     <small class="hint apfull">Copy these exactly from your RC. The official portal checks them before it takes the booking.</small>
    </div>
    <div class="cocard hpromise"><b>Price check before we book.</b> If the official fee for your vehicle comes to more than the package covers, we tell you first, and you can cancel for a full refund.</div>
   </div>


   <div id="apll" hidden>
    <h2 class="coh">Learner licence details</h2>
    <p class="cohint">We fill these on the Sarathi (Parivahan) portal for you, so enter them exactly as on your Aadhaar or other ID.</p>
    <div class="cocard codet">
     <div class="fld apfull"><label>Licence for</label><div class="hopts h3">
      <label class="hopt"><input type="checkbox" name="llcov" value="MCWOG"><span><b>Scooty, gearless</b><small>MCWOG</small></span></label>
      <label class="hopt"><input type="checkbox" name="llcov" value="MCWG"><span><b>Bike with gear</b><small>MCWG</small></span></label>
      <label class="hopt"><input type="checkbox" name="llcov" value="LMV"><span><b>Car</b><small>LMV</small></span></label>
     </div><small class="hint">Pick all you need. The official fee is charged for each one.</small></div>
     <div class="fld"><label for="llrel">Relation</label><select id="llrel"><option value="S/o">S/o (son of)</option><option value="D/o">D/o (daughter of)</option><option value="W/o">W/o (wife of)</option></select></div>
     <div class="fld"><label for="llfather">Father's name <span class="optl">(husband's if W/o)</span></label><input id="llfather" maxlength="80" autocomplete="off" placeholder="As on your ID"></div>
     <div class="fld"><label for="lldob">Date of birth</label><input id="lldob" type="date" autocomplete="bday"></div>
     <div class="fld"><label for="llgender">Gender</label><select id="llgender"><option value="">Select</option><option>Male</option><option>Female</option><option>Transgender</option></select></div>
     <div class="fld"><label for="llrto">City or nearest RTO</label><input id="llrto" maxlength="80" placeholder="e.g. Dwarka, Delhi"></div>
     <div class="fld"><label for="llpin">PIN code</label><input id="llpin" inputmode="numeric" maxlength="6" placeholder="6 digits"></div>
     <div class="fld apfull"><label for="lladdr">Current address</label><textarea id="lladdr" rows="2" maxlength="300" placeholder="House, street, area, city"></textarea></div>
     <div class="fld apfull"><label>Is your mobile number linked with Aadhaar?</label><div class="hopts h3">
      <label class="hopt"><input type="radio" name="llaad" value="yes"><span><b>Yes</b><small>Test may be online, from home</small></span></label>
      <label class="hopt"><input type="radio" name="llaad" value="no"><span><b>No</b><small>Test at the RTO</small></span></label>
      <label class="hopt"><input type="radio" name="llaad" value="unsure" checked><span><b>Not sure</b><small>We check with you</small></span></label>
     </div><small class="hint">With Aadhaar e-KYC, many states let you take the test online. We never ask for your OTP: you enter it yourself on the official site.</small></div>
     <div class="fld"><label for="llblood">Blood group <span class="optl">(optional)</span></label><select id="llblood"><option value="">Not sure</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div>
     <div class="fld"><label for="lledu">Education <span class="optl">(optional)</span></label><select id="lledu"><option value="">Select</option><option>Below 8th</option><option>8th pass</option><option>10th pass</option><option>12th pass</option><option>Graduate</option><option>Post graduate</option></select></div>
     <div class="fld"><label for="lllang">Test language <span class="optl">(optional)</span></label><select id="lllang"><option>Hindi</option><option>English</option><option>Other regional</option></select></div>
     <p class="llmsg apfull" id="llmsg" aria-live="polite" hidden></p>
    </div>
   </div>
   <div id="apform" hidden></div>
  </div>

  <aside class="coside"><div class="cobox">
   <div class="codoc apdoc"><i class="apic" id="apic"></i><div><small>YOUR SERVICE</small><b data-st></b><a id="aplink" href="services.html">Service details →</a></div></div>
   <h3 class="cosumh">Order summary</h3>
   <div class="cosum" id="apsum"></div>
   <div class="cpbox" data-cpbox><button type="button" class="cplink">Have a coupon code?</button><div class="cprow" hidden><input class="cpin" maxlength="20" placeholder="Enter code" autocomplete="off" aria-label="Coupon code"><button type="button" class="btn cpbtn">Apply</button></div><p class="cpmsg" aria-live="polite"></p></div>
   <div class="cotot cotot2"><span id="aptotl">Pay now</span><b data-total>₹0</b></div>
   <p class="cogov" id="apgov">+ government fee, if any, at actual</p>
   <button type="button" class="btn copay" id="appay">{lock_ic}<span id="appaytxt">Pay securely</span> →</button>
   <p class="coerr" id="aperr" aria-live="polite"></p>
   <p class="copm" id="appm">UPI · Cards · Netbanking · Wallets, secure checkout</p>
   <ul class="cobadge"><li>No OTP or password asked, ever</li><li>Track every step in My Orders</li><li>Help on WhatsApp, Monday to Saturday</li></ul>
   <p class="coacct">Logged in as <b id="apwho"></b> · <a href="/my-orders">My Orders</a></p>
  </div></aside>
  <div class="comore">
   <div class="cocard apdocs" id="apdocs" hidden><h3>Documents you'll usually need</h3><ul class="list" id="apdoclist"></ul><p class="note">Keep clear photos ready. We tell you exactly what's needed for your case on the call.</p></div>

   <div class="cocard conext"><h3>What happens after you apply</h3>
    <ol><li><i>1</i><b>Order confirmed</b><span>You get an order ID and can track it in My Orders.</span></li><li><i>2</i><b>We call you</b><span>We check your case. You upload the documents on your order page.</span></li><li><i>3</i><b>We apply with you</b><span>On the official portal. Government fees are paid at actual.</span></li></ol></div>
  </div>
 </div>
 <div class="appcard appempty" id="apmissing" hidden style="max-width:560px;margin:40px auto"><b>Service not found</b><p>Pick a service from our list to apply online.</p><a class="btn rgen" href="services.html">See all services</a></div>
 <div class="cotoast" id="aptoast" role="alert" hidden></div>
 <div class="cobar" id="apbar" hidden><div><small id="apbarl">Pay now</small><b data-total>₹0</b></div><button type="button" class="btn copay" id="appay2">Pay securely →</button></div>
</main>
<script>window.BS_SVC={data};window.BS_FORMS={forms};</script>'''
    hveh = ''.join(f'<option value="{k}">{v["label"]} · ₹{v["amount"]:,}</option>' for k, v in HSRP_PACKAGES.items())
    hfuel = ''.join(f'<option>{x}</option>' for x in ['Petrol', 'Diesel', 'CNG', 'Petrol + CNG', 'LPG', 'Electric', 'Hybrid'])
    body = body.replace('{hveh}', hveh).replace('{hfuel}', hfuel).replace('{hhome}', str(HSRP_HOME_FIT))
    _app_page(APPLY, 'Apply online | BharatScheme', body, scripts=('data.js', 'site.js', 'account.js'))
    # Same catalogue for the API, so prices are only ever set here
    bdir = os.path.join(here, '..', '..', 'backend', 'src', 'lib')
    if os.path.isdir(bdir):
        open(os.path.join(bdir, 'services.json'), 'w').write(_j.dumps(cat, ensure_ascii=False, indent=1) + '\n')
        open(os.path.join(bdir, 'forms.json'), 'w').write(_j.dumps(FORMS, ensure_ascii=False, indent=1) + '\n')
