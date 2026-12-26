# v12: service pages that are Google Ads landing pages.
# Google's "Government documents and services" review reads the whole landing page, so these pages
# get their own header and footer, like the rent agreement page: no menu of PAN, Aadhaar, passport,
# GST and other services that are in that policy's list, and no "related services" from it. Each
# page states the official fee and links to the official portal. They run after the service pages
# are written and before gen7_urls cleans the links. Only the English pages change; the Hindi pages
# stay as built.
import re as _re12

AD_BANNED = ('Aadhaar', 'aadhaar', 'Passport', 'passport', 'driving', 'licence', 'GST registration',
             'Udyam', 'FSSAI', 'claim your refund', 'expert')


def lp_header(wa, nav, bars=True):
    links = ''.join(f'<a href="#{k}">{e(v)}</a>' for k, v in nav)
    return f'''<body class="has-sticky">
{'<div class="ann"><b>Private service</b>Not a government website · Help in Hindi or English on WhatsApp</div>' if bars else ''}
<header><div class="wrap hd">
 <a class="logo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
 <nav class="main lpnav">{links}</nav>
 <a class="btn y" href="#" data-wa="{e(wa)}">WhatsApp us</a>
</div></header>
<a class="fwa" href="#" data-wa="{e(wa)}" aria-label="Chat on WhatsApp">{WA_SVG}</a>
'''


def lp_footer(name, blurb, nav, book, disclaimer):
    links = ''.join(f'<li><a href="#{k}">{e(v)}</a></li>' for k, v in nav)
    return f'''<footer><div class="wrap">
 <div class="fg">
  <div><a class="logo" href="index.html">{LOGO}<span>Bharat<i>Scheme</i></span></a><p style="margin-top:14px;max-width:40ch;font-size:15px">{e(blurb)}</p></div>
  <div><h4>{e(name)}</h4><ul class="fl">{links}<li><a href="{book}">Book now</a></li></ul></div>
  <div><h4>Company</h4><ul class="fl"><li><a href="index.html">Home</a></li><li><a href="about.html">About and contact</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="terms.html">Terms of service</a></li><li><a href="refund-policy.html">Refund policy</a></li></ul></div>
 </div>
 <div class="disc"><p><b style="color:#fff">BharatScheme</b> is a brand of {e(LEGAL_ENTITY)} · {LEGAL_IDS} · {e(LEGAL_DPIIT)}<br>Registered office: {e(CONTACT_ADDRESS)}</p>
 <p>{e(disclaimer)}</p>
 <p style="margin:0">© <span id="yr"></span> BharatScheme. All rights reserved.</p></div>
</div></footer>
<script src="data.js"></script>
<script src="site.js"></script>
</body>
</html>
'''


