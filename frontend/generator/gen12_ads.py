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
   <p class="tmxp"><b>{fee}</b> our fee <span>+ government fee from ₹4,500 per class, paid to IP India</span></p>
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
  <div><h3>Government fee, paid to IP India</h3><b>₹4,500 per class</b><p class="sub" style="font-size:15px">For an individual, startup or small enterprise, filing online. ₹9,000 per class for others, such as a company or LLP without an MSME certificate. <a href="{TM_FEES_URL}" target="_blank" rel="noopener nofollow">Official fee list ↗</a></p></div>
  <div><h3>BharatScheme fee</h3><b>{fee}</b><p style="font-size:15px;margin:0">For one mark in one class: search, class selection, application and updates. No hidden charges.</p></div>
 </div>
 <div class="tmtot"><span>Example: one brand name in one class, for an individual, startup or small enterprise</span><b>{fee} + ₹4,500 = ₹{TM_FEE + 4500:,} in total</b><small>You pay {fee} to us when you book. The government fee is paid to IP India when the application is filed.</small><a class="btn y" href="{TM_BOOK}">Book now →</a></div>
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
    pricechip='+ government fee from ₹4,500 per class, paid to IP India',
    booksub='We check your brand name, you upload the details on your order page, and we prepare your application for the official IP India portal.',
    apcard='+ government fee per class, paid to IP India',
    no_bars=True, book_label='Register Trademark', hero=tm_hero(), body=tm_body(), cta='Protect your brand name <em>before someone else files it.</em>',
    name='Trademark registration', blurb='Trademark search and application for your brand name or logo, in Hindi or English.', book=TM_BOOK,
    disclaimer='BharatScheme is a private service, not a government website, and is not part of the Trade Marks Registry or IP India. The government fee is paid to IP India. Our fee is only for our help.')


def ad_pages():
    lp_rewrite('itr-filing', ITR_PAGE())
    lp_rewrite('trademark-registration', TM_PAGE())
