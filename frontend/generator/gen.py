import os, json, html, shutil, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'content'))
from services_data import S, CATS
from articles_data import A

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
DOMAIN = 'https://bharatscheme.com/'
# Business contact details, used in the footer, contact, privacy, terms and refund pages
CONTACT_EMAIL = 'help@bharatscheme.com'
CONTACT_PHONE = '+91 84096 32354'
CONTACT_TEL = '+918409632354'
CONTACT_WA = '918409632354'
CONTACT_HOURS = 'Monday to Saturday, 10 am to 7 pm'
CONTACT_ADDRESS = 'Plot No. 108 & 109, 3rd Floor, Om Vihar P1, Nawada, New Delhi, West Delhi, Delhi – 110059'  # company's registered office
GRIEVANCE_NAME = 'Rakesh Kumar'
LEGAL_ENTITY = 'NEOERA GREEN FUELS PETRO PRIVATE LIMITED'  # the company that owns and runs the BharatScheme brand
LEGAL_CIN = 'U47300DC2026PTC469474'
LEGAL_GSTIN = '07AALCN4186C1ZD'
LEGAL_IDS = f'CIN {LEGAL_CIN} · GSTIN {LEGAL_GSTIN}'
LEGAL_DPIIT_NO = 'DIPP251643'  # DPIIT certificate number (DIPP…), shown once filled in
LEGAL_DPIIT = 'DPIIT Recognised Startup' + (f' ({LEGAL_DPIIT_NO})' if LEGAL_DPIIT_NO else '')
LEGAL_UPDATED = '26 December 2026'
os.makedirs(OUT, exist_ok=True)
e = html.escape
BY = {s['slug']: s for s in S}

ADS = {
 'ok': ('Ads OK', 't-ok', 'Not in Google\'s restricted government-services list. Standard ad policies apply.'),
 'excl': ('Apply for India exclusion', 't-excl', 'In Google\'s list, but India has an exclusion. Apply for the exclusion in the certification form before running ads.'),
 'cert': ('Certification needed', 't-cert', 'Restricted category with no India exclusion. Needs government authorisation. Promote with SEO, WhatsApp and Google Business Profile instead.'),
 'check': ('Confirm with Google', 't-check', 'Category is unclear. Apply through the certification form and let Google decide before running ads.'),
}
GCAT = {'pan-card-new':'Regional identification numbers','pan-card-correction':'Regional identification numbers','pan-aadhaar-link':'Regional identification numbers','aadhaar-address-update':'Name or address changes / ID numbers','aadhaar-pvc-card':'Regional identification numbers','voter-id-new':'Possibly ID numbers','voter-id-correction':'Possibly ID numbers or address changes','abha-health-card':'Possibly ID numbers or health programs',
 'learner-licence':'Driver license','driving-licence-permanent':'Driver license','driving-licence-renewal':'Driver license','duplicate-rc':'Vehicle owner registration','vehicle-noc':'Vehicle owner registration','echallan-payment':'Not clearly listed','hsrp-number-plate':'License plate number','international-driving-permit':'Driver license',
 'passport-fresh':'Passports','passport-renewal':'Passports','police-clearance-certificate':'Criminal background checks',
 'gst-registration':'Business identifiers','udyam-registration':'Business identifiers','fssai-registration':'Not listed','llp-registration':'Business identifiers','import-export-code':'Business identifiers','startup-india-dpiit':'Business identifiers','digital-signature':'Not listed',
 'affidavit':'Not listed','rent-agreement':'Not listed','birth-certificate':'Birth or death certificates','income-certificate':'Not clearly listed','caste-certificate':'Not clearly listed',
 'pm-kisan':'Health and welfare programs','ayushman-card':'Health and welfare programs','e-shram-card':'Health and welfare programs','atal-pension-yojana':'Health and welfare programs','cyber-crime-complaint':'Not listed','lost-mobile-block':'Not listed'}

ICON = {
 'Identity':'<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="#022b50" stroke-width="2"/><circle cx="8.5" cy="12" r="1.8" fill="#022b50"/><path d="M13 10.5h5M13 13.5h4" stroke="#022b50" stroke-width="2" stroke-linecap="round"/>',
 'Transport':'<path d="M4 15l2-6h12l2 6v3H4z" fill="none" stroke="#022b50" stroke-width="2"/><circle cx="8" cy="16" r="1.4" fill="#022b50"/><circle cx="16" cy="16" r="1.4" fill="#022b50"/>',
 'Passport':'<rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="#022b50" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="none" stroke="#022b50" stroke-width="2"/><path d="M9 16h6" stroke="#022b50" stroke-width="2" stroke-linecap="round"/>',
 'Business':'<path d="M3 9h18v11H3zM8 9V5h8v4" fill="none" stroke="#022b50" stroke-width="2"/><path d="M3 14h18" stroke="#022b50" stroke-width="2"/>',
 'Legal':'<path d="M6 3h8l4 4v14H6z" fill="none" stroke="#022b50" stroke-width="2"/><path d="M9 12h6M9 16h4" stroke="#022b50" stroke-width="2" stroke-linecap="round"/>',
 'Certificates':'<circle cx="12" cy="9" r="5" fill="none" stroke="#022b50" stroke-width="2"/><path d="M9 13l-2 8 5-3 5 3-2-8" fill="none" stroke="#022b50" stroke-width="2" stroke-linejoin="round"/>',
 'Schemes':'<path d="M12 3l8 4v2H4V7zM6 10v7M10 10v7M14 10v7M18 10v7M3 20h18" fill="none" stroke="#022b50" stroke-width="2" stroke-linejoin="round"/>',
 'Safety':'<path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" fill="none" stroke="#022b50" stroke-width="2"/><path d="M8.5 12l2.5 2.5 4.5-5" stroke="#1f9d55" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
}
def icon(c, s=26): return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" aria-hidden="true">{ICON[c]}</svg>'
def href(s): return s.get('link') or f"service-{s['slug']}.html"

LOGO = '<svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#fcd209"/><path d="M7 27c5-11 21-11 26 0" stroke="#022b50" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M13 27v-5M20 27v-8M27 27v-5" stroke="#022b50" stroke-width="2.8" stroke-linecap="round"/><path d="M6 30.5h28" stroke="#022b50" stroke-width="3.2" stroke-linecap="round"/></svg>'

# Google Ads accounts that get the paid-order conversion: new company account first, old one kept while it winds down
GADS = [('AW-18642765902', 'hudRCKbPvM8dEM6QyLlF'),   # BharatScheme (google@bharatscheme.com), 'BharatScheme paid order'
        ('AW-17574817091', 'M8r6CJa41c4dEMPaqbxB')]   # old account
GADS_ID = GADS[0][0]
GTM_ID = 'GTM-MT3NKN6F'  # Google Tag Manager container (shares dataLayer and the one gtag('js') below)
GTAG = f'''<script async src="https://www.googletagmanager.com/gtm.js?id={GTM_ID}"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id={GADS_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag('js',new Date());{''.join(f"gtag('config','{i}');" for i, _ in GADS)}window.BS_ADS={{purchase:{json.dumps([f'{i}/{l}' for i, l in GADS])}}};</script>'''

# weblytic360 analytics (pageviews), snippet as given by the owner
GTAG += '''
<script defer data-domain="bharatscheme.com/782f1a" src="https://weblytic360.com/script.manual.min.js"></script>
<script>window.weblytic360=window.weblytic360||function(){(window.weblytic360.q=window.weblytic360.q||[]).push(arguments)};weblytic360('pageview');</script>'''

# Microsoft Clarity (heatmaps and session recordings), project id as given by the owner
GTAG += '''
<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","zvk48xue6l");</script>'''

def mega():
    cols=''.join(f'<div><h4>{icon(c,18)}{c}</h4>' + ''.join(f'<a href="{href(x)}">{e(x["name"])}</a>' for x in S if x["cat"]==c) + '</div>' for c in CATS)
    return f'<div class="mega" id="mega"><div class="wrap">{cols}<a class="all" href="services.html">View all {len(S)} services →</a></div></div>'

