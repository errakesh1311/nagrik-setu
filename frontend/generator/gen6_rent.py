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

def rent_page():
    s = BY['rent-agreement']
    ld = [{"@context":"https://schema.org","@type":"Service","name":"Rent agreement drafting and e-stamping","provider":{"@type":"Organization","name":"BharatScheme"},"areaServed":"IN"},
          {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in RENT_FAQS]}]
    h = head('Rent agreement online: drafted, e-stamped and delivered | BharatScheme',
             'Make a residential or commercial rent agreement online. Fill a 2-minute form, see your draft instantly, and get it e-stamped and delivered. Private service.',
             'rent-agreement.html', ''.join(f'<script type="application/ld+json">{json.dumps(x)}</script>' for x in ld), active='services')
    items = ['Fans', 'Lights', 'AC', 'Geyser', 'Bed', 'Wardrobe', 'Sofa', 'Fridge', 'Washing machine', 'Modular kitchen', 'Curtains', 'Parking']
    h += f'''<section class="hx rhero"><div class="wrap">
 <div>
  <nav class="crumb"><a href="index.html">Home</a> › <a href="services.html">Services</a> › <span>Rent agreement</span></nav>
  <span class="hin">Residential and commercial · All states</span>
  <h1>Rent agreement online, <em>without the running around</em></h1>
  <p class="lede">Fill a 2-minute form, see your draft right away, and we'll get it e-stamped for your state and delivered. Changes before stamping are free.</p>
  <ul class="ticks"><li>e-Stamp paper, right value</li><li>Draft you can edit</li><li>PDF or doorstep copy</li><li>Help in Hindi or English</li></ul>
  <div class="pricechip"><div><small>Our fee</small><b>₹ — set your fee</b></div><span>+ stamp duty as per your state, paid to the government</span></div>
 </div>
 <form class="fcard rb" id="rb" novalidate>
  <div class="rbhead"><h2>Make your agreement</h2><span class="rbstep" id="rbstep">Step 1 of 4</span></div>
  <div class="rbbar"><i id="rbbar"></i></div>

  <fieldset class="rbs on" data-s="1"><legend class="sr">Basics</legend>
   <div class="seg" role="radiogroup" aria-label="Agreement type"><label><input type="radio" name="kind" value="Residential" checked><span>Residential</span></label><label><input type="radio" name="kind" value="Commercial"><span>Commercial</span></label></div>
   <div class="row2"><div class="fld"><label for="rstate">Property state</label><select id="rstate" data-states></select></div><div class="fld"><label for="rcity">City</label><input id="rcity" autocomplete="address-level2" placeholder="e.g. Noida"></div></div>
   <div class="row2"><div class="fld"><label for="rstart">Start date</label><input id="rstart" type="date"></div><div class="fld"><label for="rdur">Duration</label><select id="rdur"><option value="11" selected>11 months</option><option value="12">12 months</option><option value="24">24 months</option><option value="36">36 months</option><option value="6">6 months</option></select></div></div>
  </fieldset>

  <fieldset class="rbs" data-s="2"><legend class="sr">People</legend>
   <p class="rbt">Landlord (owner)</p>
   <div class="row2"><div class="fld"><label for="lname2">Full name</label><input id="lname2" autocomplete="off"></div><div class="fld"><label for="lmob">Mobile</label><input id="lmob" inputmode="tel" placeholder="10-digit mobile"></div></div>
   <p class="rbt">Tenant</p>
   <div class="row2"><div class="fld"><label for="tname">Full name</label><input id="tname" autocomplete="off"></div><div class="fld"><label for="tmob">Mobile</label><input id="tmob" inputmode="tel" placeholder="10-digit mobile"></div></div>
   <details class="fix"><summary>Add father's names and home addresses <span class="note">(optional)</span></summary>
    <div class="row2" style="margin-top:10px"><div class="fld"><label for="lfather">Landlord's father/husband</label><input id="lfather"></div><div class="fld"><label for="ffather">Tenant's father/husband</label><input id="ffather"></div></div>
    <div class="fld"><label for="laddr">Landlord's home address</label><input id="laddr" placeholder="If different from the property"></div>
    <div class="fld"><label for="taddr">Tenant's permanent address</label><input id="taddr"></div></details>
   <div class="fld"><label for="tcount">Total tenants on the agreement</label><select id="tcount"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></div>
   <p class="note">No Aadhaar numbers needed here. We collect ID details only from the people who sign, later.</p>
  </fieldset>

  <fieldset class="rbs" data-s="3"><legend class="sr">Rent terms</legend>
   <div class="fld"><label for="raddr">Property address</label><input id="raddr" placeholder="Flat/house no., building, area, PIN"></div>
   <div class="row2"><div class="fld"><label for="rrent">Monthly rent (₹)</label><input id="rrent" type="number" inputmode="numeric" min="0" placeholder="e.g. 18000"></div><div class="fld"><label for="rdep">Security deposit (₹)</label><input id="rdep" type="number" inputmode="numeric" min="0" placeholder="e.g. 36000"></div></div>
   <div class="row3"><div class="fld"><label for="rdue">Rent due by</label><select id="rdue"><option value="5">5th</option><option value="7">7th</option><option value="10">10th</option><option value="1">1st</option></select></div><div class="fld"><label for="rnotice">Notice</label><select id="rnotice"><option value="1">1 month</option><option value="2">2 months</option><option value="3">3 months</option></select></div><div class="fld"><label for="rlock">Lock-in</label><select id="rlock"><option value="0">None</option><option value="3">3 months</option><option value="6" selected>6 months</option><option value="11">11 months</option></select></div></div>
   <div class="row2"><div class="fld"><label for="rinc">Increase on renewal</label><select id="rinc"><option value="0">None</option><option value="5" selected>5%</option><option value="10">10%</option></select></div><div class="fld"><label for="rmaint">Society maintenance</label><select id="rmaint"><option value="incl">Included in rent</option><option value="tenant">Paid by tenant</option><option value="owner">Paid by landlord</option></select></div></div>
   <details class="fix"><summary>Furniture and fittings handed over <span id="fixn"></span></summary><div class="fixg">{''.join(f'<label><input type="checkbox" value="{x}"> {x}</label>' for x in items)}</div></details>
   <details class="fix"><summary>Special terms <span id="termn"></span></summary><div class="fixg terms">{''.join(f'<label><input type="checkbox" data-term="{k}"> {e(l)}</label>' for k,l,_ in TERMS)}</div>
    <div class="fld" style="margin:10px 0 0"><label for="rcustom">Anything else? (optional)</label><textarea id="rcustom" rows="2" maxlength="400" placeholder="e.g. Tenant will get the AC serviced every summer"></textarea></div></details>
  </fieldset>

  <fieldset class="rbs" data-s="4"><legend class="sr">Delivery</legend>
   <div class="opts">
    <label class="opt"><input type="radio" name="deliv" value="e-Stamped PDF" checked><span><b>e-Stamped PDF</b><small>Signed copy as PDF. Quickest.</small></span></label>
    <label class="opt"><input type="radio" name="deliv" value="Printed copy at doorstep"><span><b>Printed copy at your door</b><small>On stamp paper, delivered for signing</small></span></label>
    <label class="opt"><input type="radio" name="deliv" value="Registered agreement"><span><b>Registered agreement</b><small>Needed for 12+ months, and in some states always</small></span></label>
   </div>
   <div class="row2"><div class="fld"><label for="rwho">You are the</label><select id="rwho"><option value="landlord">Landlord</option><option value="tenant">Tenant</option></select></div><div class="fld"><label for="rmail">Email for the draft (optional)</label><input id="rmail" type="email" autocomplete="email"></div></div>
   <label class="chk addon"><input type="checkbox" id="rpolice"><span><b>Add tenant police verification</b> · many cities require it</span></label>
   <label class="chk"><input type="checkbox" id="ragree"><span>I understand this is a private service. Stamp duty and any registration fee are paid to the government separately.</span></label>
  </fieldset>

  <div class="rbnav"><button class="btn gh" type="button" id="rbprev" hidden>Back</button><button class="btn y big" type="button" id="rbnext">Continue →</button><button class="btn y big" type="submit" id="rbsend" hidden>Get my agreement →</button></div>
  <div id="rbout" aria-live="polite"></div>
  <div class="safe"><span>✓ No Aadhaar or OTP asked</span><span>✓ Free changes before stamping</span><span>✓ Progress saved on this device</span></div>
  <div class="rblinks"><button type="button" class="lnk" id="rsample">See a filled sample</button><button type="button" class="lnk" id="rreset">Start over</button></div>
 </form>
</div></section>

<section class="wrap sec rprev" id="preview">
 <div class="rph"><div><span class="kick">Live preview</span><h2>Your draft, as you type</h2><p class="sub">This updates while you fill the form. It's a draft for review: we check it and add your state's stamp paper before anyone signs.</p></div>
  <div class="rpact"><button class="btn gh" type="button" id="rshare">Share on WhatsApp</button><button class="btn" type="button" id="rprint">Save as PDF</button></div></div>
 <div class="pgwrap" id="pgwrap"><div class="pages" id="paper"></div></div>
</section>

<section class="sky sec" id="plans"><div class="wrap">
 <div class="ctr"><span class="kick">Pricing</span><h2 class="bar">Pick how you want it</h2><p class="sub">Our fee covers drafting, checking and coordination. Stamp duty and any registration fee go to the government, at actual cost, and we tell you the exact amount first.</p></div>
 <div class="plans">
  <div class="plan"><span class="ptag">Quickest</span><h3>e-Stamped PDF</h3><div class="pfee">{fee('pdf')}<small> + stamp duty</small></div><ul><li>Drafted by our team</li><li>e-Stamp of the right value</li><li>Signed copy as PDF</li><li>Unlimited changes before stamping</li></ul><a class="btn gh" href="#rb" data-plan="e-Stamped PDF">Choose</a></div>
  <div class="plan pop"><span class="ptag">Most chosen</span><h3>Printed copy at your door</h3><div class="pfee">{fee('doorstep')}<small> + stamp duty</small></div><ul><li>Everything in e-Stamped PDF</li><li>Printed on stamp paper</li><li>Delivered to you for signing</li><li>Good for banks and offices that want paper</li></ul><a class="btn y" href="#rb" data-plan="Printed copy at doorstep">Choose</a></div>
  <div class="plan"><span class="ptag">12+ months</span><h3>Registered agreement</h3><div class="pfee">{fee('registered')}<small> + duty + registration fee</small></div><ul><li>Everything in the printed copy</li><li>Sub-registrar appointment</li><li>Help on the day of registration</li><li>Needed for longer leases and in some states</li></ul><a class="btn gh" href="#rb" data-plan="Registered agreement">Choose</a></div>
 </div>
</div></section>

<section class="wrap sec">
 <div class="ctr"><span class="kick">Who it's for</span><h2 class="bar">Made for every kind of rental</h2></div>
 <div class="who4">
  <div><b>🏠</b><h3>Tenants</h3><p>Address proof for Aadhaar, bank and gas, and HRA proof for your employer.</p></div>
  <div><b>🔑</b><h3>Landlords</h3><p>Clear terms on rent, deposit, notice and repairs, so there's less to argue about later.</p></div>
  <div><b>🏢</b><h3>Shops and offices</h3><p>Commercial leases with lock-in, rent increase and use clauses.</p></div>
  <div><b>🎓</b><h3>Flatmates and students</h3><p>Up to 5 tenants on one agreement, each named and bound by it.</p></div>
 </div>
</section>

<section class="sky sec"><div class="wrap">
 <div class="ctr"><span class="kick">How it works</span><h2 class="bar">Done in four steps</h2></div>
 <div class="how4">
  <div><b>1</b><h3>Fill the form</h3><p>Rent, deposit, dates and who's signing. About two minutes.</p></div>
  <div><b>2</b><h3>Review the draft</h3><p>We send it on WhatsApp or email. Ask for any change.</p></div>
  <div><b>3</b><h3>e-Stamp and sign</h3><p>Printed on stamp paper of the right value for your state, signed by both sides and two witnesses.</p></div>
  <div><b>4</b><h3>Get your copy</h3><p>PDF, a printed copy at your door, or registration where it's needed.</p></div>
 </div>
</div></section>

<section class="wrap sec">
 <div class="ctr"><span class="kick">Which one do you need?</span><h2 class="bar">e-Stamped, notarised or registered</h2></div>
 <div class="scroll"><table class="cmp"><thead><tr><th></th><th>e-Stamped</th><th>Notarised</th><th>Registered</th></tr></thead><tbody>
  <tr><td>What it means</td><td>Printed on stamp paper (or e-stamp) with stamp duty paid</td><td>Signatures attested by a notary</td><td>Recorded at the sub-registrar's office</td></tr>
  <tr><td>Stamp duty paid</td><td>Yes</td><td>Not by itself</td><td>Yes, plus registration fee</td></tr>
  <tr><td>When it's enough</td><td>Most 11-month residential agreements</td><td>Only alongside proper stamping</td><td>12+ months, and in states like Maharashtra for leave and licence</td></tr>
  <tr><td>Visit needed</td><td>No, with doorstep or PDF delivery</td><td>Usually yes</td><td>Yes, or biometric e-registration where available</td></tr>
 </tbody></table></div>
 <p class="note" style="margin-top:12px">Rules differ by state. We confirm what applies to your property before you pay.</p>
</section>

<section class="wrap sec" style="padding-top:0">
 <div class="ctr"><span class="kick">Your choice</span><h2 class="bar">Do it yourself, or let us handle it</h2></div>
 <div class="vs"><div><h3>On your own</h3><ul class="list dot"><li>Find the right format and clauses</li><li>Work out the stamp duty for your state</li><li>Buy e-stamp from a vendor or portal</li><li>Get it printed, signed and witnessed</li></ul><p class="note">Completely possible, and free apart from government charges.</p></div>
 <div class="us"><h3>With BharatScheme</h3><ul class="list"><li>Fill a 2-minute form, see the draft instantly</li><li>We confirm the exact stamp duty for your case</li><li>We arrange the e-stamp and printing</li><li>PDF or doorstep copy, plus registration help if needed</li></ul><a class="btn y" href="#rb">Start now →</a></div></div>
</section>

<section class="sky sec"><div class="wrap">
 <div class="ctr"><span class="kick">Clauses</span><h2 class="bar">What your agreement covers</h2><p class="sub">Standard clauses, in plain words. Add or remove anything both sides agree on.</p></div>
 <div class="cl12">{''.join(f'<div><b>{e(a)}</b><span>{e(b)}</span></div>' for a,b in RENT_CLAUSES)}</div>
</div></section>

<section class="wrap sec"><div class="two" style="align-items:start;gap:clamp(24px,4vw,56px)">
 <div><span class="kick">Documents</span><h2>What you'll need</h2>
  <ul class="list"><li>ID and address proof of the landlord and each tenant</li><li>Full property address with PIN code</li><li>Rent, deposit and start date</li><li>Names and addresses of two witnesses</li><li>For registration: both parties present (in person or by e-registration where available)</li></ul>
  <p class="note" style="margin-top:12px">Moving in? Many cities also need tenant police verification. <a href="{href(BY['tenant-police-verification']) if 'tenant-police-verification' in BY else 'services.html'}">We can help with that too →</a></p></div>
 <div><span class="kick">FAQs</span><h2>Questions people ask</h2>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in RENT_FAQS)}</div>
</div></section>

<section class="wrap sec" style="padding-top:0"><h2>Read before you sign</h2><div class="agrid">{''.join(acard(x) for x in [a for a in A if a['svc'] in ('rent-agreement','tenant-police-verification','affidavit')][:3])}</div></section>

<div class="rsticky"><a class="btn y" href="#rb">Make my rent agreement →</a></div>
<section class="cta"><div class="wrap"><div><h2>Need it today? <em>Talk to us.</em></h2><p>Share your details on WhatsApp and we'll start the draft right away.</p></div><a class="btn y" href="#" data-wa="Hi BharatScheme, I need a rent agreement.">WhatsApp us</a></div></section>
'''
    h += foot()
    h = h.replace('</body>', RENT_JS.replace('__TERMS__', json.dumps({k: t for k, _, t in TERMS})) + '\n</body>', 1)
    write('rent-agreement.html', h)

