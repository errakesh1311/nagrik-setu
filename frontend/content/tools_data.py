APY = {18:[42,84,126,168,210],19:[46,92,138,183,228],20:[50,100,150,198,248],21:[54,108,162,215,269],22:[59,117,177,234,292],23:[64,127,192,254,318],24:[70,139,208,277,346],25:[76,151,226,301,376],26:[82,164,246,327,409],27:[90,178,268,356,446],28:[97,194,292,388,485],29:[106,212,318,423,529],30:[116,231,347,462,577],31:[126,252,379,504,630],32:[138,276,414,551,689],33:[151,302,453,602,752],34:[165,330,495,659,824],35:[181,362,543,722,902],36:[198,396,594,792,990],37:[218,436,654,870,1087],38:[240,480,720,957,1196],39:[264,528,792,1054,1318],40:[291,582,873,1164,1454]}

# Each tool: slug, name, short, icon key (category), form html, script (plain JS; uses $ helpers defined in wrapper)
TOOLS = []
def tool(slug, name, short, cat, form, js, note):
    TOOLS.append(dict(slug=slug, name=name, short=short, cat=cat, form=form, js=js, note=note))

tool('tax-regime', 'Old vs new tax regime calculator', 'Compare your tax under both regimes for FY 2026-27 and see which saves more, plus deductions you may be missing.', 'Money',
'''<div class="fld"><label for="age">Your age</label><select id="age"><option value="0">Below 60</option><option value="1">60 to 79</option><option value="2">80 or above</option></select></div>
<div class="fld"><label for="sal">Income type</label><select id="sal"><option value="1">Salaried or pensioner</option><option value="0">Business or other income only</option></select></div>
<div class="fld"><label for="inc">Total annual income (₹)</label><input id="inc" type="number" inputmode="numeric" value="1500000" min="0"></div>
<h3 style="margin-top:18px">Deductions (old regime only)</h3><p class="note" style="margin-top:-6px">Leave 0 if you don't have them.</p>
<div class="row2"><div class="fld"><label for="d80c">80C (PF, PPF, ELSS, LIC)</label><input id="d80c" type="number" inputmode="numeric" value="150000" min="0"></div><div class="fld"><label for="d80d">80D health insurance</label><input id="d80d" type="number" inputmode="numeric" value="25000" min="0"></div></div>
<div class="row2"><div class="fld"><label for="hra">HRA exemption</label><input id="hra" type="number" inputmode="numeric" value="0" min="0"></div><div class="fld"><label for="hl">Home loan interest</label><input id="hl" type="number" inputmode="numeric" value="0" min="0"></div></div>
<div class="row2"><div class="fld"><label for="nps">NPS 80CCD(1B)</label><input id="nps" type="number" inputmode="numeric" value="0" min="0"></div><div class="fld"><label for="oth">Other deductions</label><input id="oth" type="number" inputmode="numeric" value="0" min="0"></div></div>''',
r'''
const slab=(x,b)=>{let t=0,prev=0;for(const [lim,r] of b){if(x>prev){t+=(Math.min(x,lim)-prev)*r;}prev=lim;}return t;};
const surch=(ti,tax,cap)=>{let r=0;if(ti>5e7)r=cap?0.25:0.37;else if(ti>2e7)r=0.25;else if(ti>1e7)r=0.15;else if(ti>5e6)r=0.10;return tax*r;};
const v=id=>Math.max(0,parseFloat($('#'+id).value)||0);
const calc=()=>{
 const age=+$('#age').value, sal=$('#sal').value==='1', inc=v('inc');
 // new regime
 let tiN=Math.max(0,inc-(sal?75000:0));
 let tN=slab(tiN,[[4e5,0],[8e5,.05],[12e5,.10],[16e5,.15],[20e5,.20],[24e5,.25],[Infinity,.30]]);
 if(tiN<=12e5)tN=0; else tN=Math.min(tN,tiN-12e5);
 tN+=surch(tiN,tN,true); tN*=1.04;
 // old regime
 const cap={d80c:15e4,hl:2e5,nps:5e4};
 const ded=Math.min(v('d80c'),cap.d80c)+v('d80d')+v('hra')+Math.min(v('hl'),cap.hl)+Math.min(v('nps'),cap.nps)+v('oth');
 let tiO=Math.max(0,inc-(sal?50000:0)-ded);
 const base=[2.5e5,3e5,5e5][age];
 let tO=slab(tiO,[[base,0],[5e5,.05],[10e5,.20],[Infinity,.30]]);
 if(tiO<=5e5)tO=0;
 tO+=surch(tiO,tO,false); tO*=1.04;
 const best=tN<=tO?'New regime':'Old regime', save=Math.abs(tO-tN);
 const tips=[];
 if(v('d80c')<15e4)tips.push(`You can still invest ${inr(15e4-v('d80c'))} more under 80C (old regime).`);
 if(v('d80d')===0)tips.push('Health insurance premium can be deducted under 80D (old regime).');
 if(v('nps')<5e4)tips.push(`Extra NPS contribution up to ${inr(5e4-v('nps'))} is deductible under 80CCD(1B) (old regime).`);
 out(`<div class="rtag">${best} saves more</div><div class="big2">${inr(save)}</div><p class="rsub">Estimated yearly saving with the ${best.toLowerCase()}</p>
 <div class="bars"><div><span>New regime</span><b>${inr(tN)}</b><i style="width:${pct(tN,Math.max(tN,tO))}%"></i></div><div><span>Old regime</span><b>${inr(tO)}</b><i style="width:${pct(tO,Math.max(tN,tO))}%"></i></div></div>
 <p class="rsub">Taxable income: new ${inr(tiN)}, old ${inr(tiO)}. Includes 4% cess.</p>
 ${tips.length&&tN>tO?'':''}${tips.length?'<h4>Deductions you may be missing</h4><ul>'+tips.map(t=>`<li>${t}</li>`).join('')+'</ul>':''}`);
};
''', 'Estimate for FY 2026-27 using standard slabs, rebate under section 87A and 4% cess. It doesn\'t cover special-rate income like capital gains. Confirm with a tax professional before filing.')