SEARCH_SVG='<svg width="19" height="19" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
WA_SVG='<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 00-7.8 13.5L3 21l4.6-1.2A9 9 0 1012 3z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 8.3c0 3.2 2.6 6.6 6.4 6.7l1-1.5-1.9-1-1 .8c-1-.4-2.2-1.6-2.6-2.6l.8-1-1-1.9z" fill="#fff"/></svg>'

def head(title, desc, canon, extra='', noindex=False, active=''):
    if not active:
        active = 'services' if canon.startswith('service') else 'blog' if canon.startswith('blog') else canon.replace('.html','')
    on = lambda k: ' class="on"' if active==k else ''
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
{GTAG}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{'<meta name="robots" content="noindex,nofollow">' if noindex else f'<link rel="canonical" href="{DOMAIN}{canon}">'}
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:type" content="website">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;600;700;800&family=Roboto:wght@400;500;700&family=Mukta:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="site.css">
{extra}
</head>
<body{' class="has-sticky"' if canon.startswith('service-') else ''}>
<div class="ann"><b>NEW</b>Talk to an expert on WhatsApp, in Hindi or English</div>
<header><div class="wrap hd">
 <a class="logo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
 <nav class="main" id="nav"><a href="index.html"{on('index')}>Home</a><div class="dd"><button type="button" aria-expanded="false" aria-controls="mega"{on('services')}>Services <svg width="12" height="12" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.6" fill="none"/></svg></button></div><a class="mob" href="services.html">Services</a><a href="schemes.html"{on('schemes')}>Schemes</a><a href="tools.html"{on('tools')}>Tools</a><a href="blog.html"{on('blog')}>Guides</a><a href="about.html"{on('about')}>About</a></nav>
 <button class="sbtn" type="button" data-search aria-label="Search services">{SEARCH_SVG}</button>
 <a class="btn y" href="#" data-wa="">WhatsApp us</a>
 <button id="menuBtn" aria-label="Open menu" aria-expanded="false"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
</div>{mega()}</header>
<div class="sov" id="sov" role="dialog" aria-modal="true" aria-label="Search"><div class="sbox"><div class="in">{SEARCH_SVG}<input id="sq" type="search" placeholder="Search services and guides" aria-label="Search services and guides" autocomplete="off"><button class="x" type="button" aria-label="Close">×</button></div><div class="sres" id="sres"></div></div></div>
<a class="fwa" href="#" data-wa="" aria-label="Chat on WhatsApp">{WA_SVG}</a>
"""

def foot():
    cols=''.join(f'<div><h4>{c}</h4>' + ''.join(f'<a href="{href(x)}">{e(x["name"])}</a>' for x in S if x["cat"]==c) + '</div>' for c in CATS)
    return f"""<footer><div class="wrap">
 <div class="fcols">{cols}</div>
 <div class="fg">
  <div><a class="logo" href="index.html">{LOGO}<span>Bharat<i>Scheme</i></span></a><p style="margin-top:14px;max-width:34ch;font-size:15px">Your one-stop helpdesk for government applications and citizen services.</p></div>
  <div><h4>Company</h4><ul class="fl"><li><a href="index.html">Home</a></li><li><a href="services.html">All services</a></li><li><a href="schemes.html">Schemes</a></li><li><a href="tools.html">Free tools</a></li><li><a href="blog.html">Guides</a></li><li><a href="about.html">About and contact</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="terms.html">Terms and refunds</a></li></ul></div>
  <div><h4>Contact</h4><p style="font-size:15px">help@bharatscheme.com<br>+91 00000 00000<br>Your office address, City – PIN</p><p class="note" style="color:#7f95b0">Placeholder contact details: replace with your own.</p></div>
 </div>
 <div class="disc"><p><b style="color:#fff">Disclaimer:</b> BharatScheme is a private organisation offering assistance with documentation and access to government services. We are not affiliated with any government body. All official services are available directly on the respective government portals, usually free or for the official fee only. Our charges are for assistance only.</p><p style="margin:0">© <span id="yr"></span> BharatScheme. All rights reserved.</p></div>