def lp_rewrite(slug, c):
    """Rewrite the built English service page for `slug` into an ad landing page described by `c`."""
    p = os.path.join(OUT, f'service-{slug}.html')
    h = open(p, encoding='utf-8').read()

    def swap(old, new):
        nonlocal h
        assert old in h, f'{slug} page: template text not found: ' + old[:60]
        h = h.replace(old, new)

    def cut(start, end, new):
        nonlocal h
        i = h.index(start); j = h.index(end, i)
        h = h[:i] + new + h[j:]

    h = _re12.sub(r'<title>.*?</title>', f'<title>{e(c["title"])}</title>', h, count=1)
    h = _re12.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m.group(1) + e(c['desc']), h)
    h = _re12.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + e(c['title']), h)
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in c['faqs']]}
    h = _re12.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>',
                  lambda m: f'<script type="application/ld+json">{json.dumps(ld)}</script>', h, count=1, flags=_re12.S)

    cut('<body', '<div class="hd1">', lp_header(c['wa'], c['nav'], bars=not c.get('no_bars')))
    swap('Apply free yourself on', c.get('selfline', 'Apply yourself on'))
    if c.get('no_bars'):
        h = _re12.sub(r'<div class="hd1">.*?</div></div>\n?', '', h, count=1, flags=_re12.S)
    if c.get('hero'):
        cut('<section class="hx svc-hero">', '<section class="wrap sec"><div class="two">', c['hero'])
    if not c.get('hero'):
        h = _re12.sub(r'<div class="crumb">.*?</div>', f'<div class="crumb"><a href="index.html">Home</a> › {e(c["crumb"])}</div>', h, count=1, flags=_re12.S)
    if not c.get('hero'):
        swap('<em>with expert help</em>', f'<em>{e(c["em"])}</em>')
    if not c.get('hero'):
        swap(c['old_lede'], c['lede'])
    if not c.get('hero'):
        h = _re12.sub(r'<ul class="ticks">.*?</ul>', '<ul class="ticks">' + ''.join(f'<li>{e(t)}</li>' for t in c['ticks']) + '</ul>', h, count=1, flags=_re12.S)
    if not c.get('hero'):
        h = _re12.sub(r'<div class="chips">.*?</div>', '<div class="chips">' + ''.join(f'<span>{e(t)}</span>' for t in c['chips']) + '</div>', h, count=1, flags=_re12.S)
    if not c.get('hero'):
        swap('+ official fee, if any, paid on the official portal', c['pricechip'])
    if not c.get('hero'):
        swap('We check your case, you upload the documents on your order page, and we apply with you on the official portal.', c['booksub'])
    if not c.get('hero'):
        swap('+ government fee, if any, at actual', c['apcard'])
    cut('<section class="wrap sec"><div class="two">', '<section class="cta">', c['body'])
    h = _re12.sub(r'<section class="cta"><div class="wrap"><div><h2>.*?</h2>', f'<section class="cta"><div class="wrap"><div><h2>{c["cta"]}</h2>', h, count=1, flags=_re12.S)
    h = h[:h.index('<footer')] + lp_footer(c['name'], c['blurb'], c['nav'], c['book'], c['disclaimer'])

    if c.get('book_label'):
        # one start button in the phone bar, like the rent page, and the same words on every book button
        h = _re12.sub(r'<div class="sticky">.*?</div>', f'<div class="sticky lpsticky"><a class="btn" href="{c["book"]}">{c["book_label"]} →</a></div>', h, count=1, flags=_re12.S)
        h = h.replace('>Book now →<', f'>{c["book_label"]} →<').replace('>Book now<', f'>{c["book_label"]}<')
    # login on the booking page uses a mobile OTP, so ad pages must not say 'No OTP'
    h = h.replace('No OTP, no password, no confusion.', 'Log in with your mobile number or Google, then pay securely.')
    h = h.replace('✓ No OTP or password asked · ✓ Pay securely online', '✓ Log in with mobile OTP or Google · ✓ Pay securely online')
    page = h.split('</head>', 1)[1]
    assert 'No OTP' not in page, f'{slug} page still says No OTP'
    for w in AD_BANNED:
        assert w not in page, f'{slug} page still mentions {w}'
    open(p, 'w', encoding='utf-8').write(h)


# ---------- ITR filing ----------
ITR_FEE = svc_fee('itr-filing')
ITR_BOOK = '/apply?s=itr-filing'
ITR_PORTAL = 'https://www.incometax.gov.in/'
ITR_BELATED = '31 December 2026'

ITR_FAQS = [
    ('Is this a government website?',
     'No. BharatScheme is a private service run by ' + LEGAL_ENTITY + '. We are not part of, or authorised by, the Income Tax Department.'),
    ('Can I file my return myself for free?',
     'Yes. Filing on the official Income Tax e-filing portal (incometax.gov.in) is free. You pay us only if you want our help.'),
    ('What is the last date for a belated return for FY 2025-26?',
     'For FY 2025-26 (assessment year 2026-27), a belated return can be filed until ' + ITR_BELATED + ', unless the government extends it.'),
    ('Is there a late fee?',
     'Yes, for a belated return the Income Tax Act charges a late fee of up to ₹5,000, or up to ₹1,000 if your total income is ₹5 lakh or less. Interest may also apply if tax is due. Both are paid to the government on the portal, not to us.'),
    ('Will you ask for my password or OTP?',
     'No. You log in to the portal and e-verify the return yourself. We guide you, but we never ask for your password or OTP.'),
    ('Can you get me a refund?',
     'Refunds are decided and paid by the Income Tax Department after it processes your return. We help you file correctly and track the status, but no one can promise you a refund amount or date.'),
    ('What if my case is not covered?',
     'Our ₹' + format(ITR_FEE, ',') + ' fee covers the cases listed under "Who we help". If your case needs a chartered accountant, for example capital gains, trading, foreign income or an audit, we tell you before we start work and refund our fee in full.'),
    ('What happens to my documents?',
     'We use them only to prepare your return. See our privacy policy for how we store and delete them.'),
]