tool('gst-eligibility', 'GST registration eligibility checker', 'Answer a few questions to see if your business must register for GST.', 'Business',
'''<div class="fld"><label for="sup">What do you sell?</label><select id="sup"><option value="g">Goods</option><option value="s">Services</option><option value="b">Both</option></select></div>
<div class="fld"><label for="to">Expected yearly turnover (₹)</label><input id="to" type="number" inputmode="numeric" value="1500000" min="0"></div>
<div class="fld"><label for="sc">Is your business in a special category state?</label><select id="sc"><option value="0">No</option><option value="1">Yes (most North-Eastern states and a few others)</option></select></div>
<div class="fld"><label for="inter">Do you sell goods to other states?</label><select id="inter"><option value="0">No</option><option value="1">Yes</option></select></div>
<div class="fld"><label for="eco">Do you sell through Amazon, Flipkart or similar marketplaces?</label><select id="eco"><option value="0">No</option><option value="1">Yes</option></select></div>''',
r'''
const calc=()=>{
 const sup=$('#sup').value, to=Math.max(0,parseFloat($('#to').value)||0), sc=$('#sc').value==='1', inter=$('#inter').value==='1', eco=$('#eco').value==='1';
 const lim=sup==='s'?(sc?1e6:2e6):(sc?2e6:4e6);
 const why=[];
 if(to>lim)why.push(`Your turnover is above the ${inr(lim)} limit for ${sup==='s'?'services':'goods'}${sc?' in special category states':''}.`);
 if(inter&&sup!=='s')why.push('Selling goods to other states usually needs GST registration, whatever your turnover.');
 if(eco&&sup!=='s')why.push('Selling goods on e-commerce marketplaces usually needs GST registration. Some small sellers within one state may be exempt under newer rules.');
 const must=why.length>0;
 out(`<div class="rtag ${must?'warn':'okk'}">${must?'Registration likely required':'Registration likely not required'}</div>
 <div class="big2">${must?'Register for GST':'Optional'}</div>
 ${must?'<ul>'+why.map(w=>`<li>${w}</li>`).join('')+'</ul>':`<p class="rsub">Your turnover is under the ${inr(lim)} limit and none of the compulsory cases apply. You can still register voluntarily to claim input tax credit or sell to businesses that need GST invoices.</p>`}
 <a class="btn y" href="service-gst-registration.html" style="margin-top:12px">GST registration help →</a>`);
};
''', 'General GST rules: ₹40 lakh for goods and ₹20 lakh for services in most states, lower in special category states. Exact limits vary by state and business type. Confirm on the GST portal or with a professional.')