</div></footer>
<script src="data.js"></script>
<script src="site.js"></script>
</body>
</html>
"""
FOOT = None

def write(name, content):
    with open(os.path.join(OUT, name), 'w') as f: f.write(content)

GEN_FAQ = lambda s: [
 ("Is this a government website?", "No. BharatScheme is a private assistance service and is not affiliated with any government body. " + (f"The official service is available on {s['portal'][0]}." if s['cat'] != 'Legal' else "")),
 ("Can I do this myself without paying you?", "Yes. " + ("You can buy stamp paper and get the document notarised yourself." if s['cat']=='Legal' else f"You can apply directly on {s['portal'][0]} and pay only the official fee, if any.")),
 ("Will you ask for my OTP or password?", "No. You enter OTPs and passwords on the official portal yourself. We never ask you to share them."),
]

def service_page(s):
    legal = s['cat'] == 'Legal'
    faqs = s['faqs'] + GEN_FAQ(s)
    ld = {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
    rel = [x for x in S if x['cat']==s['cat'] and x['slug']!=s['slug']][:3]
    arts = [a for a in A if a['svc']==s['slug']]
    title = f"{s['name']}: apply online with expert help | BharatScheme"
    h = head(title, s['summary'] + ' Private assistance service, not a government website.', f"service-{s['slug']}.html",
             f'<script type="application/ld+json">{json.dumps(ld)}</script>')
    portal_line = '' if legal else f'<span>Apply free yourself on <a href="{e(s["portal"][1])}">{e(s["portal"][0])} ↗</a>.</span>'
    h += f'''<div class="hd1"><div class="wrap"><span><b>Private assistance service, not a government website.</b></span>{portal_line}<span>Our fee is separate from any official fee.</span></div></div>
<section class="hx"><div class="wrap">
 <div>
  <div class="crumb"><a href="index.html">Home</a> › <a href="services.html">Services</a> › {e(s['cat'])}</div>
  <span class="hin" lang="hi">{e(s['hi'])}</span>
  <h1>{e(s['name'])} <em>{'made easy' if legal else 'with expert help'}</em></h1>
  <p class="lede">{e(s['summary'])}</p>
  <ul class="ticks"><li>Document checklist</li><li>{'Drafted by experts' if legal else 'Guidance on the official portal'}</li><li>WhatsApp updates</li><li>Hindi and English support</li></ul>
  <div class="pricechip"><div><small>Our service fee</small><b>₹ — set fee</b></div><span>{'+ stamp duty and notary charges, shown before you pay' if legal else '+ official fee, if any, paid on the official portal'}</span></div>
 </div>
 <form class="fcard" id="lead" data-svc="{e(s['name'])}" novalidate>
  <h2>Get help with {e(s['name'])}</h2><p class="s2">Share your details and our expert will contact you.</p>
  <div class="fld"><label for="lname">Your name</label><input id="lname" autocomplete="name"></div>
  <div class="row2"><div class="fld"><label for="lphone">Mobile (WhatsApp)</label><input id="lphone" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile"></div><div class="fld"><label for="lstate">State</label><select id="lstate" data-states></select></div></div>
  <label class="chk"><input type="checkbox" id="lagree"><span>I understand this is a private service{'' if legal else ' and I can also apply directly on the official portal'}.</span></label>
  <button class="btn y big" type="submit" style="margin-top:8px">Request a call back →</button>
  <div id="lout" aria-live="polite" style="margin-top:10px"></div>
  <p class="note" style="text-align:center;margin:10px 0 0">✓ No OTP or password asked · ✓ Callback in 1 working day</p>
 </form>
</div></section>

<section class="wrap sec"><div class="two">
 <div class="box sky"><h2 style="font-size:26px">Who needs it</h2><p class="sub" style="font-size:16px">{e(s['who'])}</p></div>
 <div class="box"><h2 style="font-size:26px">Documents to keep ready</h2><ul class="list">{''.join(f'<li>{e(d)}</li>' for d in s['docs'])}</ul></div>
</div></section>

<section class="sec" style="background:var(--sky);padding-block:clamp(44px,5vw,72px)"><div class="wrap two" style="align-items:start">
 <div><span class="kick" style="background:#fff">{'Process' if legal else 'Do it yourself'}</span><h2>{'How it works' if legal else 'How to apply on the official portal'}</h2>
  {'' if legal else f'<p class="sub" style="font-size:16px;margin-bottom:16px">You can apply yourself, for free or the official fee. Here are the steps.</p>'}
  <ol class="steps">{''.join(f'<li>{e(x)}</li>' for x in s['steps'])}</ol>
  {'' if legal else f'<div class="portal"><span><span class="note">Official portal</span><br><b>{e(s["portal"][0])}</b></span><a class="btn gh" href="{e(s["portal"][1])}">Open portal ↗</a></div>'}
 </div>
 <div class="box"><h2 style="font-size:26px">{'What you get' if legal else 'Prefer expert help?'}</h2>
  <ul class="list">{'<li>Correct format for your purpose</li><li>Stamp paper of the right value for your state</li><li>Notary or attestation arranged</li><li>Updates on WhatsApp</li>' if legal else '<li>We check your documents before you apply</li><li>We guide you field by field on the official portal</li><li>We help with appointments and follow-up</li><li>Updates on WhatsApp till it is done</li>'}</ul>
  <ul class="list x" style="margin-top:10px">{'<li>We are not a law firm and don\'t give legal advice</li>' if legal else '<li>We are not a government body or authorised agency</li><li>We don\'t collect official fees on the government\'s behalf</li>'}<li>We never ask for your OTP or passwords</li></ul>
  <a class="btn y" href="#lead" style="margin-top:16px">Get expert help</a>
 </div>
</div></section>

<section class="wrap sec"><div class="ctr" style="margin-bottom:28px"><span class="kick">Clear pricing</span><h2 class="bar">What it costs, and who you pay</h2></div>
 <div class="fee">
  <div><h3>{'Stamp duty and notary' if legal else 'Official fee'}</h3><b>{'As per your state' if legal else 'As shown on the official portal'}</b><p class="sub" style="font-size:15px">{'Depends on your state and the document. Told to you before you pay.' if legal else 'Some services are free. Any official fee is paid directly on the official portal.'}</p></div>
  <div><h3>BharatScheme service fee</h3><b>₹ — set your fee</b><p style="font-size:15px;margin:0">For our assistance only. You're told the amount before you pay anything.</p></div>
 </div>
</section>

<section class="wrap" style="padding-bottom:clamp(48px,6vw,84px)"><div class="two" style="align-items:start">
 <div><h2>Frequently asked questions</h2>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in faqs)}</div>
 <div>{('<h2>Related guides</h2><div class="cards" style="grid-template-columns:minmax(0,1fr);margin-bottom:24px">' + ''.join(f'<a class="card" href="blog-{a["slug"]}.html"><span class="meta">{e(a["cat"])}</span><h3>{e(a["title"])}</h3><span class="go">Read guide →</span></a>' for a in arts) + '</div>') if arts else ''}
  <h2>Related services</h2><div class="cards" style="grid-template-columns:minmax(0,1fr)">{''.join(f'<a class="card" href="{href(r)}"><h3>{e(r["name"])}</h3><p>{e(r["summary"])}</p><span class="go">View service →</span></a>' for r in rel)}</div></div>
</div></section>

<section class="cta"><div class="wrap"><div><h2>Need help with {e(s['name'])}? <em>Talk to an expert.</em></h2><p>Free first call. No OTP, no password, no confusion.</p></div><a class="btn y" href="#lead">Request a call back →</a></div></section>
<div class="sticky"><a class="btn y" href="#lead">Get help</a><a class="btn wa" href="#" data-wa="Hi BharatScheme, I need help with {e(s['name'])}.">WhatsApp</a></div>
'''
    write(f"service-{s['slug']}.html", h + foot())

def catalog():
    h = head('All services | BharatScheme', 'Expert help with passport, PAN, Aadhaar, driving licence, GST, Udyam, FSSAI, affidavits, rent agreements and government schemes.', 'services.html')
    h += f'''<div class="ph"><div class="wrap"><span class="kick">Services</span><h1>All services</h1><p>Pick a service to see who needs it, the documents, how to apply yourself, and how we can help. {len(S)} services and growing.</p></div></div>
<section class="wrap sec" style="padding-top:24px">
 <div style="max-width:520px"><label for="cq">Search services</label><input id="cq" type="search" placeholder="e.g. PAN, licence, GST, affidavit"></div>
 <div class="filt" id="cfilt" role="group" aria-label="Filter by category"><button type="button" data-c="All" aria-pressed="true">All</button>{''.join(f'<button type="button" data-c="{c}" aria-pressed="false">{c}</button>' for c in CATS)}</div>
 <div class="cards" id="catalog">{''.join(f'<a class="card" href="{href(s)}" data-cat="{s["cat"]}" data-k="{e((s["name"]+" "+s["hi"]+" "+s["summary"]+" "+s["cat"]).lower())}"><span class="ic">{icon(s["cat"])}</span><h3>{e(s["name"])}</h3><span class="hi" lang="hi">{e(s["hi"])}</span><p>{e(s["summary"])}</p><span class="go">View service →</span></a>' for s in S)}</div>
</section>
<section class="cta"><div class="wrap"><div><h2>Can't find your service? <em>Ask us.</em></h2><p>We help with many more government processes.</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, I need help with a service I couldn't find on your site.">WhatsApp us</a></div></section>
'''
    write('services.html', h + foot())

def blog_index():
    h = head('Guides and updates | BharatScheme', 'Plain-language guides to government services: documents, processes, fees and common mistakes.', 'blog.html')
    h += f'''<div class="ph"><div class="wrap"><span class="kick">Guides</span><h1>Guides and updates</h1><p>Step-by-step guides to government services and documents, written in plain language.</p></div></div>
<section class="wrap sec"><div class="cards">{''.join(f'<a class="card" href="blog-{a["slug"]}.html"><span class="meta">{e(a["cat"])} · {a["date"]}</span><h3>{e(a["title"])}</h3><p>{e(a["desc"])}</p><span class="go">Read guide →</span></a>' for a in sorted(A,key=lambda x:x["date"],reverse=True))}</div></section>
'''
    write('blog.html', h + foot())

def article(a):
    s = BY[a['svc']]
    ld = {"@context":"https://schema.org","@type":"Article","headline":a['title'],"description":a['desc'],"datePublished":a['date'],"author":{"@type":"Organization","name":"BharatScheme"}}
    h = head(f"{a['title']} | BharatScheme", a['desc'], f"blog-{a['slug']}.html", f'<script type="application/ld+json">{json.dumps(ld)}</script>')
    body = a['body'].strip()
    parts = body.split('<h2>', 2)
    box = f'<div class="svcbox"><div><b>Need help with {e(s["name"])}?</b><span>Our experts guide you start to finish, in Hindi or English.</span></div><a class="btn y" href="{href(s)}">See how we help →</a></div>'
    if len(parts) == 3: body = parts[0] + '<h2>' + parts[1] + box + '<h2>' + parts[2]
    else: body += box
    h += f'''<div class="ph"><div class="wrap"><div class="meta"><a href="blog.html" style="color:inherit">Guides</a> › {e(a['cat'])} · {a['date']}</div><h1 style="max-width:22ch">{e(a['title'])}</h1><p>{e(a['desc'])}</p></div></div>
<section class="wrap sec"><article class="art">{body}
<p class="note" style="margin-top:30px">This guide is general information, not legal or tax advice. Rules and fees change, so check the official portal for the latest details.</p></article></section>
<section class="cta"><div class="wrap"><div><h2>{e(s['name'])}: <em>get expert help.</em></h2><p>Free first call. No OTP, no password, no confusion.</p></div><a class="btn y" href="{href(s)}">Get started →</a></div></section>
'''
    write(f"blog-{a['slug']}.html", h + foot())

def legal_pages():
    addr = f', {e(CONTACT_ADDRESS)}' if CONTACT_ADDRESS else ''
    contact_line = f'<a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a> · <a href="tel:{CONTACT_TEL}">{CONTACT_PHONE}</a> (call or WhatsApp){addr}'
    upd = f'<p>Last updated: {LEGAL_UPDATED}</p>'
    p = head('Privacy policy | BharatScheme', 'How BharatScheme collects, uses and protects your personal data.', 'privacy.html')
    p += f"""<div class="ph"><div class="wrap"><span class="kick">Legal</span><h1>Privacy policy</h1>{upd}</div></div>
