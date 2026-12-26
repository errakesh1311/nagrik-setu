# Runs inside gen.py's namespace: extends data, adds Hindi, overrides layout functions.
from services_hi import H as HI_S, CAT_HI
from services_more import S2

# ---------- data ----------
if 'Money' not in CATS: CATS.insert(CATS.index('Legal'), 'Money')
for s in S:
    s['H'] = HI_S[s['slug']]
    s['gcat'] = GCAT.get(s['slug'], '')
for s in S2:
    if s['slug'] not in BY: S.append(s)
BY.clear(); BY.update({s['slug']: s for s in S})
S.sort(key=lambda x: CATS.index(x['cat']))
ICON['Money'] = '<circle cx="12" cy="12" r="9" fill="none" stroke="#022b50" stroke-width="2"/><path d="M9 8h6M9 11h6M11 8c3 0 3 6 0 6l4 3" stroke="#022b50" stroke-width="2" fill="none" stroke-linecap="round"/>'

T = {
 'en': dict(home='Home',services='Services',schemes='Schemes',tools='Tools',guides='Guides',about='About',wa='WhatsApp us',search='Search services and guides',
   ann='Talk to an expert on WhatsApp, in Hindi or English',priv='Private assistance service, not a government website.',
   allp='Every service is also available directly on its official government portal.',switch='हिंदी',
   viewall='View all {n} services →',company='Company',contact='Contact',tagline='Your one-stop helpdesk for government applications and citizen services.',
   disc='<b style="color:#fff">Disclaimer:</b> BharatScheme is a private organisation offering assistance with documentation and access to government services. We are not affiliated with any government body. All official services are available directly on the respective government portals, usually free or for the official fee only. Our charges are for assistance only.',
   placeholder='Placeholder contact details: replace with your own.',
   free='Apply free yourself on', feesep='Our fee is separate from any official fee.', withhelp='with expert help', madeeasy='made easy',
   ticks=['Document checklist','Guidance on the official portal','WhatsApp updates','Hindi and English support'], ticksL=['Document checklist','Drafted by experts','WhatsApp updates','Hindi and English support'],
   fee='Our service fee', setfee='₹ — set fee', plusoff='+ official fee, if any, paid on the official portal', plusstamp='+ stamp duty and notary charges, shown before you pay',
   gethelp='Get help with', share='Share your details and our expert will contact you.', name='Your name', mobile='Mobile (WhatsApp)', state='State', mob10='10-digit mobile',
   agree='I understand this is a private service and I can also apply directly on the official portal.', agreeL='I understand this is a private service.',
   callback='Request a call back →', noot='✓ No OTP or password asked · ✓ Callback in 1 working day',
   who='Who needs it', docs='Documents to keep ready', diy='Do it yourself', process='Process', howofficial='How to apply on the official portal', how='How it works',
   diysub='You can apply yourself, for free or the official fee. Here are the steps.', official='Official portal', open='Open portal ↗',
   prefer='Prefer expert help?', youget='What you get',
   we=['We check your documents before you apply','We guide you field by field on the official portal','We help with appointments and follow-up','Updates on WhatsApp till it is done'],
   weL=['Correct format for your purpose','Stamp paper of the right value for your state','Notary or attestation arranged','Updates on WhatsApp'],
   wenot=['We are not a government body or authorised agency',"We don't collect official fees on the government's behalf",'We never ask for your OTP or passwords'],
   wenotL=["We are not a law firm and don't give legal advice",'We never ask for your OTP or passwords'],
   gethelp2='Book now', clear='Clear pricing', costs='What it costs, and who you pay', offfee='Official fee', asportal='As shown on the official portal',
   offsub='Some services are free. Any official fee is paid directly on the official portal.', stamp='Stamp duty and notary', asstate='As per your state', stampsub='Depends on your state and the document. Told to you before you pay.',
   ourfee='BharatScheme service fee', setyour='₹ — set your fee', oursub="For our assistance only. You're told the amount before you pay anything.",
   faq='Frequently asked questions', relg='Related guides', rels='Related services', readg='Read guide →', views='View service →',
   needhelp='Need help with {x}?', talk='Book it online.', free1='Book online in about 2 minutes. No OTP, no password, no confusion.', gh='Get help', docsn='{n} documents', stepsn='{n} simple steps', lang2='Hindi and English help',
   allsvc='All services', allsub='Pick a service to see who needs it, the documents, how to apply yourself, and how we can help. {n} services and growing.', searchsvc='Search services', searchph='e.g. PAN, licence, GST, affidavit', all='All',
   cant="Can't find your service?", ask='Ask us.', more='We help with many more government processes.',
   gfaq=[("Is this a government website?","No. BharatScheme is a private assistance service and is not affiliated with any government body."),("Can I do this myself without paying you?","Yes. {diy}"),("Will you ask for my OTP or password?","No. You enter OTPs and passwords on the official portal yourself. We never ask you to share them.")],
   diyL='You can buy stamp paper and get the document notarised yourself.', diyP='You can apply directly on {p} and pay only the official fee, if any.'),
 'hi': dict(home='होम',services='सेवाएं',schemes='योजनाएं',tools='टूल्स',guides='गाइड',about='हमारे बारे में',wa='WhatsApp करें',search='सेवाएं और गाइड खोजें',
   ann='एक्सपर्ट से WhatsApp पर बात करें, हिंदी या अंग्रेज़ी में',priv='यह एक प्राइवेट सहायता सेवा है, सरकारी वेबसाइट नहीं।',
   allp='हर सेवा उसके आधिकारिक सरकारी पोर्टल पर भी सीधे उपलब्ध है।',switch='English',
   viewall='सभी {n} सेवाएं देखें →',company='कंपनी',contact='संपर्क',tagline='सरकारी आवेदन और नागरिक सेवाओं के लिए आपका वन-स्टॉप हेल्पडेस्क।',
   disc='<b style="color:#fff">अस्वीकरण:</b> भारत स्कीम एक प्राइवेट संस्था है जो दस्तावेज़ों और सरकारी सेवाओं में सहायता देती है। हम किसी सरकारी संस्था से जुड़े नहीं हैं। सभी आधिकारिक सेवाएं संबंधित सरकारी पोर्टल पर सीधे उपलब्ध हैं, आम तौर पर मुफ्त या सिर्फ आधिकारिक शुल्क पर। हमारी फीस सिर्फ सहायता के लिए है।',
   placeholder='ये संपर्क विवरण नमूना हैं: अपने असली विवरण डालें।',
   free='खुद मुफ्त में आवेदन करें:', feesep='हमारी फीस किसी भी आधिकारिक शुल्क से अलग है।', withhelp='एक्सपर्ट की मदद से', madeeasy='आसान तरीके से',
   ticks=['दस्तावेज़ों की चेकलिस्ट','आधिकारिक पोर्टल पर मार्गदर्शन','WhatsApp पर अपडेट','हिंदी और अंग्रेज़ी में मदद'], ticksL=['दस्तावेज़ों की चेकलिस्ट','एक्सपर्ट द्वारा ड्राफ्ट','WhatsApp पर अपडेट','हिंदी और अंग्रेज़ी में मदद'],
   fee='हमारी सर्विस फीस', setfee='₹ — फीस लिखें', plusoff='+ आधिकारिक शुल्क, अगर हो, आधिकारिक पोर्टल पर', plusstamp='+ स्टांप ड्यूटी और नोटरी शुल्क, भुगतान से पहले बताया जाता है',
   gethelp='मदद पाएं:', share='अपनी जानकारी दें, हमारे एक्सपर्ट आपसे संपर्क करेंगे।', name='आपका नाम', mobile='मोबाइल (WhatsApp)', state='राज्य', mob10='10 अंकों का मोबाइल',
   agree='मैं समझता/समझती हूं कि यह प्राइवेट सेवा है और मैं सीधे आधिकारिक पोर्टल पर भी आवेदन कर सकता/सकती हूं।', agreeL='मैं समझता/समझती हूं कि यह प्राइवेट सेवा है।',
   callback='कॉल बैक का अनुरोध करें →', noot='✓ OTP या पासवर्ड नहीं मांगते · ✓ 1 कार्यदिवस में कॉल',
   who='किसे चाहिए', docs='ज़रूरी दस्तावेज़', diy='खुद करें', process='प्रक्रिया', howofficial='आधिकारिक पोर्टल पर आवेदन कैसे करें', how='यह कैसे होता है',
   diysub='आप खुद मुफ्त या आधिकारिक शुल्क पर आवेदन कर सकते हैं। ये रहे कदम।', official='आधिकारिक पोर्टल', open='पोर्टल खोलें ↗',
   prefer='एक्सपर्ट की मदद चाहिए?', youget='आपको क्या मिलेगा',
   we=['आवेदन से पहले आपके दस्तावेज़ जांचते हैं','आधिकारिक पोर्टल पर हर कदम पर मार्गदर्शन','अपॉइंटमेंट और फॉलो-अप में मदद','काम पूरा होने तक WhatsApp पर अपडेट'],
   weL=['आपके काम के लिए सही फॉर्मेट','आपके राज्य के सही मूल्य का स्टांप पेपर','नोटरी या सत्यापन का इंतज़ाम','WhatsApp पर अपडेट'],
   wenot=['हम कोई सरकारी संस्था या अधिकृत एजेंसी नहीं हैं','हम सरकार की ओर से आधिकारिक शुल्क नहीं लेते','हम कभी आपका OTP या पासवर्ड नहीं मांगते'],
   wenotL=['हम लॉ फर्म नहीं हैं और कानूनी सलाह नहीं देते','हम कभी आपका OTP या पासवर्ड नहीं मांगते'],
   gethelp2='अभी बुक करें', clear='साफ कीमत', costs='कितना लगेगा और किसे देना है', offfee='आधिकारिक शुल्क', asportal='जितना आधिकारिक पोर्टल पर दिखे',
   offsub='कुछ सेवाएं मुफ्त हैं। कोई भी आधिकारिक शुल्क सीधे आधिकारिक पोर्टल पर भरा जाता है।', stamp='स्टांप ड्यूटी और नोटरी', asstate='आपके राज्य के अनुसार', stampsub='राज्य और दस्तावेज़ पर निर्भर। भुगतान से पहले बताया जाता है।',
   ourfee='भारत स्कीम सर्विस फीस', setyour='₹ — अपनी फीस लिखें', oursub='सिर्फ हमारी सहायता के लिए। कुछ भी भरने से पहले राशि बताई जाती है।',
   faq='अक्सर पूछे जाने वाले सवाल', relg='संबंधित गाइड', rels='संबंधित सेवाएं', readg='गाइड पढ़ें →', views='सेवा देखें →',
   needhelp='{x} में मदद चाहिए?', talk='ऑनलाइन बुक करें।', free1='लगभग 2 मिनट में ऑनलाइन बुक करें। न OTP, न पासवर्ड, न उलझन।', gh='मदद पाएं', docsn='{n} दस्तावेज़', stepsn='{n} आसान कदम', lang2='हिंदी और अंग्रेज़ी में मदद',
   allsvc='सभी सेवाएं', allsub='कोई सेवा चुनें और देखें किसे चाहिए, कौन से दस्तावेज़, खुद कैसे आवेदन करें, और हम कैसे मदद करते हैं। {n} सेवाएं, और बढ़ रही हैं।', searchsvc='सेवाएं खोजें', searchph='जैसे पैन, लाइसेंस, GST, एफिडेविट', all='सभी',
   cant='आपकी सेवा नहीं मिली?', ask='हमसे पूछें।', more='हम कई और सरकारी कामों में मदद करते हैं।',
   gfaq=[("क्या यह सरकारी वेबसाइट है?","नहीं। भारत स्कीम एक प्राइवेट सहायता सेवा है और किसी सरकारी संस्था से जुड़ी नहीं है।"),("क्या मैं बिना पैसे दिए खुद कर सकता हूं?","हां। {diy}"),("क्या आप मेरा OTP या पासवर्ड मांगेंगे?","नहीं। OTP और पासवर्ड आप आधिकारिक पोर्टल पर खुद डालते हैं। हम कभी इन्हें शेयर करने को नहीं कहते।")],
   diyL='आप खुद स्टांप पेपर खरीदकर दस्तावेज़ नोटरी करा सकते हैं।', diyP='आप सीधे {p} पर आवेदन कर सकते हैं और सिर्फ आधिकारिक शुल्क, अगर हो, भरेंगे।'),
}
def fn(base, L): return base if L == 'en' else 'hi-' + base
def hrefL(s, L):
    if s.get('link') and not (L == 'hi' and s.get('keep_pages')): return s['link'] + ('?lang=hi' if L == 'hi' else '')
    return fn(f"service-{s['slug']}.html", L)