tool('apy-calculator', 'Atal Pension Yojana calculator', 'Find your monthly APY contribution for the pension you want, and how much you\'ll pay in total.', 'Schemes',
'''<div class="fld"><label for="aage">Your age today</label><select id="aage"></select></div>
<div class="fld"><label for="pen">Monthly pension you want at 60</label><select id="pen"><option value="0">₹1,000</option><option value="1">₹2,000</option><option value="2">₹3,000</option><option value="3">₹4,000</option><option value="4" selected>₹5,000</option></select></div>''',
r'''
$('#aage').innerHTML=Object.keys(APY).map(a=>`<option ${a==='25'?'selected':''}>${a}</option>`).join('');
const calc=()=>{
 const a=+$('#aage').value, p=+$('#pen').value, m=APY[a][p], yrs=60-a, pen=(p+1)*1000;
 out(`<div class="rtag okk">Monthly contribution</div><div class="big2">${inr(m)}</div><p class="rsub">for a pension of ${inr(pen)} a month from age 60</p>
 <div class="kv"><span>Years of contribution</span><b>${yrs} years</b><span>Total you'll pay (approx.)</span><b>${inr(m*12*yrs)}</b><span>Pension per year from 60</span><b>${inr(pen*12)}</b><span>Indicative amount to nominee</span><b>${inr(170000*(p+1))}</b></div>
 <a class="btn y" href="service-atal-pension-yojana.html" style="margin-top:12px">Help joining APY →</a>`);
};
''', 'Contribution figures from the official APY chart. Income tax payers can\'t join APY. Amounts are indicative; your bank confirms the exact figure.')