<section class="wrap sec"><div class="legal">
<h2>Who we are</h2><p>BharatScheme ("we") is a brand of {e(LEGAL_ENTITY)} ({LEGAL_IDS}, registered office: {e(CONTACT_ADDRESS)}), which runs this website and is responsible for your personal data. It is a private service that helps people with documentation and access to government services. We are not a government body. Contact: {contact_line}.</p>
<h2>What we collect</h2><ul><li>Details you give us in forms, at checkout or on WhatsApp: name, mobile number, email, state, delivery address.</li><li>Details needed for the service you choose, such as the property, rent, and the names, addresses and ID numbers (PAN, or the last 4 digits of Aadhaar) of the landlord and tenant for a rent agreement.</li><li>Documents you send us to check, only when needed for your request.</li><li>Login details: your mobile number or email, and a login cookie that keeps you signed in.</li><li>Payment status and reference from our payment gateway. We never see or store your card, UPI PIN or bank login.</li><li>Basic website usage data, such as pages visited and device type.</li></ul>
<h2>What we never ask for</h2><p>We never ask for OTPs, passwords, UPI PINs or full bank card details. We never ask for your full Aadhaar number: for a rent agreement we take only its last 4 digits, printed as XXXX XXXX 1234.</p>
<h2>How we use your data</h2><ul><li>To provide the service you asked for and keep you updated on it by WhatsApp, call, SMS or email</li><li>To process payments and send receipts</li><li>To keep records required by law and to resolve complaints</li></ul>
<h2>Consent and your rights</h2><p>We process your personal data with your consent, in line with the Digital Personal Data Protection Act, 2023. You can ask us to access, correct or delete your data, or withdraw consent, by writing to <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.</p>
<h2>Sharing</h2><p>We don't sell your data. We share it only with service providers who help us run the service (for example hosting, messaging, payment processing, stamp paper vendors, notaries and couriers for orders that need them), under confidentiality, or when required by law.</p>
<h2>Cookies and advertising</h2><p>We use the Google tag and Google Tag Manager (Google Ads) to measure whether our ads lead to orders. It sets cookies in your browser and tells Google when an order is paid, with the order number and amount only. We do not send your name, mobile number, email or documents to Google. You can turn off personalised ads at <a href="https://adssettings.google.com" rel="noopener">adssettings.google.com</a> or block cookies in your browser; the site will still work. We also use Microsoft Clarity and weblytic360 to understand how visitors use our pages, such as pages visited, clicks and scrolling, so we can improve the site. Clarity uses cookies and can record how you move through a page; see Microsoft's privacy statement at privacy.microsoft.com.</p><h2>WhatsApp messages</h2><p>If you tick "Send me booking help on WhatsApp" when you log in, and you log in but do not finish a booking, we may send you one WhatsApp message to offer help, at most once in 30 days. It is sent through Meta's WhatsApp Business Platform. You can ask us to stop at any time by telling us on WhatsApp, and we will not send it again. If you do not tick the box, we do not send this message.</p><h2>Retention</h2><p>We keep your data only as long as needed for your request and our legal obligations, then delete it.</p>
<h2>Security</h2><p>We use reasonable safeguards to protect your data. No online system is fully secure, so please share only what's needed.</p>
<h2>Grievance officer</h2><p>{GRIEVANCE_NAME} · <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a> · {CONTACT_PHONE}{addr}. We reply within 7 working days.</p>
</div></section>"""
    write('privacy.html', p + foot())

    t = head('Terms of service | BharatScheme', 'Terms of service and fees for BharatScheme assistance services.', 'terms.html')
    t += f"""<div class="ph"><div class="wrap"><span class="kick">Legal</span><h1>Terms of service</h1>{upd}</div></div>
<section class="wrap sec"><div class="legal">
<h2>Who we are</h2><p>BharatScheme is a brand of {e(LEGAL_ENTITY)} ("we", "us"), {LEGAL_IDS}, registered office: {e(CONTACT_ADDRESS)}. These terms are an agreement between you and {e(LEGAL_ENTITY)}.</p>
<h2>Our service</h2><p>BharatScheme provides private assistance with documentation and government processes. We are not a government body and not an authorised agency of any department. Every government service we help with is also available directly on the official portal, usually free or for the official fee only.</p>
<h2>Your account</h2><p>You log in with a one-time code sent to your mobile number or email, or with Google. Keep access to your phone and email safe. You are responsible for orders placed from your account.</p>
<h2>Fees and payment</h2><ul><li>Our service fee is for assistance only and is shown to you before you pay.</li><li>Official fees, stamp duty and government charges are separate. They are paid at actual cost on the official portal or to the relevant authority, and we tell you the amount before it is paid.</li><li>Online payments are processed by our payment gateway. We don't see or store your card or bank details.</li></ul>
<h2>No guarantee of approval</h2><p>Decisions are made by the issuing authority. We help you submit a complete and correct application, but we cannot guarantee approval or timelines set by the authority.</p>
<h2>Your responsibilities</h2><ul><li>Give true and complete information and genuine documents.</li><li>Enter OTPs and passwords yourself on official portals. Never share them with anyone, including us.</li><li>Check documents we prepare, such as a rent agreement, before you sign them.</li></ul>
<h2>Cancellation and refunds</h2><p>See our <a href="refund-policy.html">refund and cancellation policy</a>.</p>
<h2>Limitation of liability</h2><p>Our total liability for any order is limited to the service fee you paid us for that order.</p>
<h2>Governing law</h2><p>These terms are governed by the laws of India.</p>
<h2>Contact</h2><p>{contact_line}</p>
</div></section>"""
    write('terms.html', t + foot())

    r = head('Refund and cancellation policy | BharatScheme', 'When you can cancel a BharatScheme order and how refunds work.', 'refund-policy.html')
    r += f"""<div class="ph"><div class="wrap"><span class="kick">Legal</span><h1>Refund and cancellation policy</h1>{upd}</div></div>