def sname(s, L): return s['name'] if L == 'en' else s['hi']
def cname(c, L): return c if L == 'en' else CAT_HI[c]
def SX(s, L, k):  # localized field
    if L == 'en': return {'s': s['summary'], 'w': s['who'], 'd': s['docs'], 'st': s['steps'], 'f': s['faqs']}[k]
    return s['H'][k]
HI_PAGES = {'index.html', 'services.html'} | {f"service-{s['slug']}.html" for s in S if not s.get('link')}
NAVMAP = {'schemes': 'schemes.html', 'tools': 'tools.html', 'blog': 'blog.html', 'about': 'about.html'}

FAV = "data:image/svg+xml," + "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='10' fill='%23fcd209'/%3E%3Cpath d='M7 27c5-11 21-11 26 0' stroke='%23022b50' stroke-width='3.4' fill='none' stroke-linecap='round'/%3E%3Cpath d='M13 27v-5M20 27v-8M27 27v-5' stroke='%23022b50' stroke-width='2.8' stroke-linecap='round'/%3E%3C/svg%3E"

def mega(L='en'):
    cols = ''.join(f'<div><h4>{icon(c,18)}{cname(c,L)}</h4>' + ''.join(f'<a href="{hrefL(x,L)}">{e(sname(x,L))}</a>' for x in S if x["cat"]==c) + '</div>' for c in CATS)
    return f'<div class="mega" id="mega"><div class="wrap">{cols}<a class="all" href="{fn("services.html",L)}">{T[L]["viewall"].format(n=len(S))}</a></div></div>'