tool('document-advisor', 'Document advisor', 'Tell us a little about yourself and get a personal list of the IDs and documents you should have.', 'Identity',
'''<div class="row2"><div class="fld"><label for="dage">Age</label><input id="dage" type="number" inputmode="numeric" value="28" min="0" max="110"></div><div class="fld"><label for="dg">Gender</label><select id="dg"><option value="m">Male</option><option value="f">Female</option><option value="o">Other</option></select></div></div>
<div class="fld"><label for="occ">Occupation</label><select id="occ"><option value="sal">Salaried (private or government)</option><option value="biz">Business owner or self-employed</option><option value="gig">Gig, delivery or unorganised worker</option><option value="farm">Farmer</option><option value="stu">Student</option><option value="home">Homemaker</option><option value="ret">Retired</option></select></div>
<div class="fld"><label class="chk" style="font-weight:500"><input type="checkbox" id="veh"> I own or drive a vehicle</label><label class="chk" style="font-weight:500"><input type="checkbox" id="abr"> I travel or plan to travel abroad</label><label class="chk" style="font-weight:500"><input type="checkbox" id="dis"> I have a disability</label><label class="chk" style="font-weight:500"><input type="checkbox" id="girl"> I have a daughter under 10</label></div>''',
r'''
const calc=()=>{
 const a=Math.max(0,+$('#dage').value||0), g=$('#dg').value, o=$('#occ').value, ck=id=>$('#'+id).checked;
 const L=[];const add=(n,why,u)=>L.push({n,why,u});
 add('Aadhaar','Basic ID for almost every service','service-aadhaar-address-update.html');
 if(a>=18||o!=='stu')add('PAN card','Needed for bank accounts, tax, investments and big transactions','service-pan-card-new.html');
 if(a>=18){add('Voter ID','Your right to vote, also accepted as ID','service-voter-id-new.html');add('PAN–Aadhaar link','Keeps your PAN active','service-pan-aadhaar-link.html');}
 if(a<18)add('Birth certificate','Needed for school, passport and Aadhaar','service-birth-certificate.html');
 add('ABHA health ID','Keeps your health records in one place','service-abha-health-card.html');
 if(o==='stu'){add('APAAR ID','Your lifelong academic record','service-apaar-id.html');add('Income certificate','Often needed for scholarships and fee concessions','service-income-certificate.html');}
 if(ck('veh')){if(a>=16)add('Driving licence','Must for driving','service-learner-licence.html');add('RC, insurance and PUC','Keep them valid and carry digital copies','service-duplicate-rc.html');add('HSRP plate','Needed for older vehicles in many states','hsrp.html');}
 if(ck('abr'))add('Passport','For international travel','service-passport-fresh.html');
 if(o==='biz'){add('Udyam registration','MSME benefits and easier loans','service-udyam-registration.html');add('GST registration','If your turnover crosses the limit or you sell interstate','service-gst-registration.html');}
 if(o==='gig'&&a>=16&&a<=59)add('e-Shram card','National ID for unorganised and platform workers','service-e-shram-card.html');
 if(o==='farm')add('PM-KISAN registration','₹6,000 a year for landholding farmers','service-pm-kisan.html');
 if(a>=18&&a<=40&&o!=='sal')add('Atal Pension Yojana','Guaranteed pension from 60','service-atal-pension-yojana.html');
 if(a>=18&&a<=70)add('PM Suraksha Bima','Low-cost accident cover through your bank','service-pm-suraksha-bima.html');
 if(a>=70)add('Ayushman card','Free treatment cover for citizens 70+','service-ayushman-card.html');
 if(ck('dis'))add('UDID card','Disability ID for benefits and concessions','service-udid-card.html');
 if(ck('girl'))add('Sukanya Samriddhi account','Savings scheme for your daughter','service-sukanya-samriddhi.html');
 if(o==='sal'||o==='biz')add('ITR filing','File every year for refunds, loans and visas','service-itr-filing.html');
 out(`<div class="rtag okk">${L.length} documents for you</div><ol class="dl">${L.map(x=>`<li><a href="${x.u}"><b>${x.n}</b><span>${x.why}</span></a></li>`).join('')}</ol>`);
};
''', 'A general checklist based on common needs. Your exact requirements depend on your situation and state.')

tool('udyam-calculator', 'Udyam (MSME) classification calculator', 'Find out if your business is micro, small or medium, and the benefits that come with it.', 'Business',
'''<div class="fld"><label for="inv">Investment in plant, machinery or equipment (₹ crore)</label><input id="inv" type="number" inputmode="decimal" value="0.5" min="0" step="0.1"></div>
<div class="fld"><label for="tov">Annual turnover (₹ crore)</label><input id="tov" type="number" inputmode="decimal" value="3" min="0" step="0.1"></div>''',
r'''
const calc=()=>{
 const i=Math.max(0,parseFloat($('#inv').value)||0), t=Math.max(0,parseFloat($('#tov').value)||0);
 let c='Large enterprise (not MSME)';
 if(i<=2.5&&t<=10)c='Micro enterprise'; else if(i<=25&&t<=100)c='Small enterprise'; else if(i<=125&&t<=500)c='Medium enterprise';
 const msme=!c.startsWith('Large');
 const b=['Priority-sector bank lending','Collateral-free loans under the credit guarantee scheme (CGTMSE)','Protection against delayed payments from buyers','Access to many central and state subsidy schemes'];
 if(c.startsWith('Micro')||c.startsWith('Small'))b.push('Benefits in government tenders, like exemption from earnest money deposit');
 out(`<div class="rtag ${msme?'okk':'warn'}">Your category</div><div class="big2">${c}</div>
 ${msme?'<h4>Benefits you can use</h4><ul>'+b.map(x=>`<li>${x}</li>`).join('')+'</ul><a class="btn y" href="service-udyam-registration.html" style="margin-top:12px">Get Udyam registration →</a>':'<p class="rsub">Your investment or turnover is above the MSME limits.</p>'}`);
};
''', 'Limits in force from 1 April 2025: micro up to ₹2.5 crore investment and ₹10 crore turnover; small up to ₹25 crore and ₹100 crore; medium up to ₹125 crore and ₹500 crore.')

