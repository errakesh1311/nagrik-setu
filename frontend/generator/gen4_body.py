# v4: 8 smart tools (own pages) + scheme finder. Exec'd inside gen3_body namespace before the build loop.
import sys as _sys
_sys.path.insert(0, os.path.join(here, '..', 'content'))
from tools_data import TOOLS, APY
from schemes_data import SCH
from urllib.parse import quote
from articles_batch1 import A1
_have={a['slug'] for a in A}
from articles_v2_a import V2A
from articles_v2_b import V2B
from articles_v2_c import V2C
_v2={a['slug']:a for a in V2A+V2B+V2C}
A1=[_v2.get(a['slug'],a) for a in A1]
A.extend(a for a in A1 if a['slug'] not in _have)

TAGS = [('all','Everyone'),('woman','Woman'),('girl','Girl child'),('student','Student'),('youth','Youth (18–35)'),('farmer','Farmer'),('worker','Worker / gig'),('business','Business owner'),('senior','Senior citizen'),('disability','Person with disability'),('lowincome','Low income / BPL')]
TAGN = dict(TAGS)

def _ico(c, s=26):
    return icon(c, s) if c in ICON else icon('Schemes', s)

TOOL_JS_HEAD = r'''const $=s=>document.querySelector(s);
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const pct=(a,b)=>b>0?Math.max(4,Math.round(a/b*100)):4;
const out=h=>{const o=$('#res');o.innerHTML=h;};
'''

def tool_page(t):
    others = [x for x in TOOLS if x['slug'] != t['slug']][:3]
    h = head(f"{t['name']} | Free tool | BharatScheme", t['short'], f"tool-{t['slug']}.html", active='tools')
    h += f'''<div class="ph"><div class="wrap"><nav class="crumb"><a href="index.html">Home</a> › <a href="tools.html">Tools</a> › <span>{e(t['name'])}</span></nav><div class="hrow"><span class="hic">{_ico(t['cat'],30)}</span><span class="kick" style="margin:0">Free tool · no sign-up</span></div><h1>{e(t['name'])}</h1><p>{e(t['short'])}</p></div></div>
<section class="wrap sec"><div class="tlay">
 <form class="tform" id="tf" onsubmit="return false">{t['form']}<p class="note" style="margin-top:14px">{e(t['note'])}</p></form>
 <div class="tres"><div class="res" id="res" aria-live="polite"></div>
  <div class="tcta"><b>Want an expert to handle it?</b><span>We check your documents and guide you on the official portal.</span><a class="btn y" href="#" data-wa="Hi BharatScheme, I used the {e(t['name'])} and need help.">Ask on WhatsApp</a></div></div>
</div></section>
<section class="wrap sec" style="padding-top:0"><h2>More free tools</h2><div class="tgrid">{''.join(tool_card(x) for x in others)}</div></section>
<script>{{{TOOL_JS_HEAD}const APY={json.dumps(APY)};
{t['js']}
document.querySelectorAll('#tf input,#tf select').forEach(el=>{{el.addEventListener('input',calc);el.addEventListener('change',calc);}});calc();}}</script>
'''
    write(f"tool-{t['slug']}.html", h + foot())

def tool_card(x):
    return f'<a class="tcard" href="tool-{x["slug"]}.html"><span class="hic">{_ico(x["cat"],26)}</span><b>{e(x["name"])}</b><span>{e(x["short"])}</span><i>Open tool →</i></a>'

_tools_v1 = tools
def tools():
    _tools_v1()
    p = os.path.join(OUT, 'tools.html'); t = open(p).read()
    sec = f'''<section class="wrap sec"><h2>Smart tools</h2><p class="sub" style="margin-bottom:20px">Answer a few questions and get a clear answer in seconds. Free, and nothing you type leaves your browser.</p><div class="tgrid">{''.join(tool_card(x) for x in TOOLS)}<a class="tcard" href="schemes.html"><span class="hic">{_ico('Schemes',26)}</span><b>Scheme finder</b><span>Find central government schemes that match your age and situation.</span><i>Open tool →</i></a></div></section>
<section class="wrap sec" style="padding-top:0"><h2>Quick calculators</h2><div class="tools3">'''
    t = t.replace('<section class="wrap sec"><div class="tools3">', sec, 1)
    t = t.replace('<h1>Free tools</h1><p>Quick calculators and checklists people use before filling government forms.</p>', '<h1>Free tools</h1><p>Tax, pension, GST, MSME, FSSAI and vehicle checks, plus a scheme finder and document advisor. Free to use, no sign-up.</p>')
    open(p, 'w').write(t)