def head(title, desc, canon, extra='', noindex=False, active='', L='en'):
    t = T[L]
    if not active:
        active = 'services' if canon.startswith('service') else 'blog' if canon.startswith('blog') else canon.replace('.html','')
    on = lambda k: ' class="on"' if active==k else ''
    has_hi = canon in HI_PAGES
    alt = ''
    if has_hi and not noindex:
        alt = f'<link rel="alternate" hreflang="en" href="{DOMAIN}{canon}"><link rel="alternate" hreflang="hi" href="{DOMAIN}hi-{canon}">'
    self_url = fn(canon, L)
    other = (('hi-' + canon) if L == 'en' else canon) if has_hi else None
    toggle = f'<a class="lng" href="{other}" lang="{"hi" if L=="en" else "en"}">{t["switch"]}</a>' if other else ''
    navx = lambda k: NAVMAP[k]
    return f"""<!DOCTYPE html>
<html lang="{L}">
<head>
<meta charset="utf-8">
{GTAG}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{'<meta name="robots" content="noindex,nofollow">' if noindex else f'<link rel="canonical" href="{DOMAIN}{self_url}">'}
{alt}
<link rel="icon" href="{FAV}">
<meta name="theme-color" content="#022b50">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:type" content="website"><meta property="og:image" content="{DOMAIN}og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;600;700;800&family=Roboto:wght@400;500;700&family=Mukta:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="site.css">
{extra}
</head>
<body{' class="has-sticky"' if canon.startswith('service-') else ''}>
<div class="ann"><b>NEW</b>{t['ann']}</div>
<header><div class="wrap hd">
 <a class="logo" href="{fn('index.html',L)}" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
 <nav class="main" id="nav"><a href="{fn('index.html',L)}"{on('index')}>{t['home']}</a><div class="dd"><button type="button" aria-expanded="false" aria-controls="mega"{on('services')}>{t['services']} <svg width="12" height="12" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.6" fill="none"/></svg></button></div><a class="mob" href="{fn('services.html',L)}">{t['services']}</a><a href="{navx('schemes')}"{on('schemes')}>{t['schemes']}</a><a href="{navx('tools')}"{on('tools')}>{t['tools']}</a><a href="{navx('blog')}"{on('blog')}>{t['guides']}</a><a href="{navx('about')}"{on('about')}>{t['about']}</a><a class="mlogin" href="/dashboard">{'लॉग इन / मेरे ऑर्डर' if L=='hi' else 'Log in / My orders'}</a><a class="mlogin" href="/login?signup=1">{'मुफ्त अकाउंट बनाएं' if L=='hi' else 'Create free account'}</a></nav>
 {toggle}
 <button class="sbtn" type="button" data-search aria-label="{t['search']}">{SEARCH_SVG}</button>
 <a class="hlogin" href="/dashboard" aria-label="{'लॉग इन' if L=='hi' else 'Log in'}"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>{'लॉग इन' if L=='hi' else 'Log in'}</span></a>
 <a class="hsign" href="/login?signup=1">{'मुफ्त अकाउंट बनाएं' if L=='hi' else 'Create free account'}</a>
 <a class="btn y" href="#" data-wa="">{t['wa']}</a>
 <button id="menuBtn" aria-label="Menu" aria-expanded="false"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
</div>{mega(L)}</header>
<div class="sov" id="sov" role="dialog" aria-modal="true" aria-label="{t['search']}"><div class="sbox"><div class="in">{SEARCH_SVG}<input id="sq" type="search" placeholder="{t['search']}" aria-label="{t['search']}" autocomplete="off"><button class="x" type="button" aria-label="Close">×</button></div><div class="sres" id="sres"></div></div></div>
<a class="fwa" href="#" data-wa="" aria-label="WhatsApp">{WA_SVG}</a>
"""

def foot(L='en'):
    t = T[L]
    cols = ''.join(f'<div><h4>{cname(c,L)}</h4>' + ''.join(f'<a href="{hrefL(x,L)}">{e(sname(x,L))}</a>' for x in S if x["cat"]==c) + '</div>' for c in CATS)
    return f"""<footer><div class="wrap">
 <div class="fcols">{cols}</div>
 <div class="fg">
  <div><a class="logo" href="{fn('index.html',L)}">{LOGO}<span>Bharat<i>Scheme</i></span></a><p style="margin-top:14px;max-width:34ch;font-size:15px">{t['tagline']}</p></div>
  <div><h4>{t['company']}</h4><ul class="fl"><li><a href="{fn('index.html',L)}">{t['home']}</a></li><li><a href="{fn('services.html',L)}">{t['services']}</a></li><li><a href="schemes.html">{t['schemes']}</a></li><li><a href="tools.html">{t['tools']}</a></li><li><a href="blog.html">{t['guides']}</a></li><li><a href="about.html">{t['about']}</a></li><li><a href="contact.html">Contact us</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="terms.html">Terms of service</a></li><li><a href="refund-policy.html">Refund policy</a></li><li><a href="sitemap.html">Sitemap</a></li></ul></div>
  <div><h4>{t['contact']}</h4><p style="font-size:15px"><a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a><br><a href="tel:{CONTACT_TEL}">{CONTACT_PHONE}</a> (call / WhatsApp)<br>{CONTACT_HOURS}{('<br>' + e(CONTACT_ADDRESS)) if CONTACT_ADDRESS else ''}</p><p style="margin-top:8px"><a href="contact.html">All contact options →</a></p></div>
 </div>
 <div class="disc"><p>{t['disc']}</p><p style="margin:0">© <span id="yr"></span> BharatScheme, a brand of {e(LEGAL_ENTITY)}. All rights reserved.<br>{LEGAL_IDS} · {LEGAL_DPIIT}</p></div>
</div></footer>
<script src="data.js"></script>
<script src="site.js"></script>
</body>
</html>
"""