tool('gig-worker-benefits', 'Gig worker benefits finder', 'For delivery, ride and platform workers: see which government IDs and benefits you should apply for.', 'Schemes',
'''<div class="fld"><label for="gage">Your age</label><input id="gage" type="number" inputmode="numeric" value="26" min="14" max="80"></div>
<div class="fld"><label for="gw">Your work</label><select id="gw"><option>Food or grocery delivery</option><option>Cab or bike taxi</option><option>Online freelance work</option><option>Home services</option><option>Other gig or daily-wage work</option></select></div>
<div class="fld"><label class="chk" style="font-weight:500"><input type="checkbox" id="epf"> I'm an EPFO or ESIC member</label><label class="chk" style="font-weight:500"><input type="checkbox" id="itp"> I pay income tax</label><label class="chk" style="font-weight:500"><input type="checkbox" id="bank" checked> I have a bank account</label><label class="chk" style="font-weight:500"><input type="checkbox" id="lowinc"> I earn ₹15,000 a month or less</label></div>''',
r'''
const calc=()=>{
 const a=+$('#gage').value||0, epf=$('#epf').checked, itp=$('#itp').checked, bank=$('#bank').checked, low=$('#lowinc').checked;
 const L=[];const add=(n,why,u)=>L.push({n,why,u});
 if(a>=16&&a<=59&&!epf&&!itp)add('e-Shram card','Free national ID for unorganised and platform workers. It\'s the first step to the gig worker health cover under Ayushman Bharat.','service-e-shram-card.html');
 add('Ayushman Bharat health cover','The government has announced PM-JAY health cover for platform workers registered on e-Shram, being rolled out.','service-ayushman-card.html');
 if(!bank)add('Bank account (Jan Dhan)','A zero-balance account is the base for every benefit','schemes.html');
 if(bank&&a>=18&&a<=70)add('PM Suraksha Bima','Accident cover through your bank for a small yearly premium','service-pm-suraksha-bima.html');
 if(bank&&a>=18&&a<=50)add('PM Jeevan Jyoti Bima','Life cover through your bank','service-pm-suraksha-bima.html');
 if(bank&&a>=18&&a<=40&&!itp)add('Atal Pension Yojana','Guaranteed pension from 60','service-atal-pension-yojana.html');
 if(a>=18&&a<=40&&low&&!epf)add('PM Shram Yogi Maandhan','Pension of ₹3,000 a month from 60 for low-income unorganised workers','schemes.html');
 add('ABHA health ID','Keeps hospital records together','service-abha-health-card.html');
 if(a>=18)add('Driving licence','Essential for delivery and ride work','service-learner-licence.html');
 out(`<div class="rtag okk">${L.length} things to apply for</div><ol class="dl">${L.map(x=>`<li><a href="${x.u}"><b>${x.n}</b><span>${x.why}</span></a></li>`).join('')}</ol>`);
};
''', 'Based on published eligibility rules. Benefits for platform workers are being rolled out in phases; check the official portals for the latest status.')