<section class="wrap sec"><div class="legal">
<p>This policy covers the service fee you pay BharatScheme, a brand of {e(LEGAL_ENTITY)}. You can see the status of every order in <a href="my-orders.html">My Orders</a>.</p>
<h2>Cancelling an order</h2><p>Send us your order ID on WhatsApp at {CONTACT_PHONE} or by email to <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>, and tell us you want to cancel.</p>
<h2>How much is refunded</h2><ul>
<li><b>Before we start work</b> (your order still shows "Order received"): full refund of our service fee.</li>
<li><b>After we have started</b> (for example, we have checked your documents or started the draft), but before the document is delivered or the application is filed: 50% of our service fee.</li>
<li><b>After the document is delivered or the application is filed</b>: no refund of our service fee, because the work is done.</li>
<li><b>If we can't provide the service</b> you paid for, for any reason on our side: full refund.</li>
<li><b>Paid twice, or charged for a failed payment</b>: the extra amount is refunded in full.</li></ul>
<h2>Rent agreements</h2><ul><li><b>Cancel within 30 minutes of paying</b>: send us your order ID on WhatsApp or by email within 30 minutes of your payment and we refund 50% of our service fee.</li><li><b>After 30 minutes</b>: our team has drafted and checked your agreement, so our service fee is not refunded.</li><li>For rent agreements, these two rules replace the refund rules above, except the ones for a service we can't provide and for paying twice.</li><li>If we can't make your agreement for any reason on our side, you still get a full refund.</li><li>Stamp duty and e-stamp paper, once bought in your name, cannot be refunded, because the stamp paper cannot be reused.</li><li>Add-ons such as notary, doorstep delivery and police verification are refunded in full if they have not been done yet.</li></ul>
<h2>Trademark registration</h2><ul><li><b>Cancel within 30 minutes of paying</b>: send us your order ID on WhatsApp or by email within 30 minutes of your payment and we refund 50% of our service fee.</li><li><b>After 30 minutes</b>: our team has started the trademark search and your application, so our service fee is not refunded.</li><li>For trademark registration, these two rules replace the refund rules above, except the ones for a service we can't provide and for paying twice.</li><li>If we can't file your application for any reason on our side, you still get a full refund.</li><li>The government fee, once paid to IP India, is refunded only as per IP India's own rules.</li></ul>
<h2>HSRP number plates</h2><ul><li>Before we book on the official portal: full refund.</li><li>After we have booked and paid the official fee: that fee is refunded only if the official portal or the plate maker refunds it. Our part of the package is refunded as above.</li><li>If the official fee for your vehicle is more than the package covers, we tell you before booking, and you can cancel for a full refund.</li></ul>
<h2>Government and third-party fees</h2><p>Fees paid to a government portal or authority are refunded only as per that portal's or authority's own rules. We'll help you apply for it where a refund is possible.</p>
<h2>How refunds are paid</h2><p>Approved refunds go back to the same payment method you used (UPI, card, net banking or wallet) within 5 to 7 working days. Your bank may take a few extra days to show it.</p>
<h2>Service delivery</h2><ul><li>We start work within one working day of your payment, and update the status in My Orders and on WhatsApp or email.</li><li>Digital documents, such as a rent agreement PDF, are sent by WhatsApp and email and are available in your account.</li><li>With doorstep delivery, the printed document usually reaches you in 3 to 7 working days, depending on your city and stamp paper availability.</li><li>Government processing time after filing depends on the authority.</li></ul>
<h2>Questions</h2><p>{contact_line}</p>
</div></section>"""
    write('refund-policy.html', r + foot())

    c = head('Contact us | BharatScheme', 'Contact BharatScheme on WhatsApp, phone or email.', 'contact.html')
    wa_href = f"https://wa.me/{CONTACT_WA}?text=Hi%20BharatScheme%2C%20I%20need%20help."
    addr_card = f'<div class="ccard"><b>Registered office</b><span style="font-size:15px;font-weight:600;line-height:1.45">{e(CONTACT_ADDRESS)}</span><small><a href="https://www.google.com/maps/search/?api=1&amp;query={__import__("urllib.parse").parse.quote(CONTACT_ADDRESS)}" target="_blank" rel="noopener">Open in Google Maps →</a></small></div>' if CONTACT_ADDRESS else ''
    c += f"""<div class="ph"><div class="wrap"><span class="kick">Help</span><h1>Contact us</h1><p>Talk to a real person, in Hindi or English.</p></div></div>
<section class="wrap sec"><div class="cgrid">
 <div class="ccards">
  <a class="ccard wa" href="{wa_href}" target="_blank" rel="noopener"><b>WhatsApp</b><span>{CONTACT_PHONE}</span><small>Fastest reply. Send your order ID if you have one.</small></a>
  <a class="ccard" href="tel:{CONTACT_TEL}"><b>Call us</b><span>{CONTACT_PHONE}</span><small>{CONTACT_HOURS}</small></a>
  <a class="ccard" href="mailto:{CONTACT_EMAIL}"><b>Email</b><span>{CONTACT_EMAIL}</span><small>We reply within one working day.</small></a>
  {addr_card}
  <div class="ccard"><b>Company</b><span style="font-size:15px;line-height:1.4">{e(LEGAL_ENTITY)}</span><small>CIN {LEGAL_CIN}<br>GSTIN {LEGAL_GSTIN}<br>{LEGAL_DPIIT}<br>BharatScheme is a brand of this company</small></div>
  <div class="ccard"><b>Grievance officer</b><span>{GRIEVANCE_NAME}</span><small>{CONTACT_EMAIL} · replies within 7 working days</small></div>
 </div>
 {svc_picker('Book a service')}
