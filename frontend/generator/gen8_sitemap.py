# v8: human-friendly sitemap page (sitemap.html), also listed in sitemap.xml.
from urllib.parse import quote as _q

def sitemap_page():
    n_sv, n_sc, n_tl, n_gd = len(S), len(SCH), len(TOOLS), len(A)
    arrow = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    def link(u, t, sub='', extra=''):
        return f'<a class="sml" href="{u}" data-k="{e((t+" "+sub).lower())}"{extra}><span><b>{e(t)}</b>{f"<small>{e(sub)}</small>" if sub else ""}</span>{arrow}</a>'
    def col(c):
        return CAT_COL.get(c, ('#0b3d73', '#2f5bd8'))

    # services by category
    svc = ''
    for c in CATS:
        items = [x for x in S if x['cat'] == c]
        if not items: continue
        c1, c2 = col(c)
        svc += f'''<div class="smc" style="--c1:{c1};--c2:{c2}"><div class="smch"><i>{icon(c, 22).replace('#022b50', '#fff').replace('#1f9d55', '#fcd209')}</i><h3>{e(c)}</h3><span>{len(items)}</span></div>
   <div class="smcl">{''.join(link(href(x), x['name'], x.get('hi', '')) for x in items)}</div></div>'''

    # schemes by category, as pills
    sc_cats = []
    for row in SCH:
        if row[1] not in sc_cats: sc_cats.append(row[1])
    sch = ''.join(f'''<div class="smsg"><h4>{e(c)} <span>{sum(1 for r in SCH if r[1]==c)}</span></h4><div class="smpills">{''.join(f'<a class="smp" href="schemes.html?q={_q(r[0].split("(")[0].strip().lower())}" data-k="{e((r[0]+" "+c+" scheme yojana").lower())}">{e(r[0])}</a>' for r in SCH if r[1]==c)}</div></div>''' for c in sc_cats)

    # tools
    tl = ''.join(f'<a class="smt" href="tool-{t["slug"]}.html" data-k="{e((t["name"]+" "+t["short"]+" tool calculator").lower())}"><b>{e(t["name"])}</b><small>{e(t["short"])}</small><em>Open tool {arrow}</em></a>' for t in TOOLS)

    # guides by category
    g_cats = []
    for a in A:
        if a['cat'] not in g_cats: g_cats.append(a['cat'])
    gd = ''.join(f'''<div class="smg" style="--c1:{col(c)[0]};--c2:{col(c)[1]}"><h4><i></i>{e(c)} <span>{sum(1 for a in A if a['cat']==c)}</span></h4>{''.join(link(f"blog-{a['slug']}.html", a['title'], _fmt_date(a['date'])) for a in A if a['cat']==c)}</div>''' for c in g_cats)

    # Hindi pages
    hi = link(fn('index.html', 'hi'), 'होम पेज', 'Home in Hindi') + link(fn('services.html', 'hi'), 'सभी सेवाएं', 'All services in Hindi') + ''.join(link(hrefL(x, 'hi'), x['hi'], x['name']) for x in S if x.get('hi'))

    main_pages = [('index.html','Home','Start here'),('services.html','All services',f'{n_sv} services'),('schemes.html','Scheme finder',f'{n_sc} schemes'),
                  ('tools.html','Free tools',f'{n_tl} calculators and checkers'),('blog.html','Guides',f'{n_gd} plain-language guides'),
                  ('rent-agreement.html','Rent agreement','With e-stamp paper'),('hsrp.html','HSRP number plate','Book high security plates'),
                  ('about.html','About us','Who we are'),('privacy.html','Privacy policy','How we handle your data'),('terms.html','Terms of service','Our service terms'),('refund-policy.html','Refund policy','Cancellations and refunds'),('contact.html','Contact us','WhatsApp, phone and email')]
    mp = ''.join(f'<a class="smm" href="{u}" data-k="{e((t+" "+s).lower())}"><b>{e(t)}</b><small>{e(s)}</small>{arrow}</a>' for u,t,s in main_pages)

    n_hi = sum(1 for x in S if x.get('hi')) + 2
    secs = [('main','Main pages',len(main_pages)),('services','Services',n_sv),('schemes','Schemes',n_sc),('tools','Tools',n_tl),('guides','Guides',n_gd),('hindi','हिंदी',n_hi)]
    total = len(main_pages) + n_sv + n_sc + n_tl + n_gd + n_hi

    h = head('Sitemap: every page on BharatScheme', f'Every service, scheme, tool and guide on BharatScheme on one page: {n_sv} services, {n_sc} schemes, {n_tl} free tools and {n_gd} guides.', 'sitemap.html', active='sitemap')
    h += f'''<section class="smhero"><div class="smglow"></div><div class="wrap">
 <nav class="crumb"><a href="index.html">Home</a> › <span>Sitemap</span></nav>
 <span class="smkick">Sitemap</span>
 <h1>Everything on BharatScheme,<br><em>on one page.</em></h1>
 <p>Every service, scheme, tool and guide we have, in one place. Start typing to find a page.</p>
 <div class="smsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><input id="smq" type="search" placeholder="Try PAN, passport, rent, pension…" aria-label="Filter pages" autocomplete="off"><kbd>/</kbd></div>
 <div class="smstats">
  <a href="#services"><b data-n="{n_sv}">{n_sv}</b><span>Services</span></a>
  <a href="#schemes"><b data-n="{n_sc}">{n_sc}</b><span>Schemes</span></a>
  <a href="#tools"><b data-n="{n_tl}">{n_tl}</b><span>Free tools</span></a>
  <a href="#guides"><b data-n="{n_gd}">{n_gd}</b><span>Guides</span></a>
 </div>
</div></section>

<nav class="smjump" aria-label="Jump to section"><div class="wrap">{''.join(f'<a href="#{i}" data-sec="{i}">{t}<span>{c}</span></a>' for i,t,c in secs)}<span class="smcount" id="smcount">{total} pages</span></div></nav>

<div class="wrap smbody">
 <section class="smsec" id="main"><div class="smsh"><span>01</span><h2>Main pages</h2></div><div class="smmain">{mp}</div></section>
 <section class="smsec" id="services"><div class="smsh"><span>02</span><h2>Services</h2><p>Grouped by what you need to get done.</p></div><div class="smgrid">{svc}</div></section>
 <section class="smsec" id="schemes"><div class="smsh"><span>03</span><h2>Government schemes</h2><p>Each one opens in the scheme finder, where you can check if you qualify.</p></div><div class="smsch">{sch}</div></section>
 <section class="smsec" id="tools"><div class="smsh"><span>04</span><h2>Free tools</h2><p>Quick calculators and checkers. No sign-up needed.</p></div><div class="smtools">{tl}</div></section>
 <section class="smsec" id="guides"><div class="smsh"><span>05</span><h2>Guides</h2><p>Plain-language explainers on documents, fees and steps.</p></div><div class="smguides">{gd}</div></section>
 <section class="smsec" id="hindi"><div class="smsh"><span>06</span><h2>हिंदी में</h2><p>Pages available in Hindi.</p></div><div class="smcl smhi">{hi}</div></section>
 <div class="smnone" id="smnone" hidden><b>Nothing matches “<span id="smqt"></span>”</b><p>Try a shorter word, or <a href="services.html">browse all services</a>.</p></div>
 <aside class="smxml"><div><b>For search engines</b><p>The machine-readable version for Google and Bing lives at <code>/sitemap.xml</code>.</p></div><a class="btn gh" href="sitemap.xml">Open sitemap.xml</a></aside>
</div>
<script>
(()=>{{const q=document.getElementById('smq'),none=document.getElementById('smnone'),cnt=document.getElementById('smcount'),total={total};
const items=[...document.querySelectorAll('.smbody [data-k]')];
const groups=[...document.querySelectorAll('.smc,.smsg,.smg,.smsec')];
function run(){{const v=q.value.trim().toLowerCase();let n=0;
 items.forEach(a=>{{const ok=!v||a.dataset.k.includes(v);a.hidden=!ok;if(ok)n++;}});
 groups.forEach(g=>{{g.hidden=!!v&&!g.querySelector('[data-k]:not([hidden])');}});
 none.hidden=!v||n>0;document.getElementById('smqt').textContent=q.value;
 cnt.textContent=v?`${{n}} of ${{total}} pages`:`${{total}} pages`;}}
q.addEventListener('input',run);
const jb=document.querySelector('.smjump'),hd=document.querySelector('header');const pin=()=>{{if(hd&&getComputedStyle(hd).position==='sticky')jb.style.top=hd.offsetHeight+'px';}};pin();addEventListener('resize',pin);
addEventListener('keydown',e=>{{if(e.key==='/'&&document.activeElement!==q){{e.preventDefault();q.focus();}}if(e.key==='Escape'&&document.activeElement===q){{q.value='';run();}}}});
const links=[...document.querySelectorAll('.smjump a')];
const io=new IntersectionObserver(es=>es.forEach(en=>{{if(en.isIntersecting)links.forEach(l=>l.classList.toggle('on',l.dataset.sec===en.target.id));}}),{{rootMargin:'-45% 0px -50% 0px'}});
document.querySelectorAll('.smsec').forEach(s=>io.observe(s));
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.querySelectorAll('.smstats b').forEach(b=>{{const N=+b.dataset.n;let i=0;const t=setInterval(()=>{{i+=Math.ceil(N/24);if(i>=N){{i=N;clearInterval(t);}}b.textContent=i;}},28);}});
}})();
</script>
'''
    h += foot()
    write('sitemap.html', h)