def schemes():
    cats = sorted({s[1] for s in SCH})
    chips = ''.join(f'<button type="button" class="sfch" data-tag="{k}" aria-pressed="false">{e(v)}</button>' for k, v in TAGS if k != 'all')
    cards = ''
    for n, c, tg, a0, a1, b, d, u, sl in SCH:
        k = (n + ' ' + c + ' ' + b + ' ' + d + ' ' + ' '.join(TAGN[x] for x in tg)).lower()
        age = 'Any age' if a0 == 0 and a1 >= 120 else (f'Age {a0}+' if a1 >= 120 else f'Age {a0}–{a1}')
        cards += f'''<div class="scard" data-tags="{' '.join(tg)}" data-a0="{a0}" data-a1="{a1}" data-cat="{e(c)}" data-k="{e(k)}"><div class="stop"><span class="who">{e(c)}</span><span class="age">{age}</span></div><h3>{e(n)}</h3><div class="ben">{e(b)}</div><p>{e(d)}</p><div class="stg">{''.join(f'<span>{e(TAGN[x])}</span>' for x in tg if x!='all')}</div><div class="row"><a class="btn gh" href="{u}" rel="noopener" target="_blank">Official portal ↗</a>{f'<a class="btn y" href="service-{sl}.html">Get help</a>' if sl else f'<a class="btn y" href="#" data-wa="Hi BharatScheme, I need help with {e(n)}.">Get help</a>'}</div></div>'''
    h = head('Scheme finder: central government schemes for you | BharatScheme', f'Find {len(SCH)} central government schemes by age and situation: farmers, women, students, workers, seniors, businesses and more. Plain-language summaries with official links.', 'schemes.html', active='schemes')
    h += f'''<div class="ph"><div class="wrap"><span class="kick">Scheme finder</span><h1>Find schemes for you</h1><p>{len(SCH)} major central government schemes in plain language. Pick who you are and enter your age to see what you may qualify for. Final eligibility is decided by the department, so always confirm on the official portal.</p></div></div>
<section class="wrap sec"><div class="sfil">
 <div class="sfrow"><div class="fld" style="flex:1 1 260px;margin:0"><label for="sfq">Search</label><input id="sfq" type="search" placeholder="e.g. pension, loan, scholarship, house"></div>
 <div class="fld" style="flex:0 1 130px;margin:0"><label for="sage">Your age</label><input id="sage" type="number" inputmode="numeric" min="0" max="120" placeholder="Any"></div>
 <div class="fld" style="flex:0 1 200px;margin:0"><label for="scat">Category</label><select id="scat"><option value="">All categories</option>{''.join(f'<option>{e(c)}</option>' for c in cats)}</select></div></div>
 <div style="margin-top:14px"><label>I am a… <span class="note" style="font-weight:400">(pick any)</span></label><div class="sfchs">{chips}</div></div>
 <div class="sfbot"><span id="scount" aria-live="polite"></span><button type="button" class="lnk" id="sreset">Clear filters</button></div>
</div>
<div class="sgrid" id="sgrid">{cards}</div>
<p class="sempty" id="sempty" hidden>No schemes match. Try removing a filter.</p>
<p class="note" style="margin-top:22px">Summaries are simplified and based on official scheme pages. Amounts, interest rates and rules change, and many schemes also have income or category conditions not shown here. State governments run many more schemes. This is a private information service, not a government website.</p>
</section>
<section class="cta"><div class="wrap"><div><h2>Not sure what you qualify for? <em>Ask us.</em></h2><p>Tell us about your family and we'll point you to the right schemes.</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, which government schemes can I apply for?">Ask on WhatsApp</a></div></section>
<script>{{const $=s=>document.querySelector(s),C=[...document.querySelectorAll('.scard')],F=[...document.querySelectorAll('.sfch')];
const run=()=>{{const q=$('#sfq').value.trim().toLowerCase(),a=$('#sage').value===''?null:+$('#sage').value,c=$('#scat').value,tg=F.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.tag);let n=0;
C.forEach(el=>{{const ts=el.dataset.tags.split(' ');let ok=(!q||q.split(/\\s+/).every(w=>el.dataset.k.includes(w)))&&(!c||el.dataset.cat===c)&&(a===null||(a>=+el.dataset.a0&&a<=+el.dataset.a1))&&(!tg.length||ts.includes('all')||tg.some(t=>ts.includes(t)));el.hidden=!ok;el.style.order=tg.length&&!tg.some(t=>ts.includes(t))?1:0;if(ok)n++;}});
$('#scount').textContent=n+' scheme'+(n===1?'':'s')+' found';$('#sempty').hidden=n>0;
const p=new URLSearchParams();if(q)p.set('q',q);if(a!==null)p.set('age',a);if(c)p.set('cat',c);if(tg.length)p.set('for',tg.join(','));history.replaceState(null,'',p.toString()?'?'+p:location.pathname);}};
F.forEach(b=>b.addEventListener('click',()=>{{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');run();}}));
['sfq','sage','scat'].forEach(i=>$('#'+i).addEventListener('input',run));
$('#sreset').addEventListener('click',()=>{{$('#sfq').value='';$('#sage').value='';$('#scat').value='';F.forEach(b=>b.setAttribute('aria-pressed','false'));run();}});
const u=new URLSearchParams(location.search);if(u.get('q'))$('#sfq').value=u.get('q');if(u.get('age'))$('#sage').value=u.get('age');if(u.get('cat'))$('#scat').value=u.get('cat');(u.get('for')||'').split(',').forEach(t=>{{const b=F.find(x=>x.dataset.tag===t);if(b)b.setAttribute('aria-pressed','true');}});run();}}</script>
'''
    write('schemes.html', h + foot())