</div>
<p class="note" style="margin-top:24px">BharatScheme is a private assistance service, not a government website. We will never ask for your OTP, password or UPI PIN.</p>
</section>"""
    write('contact.html', c + foot())

def ads_guide():
    h = head('Google Ads guide (internal) | BharatScheme', 'Internal: which service pages can run Google Ads.', 'ads-guide.html', noindex=True)
    rows = ''.join(f'<tr><td><a href="{href(s)}">{e(s["name"])}</a></td><td>{e(GCAT.get(s["slug"],""))}</td><td><span class="tag {ADS[s["ads"]][1]}">{ADS[s["ads"]][0]}</span></td></tr>' for s in sorted(S,key=lambda x:['ok','excl','check','cert'].index(x['ads'])))
    counts = {k: sum(1 for s in S if s['ads']==k) for k in ADS}
    h += f'''<div class="ph"><div class="wrap"><span class="kick">Internal · not linked on the site</span><h1>Google Ads guide</h1><p>Our reading of Google's "Government documents and services" policy for each landing page. Policies change: confirm in the Google Ads certification form before running ads.</p></div></div>
<section class="wrap sec">
 <div class="cards" style="margin-bottom:28px">{''.join(f'<div class="card"><span class="tag {ADS[k][1]}" style="align-self:flex-start">{ADS[k][0]}</span><h3 style="font-size:30px">{counts[k]} pages</h3><p>{ADS[k][2]}</p></div>' for k in ['ok','excl','check','cert'])}</div>
 <div class="scroll"><table><thead><tr><th>Service page</th><th>Google policy category</th><th>Ads status</th></tr></thead><tbody>{rows}</tbody></table></div>
 <p class="note" style="margin-top:16px">Every page already has: a "not a government website" notice at the top, the official portal link, separate official and service fees, and no government logos. Before running any ad: complete advertiser verification, fill in your real fee, contact details, privacy policy and refund policy.</p>
</section>'''
    write('ads-guide.html', h + foot())

def sitemap():
    urls = ['', 'services.html', 'schemes.html', 'tools.html', 'about.html', 'blog.html', 'hsrp.html', 'privacy.html', 'terms.html', 'refund-policy.html', 'contact.html'] + [f"service-{s['slug']}.html" for s in S if not s.get('link')] + [f"blog-{a['slug']}.html" for a in A]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(f'<url><loc>{DOMAIN}{u}</loc></url>' for u in urls) + '\n</urlset>\n')
    write('robots.txt', f'User-agent: *\nAllow: /\nDisallow: /ads-guide.html\nSitemap: {DOMAIN}sitemap.xml\n')


APP = [
 ('passport-fresh','Passport','#e5ecfd','#2f5bd8','<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>'),
 ('pan-card-new','PAN card','#fff4c2','#a07c00','<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h6M7 14h4"/><circle cx="17" cy="12" r="1.6"/>'),
 ('aadhaar-address-update','Aadhaar update','#ffe8de','#d9480f','<path d="M12 4a7 7 0 00-7 7v2M12 8a3 3 0 00-3 3v3a8 8 0 001 4M12 11v3a11 11 0 002 6M15 11a3 3 0 00-.4-1.5M19 11a7 7 0 00-2-5"/>'),
 ('voter-id-new','Voter ID','#e6f7ef','#1f9d55','<path d="M4 20h16M6 20V9h12v11"/><path d="M9 13l2 2 4-4"/><path d="M8 9V5h8v4"/>'),
 ('learner-licence','Driving licence','#f1ebff','#6741d9','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v6M5 15l5-2M19 15l-5-2"/>'),
 ('duplicate-rc','RC services','#e3f6f8','#0c8599','<path d="M4 15l2-6h12l2 6v3H4z"/><circle cx="8" cy="16" r="1.2"/><circle cx="16" cy="16" r="1.2"/>'),
 ('hsrp-number-plate','HSRP plate','#e5ecfd','#022b50','<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M5 7v10"/><path d="M9 12h9"/>'),
 ('gst-registration','GST','#e6f7ef','#1f9d55','<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 15l6-6"/><circle cx="9.5" cy="9.5" r="1"/><circle cx="14.5" cy="14.5" r="1"/>'),
 ('udyam-registration','Udyam MSME','#fff4c2','#a07c00','<path d="M3 20V10l5 3V10l5 3V6h4l1 14z"/><path d="M3 20h18"/>'),
 ('fssai-registration','FSSAI licence','#ffe8de','#d9480f','<path d="M6 11h12a6 6 0 01-12 0z"/><path d="M4 20h16M9 7c0-1 1-1 1-2M13 7c0-1 1-1 1-2"/>'),
 ('affidavit','Affidavit','#f1ebff','#6741d9','<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h3"/><path d="M14 3v4h4"/>'),
 ('rent-agreement','Rent agreement','#e3f6f8','#0c8599','<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><circle cx="12" cy="14" r="2"/><path d="M12 16v2"/>'),
 ('birth-certificate','Birth certificate','#ffe8de','#d9480f','<circle cx="12" cy="9" r="5"/><path d="M9 13l-2 8 5-3 5 3-2-8"/>'),
 ('pm-kisan','PM-KISAN','#e6f7ef','#1f9d55','<path d="M12 21V8M12 8c-3 0-5-2-5-5 3 0 5 2 5 5zM12 12c3 0 5-2 5-5-3 0-5 2-5 5zM12 16c-3 0-5-2-5-5 3 0 5 2 5 5z"/>'),
 ('ayushman-card','Ayushman card','#ffe3e3','#c92a2a','<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/><path d="M12 9v5M9.5 11.5h5"/>'),
 ('cyber-crime-complaint','Cyber fraud help','#e5ecfd','#2f5bd8','<path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z"/><path d="M12 8v5M12 16v.5"/>'),
]
def appicon(p, fg, s=28): return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>'

LIFE = [
 ('Starting a business','#fff8d6','<path d="M3 9h18v11H3zM8 9V5h8v4" fill="none" stroke="#a07c00" stroke-width="2"/>',['gst-registration','udyam-registration','fssai-registration','llp-registration','digital-signature']),
 ('Bought or sold a vehicle','#e3f6f8','<path d="M4 15l2-6h12l2 6v3H4z" fill="none" stroke="#0c8599" stroke-width="2"/>',['duplicate-rc','vehicle-noc','hsrp-number-plate','echallan-payment']),
 ('Travelling abroad','#e5ecfd','<path d="M2 16l20-8-7 13-3-6z" fill="none" stroke="#2f5bd8" stroke-width="2" stroke-linejoin="round"/>',['passport-fresh','passport-renewal','police-clearance-certificate','international-driving-permit']),
 ('Moved to a new home','#e6f7ef','<path d="M3 11l9-7 9 7M5 10v10h14V10" fill="none" stroke="#1f9d55" stroke-width="2"/>',['rent-agreement','aadhaar-address-update','voter-id-correction','driving-licence-renewal']),
]

GEN_FAQS = [
 ("Is BharatScheme a government website?","No. We are a private assistance service and are not affiliated with any government body. Every service we help with is also available directly on the official government portal."),
 ("Why should I pay for help if I can apply myself?","You don't have to. Many people choose us to avoid mistakes, find the right portal and documents, and get follow-up on WhatsApp. Our fee is shown before you pay."),
 ("Do you ask for OTPs or passwords?","Never. You enter OTPs and passwords on the official portal yourself."),
 ("Which languages do you support?","Hindi and English, on call and WhatsApp."),
 ("How do I contact you?","Tap the WhatsApp button on any page, or fill the form on a service page and we'll call you back within one working day."),
]

def data_js():
    idx=[]
    pops={x[0] for x in APP}
    for x in S: idx.append(dict(t=x['name'],d=x['summary'],u=href(x),y='Service',p=x['slug'] in pops,k=' '.join([x['name'],x['hi'],x['cat'],x['summary'],x['slug'].replace('-',' ')]).lower()))
    for a in A: idx.append(dict(t=a['title'],d=a['desc'],u=f"blog-{a['slug']}.html",y='Guide',p=False,k=(a['title']+' '+a['desc']+' '+a['cat']).lower()))
    for t,u,d in [('Free tools','tools.html','Age calculator, GST calculator and document checklist'),('Government schemes','schemes.html','PM-KISAN, Ayushman Bharat, Atal Pension and more'),('About and contact','about.html','Who we are, FAQs and how to reach us')]:
        idx.append(dict(t=t,d=d,u=u,y='Page',p=False,k=(t+' '+d).lower()))
    write('data.js','window.SITE_IDX='+json.dumps(idx,ensure_ascii=False)+';\n')

def home():
    h = head('BharatScheme: expert help with government services', 'Private helpdesk for passport, PAN, Aadhaar, driving licence, GST, Udyam, affidavits, rent agreements and schemes. Expert guidance in Hindi and English.', 'index.html', '<meta name="claude:search" content="A complete multi-page website for a private Indian citizen-services helpdesk, in the style of Indian legal and compliance service platforms. Visitors search services, browse an app-style icon grid, explore services by life event, read guides, use calculators and open service landing pages with lead forms. Navy header with a mega menu, yellow accents, light cards and a large footer listing every service.">', active='index')
    words='|'.join(['passport renewal','PAN card','GST registration','driving licence','rent agreement','Aadhaar address update','FSSAI licence'])
    h += f"""<div class="hd1"><div class="wrap"><span><b>Private assistance service, not a government website.</b></span><span>Every service is also available directly on its official government portal.</span></div></div>
<section class="hx home-hero"><div class="wrap">
 <div>
  <span class="hin">पासपोर्ट से GST तक, हर सरकारी काम एक जगह</span>
  <h1>Every government service, <em>sorted.</em></h1>
  <p class="lede">The right documents, expert help on the official portal, and WhatsApp updates till it's done. In Hindi or English.</p>
  <form class="hsearch" id="hform" role="search"><div class="bx">{SEARCH_SVG}<input id="hq" type="search" placeholder="Search a service" aria-label="Search a service" autocomplete="off" data-words="{e(words)}"><button class="go" type="submit" aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" stroke="#022b50" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg></button></div><div class="sres" id="hres"></div></form>
  <div class="pop2">Popular: <a href="service-passport-fresh.html">Passport</a><a href="service-pan-card-new.html">PAN</a><a href="service-gst-registration.html">GST</a><a href="service-learner-licence.html">Licence</a><a href="service-rent-agreement.html">Rent agreement</a></div>
 </div>
 <div class="stage" aria-hidden="true"><div class="orb"></div>
  <div class="pass"><svg width="56" height="56" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="#e9c46a" stroke-width="3"/><path d="M6 32h52M32 6c-12 16-12 36 0 52M32 6c12 16 12 36 0 52M12 18h40M12 46h40" stroke="#e9c46a" stroke-width="2" fill="none"/></svg>PASSPORT</div>
  <div class="idc"><div class="top"></div><div class="bd"><div class="pf"></div><div class="ln" style="flex:1"><i style="width:80%;background:#022b50;opacity:.85"></i><i style="width:60%"></i><i style="width:90%"></i><i style="width:70%;background:#2f5bd8;opacity:.45"></i></div></div></div>
  <div class="fchip a"><i style="background:#e3f6eb;color:#1f9d55">✓</i>Documents verified</div>
  <div class="fchip b"><i style="background:#fff4c2;color:#022b50">✉</i>Update sent on WhatsApp</div>
 </div>
</div></section>

<section class="wrap grid-pull"><div class="appgrid">
 <div class="t"><h2>Popular services</h2><a href="services.html">All {len(S)} services →</a></div>
 <div class="apps">{''.join(f'<a href="{href(BY[sl])}"><i style="background:{bg}">{appicon(p,fg)}</i>{e(n)}</a>' for sl,n,bg,fg,p in APP)}</div>