RENT_JS = r'''<script>
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>n?'₹'+Number(n).toLocaleString('en-IN'):'';
const words=n=>{n=Math.floor(Number(n)||0);if(!n)return'';const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
 const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:''),three=x=>(x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?two(x%100):'');
 let out=[],cr=Math.floor(n/1e7),lk=Math.floor(n/1e5)%100,th=Math.floor(n/1e3)%100,rest=n%1000;
 if(cr)out.push(three(cr)+' Crore');if(lk)out.push(two(lk)+' Lakh');if(th)out.push(two(th)+' Thousand');if(rest)out.push(three(rest));return'Rupees '+out.join(' ')+' only';};
const v=id=>$('#'+id).value.trim();
const blank=(x,ph)=>x?`<b>${esc(x)}</b>`:`<mark>${ph}</mark>`;
const fmtD=d=>{if(!d)return'';const[y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});};
const endD=(d,mo)=>{if(!d)return'';const[y,m,dd]=d.split('-').map(Number);const e=new Date(y,m-1+Number(mo),dd-1);return e.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});};
const kind=()=>$('input[name=kind]:checked').value, deliv=()=>$('input[name=deliv]:checked').value;
const TERMS=__TERMS__;
const fixtures=()=>$$('.fixg:not(.terms) input:checked').map(x=>x.value);
const terms=()=>$$('.terms input:checked').map(x=>x.dataset.term);
const t0=new Date();
{const n=new Date(t0.getFullYear(),t0.getMonth()+1,1);$('#rstart').value=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-01`;}

const ord=n=>{n=Number(n);const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0]);};
const dayMonth=d=>{if(!d)return null;const[y,m,dd]=d.split('-').map(Number);const dt=new Date(y,m-1,dd);return{day:ord(dd),month:dt.toLocaleDateString('en-IN',{month:'long'}),year:y};};
const B=(x,ph,w)=>x?`<b>${esc(x)}</b>`:`<span class="blank" style="min-width:${w||120}px">${ph?`<i>${ph}</i>`:''}</span>`;
function blocks(){
 const k=kind(),res=k==='Residential',st=v('rstate'),city=v('rcity'),start=v('rstart'),dur=v('rdur'),rent=v('rrent'),dep=v('rdep');
 const L=v('lname2'),T=v('tname'),tc=Number(v('tcount')),addr=v('raddr'),due=v('rdue'),notice=Number(v('rnotice')),lock=Number(v('rlock')),inc=Number(v('rinc')),mt=v('rmaint');
 const lf=v('lfather'),tf=v('ffather'),la=v('laddr'),ta=v('taddr');
 const fx=fixtures(),tm=terms(),cu=v('rcustom');$('#fixn').textContent=fx.length?`(${fx.length})`:'';$('#termn').textContent=(tm.length+(cu?1:0))?`(${tm.length+(cu?1:0)})`:'';
 const d=dayMonth(start);
 const mtTxt=mt==='incl'?'The monthly rent is inclusive of society maintenance charges.':mt==='tenant'?'Society maintenance charges shall be paid by the TENANT directly to the society.':'Society maintenance charges shall be borne by the LANDLORD.';
 const total=(Number(rent)||0)*(Number(dur)||0);
 const out=[];
 // e-stamp specimen header (first page only)
 out.push(`<div class="estamp"><div class="es-top"><span>NON JUDICIAL</span><b>e-STAMP</b><span>SPECIMEN</span></div>
  <div class="es-grid">
   <span>Certificate No.</span><span>Issued on payment of stamp duty</span>
   <span>Certificate Issued Date</span><span>${d?`${d.day} ${d.month} ${d.year}`:'On issue'}</span>
   <span>Description of Document</span><span>Lease / Rent Agreement (${k})</span>
   <span>Property Description</span><span>${esc(addr)||'—'}</span>
   <span>Consideration Price (Rs.)</span><span>${total?inr(total).replace('₹','')+' (total rent for '+dur+' months)':'—'}</span>
   <span>First Party</span><span>${esc(L)||'—'}</span>
   <span>Second Party</span><span>${esc(T)||'—'}</span>
   <span>Stamp Duty Paid By</span><span>${esc(T)||'—'}</span>
   <span>Stamp Duty Amount (Rs.)</span><span>As applicable in ${esc(st)||'your state'}</span>
  </div><div class="es-wm">SPECIMEN · NOT A STAMP PAPER</div></div>`);
 out.push(`<h3 class="dt">RENT AGREEMENT</h3>`);
 out.push(`<p>This Rent Agreement is made and executed at ${B(city,'City')}, ${B(st,'State')} on this ${d?`<b>${d.day}</b> day of <b>${d.month}, ${d.year}</b>`:B('','date')},</p>`);
 out.push(`<p class="ctr2"><b>BY AND BETWEEN</b></p>`);
 out.push(`<p>${B(L,'Landlord name',160)}, S/o / W/o ${B(lf,'father/husband',140)}, residing at ${B(la||addr,'address',200)}, hereinafter called the <b>"LANDLORD"</b> (which expression shall, unless repugnant to the context, include his/her heirs, successors, legal representatives and assigns) of the <b>FIRST PART</b>;</p>`);
 out.push(`<p class="ctr2"><b>AND</b></p>`);
 out.push(`<p>${B(T,'Tenant name',160)}${tc>1?` and ${tc-1} other tenant${tc>2?'s':''} named in the annexure`:''}, S/o / W/o ${B(tf,'father/husband',140)}, permanently residing at ${B(ta,'permanent address',200)}, hereinafter called the <b>"TENANT"</b> (which expression shall, unless repugnant to the context, include his/her heirs, successors, legal representatives and assigns) of the <b>SECOND PART</b>.</p>`);
 out.push(`<p><b>WHEREAS</b> the LANDLORD is the lawful owner of the ${res?'residential':'commercial'} premises situated at ${B(addr,'property address',220)} (hereinafter called the "Premises"), and the TENANT has approached the LANDLORD to take the Premises on rent, which the LANDLORD has agreed to on the terms and conditions set out below.</p>`);
 out.push(`<p><b>NOW THIS AGREEMENT WITNESSETH AS UNDER:</b></p>`);
 const cl=[];
 cl.push(`That the tenancy shall be for a period of <b>${dur} months</b> commencing from ${d?`<b>${d.day} ${d.month} ${d.year}</b>`:B('','start date')} and ending on ${start?`<b>${endD(start,dur)}</b>`:B('','end date')}, and may be renewed thereafter by mutual written consent of both parties${inc?`, with an increase of <b>${inc}%</b> in the monthly rent on each renewal`:''}.`);
 cl.push(`That the TENANT shall pay to the LANDLORD a monthly rent of ${rent?`<b>${inr(rent)}/-</b> (${words(rent)})`:B('','rent amount')}, in advance, on or before the <b>${ord(due)}</b> day of each English calendar month.`);
 cl.push(`That the TENANT has paid to the LANDLORD an interest-free refundable security deposit of ${dep?`<b>${inr(dep)}/-</b> (${words(dep)})`:B('','deposit amount')}, which shall be refunded at the time of vacating the Premises, after adjusting any unpaid rent, charges or cost of damage, if any.`);
 cl.push(`${mtTxt} Charges for electricity and water as per actual consumption shall be paid by the TENANT directly to the authorities concerned.`);
 cl.push(`That the Premises shall be used by the TENANT for ${res?'residential':'lawful commercial'} purposes only, and the TENANT shall not sublet, assign or part with the possession of the Premises or any part thereof without the prior written consent of the LANDLORD.`);
 cl.push(`That day-to-day minor repairs such as fuses, taps and switches shall be carried out by the TENANT at his/her own cost, whereas major and structural repairs shall be the responsibility of the LANDLORD.`);
 if(lock)cl.push(`That there shall be a lock-in period of <b>${lock} months</b> from the date of commencement, during which neither party shall terminate this agreement, except in case of breach of its terms.`);
 cl.push(`That ${lock?'after the lock-in period, ':''}either party may terminate this agreement by giving <b>${notice} month${notice>1?"s'":"'s"}</b> notice in writing to the other party.`);
 cl.push(`That the LANDLORD or his/her authorised representative shall have the right to inspect the Premises at a reasonable time, after giving prior notice to the TENANT.`);
 cl.push(`That the TENANT shall keep the Premises in good and clean condition and shall not do or permit anything that may cause nuisance or annoyance to the neighbours, or that is unlawful.`);
 tm.forEach(t=>cl.push('That '+TERMS[t].charAt(0).toLowerCase()+TERMS[t].slice(1)));
 if(cu)cl.push(esc(cu));
 cl.push(`That on expiry or termination of this agreement, the TENANT shall hand over vacant and peaceful possession of the Premises to the LANDLORD in the same condition as received, subject to normal wear and tear${fx.length?', together with the fittings and fixtures listed in the Schedule below':''}.`);
 cl.push(`That this agreement is subject to the laws of ${B(st,'the State')}, and the courts at ${B(city,'the city')} shall have jurisdiction in case of any dispute.`);
 cl.forEach((c,i)=>out.push(`<p class="cl"><span>${i+1}.</span><span>${c}</span></p>`));
 if(fx.length)out.push(`<div><p class="ctr2" style="margin-top:14px"><b><u>SCHEDULE OF FITTINGS AND FIXTURES</u></b></p><table class="fxt"><tr>${fx.map((x,i)=>`<td>${i+1}. ${esc(x)}</td>${(i+1)%3===0&&i+1<fx.length?'</tr><tr>':''}`).join('')}</tr></table></div>`);
 out.push(`<div class="sigblock"><p><b>IN WITNESS WHEREOF</b> the parties have signed this agreement on the day, month and year first written above, in the presence of the following witnesses.</p>
 <div class="sig"><div><span class="ln"></span><b>LANDLORD</b><br>${esc(L)||'&nbsp;'}</div><div><span class="ln"></span><b>TENANT${tc>1?'S':''}</b><br>${esc(T)||'&nbsp;'}${tc>1?' and others':''}</div></div>
 <div class="wit"><b>WITNESSES:</b><div class="sig"><div><span class="ln"></span>1. Name and address</div><div><span class="ln"></span>2. Name and address</div></div></div></div>`);
 return out;
}
const PAGE_H=1123,PAGE_W=794;
function draft(){
 const host=$('#paper');host.innerHTML='';
 const mk=n=>{const pg=document.createElement('div');pg.className='pg'+(n===1?' first':'');pg.innerHTML=`<div class="pgb"></div><div class="pgf"><span>Draft for review · BharatScheme</span><span>Page ${n}</span></div>`;host.appendChild(pg);return pg.querySelector('.pgb');};
 let n=1,body=mk(1);
 for(const html of blocks()){
  const t=document.createElement('template');t.innerHTML=html.trim();const el=t.content.firstElementChild;body.appendChild(el);
  if(body.scrollHeight>body.clientHeight+1&&body.children.length>1){body.removeChild(el);n++;body=mk(n);body.appendChild(el);}
 }
 $$('.pg .pgf span:last-child').forEach(x=>x.textContent+=` of ${n}`);
 fit();
 save();
}
function fit(){const w=$('#pgwrap').clientWidth,sc=Math.min(1,(w-2)/PAGE_W),h=$('#paper').scrollHeight;$('#paper').style.transform=`scale(${sc})`;$('#pgwrap').style.height=(h*sc)+'px';}
addEventListener('resize',fit);

let step=1;const N=4;
const err=(m)=>{$('#rbout').innerHTML=m?`<span class="err">${m}</span>`:'';};
const okPh=p=>/^[6-9]\d{9}$/.test(String(p).replace(/\D/g,'').slice(-10));
function check(n){
 if(n===1){if(!v('rstate'))return'Please select the state.';if(!v('rcity'))return'Please enter the city.';if(!v('rstart'))return'Please pick a start date.';}
 if(n===2){if(v('lname2').length<2)return"Please enter the landlord's name.";if(v('tname').length<2)return"Please enter the tenant's name.";if(!okPh(v('lmob'))&&!okPh(v('tmob')))return'Please enter at least one valid 10-digit mobile number.';}
 if(n===3){if(v('raddr').length<8)return'Please enter the full property address.';if(!(Number(v('rrent'))>0))return'Please enter the monthly rent.';}
 if(n===4){if(!$('#ragree').checked)return'Please tick the box to continue.';}
 return'';
}
function go(n){step=n;$$('.rbs').forEach(f=>f.classList.toggle('on',Number(f.dataset.s)===n));$('#rbstep').textContent=`Step ${n} of ${N}`;$('#rbbar').style.width=(n/N*100)+'%';
 $('#rbprev').hidden=n===1;$('#rbnext').hidden=n===N;$('#rbsend').hidden=n!==N;err('');}
$('#rbnext').addEventListener('click',()=>{const m=check(step);if(m)return err(m);go(step+1);});
$('#rbprev').addEventListener('click',()=>go(step-1));
$('#rb').addEventListener('input',draft);$('#rb').addEventListener('change',draft);
$('#rb').addEventListener('submit',e=>{e.preventDefault();for(let i=1;i<=N;i++){const m=check(i);if(m){go(i);return err(m);}}
 const who=v('rwho'),name=who==='landlord'?v('lname2'):v('tname'),ph=(who==='landlord'?v('lmob'):v('tmob'))||v('lmob')||v('tmob'),phone=ph.replace(/\D/g,'').slice(-10);
 const det={type:kind(),city:v('rcity'),start:`${v('rstart')}, ${v('rdur')} months`,rent:v('rrent'),deposit:v('rdep'),landlord:`${v('lname2')} ${v('lmob')}`.trim(),tenant:`${v('tname')} ${v('tmob')}`.trim(),tenants:v('tcount'),terms:`lock-in ${v('rlock')}m, notice ${v('rnotice')}m, increase ${v('rinc')}%`,fittings:fixtures().join(', '),special:[...terms(),v('rcustom')].filter(Boolean).join(', ').slice(0,110),address:v('raddr'),delivery:deliv(),police_verification:$('#rpolice').checked?'yes':'',email:v('rmail')};
 const lead={name,phone,state:v('rstate'),service:'Rent agreement',lang:'en',page:location.pathname,consent:true,details:det};
 if(typeof CFG!=='undefined'&&CFG.api)fetch(CFG.api.replace(/\/$/,'')+'/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(lead)}).catch(()=>{});
 const waOk=typeof CFG!=='undefined'&&/^\d{10,15}$/.test(CFG.whatsapp);
 const msg=`Hi BharatScheme, I need a ${kind().toLowerCase()} rent agreement${$('#rpolice').checked?' and tenant police verification':''}.\nState/City: ${v('rstate')}, ${v('rcity')}\nStart: ${v('rstart')}, ${v('rdur')} months\nRent: ${inr(v('rrent'))}, Deposit: ${inr(v('rdep'))}\nLandlord: ${v('lname2')}\nTenant: ${v('tname')} (${v('tcount')} total)\nDelivery: ${deliv()}`;
 $('#rbout').innerHTML=`<div class="ok">Thanks, ${esc(name)}! We've got your details and will send the draft to ${esc(phone)} shortly.${waOk?`<br><a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(msg)}">Send on WhatsApp for faster reply</a>`:''}</div>`;
});
$('#rprint').addEventListener('click',()=>{document.body.classList.add('printing');window.print();setTimeout(()=>document.body.classList.remove('printing'),500);});
// --- save progress on this device ---
const KEY='bs_rent_v3',fields=()=>$$('#rb input,#rb select,#rb textarea');
function save(){try{const d={};fields().forEach(f=>{const k=f.id||(f.dataset.term?'term:'+f.dataset.term:(f.name?f.name+':'+f.value:'fx:'+f.value));if(!k)return;d[k]=(f.type==='checkbox'||f.type==='radio')?f.checked:f.value;});localStorage.setItem(KEY,JSON.stringify(d));}catch(_){}}
function restore(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(!d)return;fields().forEach(f=>{const k=f.id||(f.dataset.term?'term:'+f.dataset.term:(f.name?f.name+':'+f.value:'fx:'+f.value));if(!(k in d))return;if(f.type==='checkbox'||f.type==='radio')f.checked=d[k];else f.value=d[k];});}catch(_){}}
$('#rreset').addEventListener('click',()=>{try{localStorage.removeItem(KEY);}catch(_){}location.reload();});
// --- sample ---
$('#rsample').addEventListener('click',()=>{const set=(id,x)=>{$('#'+id).value=x;};set('rstate','Karnataka');set('rcity','Bengaluru');set('lname2','Ramesh Rao');set('lmob','9876543210');set('tname','Priya Sharma');set('tmob','9123456780');set('raddr','Flat 204, Lake View Apartments, HSR Layout, Bengaluru 560102');set('rrent','25000');set('rdep','100000');
 $$('.fixg:not(.terms) input').forEach(x=>x.checked=['Fans','Lights','Geyser','Wardrobe','Modular kitchen'].includes(x.value));$$('.terms input').forEach(x=>x.checked=['pets','paint'].includes(x.dataset.term));draft();$('#preview').scrollIntoView({behavior:'smooth'});});
// --- share draft summary ---
$('#rshare').addEventListener('click',()=>{const t=`Rent agreement draft (${kind()})\n${v('raddr')||'Property address'}\nLandlord: ${v('lname2')||'-'}\nTenant: ${v('tname')||'-'}\nRent: ${inr(v('rrent'))||'-'} per month, deposit ${inr(v('rdep'))||'-'}\nFrom ${fmtD(v('rstart'))||'-'} for ${v('rdur')} months, notice ${v('rnotice')} month(s), lock-in ${v('rlock')} months\nMade on ${location.origin}${location.pathname}`;window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener');});
// --- plan buttons pick delivery ---
$$('[data-plan]').forEach(b=>b.addEventListener('click',()=>{const r=$(`input[name=deliv][value="${b.dataset.plan}"]`);if(r)r.checked=true;go(1);save();}));
// hide the mobile 'Make my rent agreement' bar while the form is on screen
if('IntersectionObserver' in window){const st=$('.rsticky');new IntersectionObserver(es=>es.forEach(en=>st.classList.toggle('off',en.isIntersecting))).observe($('#rb'));}
restore();go(1);draft();
}
</script>'''

rent_entry = BY.get('rent-agreement')
if rent_entry is not None:
    rent_entry['link'] = 'rent-agreement.html'
    rent_entry['keep_pages'] = True