def itr_body():
    fee = '₹' + format(ITR_FEE, ',')
    faqs = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in ITR_FAQS)
    return f'''<section class="wrap sec" id="how"><div class="ctr" style="margin-bottom:28px"><span class="kick">How it works</span><h2 class="bar">Five steps, and you stay in control</h2></div>
 <ol class="steps" style="max-width:760px;margin-inline:auto">
  <li><b>Book and pay {fee}.</b> Tell us your name, mobile number and state. It takes about 2 minutes.</li>
  <li><b>Upload your documents on your order page.</b> We tell you exactly what we need for your case.</li>
  <li><b>We prepare your return.</b> We check your Form 16, AIS and Form 26AS, compare the old and new tax regimes, and tell you which ITR form applies and whether tax is due.</li>
  <li><b>You file it on the official portal, with us on a call.</b> You log in yourself, we guide you field by field, and you submit and e-verify the return with your own OTP.</li>
  <li><b>We follow up.</b> We send you the acknowledgement and help you check the processing status.</li>
 </ol>
</section>

<section class="sec" id="who" style="background:var(--sky);padding-block:clamp(44px,5vw,72px)"><div class="wrap two" style="align-items:start">
 <div class="box"><h2 style="font-size:26px">Who we help</h2>
  <ul class="list"><li>Salaried people, with one or more employers</li><li>Pensioners</li><li>Income from savings account and FD interest</li><li>Income from one house property</li><li>Small shops, freelancers and professionals filing under the presumptive scheme (ITR-4)</li></ul></div>
 <div class="box"><h2 style="font-size:26px">Not covered at this price</h2>
  <ul class="list x"><li>Capital gains from shares, mutual funds or property</li><li>Futures and options or other trading</li><li>Foreign income or foreign assets</li><li>Businesses that need a tax audit</li></ul>
  <p class="sub" style="font-size:15px;margin:12px 0 0">For these, please talk to a chartered accountant. If we find your case needs one after you book, we refund our fee in full.</p></div>
</div></section>

<section class="wrap sec"><div class="two" style="align-items:start">
 <div class="box"><h2 style="font-size:26px">Documents to keep ready</h2>
  <ul class="list"><li>Form 16 from your employer, or salary slips</li><li>AIS and Form 26AS (we show you where to download them)</li><li>Interest certificates from your bank or post office</li><li>Proofs for deductions, such as insurance, PPF, ELSS, health insurance or rent receipts</li><li>The bank account where you want any refund paid</li></ul></div>
 <div class="box sky"><h2 style="font-size:26px">Missed the July deadline?</h2>
  <p class="sub" style="font-size:16px">For FY 2025-26 (assessment year 2026-27), you can still file a belated return until <b>{ITR_BELATED}</b>. A late fee applies: up to ₹5,000, or up to ₹1,000 if your total income is ₹5 lakh or less. It is paid to the government on the portal.</p></div>
</div></section>

<section class="wrap sec" id="price"><div class="ctr" style="margin-bottom:28px"><span class="kick">Clear pricing</span><h2 class="bar">What it costs, and who you pay</h2></div>
 <div class="fee">
  <div><h3>Filing on the official portal</h3><b>Free</b><p class="sub" style="font-size:15px">Any tax due, interest or late fee is paid to the government on the portal, never to us.</p></div>
  <div><h3>BharatScheme fee</h3><b>{fee}</b><p style="font-size:15px;margin:0">For one person's return: preparation, regime comparison, guidance while you file, and follow-up. No hidden charges.</p></div>
 </div>
 <div class="portal" style="max-width:760px;margin:22px auto 0"><span><span class="note">Prefer to do it yourself? File free on the official portal</span><br><b>Income Tax e-filing</b></span><a class="btn gh" href="{ITR_PORTAL}" target="_blank" rel="noopener nofollow">Open portal ↗</a></div>
</section>

<section class="wrap" id="faq" style="padding-bottom:clamp(48px,6vw,84px)"><div style="max-width:820px;margin-inline:auto">
 <h2>Frequently asked questions</h2>{faqs}
</div></section>

'''