</div>
<div class="trust4">
 <div><i>✓</i><span><b>Correct the first time</b>Documents checked before you apply</span></div>
 <div><i>✓</i><span><b>Fee shown upfront</b>Official fees go only to the government</span></div>
 <div><i>✓</i><span><b>No OTP or password asked</b>You stay in control on the portal</span></div>
 <div><i>✓</i><span><b>Hindi and English</b>Call and WhatsApp support</span></div>
</div></section>

<section class="wrap sec">
 <div class="ctr" style="margin-bottom:30px"><span class="kick">Start from your situation</span><h2 class="bar">What's happening in your life?</h2><p class="sub">Pick what fits, and see everything you may need to sort out.</p></div>
 <div class="life">{''.join(f'<div style="background:{bg}"><span class="em"><svg width="28" height="28" viewBox="0 0 24 24">{ic}</svg></span><h3>{e(t)}</h3>' + ''.join(f'<a href="{href(BY[x])}">{e(BY[x]["name"])}<span>→</span></a>' for x in li) + '</div>' for t,bg,ic,li in LIFE)}</div>
</section>

<section class="sec" style="background:var(--sky)"><div class="wrap">
 <div class="ctr" style="margin-bottom:30px"><span class="kick" style="background:#fff">How it works</span><h2 class="bar">Three simple steps</h2><p class="sub">You stay in control. Every application goes through the official portal, with your own login.</p></div>
 <div class="how3"><div><h3>Tell us what you need</h3><p>Pick a service and share basic details, or just message us on WhatsApp.</p></div><div><h3>Get your checklist</h3><p>An expert tells you exactly which documents you need and checks them.</p></div><div><h3>Apply and track</h3><p>We guide you on the official portal and remind you of every next step.</p></div></div>
</div></section>

<section class="wrap sec">
 <div class="ctr" style="margin-bottom:30px"><span class="kick">Browse</span><h2 class="bar">Services by category</h2></div>
 <div class="cats">{''.join(f'<a href="services.html#{c.lower()}"><i>{icon(c)}</i><span><b>{c}</b><span>{sum(1 for x in S if x["cat"]==c)} services</span></span></a>' for c in CATS)}</div>
</section>

<section class="wrap" style="padding-bottom:clamp(48px,6vw,84px)">
 <div style="display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap;margin-bottom:24px"><div><span class="kick">Guides</span><h2 style="margin:0">Latest guides</h2></div><a class="btn gh" href="blog.html">All guides →</a></div>
 <div class="cards">{''.join(f'<a class="card" href="blog-{a["slug"]}.html"><span class="meta">{e(a["cat"])} · {a["date"]}</span><h3>{e(a["title"])}</h3><p>{e(a["desc"])}</p><span class="go">Read guide →</span></a>' for a in sorted(A,key=lambda x:x["date"],reverse=True)[:3])}</div>
</section>

<section class="sec" style="background:var(--sky)"><div class="wrap two" style="align-items:start">
 <div><span class="kick" style="background:#fff">FAQs</span><h2>Questions people ask us</h2><p class="sub" style="font-size:16px;margin-bottom:18px">Still unsure? Message us on WhatsApp. It's free to ask.</p><a class="btn wa" href="#" data-wa="Hi BharatScheme, I have a question.">Ask on WhatsApp</a></div>
 <div>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in GEN_FAQS)}</div>
</div></section>
<section class="cta"><div class="wrap"><div><h2>Stuck with paperwork? <em>Talk to an expert.</em></h2><p>Free first call. No OTP, no password, no confusion.</p></div><a class="btn y" href="services.html">Find your service →</a></div></section>
"""
    ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in GEN_FAQS]}
    h=h.replace('</head>',f'<script type="application/ld+json">{json.dumps(ld)}</script>\n</head>',1)
    write('index.html', h + foot())

SCHEMES=[
 ('PM-KISAN','Landholding farmer families','₹6,000 a year','Paid in three instalments directly to the bank account. Needs e-KYC and land records linked to Aadhaar.','https://pmkisan.gov.in/','pm-kisan'),
 ('Ayushman Bharat PM-JAY','Eligible families, and citizens 70+','Up to ₹5 lakh health cover','Per family per year, cashless at empanelled hospitals across India.','https://beneficiary.nha.gov.in/','ayushman-card'),
 ('Atal Pension Yojana','Citizens aged 18 to 40','Pension from age 60','Monthly pension from ₹1,000 to ₹5,000, depending on your contribution.','https://www.npscra.nsdl.co.in/','atal-pension-yojana'),
 ('e-Shram','Unorganised workers aged 16 to 59','Universal Account Number','A national ID for unorganised workers that links you to welfare schemes.','https://eshram.gov.in/','e-shram-card'),
 ('Sukanya Samriddhi Yojana','Parents of a girl under 10','Savings for your daughter','Open at a post office or bank. Interest rates are set by the government every quarter.','https://www.indiapost.gov.in/',None),
 ('PM Mudra Yojana','Small and micro businesses','Collateral-free business loans','Shishu, Kishore, Tarun and Tarun Plus loan categories through banks and NBFCs.','https://www.mudra.org.in/',None),
]
def schemes():
    h=head('Government schemes explained | BharatScheme','Plain-language summaries of PM-KISAN, Ayushman Bharat, Atal Pension Yojana, e-Shram and more, with links to official portals.','schemes.html')
    h+=f"""<div class="ph"><div class="wrap"><span class="kick">Schemes</span><h1>Government schemes</h1><p>Simple summaries of major central schemes. Benefits and rules can change, so always confirm eligibility on the official portal linked on each card.</p></div></div>
<section class="wrap sec"><div class="sch">{''.join(f'<div><span class="who">{e(w)}</span><h3 style="font-size:20px;margin:0">{e(n)}</h3><div class="ben">{e(b)}</div><p>{e(d)}</p><div class="row"><a class="btn gh" href="{u}">Official portal ↗</a>{f"<a class=\"btn y\" href=\"service-{sl}.html\">Get help</a>" if sl else ""}</div></div>' for n,w,b,d,u,sl in SCHEMES)}</div></section>
<section class="cta"><div class="wrap"><div><h2>Not sure what you qualify for? <em>Ask us.</em></h2><p>Tell us about your family and we'll point you to the right schemes.</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, which government schemes can I apply for?">Ask on WhatsApp</a></div></section>
"""
    write('schemes.html',h+foot())

def tools():
    opts=''.join(f'<option value="{x["slug"]}">{e(x["name"])}</option>' for x in S if x['docs'])
    docs={x['slug']:[x['name'],x['docs']] for x in S if x['docs']}
    h=head('Free tools: age, GST and document checklist | BharatScheme','Free calculators for exam age eligibility and GST, plus document checklists for common government services.','tools.html')
    h+=f"""<div class="ph"><div class="wrap"><span class="kick">Tools</span><h1>Free tools</h1><p>Quick calculators and checklists people use before filling government forms.</p></div></div>
<section class="wrap sec"><div class="tools3">
 <div class="tool"><h3 style="font-size:20px">Age on a cut-off date</h3><p class="note">For exam and job eligibility.</p>
  <div class="row2"><div class="fld"><label for="dob">Date of birth</label><input type="date" id="dob" value="2001-08-15"></div><div class="fld"><label for="cut">Cut-off date</label><input type="date" id="cut"></div></div><div class="out" id="ageOut"></div></div>
 <div class="tool"><h3 style="font-size:20px">GST calculator</h3><p class="note">Add GST to a price, or remove it from an inclusive price.</p>
  <div class="row2"><div class="fld"><label for="amt">Amount (₹)</label><input type="number" id="amt" value="10000" min="0" inputmode="decimal"></div><div class="fld"><label for="rate">GST rate %</label><select id="rate"><option>0</option><option>3</option><option>5</option><option selected>18</option><option>40</option></select></div></div>
  <div class="fld"><label for="mode">Price is</label><select id="mode"><option value="ex">Before GST (add GST)</option><option value="in">Including GST (remove GST)</option></select></div><div class="out" id="gstOut"></div></div>
 <div class="tool"><h3 style="font-size:20px">Document checklist</h3><p class="note">Usual documents for each service. Your case may need more.</p>
  <div class="fld"><label for="docSvc">Service</label><select id="docSvc">{opts}</select></div><div class="out" id="docOut"></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="btn gh" id="copyDocs" type="button">Copy checklist</button><a class="btn y" id="docGo" href="#">Get help</a></div></div>
