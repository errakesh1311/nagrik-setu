# v5: magazine-style blog (Jaagruk-like layout): cover images, byline, highlights, TOC, FAQs, sidebar, related, blog home with featured/latest/category rows.
import re as _re, html as _html, datetime as _dt

CAT_COL = {'Identity':('#0b3d73','#2f5bd8'),'Transport':('#0b4f4a','#16a085'),'Business':('#3b1f6b','#7b4fd6'),
           'Money':('#0f5132','#1f9d55'),'Legal':('#5c1a1a','#b0413e'),'Certificates':('#6b3a07','#d9822b'),
           'Safety':('#5a0f2e','#d6336c'),'Schemes':('#0b3d73','#2f5bd8'),'Passport':('#0b3d73','#2f5bd8')}

def _wrap(t, n):
    words, lines, cur = t.split(), [], ''
    for w in words:
        if len(cur) + len(w) + 1 > n and cur:
            lines.append(cur); cur = w
        else:
            cur = (cur + ' ' + w).strip()
    if cur: lines.append(cur)
    return lines

def cover(a, uid=''):
    c1, c2 = CAT_COL.get(a['cat'], ('#022b50', '#2f5bd8'))
    short = a.get('short') or a['title'].split(':')[0]
    lines = _wrap(short, 22)[:3]
    gid = 'g' + _re.sub(r'[^a-z0-9]', '', a['slug'])[:20] + uid
    ic = ICON['Passport'] if 'passport' in a['svc'] else ICON.get(a['cat'], ICON['Schemes'])
    txt = ''.join(f'<text x="70" y="{250 + i*78}" font-family="Urbanist,Mukta,sans-serif" font-weight="800" font-size="66" fill="#fff">{_html.escape(l)}</text>' for i, l in enumerate(lines))
    return f'''<svg class="cov" viewBox="0 0 1200 630" role="img" aria-label="{_html.escape(a['title'])}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient></defs><rect width="1200" height="630" fill="url(#{gid})"/><circle cx="{1040 - (sum(map(ord,a["slug"]))%5)*60}" cy="{60 + (sum(map(ord,a["slug"]))%4)*40}" r="{220 + (sum(map(ord,a["slug"]))%3)*40}" fill="#fff" opacity=".07"/><circle cx="1120" cy="560" r="180" fill="#fff" opacity=".05"/><circle cx="{200 + (len(a["slug"])%6)*90}" cy="600" r="90" fill="#fcd209" opacity=".10"/><path d="M0 560 Q300 500 600 560 T1200 540 V630 H0z" fill="#000" opacity=".12"/><rect x="70" y="96" rx="22" width="{44 + len(a['cat'])*19}" height="46" fill="#fcd209"/><text x="92" y="128" font-family="Urbanist,sans-serif" font-weight="800" font-size="26" fill="#022b50">{_html.escape(a['cat'].upper())}</text>{txt}<g transform="translate(880 200)"><rect width="230" height="230" rx="54" fill="#fcd209"/><g transform="translate(35 35) scale(6.67)">{ic}</g></g><text x="70" y="560" font-family="Urbanist,sans-serif" font-weight="700" font-size="28" fill="#fff" opacity=".85">Bharat<tspan fill="#fcd209">Scheme</tspan> · Guide</text></svg>'''

def _fmt_date(d):
    try: return _dt.date.fromisoformat(d).strftime('%-d %b %Y')
    except Exception: return d

def _words(h): return len(_re.sub(r'<[^>]+>', ' ', h).split())

def _slugify(t): return _re.sub(r'[^a-z0-9]+', '-', _re.sub(r'<[^>]+>', '', t).lower()).strip('-')[:60]