def service_page(s, L='en'):
    t = T[L]; legal = s['cat'] == 'Legal' and s['slug'] in ('affidavit','rent-agreement','e-stamp-paper')
    nm = sname(s, L); P = s['portal']
    g = [(q, a.format(diy=(t['diyL'] if legal else t['diyP'].format(p=P[0])))) for q, a in t['gfaq']]
    faqs = list(SX(s,L,'f')) + g
    ld = {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
    rel = [x for x in S if x['cat']==s['cat'] and x['slug']!=s['slug']][:3]
    arts = [a for a in A if a['svc']==s['slug']] if L=='en' else []
    title = (f"{s['name']}: apply online with expert help | BharatScheme" if L=='en' else f"{s['hi']} – एक्सपर्ट की मदद से ऑनलाइन आवेदन | भारत स्कीम")
    desc = SX(s,L,'s') + (' Private assistance service, not a government website.' if L=='en' else ' प्राइवेट सहायता सेवा, सरकारी वेबसाइट नहीं।')
    h = head(title, desc, f"service-{s['slug']}.html", f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>', L=L)
    portal_line = '' if legal else f'<span>{t["free"]} <a href="{e(P[1])}">{e(P[0])} ↗</a></span>'
    ticks = t['ticksL'] if legal else t['ticks']
    chips = [t['docsn'].format(n=len(SX(s,L,'d'))), t['stepsn'].format(n=len(SX(s,L,'st'))), t['lang2']]
    LEADFORM = f''' <form class="fcard" id="lead" data-svc="{e(s['name'])}" novalidate>
  <h2>{t['gethelp']} {e(nm)}</h2><p class="s2">{t['share']}</p>
  {apply_block(s, L)}
  <div class="fld"><label for="lname">{t['name']}</label><input id="lname" autocomplete="name"></div>
  <div class="row2"><div class="fld"><label for="lphone">{t['mobile']}</label><input id="lphone" inputmode="tel" autocomplete="tel" placeholder="{t['mob10']}"></div><div class="fld"><label for="lstate">{t['state']}</label><select id="lstate" data-states></select></div></div>
  <label class="chk"><input type="checkbox" id="lagree"><span>{t['agreeL'] if legal else t['agree']}</span></label>
  <button class="btn y big" type="submit" style="margin-top:8px">{t['callback']}</button>
  <div id="lout" aria-live="polite" style="margin-top:10px"></div>
  <p class="note" style="text-align:center;margin:10px 0 0">{t['noot']}</p>
 </form>'''
    # every service is booked online now: no callback form
    cta_href = '/rent-agreement-create' if s['slug'] == 'rent-agreement' else f"/apply?s={s['slug']}"
    cta_txt = booking_info(s, L)['btn']
    sticky_txt = ('शुरू करें' if L=='hi' else 'Start now') if s['slug'] == 'rent-agreement' else ('बुक करें' if L=='hi' else 'Book now')
    sub_name = s['name'] if L=='hi' else s['hi']
    h += f'''<div class="hd1"><div class="wrap"><span><b>{t['priv']}</b></span>{portal_line}<span>{t['feesep']}</span></div></div>
<section class="hx svc-hero"><span class="wm" aria-hidden="true">{icon(s['cat'],320)}</span><div class="wrap">
 <div>
  <div class="crumb"><a href="{fn('index.html',L)}">{t['home']}</a> › <a href="{fn('services.html',L)}">{t['services']}</a> › {cname(s['cat'],L)}</div>
  <div class="hrow"><span class="hic">{icon(s['cat'],30)}</span><span class="hin" lang="{'en' if L=='hi' else 'hi'}">{e(sub_name)}</span></div>
  <h1>{e(nm)} <em>{t['madeeasy'] if legal else t['withhelp']}</em></h1>
  <p class="lede">{e(SX(s,L,'s'))}</p>
  <ul class="ticks">{''.join(f'<li>{x}</li>' for x in ticks)}</ul>
  <div class="chips">{''.join(f'<span>{x}</span>' for x in chips)}</div>
  <div class="pricechip"><div><small>{t['fee']}</small><b>{(('मुफ्त' if L=='hi' else 'Free') if svc_fee(s['slug'], s['cat'])==0 else '₹'+format(svc_fee(s['slug'], s['cat']),','))}</b></div><span>{GOV_COLLECT[s['slug']][L]['chip'] if s['slug'] in GOV_COLLECT else NO_GOV_FEE[s['slug']][L]['chip'] if s['slug'] in NO_GOV_FEE else (t['plusstamp'] if legal else t['plusoff'])}</span></div>
 </div>
{booking_card(s, L)}
</div></section>
{svc_extra(s, L)}
<section class="wrap sec"><div class="two">
 <div class="box sky"><h2 style="font-size:26px">{t['who']}</h2><p class="sub" style="font-size:16px">{e(SX(s,L,'w'))}</p></div>
 <div class="box"><h2 style="font-size:26px">{t['docs']}</h2><ul class="list">{''.join(f'<li>{e(d)}</li>' for d in SX(s,L,'d'))}</ul></div>
</div></section>

<section class="sec" style="background:var(--sky);padding-block:clamp(44px,5vw,72px)"><div class="wrap two" style="align-items:start">
 <div><span class="kick" style="background:#fff">{t['process'] if legal else t['diy']}</span><h2>{t['how'] if legal else t['howofficial']}</h2>
  {'' if legal else f'<p class="sub" style="font-size:16px;margin-bottom:16px">{t["diysub"]}</p>'}
  <ol class="steps">{''.join(f'<li>{e(x)}</li>' for x in SX(s,L,'st'))}</ol>
  {'' if legal else f'<div class="portal"><span><span class="note">{t["official"]}</span><br><b>{e(P[0])}</b></span><a class="btn gh" href="{e(P[1])}">{t["open"]}</a></div>'}
 </div>
 <div class="box"><h2 style="font-size:26px">{t['youget'] if legal else t['prefer']}</h2>
  <ul class="list">{''.join(f'<li>{x}</li>' for x in (t['weL'] if legal else NO_GOV_FEE[s['slug']][L]['we'] if s['slug'] in NO_GOV_FEE else t['we']))}</ul>
  <ul class="list x" style="margin-top:10px">{''.join(f'<li>{x}</li>' for x in (t['wenotL'] if legal else ([x for x in t['wenot'] if x not in (t['wenot'][1],)] if s['slug'] in GOV_COLLECT else t['wenot'])))}</ul>
  <a class="btn y" href="{cta_href}" style="margin-top:16px">{t['gethelp2']}</a>
 </div>
</div></section>

<section class="wrap sec"><div class="ctr" style="margin-bottom:28px"><span class="kick">{t['clear']}</span><h2 class="bar">{t['costs']}</h2></div>
 <div class="fee">
  <div><h3>{t['stamp'] if legal else t['offfee']}</h3><b>{GOV_COLLECT[s['slug']][L]['off'] if s['slug'] in GOV_COLLECT else NO_GOV_FEE[s['slug']][L]['off'] if s['slug'] in NO_GOV_FEE else (t['asstate'] if legal else t['asportal'])}</b><p class="sub" style="font-size:15px">{GOV_COLLECT[s['slug']][L]['offsub'] if s['slug'] in GOV_COLLECT else NO_GOV_FEE[s['slug']][L]['offsub'] if s['slug'] in NO_GOV_FEE else (t['stampsub'] if legal else t['offsub'])}</p></div>
  <div><h3>{t['ourfee']}</h3><b>{(('मुफ्त' if L=='hi' else 'Free') if svc_fee(s['slug'], s['cat'])==0 else '₹'+format(svc_fee(s['slug'], s['cat']),','))}</b><p style="font-size:15px;margin:0">{t['oursub']}</p></div>
 </div>
</section>

<section class="wrap" style="padding-bottom:clamp(48px,6vw,84px)"><div class="two" style="align-items:start">
 <div><h2>{t['faq']}</h2>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in faqs)}</div>
 <div>{(f'<h2>{t["relg"]}</h2><div class="cards" style="grid-template-columns:minmax(0,1fr);margin-bottom:24px">' + ''.join(f'<a class="card" href="blog-{a["slug"]}.html"><span class="meta">{e(a["cat"])}</span><h3>{e(a["title"])}</h3><span class="go">{t["readg"]}</span></a>' for a in arts) + '</div>') if arts else ''}
  <h2>{t['rels']}</h2><div class="cards" style="grid-template-columns:minmax(0,1fr)">{''.join(f'<a class="card" href="{hrefL(r,L)}"><h3>{e(sname(r,L))}</h3><p>{e(SX(r,L,"s"))}</p><span class="go">{t["views"]}</span></a>' for r in rel)}</div></div>
</div></section>

<section class="cta"><div class="wrap"><div><h2>{t['needhelp'].format(x=e(nm))} <em>{t['talk']}</em></h2><p>{t['free1']}</p></div><a class="btn y" href="{cta_href}">{cta_txt}</a></div></section>
<div class="sticky"><a class="btn y" href="{cta_href}">{sticky_txt}</a><a class="btn wa" href="#" data-wa="Hi BharatScheme, I need help with {e(s['name'])}.">WhatsApp</a></div>
'''
    write(fn(f"service-{s['slug']}.html", L), h + foot(L))

def catalog(L='en'):
    t = T[L]
    h = head(('All services | BharatScheme' if L=='en' else 'सभी सेवाएं | भारत स्कीम'), ('Expert help with passport, PAN, Aadhaar, driving licence, GST, Udyam, FSSAI, affidavits, rent agreements and government schemes.' if L=='en' else 'पासपोर्ट, पैन, आधार, ड्राइविंग लाइसेंस, GST, उद्यम, FSSAI, एफिडेविट, रेंट एग्रीमेंट और सरकारी योजनाओं में एक्सपर्ट मदद।'), 'services.html', L=L)
    h += f'''<div class="ph"><div class="wrap"><span class="kick">{t['services']}</span><h1>{t['allsvc']}</h1><p>{t['allsub'].format(n=len(S))}</p></div></div>
<section class="wrap sec" style="padding-top:24px">
 <div style="max-width:520px"><label for="cq">{t['searchsvc']}</label><input id="cq" type="search" placeholder="{t['searchph']}"></div>
 <div class="filt" id="cfilt" role="group"><button type="button" data-c="All" aria-pressed="true">{t['all']}</button>{''.join(f'<button type="button" data-c="{c}" aria-pressed="false">{cname(c,L)}</button>' for c in CATS)}</div>
 <div class="cards" id="catalog">{''.join(f'<a class="card" href="{hrefL(s,L)}" data-cat="{s["cat"]}" data-k="{e((s["name"]+" "+s["hi"]+" "+SX(s,L,"s")+" "+s["cat"]+" "+CAT_HI[s["cat"]]).lower())}"><span class="ic">{icon(s["cat"])}</span><h3>{e(sname(s,L))}</h3><span class="hi">{e(s["hi"] if L=="en" else s["name"])}</span><p>{e(SX(s,L,"s"))}</p><span class="go">{t["views"]}</span></a>' for s in S)}</div>
</section>
<section class="cta"><div class="wrap"><div><h2>{t['cant']} <em>{t['ask']}</em></h2><p>{t['more']}</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, I need help with a service I couldn't find on your site.">{t['wa']}</a></div></section>
'''
    write(fn('services.html', L), h + foot(L))

HOME_HI = dict(
 hin='From passport to GST, every government service in one place', h1='हर सरकारी काम, <em>आसान।</em>', lede='सही दस्तावेज़, आधिकारिक पोर्टल पर एक्सपर्ट की मदद, और काम पूरा होने तक WhatsApp पर अपडेट। हिंदी या अंग्रेज़ी में।',
 pop='लोकप्रिय:', popular='लोकप्रिय सेवाएं', allsv='सभी {n} सेवाएं →', ph='कोई सेवा खोजें', words='पासपोर्ट रिन्यूअल|पैन कार्ड|GST रजिस्ट्रेशन|ड्राइविंग लाइसेंस|रेंट एग्रीमेंट|आधार पता अपडेट',
 trust=[('पहली बार में सही','आवेदन से पहले दस्तावेज़ों की जांच'),('फीस पहले से साफ','आधिकारिक शुल्क सिर्फ सरकार को'),('OTP या पासवर्ड नहीं मांगते','पोर्टल पर कंट्रोल आपका'),('हिंदी और अंग्रेज़ी','कॉल और WhatsApp पर मदद')],
 life_k='अपनी स्थिति से शुरू करें', life_h='आपकी ज़िंदगी में क्या चल रहा है?', life_s='जो आप पर लागू हो, चुनें और देखें क्या-क्या करना पड़ सकता है।',
 life=['बिज़नेस शुरू कर रहे हैं','गाड़ी खरीदी या बेची','विदेश जा रहे हैं','नए घर में शिफ्ट हुए'],
 how_k='यह कैसे होता है', how_h='तीन आसान कदम', how_s='कंट्रोल आपका रहता है। हर आवेदन आपके अपने लॉगिन से आधिकारिक पोर्टल पर होता है।',
 how=[('बताएं क्या चाहिए','सेवा चुनें और जानकारी दें, या सीधे WhatsApp करें।'),('चेकलिस्ट पाएं','एक्सपर्ट बताते हैं कौन से दस्तावेज़ चाहिए और उन्हें जांचते हैं।'),('आवेदन और ट्रैक','आधिकारिक पोर्टल पर मार्गदर्शन और हर अगले कदम की याद।')],
 cat_k='ब्राउज़ करें', cat_h='श्रेणी के अनुसार सेवाएं', nsvc='{n} सेवाएं',
 faq_k='सवाल-जवाब', faq_h='लोग हमसे क्या पूछते हैं', faq_s='अब भी कोई सवाल? WhatsApp करें, पूछना मुफ्त है।', askwa='WhatsApp पर पूछें',
 faqs=[("क्या भारत स्कीम सरकारी वेबसाइट है?","नहीं। हम एक प्राइवेट सहायता सेवा हैं और किसी सरकारी संस्था से जुड़े नहीं हैं। हर सेवा उसके आधिकारिक सरकारी पोर्टल पर भी सीधे उपलब्ध है।"),("जब खुद कर सकते हैं तो आपको पैसे क्यों दें?","ज़रूरी नहीं। कई लोग गलतियों से बचने, सही पोर्टल और दस्तावेज़ जानने, और WhatsApp पर फॉलो-अप के लिए हमें चुनते हैं। हमारी फीस पहले बताई जाती है।"),("क्या आप OTP या पासवर्ड मांगते हैं?","कभी नहीं। OTP और पासवर्ड आप आधिकारिक पोर्टल पर खुद डालते हैं।"),("कौन सी भाषाओं में मदद मिलती है?","हिंदी और अंग्रेज़ी में, कॉल और WhatsApp पर।"),("आपसे संपर्क कैसे करें?","किसी भी पेज पर WhatsApp बटन दबाएं, या सेवा पेज पर फॉर्म भरें, हम एक कार्यदिवस में कॉल करेंगे।")],
 cta_h='कागज़ी काम में अटके हैं? <em>एक्सपर्ट से बात करें।</em>', find='अपनी सेवा खोजें →', guides='ताज़ा गाइड (अंग्रेज़ी में)', allg='सभी गाइड →')

def home(L='en'):
    t = T[L]; hh = HOME_HI
    words = '|'.join(['passport renewal','PAN card','GST registration','driving licence','rent agreement','Aadhaar address update','FSSAI licence']) if L=='en' else hh['words']
    title = 'BharatScheme: expert help with government services' if L=='en' else 'भारत स्कीम: सरकारी सेवाओं में एक्सपर्ट मदद'
    desc = 'Private helpdesk for passport, PAN, Aadhaar, driving licence, GST, Udyam, affidavits, rent agreements and schemes. Expert guidance in Hindi and English.' if L=='en' else 'पासपोर्ट, पैन, आधार, ड्राइविंग लाइसेंस, GST, उद्यम, एफिडेविट, रेंट एग्रीमेंट और योजनाओं के लिए प्राइवेट हेल्पडेस्क। हिंदी और अंग्रेज़ी में एक्सपर्ट मार्गदर्शन।'
    meta = '<meta name="claude:search" content="A complete bilingual (English and Hindi) website for a private Indian citizen-services helpdesk, in the style of Indian legal and compliance service platforms. Visitors search services, browse an app-style icon grid, explore services by life event, read guides, use calculators and open service landing pages with lead forms. Navy header with a mega menu and language switch, yellow accents, light cards and a large footer listing every service.">'
    h = head(title, desc, 'index.html', meta, active='index', L=L)
    trust = [('Correct the first time','Documents checked before you apply'),('Fee shown upfront','Official fees go only to the government'),('No OTP or password asked','You stay in control on the portal'),('Hindi and English','Call and WhatsApp support')] if L=='en' else hh['trust']
    lifeT = [x[0] for x in LIFE] if L=='en' else hh['life']
    howT = [('Tell us what you need','Pick a service and share basic details, or just message us on WhatsApp.'),('Get your checklist','An expert tells you exactly which documents you need and checks them.'),('Apply and track','We guide you on the official portal and remind you of every next step.')] if L=='en' else hh['how']
    faqs = GEN_FAQS if L=='en' else hh['faqs']
    X = (lambda en, hi: en if L=='en' else hi)
    appname = {'en':{}, 'hi':{'Passport':'पासपोर्ट','PAN card':'पैन कार्ड','Aadhaar update':'आधार अपडेट','Voter ID':'वोटर आईडी','Driving licence':'ड्राइविंग लाइसेंस','RC services':'आरसी सेवाएं','HSRP plate':'एचएसआरपी प्लेट','GST':'GST','Udyam MSME':'उद्यम MSME','FSSAI licence':'FSSAI लाइसेंस','Affidavit':'एफिडेविट','Rent agreement':'रेंट एग्रीमेंट','Birth certificate':'जन्म प्रमाण पत्र','PM-KISAN':'पीएम किसान','Ayushman card':'आयुष्मान कार्ड','Cyber fraud help':'साइबर फ्रॉड मदद'}}[L]
    h += f"""<div class="hd1"><div class="wrap"><span><b>{t['priv']}</b></span><span>{t['allp']}</span></div></div>
<section class="hx home-hero"><div class="wrap">
 <div>
  <span class="hin">{X('पासपोर्ट से GST तक, हर सरकारी काम एक जगह', hh['hin'])}</span>
  <h1>{X('Every government service, <em>sorted.</em>', hh['h1'])}</h1>
  <p class="lede">{X("The right documents, expert help on the official portal, and WhatsApp updates till it's done. In Hindi or English.", hh['lede'])}</p>
  <form class="hsearch" id="hform" role="search"><div class="bx">{SEARCH_SVG}<input id="hq" type="search" placeholder="{X('Search a service', hh['ph'])}" aria-label="{X('Search a service', hh['ph'])}" autocomplete="off" data-words="{e(words)}" data-pre="{X('Search: ','खोजें: ')}"><button class="go" type="submit" aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" stroke="#022b50" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg></button></div><div class="sres" id="hres"></div></form>
  <div class="pop2">{X('Popular:', hh['pop'])} {''.join(f'<a href="{hrefL(BY[sl],L)}">{X(a,b)}</a>' for sl,a,b in [('passport-fresh','Passport','पासपोर्ट'),('pan-card-new','PAN','पैन'),('gst-registration','GST','GST'),('learner-licence','Licence','लाइसेंस'),('rent-agreement','Rent agreement','रेंट एग्रीमेंट')])}</div>
 </div>
 <div class="stage" aria-hidden="true"><div class="orb"></div>
  <div class="pass"><svg width="56" height="56" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="#e9c46a" stroke-width="3"/><path d="M6 32h52M32 6c-12 16-12 36 0 52M32 6c12 16 12 36 0 52M12 18h40M12 46h40" stroke="#e9c46a" stroke-width="2" fill="none"/></svg>PASSPORT</div>
  <div class="idc"><div class="top"></div><div class="bd"><div class="pf"></div><div class="ln" style="flex:1"><i style="width:80%;background:#022b50;opacity:.85"></i><i style="width:60%"></i><i style="width:90%"></i><i style="width:70%;background:#2f5bd8;opacity:.45"></i></div></div></div>
  <div class="fchip a"><i style="background:#e3f6eb;color:#1f9d55">✓</i>{X('Documents verified','दस्तावेज़ सत्यापित')}</div>
  <div class="fchip b"><i style="background:#fff4c2;color:#022b50">✉</i>{X('Update sent on WhatsApp','WhatsApp पर अपडेट भेजा')}</div>
 </div>
</div></section>

<section class="wrap grid-pull"><div class="appgrid">
 <div class="t"><h2>{X('Popular services', hh['popular'])}</h2><a href="{fn('services.html',L)}">{X('All {n} services →', hh['allsv']).format(n=len(S))}</a></div>
 <div class="apps">{''.join(f'<a href="{hrefL(BY[sl],L)}"><i style="background:{bg}">{appicon(p,fg)}</i>{e(appname.get(n,n))}</a>' for sl,n,bg,fg,p in APP)}</div>
</div>
<div class="trust4">{''.join(f'<div><i>✓</i><span><b>{a}</b>{b}</span></div>' for a,b in trust)}</div>
<p class="dpiitline"><span>DPIIT</span>{X('Run by '+e(LEGAL_ENTITY)+', a DPIIT Recognised Startup. Private service, not a government website.', e(LEGAL_ENTITY)+' द्वारा संचालित, DPIIT मान्यता प्राप्त स्टार्टअप। निजी सेवा, सरकारी वेबसाइट नहीं।')}</p></section>

<section class="wrap sec">
 <div class="ctr" style="margin-bottom:30px"><span class="kick">{X('Start from your situation', hh['life_k'])}</span><h2 class="bar">{X("What's happening in your life?", hh['life_h'])}</h2><p class="sub">{X('Pick what fits, and see everything you may need to sort out.', hh['life_s'])}</p></div>
 <div class="life">{''.join(f'<div style="background:{bg}"><span class="em"><svg width="28" height="28" viewBox="0 0 24 24">{ic}</svg></span><h3>{e(lifeT[i])}</h3>' + ''.join(f'<a href="{hrefL(BY[x],L)}">{e(sname(BY[x],L))}<span>→</span></a>' for x in li) + '</div>' for i,(tt,bg,ic,li) in enumerate(LIFE))}</div>
</section>

<section class="sec" style="background:var(--sky)"><div class="wrap">
 <div class="ctr" style="margin-bottom:30px"><span class="kick" style="background:#fff">{X('How it works', hh['how_k'])}</span><h2 class="bar">{X('Three simple steps', hh['how_h'])}</h2><p class="sub">{X('You stay in control. Every application goes through the official portal, with your own login.', hh['how_s'])}</p></div>
 <div class="how3">{''.join(f'<div><h3>{a}</h3><p>{b}</p></div>' for a,b in howT)}</div>
</div></section>

<section class="wrap sec">
 <div class="ctr" style="margin-bottom:30px"><span class="kick">{X('Browse', hh['cat_k'])}</span><h2 class="bar">{X('Services by category', hh['cat_h'])}</h2></div>
 <div class="cats">{''.join(f'<a href="{fn("services.html",L)}#{c.lower()}"><i>{icon(c)}</i><span><b>{cname(c,L)}</b><span>{X("{n} services", hh["nsvc"]).format(n=sum(1 for x in S if x["cat"]==c))}</span></span></a>' for c in CATS)}</div>
</section>

<section class="wrap" style="padding-bottom:clamp(48px,6vw,84px)">
 <div style="display:flex;justify-content:space-between;align-items:end;gap:16px;flex-wrap:wrap;margin-bottom:24px"><div><span class="kick">{t['guides']}</span><h2 style="margin:0">{X('Latest guides', hh['guides'])}</h2></div><a class="btn gh" href="blog.html">{X('All guides →', hh['allg'])}</a></div>
 <div class="cards">{''.join(f'<a class="card" href="blog-{a["slug"]}.html" lang="en"><span class="meta">{e(a["cat"])} · {a["date"]}</span><h3>{e(a["title"])}</h3><p>{e(a["desc"])}</p><span class="go">Read guide →</span></a>' for a in sorted(A,key=lambda x:x["date"],reverse=True)[:3])}</div>
</section>

<section class="sec" style="background:var(--sky)"><div class="wrap two" style="align-items:start">
 <div><span class="kick" style="background:#fff">{X('FAQs', hh['faq_k'])}</span><h2>{X('Questions people ask us', hh['faq_h'])}</h2><p class="sub" style="font-size:16px;margin-bottom:18px">{X("Still unsure? Message us on WhatsApp. It's free to ask.", hh['faq_s'])}</p><a class="btn wa" href="#" data-wa="Hi BharatScheme, I have a question.">{X('Ask on WhatsApp', hh['askwa'])}</a></div>
 <div>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in faqs)}</div>
</div></section>
<section class="cta"><div class="wrap"><div><h2>{X('Stuck with paperwork? <em>Talk to an expert.</em>', hh['cta_h'])}</h2><p>{t['free1']}</p></div><a class="btn y" href="{fn('services.html',L)}">{X('Find your service →', hh['find'])}</a></div></section>
"""
    ld = {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
    h = h.replace('</head>', f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n</head>', 1)
    write(fn('index.html', L), h + foot(L))

def data_js():
    pops = {x[0] for x in APP}
    out = {}
    for L in ('en','hi'):
        idx = []
        for x in S:
            idx.append(dict(t=sname(x,L), d=SX(x,L,'s'), u=hrefL(x,L), y=('Service' if L=='en' else 'सेवा'), p=x['slug'] in pops,
                            k=' '.join([x['name'], x['hi'], x['cat'], CAT_HI[x['cat']], x['summary'], x['H']['s'], x['slug'].replace('-',' ')]).lower()))
        for a in A: idx.append(dict(t=a['title'], d=a['desc'], u=f"blog-{a['slug']}.html", y=('Guide' if L=='en' else 'गाइड'), p=False, k=(a['title']+' '+a['desc']+' '+a['cat']).lower()))
        for t_, u, d in [('Free tools','tools.html','Age calculator, GST calculator and document checklist'),('Government schemes','schemes.html','PM-KISAN, Ayushman Bharat, Atal Pension and more'),('About and contact','about.html','Who we are, FAQs and how to reach us')]:
            idx.append(dict(t=t_, d=d, u=u, y=('Page' if L=='en' else 'पेज'), p=False, k=(t_+' '+d).lower()))
        out[L] = idx
    write('data.js', 'window.SITE_IDX_ALL=' + json.dumps(out, ensure_ascii=False) + ';window.SITE_IDX=window.SITE_IDX_ALL[document.documentElement.lang==="hi"?"hi":"en"];\n')

def ads_guide():
    h = head('Google Ads guide (internal) | BharatScheme', 'Internal: which service pages can run Google Ads.', 'ads-guide.html', noindex=True)
    order = ['ok','excl','check','cert']
    rows = ''.join(f'<tr><td><a href="{href(s)}">{e(s["name"])}</a></td><td>{e(s.get("gcat",""))}</td><td><span class="tag {ADS[s["ads"]][1]}">{ADS[s["ads"]][0]}</span></td></tr>' for s in sorted(S,key=lambda x:order.index(x['ads'])))
    counts = {k: sum(1 for s in S if s['ads']==k) for k in ADS}
    h += f'''<div class="ph"><div class="wrap"><span class="kick">Internal · not linked on the site</span><h1>Google Ads guide</h1><p>Our reading of Google's "Government documents and services" policy for each landing page. Policies change: confirm in the Google Ads certification form before running ads.</p></div></div>
<section class="wrap sec">
 <div class="cards" style="margin-bottom:28px">{''.join(f'<div class="card"><span class="tag {ADS[k][1]}" style="align-self:flex-start">{ADS[k][0]}</span><h3 style="font-size:30px">{counts[k]} pages</h3><p>{ADS[k][2]}</p></div>' for k in order)}</div>
 <div class="scroll"><table><thead><tr><th>Service page</th><th>Google policy category</th><th>Ads status</th></tr></thead><tbody>{rows}</tbody></table></div>
 <p class="note" style="margin-top:16px">Every page already has: a "not a government website" notice at the top, the official portal link, separate official and service fees, and no government logos. Hindi versions of each page are at hi-service-….html. Before running any ad: complete advertiser verification, and fill in your real fee, contact details, privacy policy and refund policy.</p>
</section>'''
    write('ads-guide.html', h + foot())

def sitemap():
    urls = ['', 'hi-index.html', 'services.html', 'hi-services.html', 'schemes.html', 'tools.html', 'about.html', 'blog.html', 'hsrp.html', 'privacy.html', 'terms.html', 'refund-policy.html', 'contact.html']
    for s in S:
        if not s.get('link'): urls += [f"service-{s['slug']}.html", f"hi-service-{s['slug']}.html"]
    urls += [f"blog-{a['slug']}.html" for a in A]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(f'<url><loc>{DOMAIN}{u}</loc></url>' for u in urls) + '\n</urlset>\n')
    write('robots.txt', f'User-agent: *\nAllow: /\nDisallow: /ads-guide.html\nSitemap: {DOMAIN}sitemap.xml\n')

def og_image():
    from PIL import Image, ImageDraw, ImageFont
    W, Hh = 1200, 630
    im = Image.new('RGB', (W, Hh), '#022b50'); d = ImageDraw.Draw(im)
    for r, a in [(520, 40), (380, 30)]:
        d.ellipse([W-260-r, -120-r//3, W-260+r, -120+r*5//3], outline=(15, 76, 138), width=2)
    d.rounded_rectangle([80, 80, 180, 180], 26, fill='#fcd209')
    d.arc([98, 112, 162, 176], 180, 360, fill='#022b50', width=8)
    for x, hgt in [(112, 14), (130, 22), (148, 14)]: d.line([x, 150, x, 150-hgt], fill='#022b50', width=7)
    def font(sz, bold=True):
        for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
            try: return ImageFont.truetype(p, sz)
            except Exception: pass
        return ImageFont.load_default()
    d.text((210, 98), 'Bharat', font=font(64), fill='white'); d.text((210 + d.textlength('Bharat', font=font(64)), 98), 'Scheme', font=font(64), fill='#fcd209')
    d.text((80, 260), 'Every government service,', font=font(60), fill='white')
    d.text((80, 340), 'sorted.', font=font(60), fill='#fcd209')
    d.text((80, 450), 'Passport · PAN · Aadhaar · Licence · GST · Affidavits', font=font(30, False), fill='#c9d6e6')
    d.text((80, 520), 'Private assistance service, not a government website.', font=font(24, False), fill='#9fb3cc')
    im.save(os.path.join(OUT, 'og.png'))

exec(compile(open(os.path.join(here,'gen4_body.py')).read(),'gen4_body.py','exec'))
# ---------- build ----------
shutil.copy(os.path.join(here, '..', 'assets', 'site.css'), OUT); shutil.copy(os.path.join(here, '..', 'assets', 'site.js'), OUT)
for s in S:
    if not s.get('link') or s.get('keep_pages'):
        service_page(s, 'en'); service_page(s, 'hi')
catalog('en'); catalog('hi'); blog_index()
for a in A: article(a)
legal_pages(); ads_guide(); data_js(); home('en'); home('hi'); schemes(); tools(); tool_pages(); rent_page(); about(); patch_hsrp(); sitemap(); og_image()
ad_pages(); _hsrp_apply_link(); hsrp_ad_page(); clean_urls(); bust_cache()
print('pages:', len([f for f in os.listdir(OUT) if f.endswith('.html')]), 'services:', len(S), 'articles:', len(A))