tool('fssai-checker', 'FSSAI licence checker', 'Answer 3 questions to know whether you need FSSAI basic registration, a state licence or a central licence.', 'Business',
'''<div class="fld"><label for="ft">Annual turnover (₹)</label><input id="ft" type="number" inputmode="numeric" value="800000" min="0"></div>
<div class="fld"><label for="fa">What do you do?</label><select id="fa"><option value="home">Home kitchen, small bakery or tiffin</option><option value="rest">Restaurant, café or cloud kitchen</option><option value="retail">Shop or retailer</option><option value="mfg">Manufacturing or processing</option><option value="imp">Import or export of food</option><option value="eco">Selling food online as a platform</option></select></div>
<div class="fld"><label for="fm">Do you operate in more than one state?</label><select id="fm"><option value="0">No</option><option value="1">Yes</option></select></div>''',
r'''
const calc=()=>{
 const t=Math.max(0,parseFloat($('#ft').value)||0), a=$('#fa').value, m=$('#fm').value==='1';
 let r='Basic registration', why='Your turnover is up to ₹12 lakh.';
 if(a==='imp'||a==='eco'){r='Central licence';why='Importers, exporters and food e-commerce platforms need a central licence.';}
 else if(t>2e8){r='Central licence';why='Turnover above ₹20 crore needs a central licence.';}
 else if(t>12e5){r='State licence';why='Turnover between ₹12 lakh and ₹20 crore usually needs a state licence.';}
 out(`<div class="rtag okk">You likely need</div><div class="big2">${r}</div><p class="rsub">${why}</p>${m&&r!=='Central licence'?'<p class="rsub">Operating in several states may need a central licence for your head office. Check on FoSCoS.</p>':''}<a class="btn y" href="service-fssai-registration.html" style="margin-top:12px">FSSAI help →</a>`);
};
''', 'General FSSAI thresholds. Some food categories and capacities have special rules. Confirm on the FoSCoS portal.')

tool('vehicle-compliance', 'Vehicle compliance checker', 'RC, insurance, PUC, HSRP, challans, road tax and FASTag: check if your vehicle is fully compliant.', 'Transport',
'''<div class="fld"><label for="vt">Vehicle type</label><select id="vt"><option value="4">Car or other 4-wheeler</option><option value="2">Two-wheeler</option></select></div>
<p class="note">Tick everything that's true for your vehicle today:</p>
<div class="fld"><label class="chk" style="font-weight:500"><input type="checkbox" id="c1" checked> RC is valid and in my name</label><label class="chk" style="font-weight:500"><input type="checkbox" id="c2" checked> Insurance is active</label><label class="chk" style="font-weight:500"><input type="checkbox" id="c3"> PUC certificate is valid</label><label class="chk" style="font-weight:500"><input type="checkbox" id="c4"> HSRP plate is fitted</label><label class="chk" style="font-weight:500"><input type="checkbox" id="c5" checked> No pending traffic challans</label><label class="chk" style="font-weight:500"><input type="checkbox" id="c6" checked> Road tax is paid</label><label class="chk" style="font-weight:500" id="fl"><input type="checkbox" id="c7"> FASTag is active with KYC done</label></div>''',
r'''
const calc=()=>{
 const four=$('#vt').value==='4'; $('#fl').style.display=four?'':'none';
 const items=[['c1','RC in your name','Transfer ownership or get a duplicate RC','service-rc-ownership-transfer.html'],['c2','Active insurance','Third-party insurance is compulsory. Renew it with any insurer.',null],['c3','Valid PUC','Get a PUC test at an authorised centre',null],['c4','HSRP plate','Book an HSRP fitment slot','hsrp.html'],['c5','No pending challans','Check and pay challans online','service-echallan-payment.html'],['c6','Road tax paid','Pay pending road tax at your state transport portal',null]];
 if(four)items.push(['c7','FASTag with KYC','Update FASTag KYC with your bank','service-fastag-kyc.html']);
 const bad=items.filter(x=>!$('#'+x[0]).checked), score=Math.round((items.length-bad.length)/items.length*100);
 out(`<div class="rtag ${bad.length?'warn':'okk'}">Compliance score</div><div class="big2">${score}%</div><div class="meter"><i style="width:${score}%"></i></div>
 ${bad.length?'<h4>Fix these</h4><ol class="dl">'+bad.map(x=>`<li>${x[3]?`<a href="${x[3]}">`:'<div>'}<b>${x[1]}</b><span>${x[2]}</span>${x[3]?'</a>':'</div>'}</li>`).join('')+'</ol>':'<p class="rsub">Your vehicle looks fully compliant. Keep digital copies in DigiLocker or mParivahan.</p>'}`);
};
''', 'A self-check based on common requirements. Rules like HSRP deadlines differ by state.')