def acard(a, big=False):
    rt = max(2, -(-(_words(a['body'])+sum(_words(q+' '+x) for q,x in a.get('faqs',[])))//180))
    return f'''<a class="acard{' big' if big else ''}" href="blog-{a['slug']}.html" data-cat="{e(a['cat'])}" data-k="{e((a['title']+' '+a['desc']+' '+a['cat']).lower())}"><div class="ath">{cover(a, 'b' if big else 'c')}</div><div class="abody"><span class="ameta"><b>{e(a['cat'])}</b> · {_fmt_date(a['date'])} · {rt} min read</span><h3>{e(a['title'])}</h3><p>{e(a['desc'])}</p><span class="go">Read guide →</span></div></a>'''

def article(a):
    s = BY[a['svc']]
    body = a['body'].strip()
    toc = []
    def _h2(m):
        t = m.group(1); i = _slugify(t); toc.append((i, t)); return f'<h2 id="{i}">{t}</h2>'
    body = _re.sub(r'<h2>(.*?)</h2>', _h2, body)
    box = f'<div class="svcbox"><div><b>Need help with {e(s["name"])}?</b><span>We check your documents and guide you on the official portal, in Hindi or English.</span></div><a class="btn y" href="{href(s)}">See how we help →</a></div>'
    parts = body.split('<h2 ', 3)
    if len(parts) >= 4: body = '<h2 '.join(parts[:3]) + box + '<h2 ' + parts[3]
    else: body += box
    faqs = a.get('faqs', [])
    rt = max(2, -(-(_words(a['body'])+sum(_words(q+' '+x) for q,x in a.get('faqs',[])))//180))
    ld = [{"@context":"https://schema.org","@type":"Article","headline":a['title'],"description":a['desc'],"datePublished":a['date'],"dateModified":a.get('updated',a['date']),"author":{"@type":"Organization","name":"BharatScheme"},"publisher":{"@type":"Organization","name":"BharatScheme"}}]
    if faqs: ld.append({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":_re.sub(r'<[^>]+>','',x)}} for q,x in faqs]})
    h = head(f"{a['title']} | BharatScheme", a['desc'], f"blog-{a['slug']}.html", ''.join(f'<script type="application/ld+json">{json.dumps(x)}</script>' for x in ld))
    rel = [x for x in A if x['slug'] != a['slug'] and (x['svc'] == a['svc'] or x['cat'] == a['cat'])]
    rel = sorted(rel, key=lambda x: (x['svc'] != a['svc'], x['date']), reverse=False)[:3]
    if len(rel) < 3: rel += [x for x in sorted(A, key=lambda x: x['date'], reverse=True) if x not in rel and x['slug'] != a['slug']][:3-len(rel)]
    pop = [BY[k] for k in ['passport-fresh','pan-card-new','aadhaar-address-update','driving-licence-renewal','gst-registration','udyam-registration'] if k in BY]
    hl = a.get('hl', [])
    url = f"{DOMAIN}blog-{a['slug']}.html"
    from urllib.parse import quote as _q
    h += f'''<div class="ahero"><div class="wrap"><nav class="crumb"><a href="index.html">Home</a> › <a href="blog.html">Guides</a> › <a href="blog.html#{e(a['cat'])}">{e(a['cat'])}</a></nav>
<span class="achip">{e(a['cat'])}</span><h1>{e(a['title'])}</h1><p class="adesc">{e(a['desc'])}</p>
<div class="byline"><span class="av">B</span><div><b>BharatScheme Editorial Team</b><span>Updated {_fmt_date(a.get('updated',a['date']))} · {rt} min read</span></div>
<div class="share"><a href="https://wa.me/?text={_q(a['title']+' '+url)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp"><svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg></a><button type="button" class="cpy" aria-label="Copy link"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg></button></div></div></div></div>
<section class="wrap alay"><article class="art">
<div class="acov">{cover(a,'h')}</div>
<div class="trust"><span>✓ Written in plain language</span><span>✓ Official portal links</span><span>✓ Checked against official sources</span></div>
{f'<div class="hl"><b>Key highlights</b><ul>{"".join(f"<li>{x}</li>" for x in hl)}</ul></div>' if hl else ''}
{f'<nav class="toc"><b>In this guide</b><ol>{"".join(f"<li><a href=#{i}>{t}</a></li>" for i,t in toc)}{"<li><a href=#faqs>FAQs</a></li>" if faqs else ""}</ol></nav>' if len(toc) >= 3 else ''}
{body}
{f'<h2 id="faqs">Frequently asked questions</h2><div class="afaq">{"".join(f"<details><summary>{e(q)}</summary><div>{x}</div></details>" for q,x in faqs)}</div>' if faqs else ''}
<div class="abox"><span class="av">B</span><div><b>About BharatScheme</b><p>We're a private helpdesk that explains government services in plain language and helps people apply correctly on official portals. We're not a government body. This guide is general information, not legal or tax advice. Rules and fees change, so always confirm on the official portal.</p></div></div>
</article>
<aside class="aside"><div class="scta"><b>Need help with {e(s['name'])}?</b><p>Talk to an expert. We'll tell you the exact documents and steps for your case.</p><a class="btn y" href="#" data-wa="Hi BharatScheme, I read your guide '{e(a['title'])}' and need help.">WhatsApp an expert</a><a class="btn gh" href="{href(s)}">View service →</a><small>No OTP, no passwords. Official fees shown separately.</small></div>
<div class="sbox"><b>Popular services</b>{''.join(f'<a href="{href(x)}">{e(x["name"])} <span>→</span></a>' for x in pop)}</div>
<div class="sbox"><b>Free tools</b><a href="schemes.html">Scheme finder <span>→</span></a><a href="tool-document-advisor.html">Document advisor <span>→</span></a><a href="tool-tax-regime.html">Tax regime calculator <span>→</span></a></div></aside>
</section>
<section class="wrap sec rel"><h2>Related guides</h2><div class="agrid">{''.join(acard(x) for x in rel)}</div></section>
<section class="cta"><div class="wrap"><div><h2>{e(s['name'])}: <em>get expert help.</em></h2><p>Free first call. No OTP, no password, no confusion.</p></div><a class="btn y" href="{href(s)}">Get started →</a></div></section>
<script>document.querySelector('.cpy')?.addEventListener('click',async e=>{{try{{await navigator.clipboard.writeText(location.href);e.currentTarget.classList.add('ok')}}catch(_){{}}}});</script>
'''
    write(f"blog-{a['slug']}.html", h + foot())

def blog_index():
    srt = sorted(A, key=lambda x: x['date'], reverse=True)
    cats = [c for c in ['Identity','Transport','Business','Money','Legal','Certificates','Safety'] if any(x['cat']==c for x in A)]
    h = head('Guides and updates | BharatScheme', 'Plain-language guides to PAN, Aadhaar, passport, driving licence, HSRP, GST and more: documents, fees, steps and common mistakes.', 'blog.html')
    feat, latest = srt[0], srt[1:4]
    secs = ''.join(f'<section class="wrap csec" data-sec="{e(c)}"><div class="chead"><h2>{e(c)}</h2><button type="button" class="lnk" data-go="{e(c)}">See all {sum(1 for x in A if x["cat"]==c)} →</button></div><div class="agrid">{"".join(acard(x) for x in [y for y in srt if y["cat"]==c][:3])}</div></section>' for c in cats)
    h += f'''<div class="bhero"><div class="wrap"><span class="kick" style="background:rgba(255,255,255,.12);color:#fcd209">Guides & updates</span><h1>Government services, <em>explained simply</em></h1><p>{len(A)} step-by-step guides on documents, fees and common mistakes. Updated as rules change.</p>
<div class="bsearch"><svg width="20" height="20" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><input id="bq" type="search" placeholder="Search guides, e.g. passport fees, Aadhaar update"></div>
<div class="bchips"><button type="button" class="bch on" data-c="">All</button>{''.join(f'<button type="button" class="bch" data-c="{e(c)}">{e(c)}</button>' for c in cats)}</div></div></div>
<div id="bdef"><section class="wrap sec" style="padding-bottom:10px"><div class="feat">{acard(feat, True)}<div class="lat"><h2>Latest updates</h2>{''.join(f'<a class="mini" href="blog-{x["slug"]}.html"><div class="mth">{cover(x,"m")}</div><div><span class="ameta"><b>{e(x["cat"])}</b> · {_fmt_date(x["date"])}</span><b>{e(x["title"])}</b></div></a>' for x in latest)}</div></div></section>
{secs}</div>
<section class="wrap sec" id="ball" hidden><div class="chead"><h2 id="btitle">All guides</h2><span id="bcount" class="note"></span></div><div class="agrid">{''.join(acard(x) for x in srt)}</div><p class="sempty" id="bempty" hidden>No guides match your search.</p></section>
<section class="cta"><div class="wrap"><div><h2>Can't find your answer? <em>Ask us.</em></h2><p>Tell us what you need on WhatsApp and we'll guide you.</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, I have a question.">Ask on WhatsApp</a></div></section>
<script>{{const $=s=>document.querySelector(s),C=[...document.querySelectorAll('#ball .acard')],B=[...document.querySelectorAll('.bch')];let cat='';
const run=()=>{{const q=$('#bq').value.trim().toLowerCase();const on=!!(q||cat);$('#bdef').hidden=on;$('#ball').hidden=!on;let n=0;
C.forEach(el=>{{const ok=(!cat||el.dataset.cat===cat)&&(!q||q.split(/\\s+/).every(w=>el.dataset.k.includes(w)));el.hidden=!ok;if(ok)n++;}});
$('#btitle').textContent=cat?cat+' guides':'Search results';$('#bcount').textContent=n+' guide'+(n===1?'':'s');$('#bempty').hidden=n>0;
B.forEach(b=>b.classList.toggle('on',b.dataset.c===cat));}};
const set=c=>{{cat=c;history.replaceState(null,'',c?'#'+encodeURIComponent(c):location.pathname);run();}};
B.forEach(b=>b.addEventListener('click',()=>set(b.dataset.c)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{{set(b.dataset.go);scrollTo({{top:0,behavior:'smooth'}})}}));
$('#bq').addEventListener('input',run);const h=decodeURIComponent(location.hash.slice(1));if(h&&B.some(b=>b.dataset.c===h))set(h);}}</script>
'''
    write('blog.html', h + foot())

exec(compile(open(os.path.join(here,'gen6_rent.py')).read(),'gen6_rent.py','exec'))
exec(compile(open(os.path.join(here,'gen11_services.py')).read(),'gen11_services.py','exec'))
exec(compile(open(os.path.join(here,'gen10_app.py')).read(),'gen10_app.py','exec'))
exec(compile(open(os.path.join(here,'gen9_account.py')).read(),'gen9_account.py','exec'))
exec(compile(open(os.path.join(here,'gen12_itr.py')).read(),'gen12_itr.py','exec'))
exec(compile(open(os.path.join(here,'gen8_sitemap.py')).read(),'gen8_sitemap.py','exec'))
exec(compile(open(os.path.join(here,'gen7_urls.py')).read(),'gen7_urls.py','exec'))