ITR_PAGE = lambda: dict(
    title='ITR filing online, step by step | BharatScheme',
    desc='Get help filing your income tax return on the official portal, in Hindi or English. Fee ₹' + format(ITR_FEE, ',') + '. Private service, not a government website.',
    faqs=ITR_FAQS, wa='Hi BharatScheme, I need help filing my income tax return.',
    nav=[('how', 'How it works'), ('who', 'Who we help'), ('price', 'Price'), ('faq', 'FAQs')],
    selfline='File free yourself on', crumb='ITR filing', em='with step-by-step help',
    old_lede='File your income tax return correctly and on time, and claim your refund.',
    lede=f'We prepare your return and guide you while you file it yourself on the official portal. Belated returns for FY 2025-26 can be filed until {ITR_BELATED}.',
    ticks=['Old vs new regime compared', 'AIS and Form 26AS checked', 'Guidance on a call while you file', 'Hindi and English support'],
    chips=['Salary and pension', 'Interest income', 'ITR-1 and ITR-4'],
    pricechip='Filing on the official portal is free. Any tax or late fee is paid to the government.',
    booksub='We check your case, you upload the documents on your order page, and we guide you while you file on the official portal.',
    apcard='Tax or late fee, if any, is paid to the government',
    body=itr_body(), cta='File your income tax return <em>with help, today.</em>',
    name='ITR filing', blurb='Help with filing your income tax return, step by step, in Hindi or English.', book=ITR_BOOK,
    disclaimer='BharatScheme is a private service, not a government website, and is not part of the Income Tax Department. Filing on the official portal is free. Our fee is only for our help; any tax, interest or late fee is paid to the government.')


# ---------- Trademark registration ----------
TM_FEE = svc_fee('trademark-registration')
TM_BOOK = '/apply?s=trademark-registration'
TM_PORTAL = 'https://ipindia.gov.in/'
TM_FEES_URL = 'https://www.ipindia.gov.in/pages/trade-marks/learn/forms-and-official-fees'

TM_FAQS = [
    ('Is this a government website?',
     'No. BharatScheme is a private service run by ' + LEGAL_ENTITY + '. We are not part of, or authorised by, the Trade Marks Registry or IP India.'),
    ('Can I apply myself without paying you?',
     'Yes. You can file Form TM-A yourself on the official IP India portal and pay only the government fee. You pay us only if you want our help.'),
    ('What is the government fee?',
     'For online filing it is ₹4,500 per class for an individual, a recognised startup or a small enterprise with an MSME certificate, and ₹9,000 per class for others, such as a company or LLP without one. It is paid to IP India, not to us.'),
    ('Can I use ™ after applying?',
     'Yes. You can use ™ once the application is filed. Use ® only after the trademark is registered.'),
    ('How long does registration take?',
     'You get an application number when the application is filed. Registration itself often takes about a year or more, depending on whether the Registry raises an objection or someone opposes it.'),
    ('Do you guarantee registration?',
     'No one can. The Trade Marks Registry decides. We search for similar marks first and tell you honestly if your name looks risky, so you can choose before filing.'),
    ('What if there is an objection?',
     'Replying to an examination report, a hearing or an opposition is not part of the ' + f'₹{TM_FEE:,}' + ' fee. If it happens, we tell you the cost before any work starts, and you decide.'),
    ('Will you ask for my password or OTP?',
     'No. We never ask you to share a password or OTP.'),
]


def tm_hero():
    fee = f'₹{TM_FEE:,}'
    return f'''<section class="hx tmx"><div class="wrap">
 <div class="tmxl">
  <div class="crumb"><a href="/">Home</a> › Trademark registration</div>
  <span class="tmxk">Trademark · all India</span>
  <h1>Register your brand <em>as a trademark</em><span>We search for similar marks, pick the class and file it on IP India for you.</span></h1>
  <form class="tmxbox" action="{TM_BOOK}" method="get" data-tmform>
   <label for="tmbrand">Your brand name</label>
   <div class="tmxin"><input id="tmbrand" maxlength="60" placeholder="e.g. Shubh Organics" autocomplete="off" data-tmin><button class="btn y" type="submit">Register Trademark →</button></div>
   <p class="tmxp"><b>{fee} + Govt fee</b></p>
  </form>
  <ul class="tmxt"><li>Search for similar marks first</li><li>Right class picked for you</li><li>Filed on IP India in your name</li><li>Help in Hindi or English</li></ul>
 </div>
 <div class="tmxr">
  <div class="tmcard" aria-label="Sample of what your trademark application covers">
   <div class="tmch"><span>Trademark application</span><em>Sample preview</em></div>
   <div class="tmmark"><b data-tmname>YOUR BRAND</b><sup>™</sup></div>
   <dl><div><dt>Word mark</dt><dd data-tmname>YOUR BRAND</dd></div><div><dt>Class</dt><dd>Picked for you</dd></div><div><dt>Applicant</dt><dd>You or your business</dd></div><div><dt>Filed on</dt><dd>IP India portal</dd></div></dl>
   <ol class="tmst"><li class="tmok">Similar-mark search</li><li class="tmok">Class picked</li><li class="tmok">Application checked</li><li class="tmnow">Filed · application number</li></ol>
  </div>
 </div>
</div></section>
<section class="tmv"><div class="wrap">
 <div><b>Search before you pay the government fee</b><p>If your name is too close to one already filed, we tell you first, so you can change it.</p></div>
 <div><b>Filed in your name</b><p>The application is yours, on the official IP India portal, with your own application number.</p></div>
 <div><b>Everything online</b><p>Upload your logo and documents on your order page, and follow every step in My Orders.</p></div>
</div></section>
'''