_data_js_v3 = data_js
def data_js():
    _data_js_v3()
    p = os.path.join(OUT, 'data.js'); src = open(p).read()
    pre = 'window.SITE_IDX_ALL='; j = src[len(pre):src.index(';window.SITE_IDX=')]
    out = json.loads(j)
    for L in ('en', 'hi'):
        for t in TOOLS:
            out[L].append(dict(t=t['name'], d=t['short'], u=f"tool-{t['slug']}.html", y=('Tool' if L=='en' else 'टूल'), p=False, k=(t['name']+' '+t['short']+' calculator tool').lower()))
        for n, c, tg, a0, a1, b, d, u, sl in SCH:
            out[L].append(dict(t=n, d=b, u='schemes.html?q='+quote(n.split('(')[0].strip().lower()), y=('Scheme' if L=='en' else 'योजना'), p=False, k=(n+' '+b+' '+c+' scheme yojana').lower()))
    write('data.js', 'window.SITE_IDX_ALL=' + json.dumps(out, ensure_ascii=False) + ';window.SITE_IDX=window.SITE_IDX_ALL[document.documentElement.lang==="hi"?"hi":"en"];\n')

_sitemap_v3 = sitemap
def sitemap():
    _sitemap_v3()
    p = os.path.join(OUT, 'sitemap.xml'); t = open(p).read()
    add = ''.join(f'<url><loc>{DOMAIN}tool-{x["slug"]}.html</loc></url>\n' for x in TOOLS) + f'<url><loc>{DOMAIN}rent-agreement.html</loc></url>\n'
    open(p, 'w').write(t.replace('</urlset>', add + '</urlset>'))

def tool_pages():
    for t in TOOLS: tool_page(t)

exec(compile(open(os.path.join(here,'gen5_blog.py')).read(),'gen5_blog.py','exec'))