_sitemap_v4 = sitemap
def sitemap():
    _sitemap_v4()
    p = os.path.join(OUT, 'sitemap.xml'); t = open(p).read()
    if 'sitemap.html' not in t:
        t = t.replace('</urlset>', f'<url><loc>{DOMAIN}sitemap.html</loc></url>\n</urlset>')
    open(p, 'w').write(t)
    sitemap_page()


def bust_cache():
    """Add ?v=<content hash> to our CSS/JS links so browsers and the CDN pick up new versions straight after a deploy."""
    import hashlib, re as _re
    ver = {}
    for f in ('site.css', 'site.js', 'data.js', 'rent.js', 'account.js'):
        p = os.path.join(OUT, f)
        if os.path.exists(p): ver[f] = hashlib.md5(open(p, 'rb').read()).hexdigest()[:8]
    rx = _re.compile(r'((?:href|src)=")(/?)(' + '|'.join(_re.escape(k) for k in ver) + r')(")')
    n = 0
    for name in os.listdir(OUT):
        if not name.endswith('.html'): continue
        p = os.path.join(OUT, name); t = open(p, encoding='utf-8').read()
        t2 = rx.sub(lambda m: f'{m.group(1)}{m.group(2)}{m.group(3)}?v={ver[m.group(3)]}{m.group(4)}', t)
        if t2 != t: open(p, 'w', encoding='utf-8').write(t2); n += 1
    print('cache-busted:', n, 'files', ver)