def tm_body():
    fee = f'₹{TM_FEE:,}'
    faqs = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in TM_FAQS)
    return f'''<section class="wrap sec" id="how"><div class="ctr" style="margin-bottom:28px"><span class="kick">How it works</span><h2 class="bar">From brand name to application number</h2></div>
 <ol class="steps" style="max-width:760px;margin-inline:auto">
  <li><b>Book and pay {fee}.</b> Tell us your name, mobile number and state. It takes about 2 minutes.</li>
  <li><b>Upload your logo on your order page,</b> if you have one, with a line on what you sell or what service you offer. No WhatsApp needed.</li>
  <li><b>We search for similar marks.</b> If your name looks too close to one already filed, we tell you before anything is filed, so you can change it.</li>
  <li><b>We pick the class and prepare the application.</b> Form TM-A, with a user affidavit if you already use the name.</li>
  <li><b>The application is filed on IP India in your name.</b> You get the application number, can start using ™, and you can follow every update in My Orders.</li>
 </ol>
</section>

<section class="sec" id="included" style="background:var(--sky);padding-block:clamp(44px,5vw,72px)"><div class="wrap two" style="align-items:start">
 <div class="box"><h2 style="font-size:26px">What {fee} includes</h2>
  <ul class="list"><li>Trademark search for similar marks</li><li>Choosing the right class for your goods or services</li><li>Preparing the application for one mark in one class</li><li>User affidavit, if you already use the name</li><li>Status updates in My Orders</li></ul></div>
 <div class="box"><h2 style="font-size:26px">Not included</h2>
  <ul class="list x"><li>Government fee, paid to IP India</li><li>Each extra class or extra mark</li><li>Reply to an examination report (objection)</li><li>Hearings and oppositions</li></ul>
  <p class="sub" style="font-size:15px;margin:12px 0 0">If any of these is needed, we tell you the cost first. Nothing is charged without your yes.</p></div>
</div></section>

<section class="wrap sec"><div class="two" style="align-items:start">
 <div class="box"><h2 style="font-size:26px">What to keep ready</h2>
  <ul class="list"><li>Your brand name, or the logo as an image</li><li>A line on what you sell or the service you offer</li><li>Applicant's name and address</li><li>MSME or startup certificate, if you have one, for the lower government fee</li><li>If you already use the name: the date you started, with a bill, packaging or website photo</li></ul></div>
 <div class="box sky"><h2 style="font-size:26px">Why file early?</h2>
  <p class="sub" style="font-size:16px">Trademarks generally go to whoever files or uses the name first. Filing gives your brand a date on record, and lets you use ™ while the application moves through the Registry.</p></div>
</div></section>

<section class="wrap sec" id="price"><div class="ctr" style="margin-bottom:28px"><span class="kick">Clear pricing</span><h2 class="bar">What it costs, and who you pay</h2></div>
 <div class="fee">
  <div><h3>Government fee, paid to IP India</h3><b>As per IP India</b><p class="sub" style="font-size:15px">Paid to IP India when the application is filed. It depends on who is applying and the number of classes. <a href="{TM_FEES_URL}" target="_blank" rel="noopener nofollow">Official fee list ↗</a></p></div>
  <div><h3>BharatScheme fee</h3><b>{fee}</b><p style="font-size:15px;margin:0">For one mark in one class: search, class selection, application and updates. No hidden charges.</p></div>
 </div>
 <div class="tmtot"><b>{fee} + Govt fee</b><small>You pay {fee} to us when you book. The government fee is paid to IP India when the application is filed.</small><a class="btn y" href="{TM_BOOK}">Book now →</a></div>
 <div class="portal" style="max-width:760px;margin:22px auto 0"><span><span class="note">Prefer to do it yourself? Apply on the official portal</span><br><b>IP India</b></span><a class="btn gh" href="{TM_PORTAL}" target="_blank" rel="noopener nofollow">Open portal ↗</a></div>
</section>

<section class="wrap" id="faq" style="padding-bottom:clamp(48px,6vw,84px)"><div style="max-width:820px;margin-inline:auto">
 <h2>Frequently asked questions</h2>{faqs}
</div></section>

'''


