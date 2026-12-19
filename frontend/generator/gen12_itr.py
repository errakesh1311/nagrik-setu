# v12: the ITR filing page is a Google Ads landing page.
# Tax preparation is not in Google's "Government documents and services" list, but the review reads
# the whole page, so, like the rent agreement page, it gets its own header and footer without the menu
# of PAN, Aadhaar, passport and other services that are in that list. The page says plainly that
# filing on the official portal is free, links to it, and avoids "claim your refund" wording
# (unclaimed tax rebates are in the list). Runs after the service pages are written and before
# gen7_urls cleans the links. Only the English page changes; the Hindi page stays as built.
import re as _re12

ITR_FEE = svc_fee('itr-filing')
ITR_BOOK = '/apply?s=itr-filing'
ITR_WA = 'Hi BharatScheme, I need help filing my income tax return.'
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


def itr_header():
    return f'''<body class="has-sticky">
<div class="ann"><b>Private service</b>Not a government website · Help in Hindi or English on WhatsApp</div>
<header><div class="wrap hd">
 <a class="logo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
 <nav class="main lpnav"><a href="#how">How it works</a><a href="#who">Who we help</a><a href="#price">Price</a><a href="#faq">FAQs</a></nav>
 <a class="btn y" href="#" data-wa="{e(ITR_WA)}">WhatsApp us</a>
</div></header>
<a class="fwa" href="#" data-wa="{e(ITR_WA)}" aria-label="Chat on WhatsApp">{WA_SVG}</a>
'''


def itr_footer():
    return f'''<footer><div class="wrap">
 <div class="fg">
  <div><a class="logo" href="index.html">{LOGO}<span>Bharat<i>Scheme</i></span></a><p style="margin-top:14px;max-width:40ch;font-size:15px">Help with filing your income tax return, step by step, in Hindi or English.</p></div>
  <div><h4>ITR filing</h4><ul class="fl"><li><a href="#how">How it works</a></li><li><a href="#who">Who we help</a></li><li><a href="#price">Price</a></li><li><a href="#faq">FAQs</a></li><li><a href="{ITR_BOOK}">Book now</a></li></ul></div>
  <div><h4>Company</h4><ul class="fl"><li><a href="index.html">Home</a></li><li><a href="about.html">About and contact</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="terms.html">Terms of service</a></li><li><a href="refund-policy.html">Refund policy</a></li></ul></div>
 </div>
 <div class="disc"><p><b style="color:#fff">BharatScheme</b> is a brand of {e(LEGAL_ENTITY)} · {LEGAL_IDS} · {e(LEGAL_DPIIT)}<br>Registered office: {e(CONTACT_ADDRESS)}</p>
 <p>BharatScheme is a private service, not a government website, and is not part of the Income Tax Department. Filing on the official portal is free. Our fee is only for our help; any tax, interest or late fee is paid to the government.</p>
 <p style="margin:0">© <span id="yr"></span> BharatScheme. All rights reserved.</p></div>
</div></footer>
<script src="data.js"></script>
<script src="site.js"></script>
</body>
</html>
'''


def itr_body():
    fee = '₹' + format(ITR_FEE, ',')
    faqs = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in ITR_FAQS)
    return f'''<section class="wrap sec" id="how"><div class="ctr" style="margin-bottom:28px"><span class="kick">How it works</span><h2 class="bar">Five steps, and you stay in control</h2></div>
 <ol class="steps" style="max-width:760px;margin-inline:auto">
  <li><b>Book and pay {fee}.</b> Tell us your name, mobile number and state. It takes about 2 minutes.</li>
  <li><b>Send your documents on WhatsApp.</b> We tell you exactly what we need for your case.</li>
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


def itr_page():
    p = os.path.join(OUT, 'service-itr-filing.html')
    h = open(p, encoding='utf-8').read()

    def swap(old, new):
        nonlocal h
        assert old in h, 'ITR page: template text not found: ' + old[:60]
        h = h.replace(old, new)

    def cut(start, end, new):
        nonlocal h
        i = h.index(start); j = h.index(end, i)
        h = h[:i] + new + h[j:]

    title = 'ITR filing online, step by step | BharatScheme'
    desc = 'Get help filing your income tax return on the official portal, in Hindi or English. Fee ₹' + format(ITR_FEE, ',') + '. Private service, not a government website.'
    h = _re12.sub(r'<title>.*?</title>', f'<title>{e(title)}</title>', h, count=1)
    h = _re12.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda m: m.group(1) + e(desc), h)
    h = _re12.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + e(title), h)
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in ITR_FAQS]}
    h = _re12.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>',
                  lambda m: f'<script type="application/ld+json">{json.dumps(ld)}</script>', h, count=1, flags=_re12.S)

    # own header instead of the site menu and search
    cut('<body', '<div class="hd1">', itr_header())
    swap('Apply free yourself on', 'File free yourself on')

    # hero
    h = _re12.sub(r'<div class="crumb">.*?</div>', '<div class="crumb"><a href="index.html">Home</a> › ITR filing</div>', h, count=1, flags=_re12.S)
    swap('<em>with expert help</em>', '<em>with step-by-step help</em>')
    swap('File your income tax return correctly and on time, and claim your refund.',
         f'We prepare your return and guide you while you file it yourself on the official portal. Belated returns for FY 2025-26 can be filed until {ITR_BELATED}.')
    h = _re12.sub(r'<ul class="ticks">.*?</ul>', '<ul class="ticks"><li>Old vs new regime compared</li><li>AIS and Form 26AS checked</li><li>Guidance on a call while you file</li><li>Hindi and English support</li></ul>', h, count=1, flags=_re12.S)
    h = _re12.sub(r'<div class="chips">.*?</div>', '<div class="chips"><span>Salary and pension</span><span>Interest income</span><span>ITR-1 and ITR-4</span></div>', h, count=1, flags=_re12.S)
    swap('+ official fee, if any, paid on the official portal', 'Filing on the official portal is free. Any tax or late fee is paid to the government.')
    swap('We check your case, collect the documents on WhatsApp and apply with you on the official portal.',
         'We check your case, collect the documents on WhatsApp and guide you while you file on the official portal.')
    swap('+ government fee, if any, at actual', 'Tax or late fee, if any, is paid to the government')

    # body sections between the hero and the closing call to action
    cut('<section class="wrap sec"><div class="two">', '<section class="cta">', itr_body())
    swap('Need help with Income tax return (ITR) filing? <em>Book it online.</em>', 'File your income tax return <em>with help, today.</em>')

    # own footer
    h = h[:h.index('<footer')] + itr_footer()

    for w in ('Aadhaar', 'aadhaar', 'Passport', 'passport', 'driving', 'claim your refund', 'expert'):
        assert w not in h.split('</head>', 1)[1], 'ITR page still mentions ' + w
    open(p, 'w', encoding='utf-8').write(h)