</div></section>
<script>
{{const D={json.dumps(docs,ensure_ascii=False)};
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}}[c]));
const t=new Date();$('#cut').value=`${{t.getFullYear()}}-${{String(t.getMonth()+1).padStart(2,'0')}}-${{String(t.getDate()).padStart(2,'0')}}`;
const pd=s=>{{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}};
const age=()=>{{const a=$('#dob').value,b=$('#cut').value;if(!a||!b){{$('#ageOut').textContent='Enter both dates.';return}}const d1=pd(a),d2=pd(b);if(d2<d1){{$('#ageOut').textContent='Cut-off date is before date of birth.';return}}let y=d2.getFullYear()-d1.getFullYear(),m=d2.getMonth()-d1.getMonth(),d=d2.getDate()-d1.getDate();if(d<0){{m--;d+=new Date(d2.getFullYear(),d2.getMonth(),0).getDate()}}if(m<0){{y--;m+=12}}$('#ageOut').innerHTML=`<div class="big2">${{y}} years</div>${{m}} months, ${{d}} days on ${{d2.toLocaleDateString('en-IN',{{day:'numeric',month:'short',year:'numeric'}})}}`}};
['dob','cut'].forEach(i=>$('#'+i).addEventListener('input',age));age();
const inr=n=>'₹'+n.toLocaleString('en-IN',{{maximumFractionDigits:2}});
const gst=()=>{{const a=parseFloat($('#amt').value)||0,r=parseFloat($('#rate').value),inc=$('#mode').value==='in';const base=inc?a/(1+r/100):a,tax=base*r/100;$('#gstOut').innerHTML=`<div class="big2">${{inr(base+tax)}}</div>Base ${{inr(base)}} + GST ${{inr(tax)}}<br><span class="note" style="color:#9fb3cc">CGST ${{inr(tax/2)}} + SGST ${{inr(tax/2)}} within a state, or IGST ${{inr(tax)}} between states</span>`}};
['amt','rate','mode'].forEach(i=>$('#'+i).addEventListener('input',gst));gst();
const docs=()=>{{const k=$('#docSvc').value,[n,l]=D[k];$('#docOut').innerHTML=`<b style="color:#fff">${{esc(n)}}</b><ul>${{l.map(x=>`<li>${{esc(x)}}</li>`).join('')}}</ul>`;$('#docGo').href=`service-${{k}}.html`}};
$('#docSvc').addEventListener('change',docs);docs();
$('#copyDocs').addEventListener('click',async e=>{{const[n,l]=D[$('#docSvc').value];try{{await navigator.clipboard.writeText(n+' – documents\\n'+l.map(x=>'• '+x).join('\\n'));e.target.textContent='Copied'}}catch(_){{e.target.textContent='Copy not allowed here'}}setTimeout(()=>e.target.textContent='Copy checklist',1800)}});}}
</script>
"""
    write('tools.html',h+foot())

def svc_picker(title='Start a service'):
    """A 'pick your service and book' card, used where the old call-back form was."""
    from collections import OrderedDict
    g = OrderedDict()
    for x in S:
        url = '/' + x['link'].replace('.html', '') if x.get('link') else ('/rent-agreement-create' if x['slug'] == 'rent-agreement' else f"/apply?s={x['slug']}")
        g.setdefault(x['cat'], []).append(f'<option value="{url}">{e(x["name"])}</option>')
    opts = ''.join(f'<optgroup label="{e(c)}">' + ''.join(v) + '</optgroup>' for c, v in g.items())
    return f'''<div class="fcard bkcard" id="lead">
  <h2>{title}</h2><p class="s2">Pick what you need and book it online in about 2 minutes. We take it from there.</p>
  <div class="fld"><label for="bkpick">What do you need help with?</label><select id="bkpick"><option value="">Select a service</option>{opts}</select></div>
  <a class="btn y big bkbtn" id="bkgo" href="/services">See all services →</a>
  <a class="bkwa" href="#" data-wa="Hi BharatScheme, I have a question.">Questions first? Chat on WhatsApp</a>
  <p class="note" style="text-align:center;margin:10px 0 0">✓ No OTP or password asked · ✓ Pay securely online</p>
 </div>'''

def about():
    h=head('About and contact | BharatScheme','Who we are, how we work, and how to reach BharatScheme for help with government services.','about.html')
    h+=f"""<div class="ph"><div class="wrap"><span class="kick">About us</span><h1>Making government paperwork simple</h1><p>Applications get rejected for small reasons: a mismatched name, the wrong address proof, a missed appointment. We help citizens and small businesses get it right the first time.</p></div></div>
<section class="wrap sec"><div class="two" style="align-items:start">
 <div><h2>How we work</h2><ul class="list"><li>We tell you exactly which documents you need</li><li>We check them before you apply</li><li>We guide you on the official portal, step by step</li><li>We follow up on WhatsApp till your work is done</li></ul>
  <ul class="list x" style="margin-top:12px"><li>We are not a government body or authorised agency</li><li>We never ask for OTPs or passwords</li><li>We never hide official fees inside our service fee</li></ul>
  <div class="dpiit"><b>DPIIT Recognised Startup</b><p>BharatScheme is run by {e(LEGAL_ENTITY)}, recognised as a startup by DPIIT (Department for Promotion of Industry and Internal Trade), Government of India{(', certificate ' + LEGAL_DPIIT_NO) if LEGAL_DPIIT_NO else ''}. This recognition is about our company. BharatScheme is still a private service, not a government website.</p></div>
  <h2 style="margin-top:30px">FAQs</h2>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in GEN_FAQS)}</div>
 {svc_picker()}
</div></section>
"""
    write('about.html',h+foot())

def patch_hsrp():
    src=os.path.join(here,'..','assets','hsrp-source.html')
    t=open(src).read()
    import re
    m=re.search(r'<nav class="main" id="nav">.*?</nav>',t,re.S)
    t=t[:m.start()]+'<nav class="main" id="nav"><a href="index.html">Home</a><a href="services.html" class="on">Services</a><a href="schemes.html">Schemes</a><a href="tools.html">Tools</a><a href="blog.html">Guides</a><a href="about.html">About</a></nav>'+t[m.end():]
    for k,v in {'#home':'index.html','#about':'about.html','#schemes':'schemes.html','#tools':'tools.html','#services':'services.html','#blogs':'blog.html'}.items():
        t=t.replace(f'href="{k}"',f'href="{v}"')
    t=t.replace('<a href="#hsrp" class="on">','<a href="#hsrp">')
    # pass the WhatsApp number and API URL from site.js to the HSRP page
    js=open(os.path.join(here,'..','assets','site.js')).read()
    wa=(re.search(r"whatsapp:\s*'([^']*)'",js) or [None,''])[1]; api=(re.search(r"api:\s*'([^']*)'",js) or [None,''])[1]
    t=t.replace('</head>',f'<script>window.BS_CFG={json.dumps({"whatsapp":wa,"api":api})};</script>\n{GTAG}\n</head>',1)
    write('hsrp.html',t)

here = os.path.dirname(__file__)
shutil.copy(os.path.join(here, 'site.css'), OUT); shutil.copy(os.path.join(here, 'site.js'), OUT)
for s in S:
    if not s.get('link'): service_page(s)
catalog(); blog_index()
for a in A: article(a)
legal_pages(); ads_guide(); data_js(); home(); schemes(); tools(); about(); patch_hsrp(); sitemap()
print('pages:', len([f for f in os.listdir(OUT) if f.endswith('.html')]))