TM_PAGE = lambda: dict(
    title='Trademark registration online, with help | BharatScheme',
    desc=f'Trademark search, class selection and application for your brand name or logo. Our fee ₹{TM_FEE:,} + government fee. Private service, not a government website.',
    faqs=TM_FAQS, wa='Hi BharatScheme, I want to register a trademark.',
    nav=[('how', 'How it works'), ('included', "What's included"), ('price', 'Price'), ('faq', 'FAQs')],
    selfline='Apply yourself on', crumb='Trademark registration', em='with step-by-step help',
    old_lede='Protect your brand name or logo with a trademark search and application.',
    lede='We search for similar marks, pick the right class and prepare your application for the official IP India portal. The government fee is separate and paid to IP India.',
    ticks=['Trademark search included', 'Right class chosen for you', 'Application prepared and checked', 'Hindi and English support'],
    chips=['Brand name', 'Logo', 'Tagline'],
    pricechip='+ Govt fee',
    booksub='We check your brand name, you upload the details on your order page, and we prepare your application for the official IP India portal.',
    apcard='+ government fee per class, paid to IP India',
    no_bars=True, book_label='Register Trademark', hero=tm_hero(), body=tm_body(), cta='Protect your brand name <em>before someone else files it.</em>',
    name='Trademark registration', blurb='Trademark search and application for your brand name or logo, in Hindi or English.', book=TM_BOOK,
    disclaimer='BharatScheme is a private service, not a government website, and is not part of the Trade Marks Registry or IP India. The government fee is paid to IP India. Our fee is only for our help.')


def ad_pages():
    lp_rewrite('itr-filing', ITR_PAGE())
    lp_rewrite('trademark-registration', TM_PAGE())


# ---------- HSRP number plate ----------
# The old /hsrp page came from an early one-page template (service ticker, sample blog cards). The English /hsrp is now
# an ad landing page built like the trademark page; the old page stays for Hindi visitors at /hsrp-hi?lang=hi.
HSRP_BOOK = '/apply?s=hsrp-number-plate'
HSRP_PORTAL = 'https://bookmyhsrp.com/'
HSRP_FAQS = [
    ('Is HSRP compulsory?', 'Yes. The Central Motor Vehicle Rules require high security registration plates, and many states have set deadlines and fines for older vehicles that do not have them. Dates and fines differ by state, so check your state transport department\'s notice.'),
    ('Can I book HSRP myself?', 'Yes. You can book it directly on bookmyhsrp.com or your state\'s official HSRP portal. BharatScheme is a private service: we book it for you, pick the fitment slot and follow up, for the package price shown on this page.'),
    ('What does the price include?', f'The official plate fee for your vehicle type, fitting at the fitment centre, and our help. Home fitment, where the plate maker offers it, is ₹{HSRP_HOME_FIT} extra.'),
    ('How soon will the plate be fitted?', 'We book it within one working day of your order. The fitment date depends on the slots the plate maker offers in your area, and we pick the earliest one that suits you.'),
    ('What if the official fee for my vehicle is higher?', 'We check the price before we book. If the official fee for your vehicle comes to more than the package covers, we tell you first, and you can cancel for a full refund.'),
    ('My vehicle already has HSRP plates. Do I need anything else?', f'Some vehicles only need the colour-coded sticker. Choose "Colour sticker only" when you book (₹{HSRP_STICKER:,}).'),
    ('What details do I need?', 'Your vehicle number, vehicle type and fuel, and the last 5 characters of the chassis and engine numbers. All of these are on your RC.'),
    ('Is this a government website?', 'No. BharatScheme is a private service and is not part of any government department, transport office or plate maker. Our price includes the official plate fee and our service fee.'),
]


def hsrp_hero():
    pk = HSRP_PACKAGES
    opts = ''.join(f'<option value="{k}" data-price="₹{v["amount"]:,}">{e(v["label"])}</option>' for k, v in pk.items())
    return f'''<section class="hx tmx hsx"><div class="wrap">
 <div class="tmxl">
  <div class="crumb"><a href="/">Home</a> › HSRP number plate</div>
  <span class="tmxk">HSRP · all states</span>
  <h1>Book your HSRP number plate <em>without the hassle</em><span>We book it on the official portal for you and pick a fitment slot. You only go out on fitment day.</span></h1>
  <form class="tmxbox hsbox" action="{HSRP_BOOK}" method="get" data-hsform>
   <label for="hsveh">Vehicle type</label>
   <select id="hsveh" class="hssel" data-hsveh><option value="">Select vehicle type</option>{opts}</select>
   <label for="hsreg" style="margin-top:12px">Your vehicle number</label>
   <div class="tmxin"><input id="hsreg" maxlength="14" placeholder="e.g. DL3CAB1234" autocomplete="off" autocapitalize="characters" data-hsin><button class="btn y" type="submit">Book HSRP →</button></div>
   <p class="tmxp"><b data-hsprice>From ₹{HSRP_FROM:,}</b> · plate, fitting and our help included</p>
   <p class="hsdisc">Private service, not a government website. You can also book yourself on <a href="{HSRP_PORTAL}" target="_blank" rel="noopener nofollow">bookmyhsrp.com ↗</a></p>
  </form>
  <ul class="tmxt"><li>Bike, car, auto, tractor, commercial</li><li>Fitment slot booked for you</li><li>Home fitment where offered</li><li>Help in Hindi or English</li></ul>
 </div>
 <div class="tmxr">
  <div class="tmcard hscard" aria-label="Sample of your HSRP booking">
   <div class="tmch"><span>Your HSRP booking</span><em>Sample preview</em></div>
   <div class="hsplate"><span class="hsind">IND</span><b data-hsnum>DL 3C AB 1234</b></div>
   <dl><div><dt>Plates</dt><dd>Front and rear</dd></div><div><dt>Vehicle</dt><dd data-hsvt>Your vehicle</dd></div><div><dt>Booked on</dt><dd>Official portal</dd></div><div><dt>Fitment</dt><dd>Centre or home</dd></div></dl>
   <ol class="tmst"><li class="tmok">Details checked</li><li class="tmok">Booked on the official portal</li><li class="tmok">Fitment slot picked</li><li class="tmnow">Plate fitted</li></ol>
  </div>
 </div>
</div></section>
<section class="tmv"><div class="wrap">
 <div><b>One fixed price</b><p>The official plate fee, fitting and our help in one package. We check the price before we book.</p></div>
 <div><b>No portal confusion</b><p>We fill the booking on the official portal for you and pick a slot that suits you.</p></div>
 <div><b>Track it online</b><p>See your order, receipt and fitment slot in My Orders.</p></div>
</div></section>
'''


def hsrp_body():
    rows = ''.join(f'<li><span>{e(v["label"])}</span><b>₹{v["amount"]:,}</b></li>' for v in HSRP_PACKAGES.values())
    faqs = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in HSRP_FAQS)
    return f'''<section class="wrap sec" id="how"><div class="ctr" style="margin-bottom:28px"><span class="kick">How it works</span><h2 class="bar">From booking to fitted plate</h2></div>
 <ol class="steps" style="max-width:760px;margin-inline:auto">
  <li><b>Book and pay the package price.</b> Pick your vehicle type and enter the vehicle number and the last 5 characters of the chassis and engine numbers from your RC. It takes about 2 minutes.</li>
  <li><b>We book it on the official portal</b> within one working day, and pay the official plate fee from the package.</li>
  <li><b>You get the receipt and fitment slot,</b> in My Orders and on WhatsApp.</li>
  <li><b>Go for fitment on the day,</b> or get it fitted at home where the plate maker offers it.</li>
 </ol>
</section>

<section class="sec" id="price" style="background:var(--sky);padding-block:clamp(44px,5vw,72px)"><div class="wrap">
 <div class="ctr" style="margin-bottom:28px"><span class="kick">Clear pricing</span><h2 class="bar">One price for your vehicle</h2></div>
 <div class="two" style="align-items:start">
  <div class="box"><h2 style="font-size:24px">New HSRP plates</h2><ul class="hsprice">{rows}</ul>
   <p class="sub" style="font-size:15px;margin:12px 0 0">Front and rear plates with the colour sticker, the official plate fee, fitting at the centre and our help.</p></div>
  <div class="box"><h2 style="font-size:24px">Other options</h2><ul class="hsprice"><li><span>Colour sticker only (any vehicle)</span><b>₹{HSRP_STICKER:,}</b></li><li><span>Replacement plate (damaged, lost or stolen)</span><b>Same as new</b></li><li><span>Home fitment, where offered</span><b>+₹{HSRP_HOME_FIT}</b></li></ul>
   <p class="sub" style="font-size:15px;margin:12px 0 0"><b>Price check before we book.</b> If the official fee for your vehicle is more than the package covers, we tell you first, and you can cancel for a full refund.</p></div>
 </div>
 <div class="tmtot"><b>From ₹{HSRP_FROM:,}</b><small>One payment when you book. No separate plate fee to pay later.</small><a class="btn y" href="{HSRP_BOOK}">Book HSRP →</a></div>
</div></section>

<section class="wrap sec" id="ready"><div class="two" style="align-items:start">
 <div class="box"><h2 style="font-size:26px">What to keep ready</h2>
  <ul class="list"><li>Vehicle number</li><li>Vehicle type and fuel</li><li>Last 5 characters of the chassis number</li><li>Last 5 characters of the engine number</li><li>Your address, if you want home fitment</li></ul>
  <p class="sub" style="font-size:15px;margin:12px 0 0">All of these are on your RC. Copy them exactly: the official portal checks them before it takes the booking.</p></div>
 <div class="box sky"><h2 style="font-size:26px">Why book now?</h2>
  <p class="sub" style="font-size:16px">Many states fine vehicles that run without HSRP, and fitment slots can fill up close to a deadline. Booking early gets you a slot that suits you.</p></div>
</div></section>

<section class="wrap" id="faq" style="padding-bottom:clamp(48px,6vw,84px)"><div style="max-width:820px;margin-inline:auto">
 <h2>Frequently asked questions</h2>{faqs}
 <div class="portal" style="margin-top:22px"><span><span class="note">Prefer to do it yourself? Book on the official portal</span><br><b>bookmyhsrp.com</b></span><a class="btn gh" href="{HSRP_PORTAL}" target="_blank" rel="noopener nofollow">Open portal ↗</a></div>
</div></section>

'''


def hsrp_ad_page():
    old = os.path.join(OUT, 'hsrp.html')
    os.replace(old, os.path.join(OUT, 'hsrp-hi.html'))
    for f in os.listdir(OUT):
        if f.endswith(('.html', '.js')):
            p = os.path.join(OUT, f); t = open(p, encoding='utf-8').read()
            n = t.replace('hsrp.html?lang=hi', 'hsrp-hi.html?lang=hi').replace('/hsrp?lang=hi', '/hsrp-hi?lang=hi')
            if n != t: open(p, 'w', encoding='utf-8').write(n)
    h = open(os.path.join(OUT, 'service-trademark-registration.html'), encoding='utf-8').read()
    title = 'HSRP number plate booking online | BharatScheme'
    desc = f'Book your HSRP number plate for bike, car or commercial vehicle. From ₹{HSRP_FROM:,} with plate, fitting and our help. Private service, not a government website.'
    h = _re12.sub(r'<title>.*?</title>', f'<title>{e(title)}</title>', h, count=1)
    h = _re12.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m.group(1) + e(desc), h)
    h = _re12.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + e(title), h)
    h = h.replace('service-trademark-registration.html"', 'hsrp.html"')
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in HSRP_FAQS]}
    h = _re12.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>',
                  lambda m: f'<script type="application/ld+json">{json.dumps(ld)}</script>', h, count=1, flags=_re12.S)
    nav = [('how', 'How it works'), ('price', 'Price'), ('ready', 'Keep ready'), ('faq', 'FAQs')]
    i = h.index('<body'); j = h.index('<section class="hx tmx">')
    h = h[:i] + lp_header('Hi BharatScheme, I want to book an HSRP number plate.', nav, bars=False) + h[j:]
    i = h.index('<section class="hx tmx">'); j = h.index('<section class="cta">')
    h = h[:i] + hsrp_hero() + hsrp_body() + h[j:]
    h = _re12.sub(r'<section class="cta"><div class="wrap"><div><h2>.*?</h2>', '<section class="cta"><div class="wrap"><div><h2>Get your HSRP plate <em>without the portal confusion.</em></h2>', h, count=1, flags=_re12.S)
    h = _re12.sub(r'<div class="sticky lpsticky">.*?</div>', f'<div class="sticky lpsticky"><a class="btn" href="{HSRP_BOOK}">Book HSRP →</a></div>', h, count=1, flags=_re12.S)
    h = h.replace(TM_BOOK, HSRP_BOOK).replace('>Register Trademark →<', '>Book HSRP →<').replace('>Register Trademark<', '>Book HSRP<')
    h = h[:h.index('<footer')] + lp_footer('HSRP number plate', 'HSRP number plate booking for bikes, cars and commercial vehicles, in Hindi or English.', nav, HSRP_BOOK,
        'BharatScheme is a private service, not a government website, and is not part of any transport department or HSRP plate maker. You can book HSRP yourself on bookmyhsrp.com. Our package price includes the official plate fee and our service fee.')
    page = h.split('</head>', 1)[1]
    for w in AD_BANNED + ('rademark', 'IP India', 'No OTP'):
        assert w not in page, f'HSRP page still mentions {w}'
    open(old, 'w', encoding='utf-8').write(h)
