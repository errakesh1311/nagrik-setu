# Aadhaar eSign is sold only when the backend has ESIGN_ENABLED=true. Set this True at the same time.
ESIGN_LIVE = False
ESOON = '' if ESIGN_LIVE else ' <span class="soon">Coming soon</span>'
# v7: rent agreement landing page (guide + sticky start card) and a full-screen builder with a live A4 preview.
# All wording is our own. The builder logic lives in assets/rent.js.

# Our service fees, in rupees (None shows "Price on request"). Keep in step with
# backend/src/lib/pricing.js: base = drafting 349 + platform 49; doorstep add-on 149.
# Registration fees vary by state and appointment, so that plan stays on request.
RENT_FEES = {'start': 398, 'pdf': 398, 'doorstep': 398 + 149, 'registered': None}
fee = lambda k: f"₹{RENT_FEES[k]:,}" if RENT_FEES.get(k) else ''
CREATE = 'rent-agreement-create.html'
_SV = lambda d: f'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
RI = {
 'live': _SV('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
 'stamp': _SV('<path d="M9 3h6v5l3 3H6l3-3z"/><path d="M5 14h14v3H5zM4 21h16"/>'),
 'truck': _SV('<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
 'lock': _SV('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
 'bulb': _SV('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>'),
 'check': _SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
 'finger': _SV('<path d="M6.5 7.5A7 7 0 0 1 19 11v1.5"/><path d="M4.5 12a7.5 7.5 0 0 1 .6-3"/><path d="M8 18.5A10 10 0 0 0 9 12a3 3 0 0 1 6 0v1"/><path d="M12 12v1.5a13 13 0 0 1-2 7"/><path d="M15 16a17 17 0 0 1-1.2 4.5"/><path d="M18.6 16.5a20 20 0 0 1-.6 2.5"/><path d="M5 15.5a6 6 0 0 0 .6-2.5V12"/>'),
}

RENT_FAQS = [
 ("Is an online rent agreement legally valid?", "Yes. What makes it valid is not where it was typed but how it is executed: it must be on e-stamp or stamp paper of the right value for your state, signed by the landlord, the tenant and two witnesses, and registered where the law requires it."),
 ("What's the difference between a rent agreement and a lease deed?", "People use the words loosely. In practice, a rent agreement usually means a short tenancy of up to 11 months, while a lease deed is for 12 months or more and has to be registered with the sub-registrar."),
 ("Will I get a printed copy?", "Yes, if you pick the doorstep option. We print the agreement on stamp paper and deliver it for signing. You can also choose a stamped PDF if a soft copy is enough for you."),
 ("Can I change the clauses?", "Yes. Everything you type appears in the draft straight away, and you can add your own clauses in the Terms step. Our team can also change wording after you send the draft, before anything is stamped."),
 ("Can there be more than one tenant or landlord?", "Yes. Add up to four landlords and four tenants. Flatmates usually prefer to be named separately so that each one is bound by the agreement."),
 ("Why are most rent agreements made for 11 months?", "A lease of 12 months or more has to be registered under the Registration Act, which means more stamp duty, a registration fee and a visit to the sub-registrar. An 11-month agreement avoids compulsory registration in most states."),
 ("What notice period is normal?", "One month is the most common, for both sides. Commercial leases often use two or three months. You can pick 1, 2 or 3 months in the builder."),
 ("What documents are needed?", "ID and address proof of every landlord and tenant, the full property address, and the names and addresses of two witnesses. For registration, both parties also need to be present in person or through e-registration where the state allows it."),
 ("How much security deposit can a landlord take?", "Under the Model Tenancy Act, the limit is two months' rent for homes and six months' rent for commercial premises. It applies only in states that have adopted a law based on it. Elsewhere, the deposit is whatever both sides agree."),
 ("Is stamp duty the same as the registration fee?", "No. Stamp duty is a tax on the document and is paid on almost every rent agreement. The registration fee is a separate charge paid only when the agreement is registered with the sub-registrar."),
 ("What if stamp duty is not paid?", "An unstamped or under-stamped agreement can't be relied on as evidence until the duty and a penalty are paid. It may also be rejected as address proof by banks and government offices."),
 ("Is e-stamp paper the same as physical stamp paper?", "Yes, it does the same job. An e-stamp certificate is generated online with a unique number that anyone can verify, and it's now the usual method in most states."),
 ("Do we need witnesses?", "Yes. Two adult witnesses should sign the agreement, with their names and addresses. They don't need to be related to either side."),
 ("Can an NRI landlord sign from abroad?", "Yes. The NRI landlord can sign through a person holding a valid power of attorney in India, or sign the agreement abroad and send it back. Tenants paying rent to an NRI landlord also have to deduct tax at source."),
 ("Is an agreement signed with Aadhaar eSign valid?", "Yes. An Aadhaar-based electronic signature from a licensed eSign provider is recognised under the Information Technology Act, 2000, the same as a handwritten signature. It is best suited to agreements that don't need registration."),
 ("Does everyone need Aadhaar to eSign?", "Each person signing online needs an Aadhaar number with a working linked mobile number for the OTP. Anyone who can't do that can sign a printed copy instead, using doorstep delivery."),
 ("Do I need to share my Aadhaar number here?", "No. The builder only asks which ID each person will use. The ID number is written in at the time of signing. We never ask for OTPs or passwords."),
 ("How long does it take?", "Filling the builder takes a few minutes. Once you send it, we usually share the checked draft the same day, and the stamped copy follows after you approve it."),
]

STATES_TBL = [
 ("Maharashtra", "Yes. Leave and licence agreements must be registered, whatever the term. Online e-registration is available.", "igrmaharashtra.gov.in"),
 ("Delhi", "No, if under 12 months. e-Stamp of the right value is enough.", "shcilestamp.com"),
 ("Karnataka", "No, if under 12 months.", "igr.karnataka.gov.in"),
 ("Tamil Nadu", "The state's 2017 tenancy law asks for tenancy agreements to be registered with the Rent Authority.", "tnreginet.gov.in"),
 ("Uttar Pradesh", "No registration under 12 months, but the state's 2021 tenancy law requires the Rent Authority to be informed.", "igrsup.gov.in"),
 ("Telangana", "No, if under 12 months.", "registration.telangana.gov.in"),
 ("Haryana", "No, if under 12 months.", "egrashry.nic.in"),
 ("West Bengal", "No, if under 12 months.", "wbregistration.gov.in"),
 ("Gujarat", "No, if under 12 months.", "garvi.gujarat.gov.in"),
]

TOC = [('what','What is a rent agreement?'),('rules','Rent agreement rules in 2026'),('mta','Model Tenancy Act, 2021',1),('estamp','e-Stamping',1),
       ('duty','Stamp duty and registration: state by state'),('regnot','Registered vs notarised rent agreement'),('esign','eSign via Aadhaar'),('how','How to make a rent agreement online'),
       ('sample','Rent agreement sample format'),('clauses','Important clauses in a rent agreement'),('why11','Why most rent agreements are for 11 months'),
       ('special','Rent agreements in special situations'),('price','Price'),('faq','Frequently asked questions')]

import random as _rnd_mod
def estamp_svg():
    W, H = 340, 452
    rnd = _rnd_mod.Random(7)
    o = []
    o.append(f'<svg class="estsvg" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sample e-stamp certificate, for illustration only">')
    o.append('''<defs>
 <pattern id="gq" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 7 Q3.5 0 7 7 T14 7" fill="none" stroke="#b9a7b0" stroke-width=".7"/><path d="M0 7 Q3.5 14 7 7 T14 7" fill="none" stroke="#cfc2c8" stroke-width=".6"/><circle cx="7" cy="7" r="1.1" fill="none" stroke="#bda9b3" stroke-width=".5"/></pattern>
 <pattern id="gq2" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 5h10M5 0v10" stroke="#ece4e8" stroke-width=".5"/></pattern>
 <radialGradient id="pk" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#fffdfd"/><stop offset="1" stop-color="#fbf3f6"/></radialGradient>
</defs>''')
    # paper + guilloche frame
    o.append(f'<rect x="0" y="0" width="{W}" height="{H}" rx="6" fill="#fff"/>')
    o.append(f'<rect x="6" y="6" width="{W-12}" height="{H-12}" fill="url(#gq)"/>')
    o.append(f'<rect x="20" y="20" width="{W-40}" height="{H-40}" fill="url(#pk)" stroke="#a89aa1" stroke-width="1"/>')
    o.append(f'<rect x="20" y="20" width="{W-40}" height="{H-40}" fill="url(#gq2)" opacity=".7"/>')
    # corner rosettes
    for cx, cy in ((20,20),(W-20,20),(20,H-20),(W-20,H-20)):
        o.append(f'<g transform="translate({cx} {cy})">' + ''.join(f'<ellipse rx="13" ry="5" fill="none" stroke="#a38f99" stroke-width=".6" transform="rotate({a})"/>' for a in range(0,180,22)) + '<circle r="2.4" fill="#a38f99"/></g>')
    # header: abstract round seal (not an emblem), title, value
    o.append('<g transform="translate(58 58)">' + ''.join(f'<line x1="0" y1="-17" x2="0" y2="-21" stroke="#6b5a63" stroke-width="1.2" transform="rotate({a})"/>' for a in range(0,360,15)) +
             '<circle r="15" fill="none" stroke="#6b5a63" stroke-width="1.3"/><circle r="11" fill="none" stroke="#6b5a63" stroke-width=".6"/><text y="4.5" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#4a3b43">₹</text></g>')
    o.append(f'<text x="{W/2+14}" y="52" text-anchor="middle" font-family="Arial,sans-serif" font-size="11.5" font-weight="700" fill="#222" letter-spacing=".5">e-STAMP CERTIFICATE</text>')
    o.append(f'<text x="{W/2+14}" y="68" text-anchor="middle" font-family="Arial,sans-serif" font-size="9" font-weight="700" fill="#222" text-decoration="underline">Specimen for illustration</text>')
    o.append(f'<text x="{W-34}" y="84" text-anchor="end" font-family="Arial,sans-serif" font-size="9" fill="#444">₹100</text>')
    o.append(f'<line x1="30" y1="90" x2="{W-30}" y2="90" stroke="#8d7c85" stroke-width="1.4"/><line x1="30" y1="93" x2="{W-30}" y2="93" stroke="#cbbfc5" stroke-width=".6"/>')
    o.append(f'<text x="{W/2}" y="104" text-anchor="middle" font-family="Arial,sans-serif" font-size="6.5" font-weight="700" fill="#333">e-Stamp</text>')
    # vertical value strip on the right
    o.append(f'<text transform="translate({W-28} 118) rotate(90)" font-family="Arial,sans-serif" font-size="5.5" fill="#9a8a92" letter-spacing="1">₹100 · ₹100 · ₹100 · ₹100 · ₹100</text>')
    rows = [("Certificate No.","IN-XX00000000000000000X"),("Certificate Issued Date","16-Dec-2026 10:30 AM"),("Account Reference","SAMPLE / NOT VALID"),
            ("Unique Doc. Reference","SAMPLE-0000000000000"),("Purchased by","RAMESH RAO"),("Description of Document","Rent agreement"),
            ("Property Description","Flat 204, HSR Layout"),("Consideration Price (Rs.)","0 (Zero)"),("First Party","RAMESH RAO"),
            ("Second Party","PRIYA SHARMA"),("Stamp Duty Paid By","PRIYA SHARMA"),("Stamp Duty Amount(Rs.)","100 (One Hundred only)")]
    y = 124
    for l, v in rows:
        o.append(f'<text x="34" y="{y}" font-family="Arial,sans-serif" font-size="6.2" fill="#333">{l}</text><text x="128" y="{y}" font-family="Arial,sans-serif" font-size="6.2" fill="#333">:</text><text x="136" y="{y}" font-family="Arial,sans-serif" font-size="6.2" fill="#111">{v}</text>')
        y += 13.5 if l not in ("Property Description","Consideration Price (Rs.)") else 16
    # faint centre rosette behind the text
    o.append(f'<g transform="translate({W/2+30} 200)" opacity=".13">' + ''.join(f'<ellipse rx="46" ry="15" fill="none" stroke="#6b5a63" stroke-width=".8" transform="rotate({a})"/>' for a in range(0,180,15)) + '</g>')
    # QR-like block (random pattern, encodes nothing)
    qx, qy, n, c = 40, 312, 21, 3.4
    cells = []
    for i in range(n):
        for j in range(n):
            finder = any(fi <= i < fi+7 and fj <= j < fj+7 for fi, fj in ((0,0),(0,n-7),(n-7,0)))
            if finder:
                fi = 0 if i < 7 else n-7; fj = 0 if j < 7 else n-7
                a, b = i-fi, j-fj
                on = a in (0,6) or b in (0,6) or (2 <= a <= 4 and 2 <= b <= 4)
            else:
                on = rnd.random() < .48
            if on: cells.append(f'M{qx+j*c:.1f} {qy+i*c:.1f}h{c}v{c}h-{c}z')
    o.append(f'<rect x="{qx-4}" y="{qy-4}" width="{n*c+8}" height="{n*c+8}" fill="#fff"/><path d="{"".join(cells)}" fill="#1c1c1c"/>')
    # note box
    o.append(f'<rect x="150" y="318" width="{W-184}" height="54" fill="#fff" stroke="#999" stroke-width=".6"/>')
    for k, t in enumerate(["SPECIMEN · NOT A VALID STAMP PAPER","Real e-stamp certificates carry a unique","number you can verify online.","IN-XX00000000000000000X"]):
        o.append(f'<text x="{150+(W-184)/2}" y="{332+k*11}" text-anchor="middle" font-family="Arial,sans-serif" font-size="{6.2 if k==0 else 5.6}" font-weight="{700 if k==0 else 400}" fill="{"#333" if k<3 else "#999"}">{t}</text>')
    o.append(f'<line x1="34" y1="394" x2="{W-34}" y2="394" stroke="#bbb" stroke-dasharray="2 2"/><text x="{W/2}" y="402" text-anchor="middle" font-family="Arial,sans-serif" font-size="4.6" fill="#999">Please write or type below this line</text>')
    for k in range(3):
        o.append(f'<rect x="34" y="{410+k*6}" width="{[220,180,120][k]}" height="2" fill="#d8d0d4"/>')
    # watermark
    o.append(f'<text x="{W/2}" y="{H/2+40}" text-anchor="middle" transform="rotate(-48 {W/2} {H/2+40})" font-family="Arial,sans-serif" font-size="31" fill="none" stroke="#3b5bdb" stroke-width=".9" opacity=".55" letter-spacing="1">Sample Stamp Paper</text>')
    o.append('</svg>')
    return ''.join(o)

_ESTAMP = estamp_svg()

def start_card(extra=''):
    return f'''<div class="rsc{extra}"><div class="rsch">Rent agreement with e-stamp paper</div>
  <div class="rscimg">{_ESTAMP}</div>
  <div class="rscb"><select data-rkind aria-label="Agreement type"><option value="Residential">Residential</option><option value="Commercial">Commercial</option></select>
  <a class="btn rgen" data-rgo href="{CREATE}">Generate rent agreement →</a>
  <p>No login needed · Saved on your device</p></div></div>'''

def rent_page():
    ld = [{"@context":"https://schema.org","@type":"Service","name":"Rent agreement with e-stamp paper","provider":{"@type":"Organization","name":"BharatScheme"},"areaServed":"IN"},
          {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in RENT_FAQS]}]
    h = head('Rent agreement online with e-stamp paper | BharatScheme',
             'Make a rent agreement online with e-stamp paper. See your draft build as you type, get it checked and stamped for your state, and delivered as a PDF or printed copy.',
             'rent-agreement.html', ''.join(f'<script type="application/ld+json">{json.dumps(x)}</script>' for x in ld), active='services')
    toc = ''.join(f'<li class="{"sub" if len(t)>2 else ""}"><a href="#{t[0]}">{e(t[1])}</a></li>' for t in TOC)
    states = ''.join(f'<tr><td data-l="State"><b>{e(s)}</b></td><td data-l="Registration">{e(r)}</td><td data-l="Official site"><a href="https://{p}" target="_blank" rel="noopener nofollow">{e(p)} ↗</a></td></tr>' for s,r,p in STATES_TBL)
    faqs = ''.join(f'<details><summary><span>{e(q)}</span><i aria-hidden="true"></i></summary><p>{e(a)}</p></details>' for q,a in RENT_FAQS)
    pv = href(BY['tenant-police-verification']) if 'tenant-police-verification' in BY else 'services.html'
    rel = ''.join(acard(x) for x in [a for a in A if a['svc'] in ('rent-agreement','tenant-police-verification','affidavit')][:3])
    h += f'''<section class="rh2"><div class="rh2glow"></div><div class="wrap rh2g">
 <div>
  <nav class="crumb"><a href="index.html">Home</a> › <a href="services.html">Services</a> › <span>Rent agreement</span></nav>
  <h1>Rent Agreement with e-Stamp Paper</h1>
  <p class="rh2p">{f"Starting from <b>{fee('start')}</b> + stamp duty" if fee('start') else "Clear upfront price · stamp duty at actual cost"}</p>
  <p class="rh2d">Make your rent agreement online and watch the draft build as you type. We check it, add e-stamp paper of the right value for your state, and send it as a PDF or a printed copy at your door.</p>
  <div class="rh2b"><span><i>📜</i>e-Stamp paper</span><span><i>🚚</i>Doorstep delivery</span><span class="rh2esb"><i>{RI['finger']}</i>eSign via Aadhaar{ESOON}</span></div>
  <div class="rh2s"><div><b>5 steps</b><span>short form, live draft</span></div><div><b>20+ clauses</b><span>from rent to repairs</span></div><div><b>All states</b><span>and union territories</span></div></div>
 </div><div></div>
</div></section>

<div class="wrap rbody">
 <article class="rart">
  <div class="rmcard">{start_card(' m')}</div>

  <div class="rfeat">
   <div><i>{RI['live']}</i><b>Watch it being written</b><p>Every answer drops straight into the agreement, so you read exactly what you'll sign.</p></div>
   <div><i>{RI['stamp']}</i><b>Right stamp duty, checked</b><p>We confirm the duty for your state before you pay, so the agreement holds up.</p></div>
   <div><i>{RI['finger']}</i><b>Sign online with Aadhaar eSign{ESOON}</b><p>Everyone signs with an OTP on their Aadhaar-linked mobile. Or get it printed at your door.</p></div>
   <div><i>{RI['lock']}</i><b>No Aadhaar number, no OTP</b><p>We only ask what goes in the agreement. Your draft stays on your device until you send it.</p></div>
  </div>

  <nav class="rtoc" aria-label="Table of contents"><b>Table of contents</b><ol>{toc}</ol></nav>

  <h2 id="what">What is a rent agreement?</h2>
  <p>A rent agreement is a written contract between the owner of a property (the landlord) and the person renting it (the tenant). It records the rent, the security deposit, how long the tenancy lasts, who pays for what, and how either side can end it.</p>
  <p>A proper agreement protects both sides. Tenants use it as address proof for Aadhaar, bank accounts, gas connections and passports, and as proof of rent for HRA. Landlords use it to show the terms the tenant agreed to if there's ever a dispute over rent, damage or vacating.</p>

  <h2 id="rules">Rent agreement rules in 2026</h2>
  <p>Renting in India is governed by a mix of central and state laws. The Registration Act decides when an agreement must be registered, the state's stamp law decides how much stamp duty is paid, and the state's rent or tenancy law decides things like eviction and deposits.</p>
  <h3 id="mta">Model Tenancy Act, 2021</h3>
  <p>The Model Tenancy Act is a template law released by the central government in 2021. It isn't automatically in force: each state has to pass its own law based on it. Its main ideas are that every tenancy should be in writing, deposits should be capped (two months' rent for homes, six months' for commercial premises), and disputes should go to a quick Rent Authority and Rent Court instead of the regular civil courts.</p>
  <p>A few states have tenancy laws on these lines. Uttar Pradesh and Assam passed new laws in 2021, and Tamil Nadu has had a similar law since 2017. Most other states still follow their older rent control laws, so check the rules for your state, or ask us.</p>
  <div class="rtip"><i>{RI['bulb']}</i><div><b>Good to know</b><p>Whatever your state, put every promise in writing: deposit refund, repairs, painting, notice. If it isn't in the agreement, it's hard to prove later.</p></div></div>
  <h3 id="estamp">e-Stamping</h3>
  <p>Most states have moved from paper stamps to e-stamping. An e-stamp certificate is generated online for the exact duty amount, carries a unique number that anyone can verify, and can't be forged or reused. The agreement is printed on or attached to this certificate and then signed.</p>

  <h2 id="duty">Stamp duty and registration: state by state</h2>
  <p>Stamp duty depends on the state, the rent, the deposit and the length of the agreement. Some states charge a small fixed amount for short agreements; others charge a percentage of the total rent. Rates change often, so we confirm the exact amount for your agreement before you pay.</p>
  <div class="rtbl"><table class="cmp rst"><thead><tr><th>State</th><th>Registration for an 11-month agreement?</th><th>Official site</th></tr></thead><tbody>{states}</tbody></table></div>
  <p class="note">General guidance only. For any state not listed here, we'll tell you what applies when you send your draft.</p>

  <h2 id="regnot">Registered vs notarised rent agreement</h2>
  <div class="rvs"><div class="rvc reg"><div class="rvch"><b>Registered</b><span>Strongest</span></div><div class="rvr"><small>What it is</small><p>Recorded at the sub-registrar, with stamp duty and a registration fee paid</p></div><div class="rvr"><small>Needed for</small><p>12 months or more, and every leave and licence agreement in Maharashtra</p></div><div class="rvr"><small>As evidence</small><p>Strongest: it becomes a public record</p></div><div class="rvr"><small>Visit</small><p>Yes, or biometric e-registration where available</p></div></div><div class="rvc not"><div class="rvch"><b>Notarised</b><span>Common for 11 months</span></div><div class="rvr"><small>What it is</small><p>Signatures attested by a notary on a stamped agreement</p></div><div class="rvr"><small>Needed for</small><p>Commonly used for 11-month agreements</p></div><div class="rvr"><small>As evidence</small><p>Valid if stamped correctly, but not a public record</p></div><div class="rvr"><small>Visit</small><p>Usually yes</p></div></div></div>
  <p>Notarising doesn't replace stamp duty, and it doesn't replace registration where registration is compulsory.</p>

  <h2 id="esign">eSign via Aadhaar: sign without meeting{ESOON}</h2>
  <p>With Aadhaar eSign, the landlord and the tenant can sign the agreement from their own phones, even from different cities. An electronic signature made this way is legally valid under the Information Technology Act, 2000.</p>
  <div class="resg">
   <div><b>1</b><h3>Get the link</h3><p>Each signer gets a secure signing link by SMS or email once the agreement is stamped.</p></div>
   <div><b>2</b><h3>Check and sign</h3><p>They read the agreement, enter their Aadhaar number on the licensed eSign provider's page, and confirm with the OTP sent to their Aadhaar-linked mobile.</p></div>
   <div><b>3</b><h3>Download</h3><p>Everyone gets the signed PDF, with a signature certificate that anyone can verify.</p></div>
  </div>
  <div class="rtip"><i>{RI['bulb']}</i><div><b>Good to know</b><p>Aadhaar eSign suits 11-month agreements that don't need registration. If your agreement must be registered (12 months or more, or any leave and licence agreement in Maharashtra), signing happens at the sub-registrar or through the state's e-registration. The Aadhaar number is entered only on the licensed provider's page, never on our website.</p></div></div>

  <h2 id="how">How to make a rent agreement online with BharatScheme</h2>
  <ol class="rsteps2">
   <li><b>Open the builder.</b> Pick residential or commercial and click Generate rent agreement.</li>
   <li><b>Fill five short sections.</b> Agreement, property, terms and rent, landlord and tenant. The draft on the right updates as you type.</li>
   <li><b>Send it to us.</b> Choose a stamped PDF, a printed copy at your door, or a registered agreement.</li>
   <li><b>We check and stamp it.</b> We confirm the stamp duty, make any changes you ask for, and add the e-stamp.</li>
   <li><b>Sign and keep it.</b> Both sides and two witnesses sign. You keep the original or the PDF.</li>
  </ol>
  <div class="rcta"><div><b>Ready in a few minutes.</b><p>Fill five short sections and read your agreement before anyone signs it.</p></div><a class="btn y" data-rgo href="{CREATE}">Start my rent agreement →</a><div class="rctadoc" aria-hidden="true"><i></i><i></i><i></i><i></i><em>{RI['check']}</em></div></div>

  <h2 id="sample">Rent agreement sample format</h2>
  <p>Here is a filled example with made-up names. Your agreement follows the same structure with your own details and the terms you choose.</p>
  <div class="rsamp" id="rsampbox"><div class="pgwrap" id="rsamplewrap"><div class="pages" id="rsample"></div></div>
   <div class="rsampfade"><button type="button" class="btn gh" id="rsampmore">Show the full sample ↓</button></div></div>

  <h2 id="clauses">Important clauses in a rent agreement</h2>
  <ul class="list">
   <li><b>Rent and due date.</b> The monthly amount, the day it's due and how it's paid.</li>
   <li><b>Security deposit.</b> The amount, and when and how it's refunded.</li>
   <li><b>Term and lock-in.</b> How long the tenancy runs, and any minimum period before either side can leave.</li>
   <li><b>Notice period.</b> How much notice each side must give to end the agreement.</li>
   <li><b>Rent increase.</b> The increase that applies if the agreement is renewed.</li>
   <li><b>Maintenance and bills.</b> Who pays society maintenance, electricity and water.</li>
   <li><b>Repairs.</b> Which repairs the tenant handles and which the landlord handles.</li>
   <li><b>Use and subletting.</b> What the property can be used for, and whether it can be sublet.</li>
   <li><b>Fittings list.</b> Fans, lights, appliances and furniture handed over with the property.</li>
   <li><b>Late payment.</b> Interest, if any, on rent paid after the due date.</li>
  </ul>

  <h2 id="why11">Why most rent agreements are for 11 months</h2>
  <p>Under the Registration Act, a lease of 12 months or more has to be registered. Registration means a higher stamp duty in many states, a registration fee, and both parties visiting the sub-registrar. Keeping the agreement to 11 months avoids all of that in most states, and the parties simply sign a fresh agreement when it ends.</p>
  <p>Maharashtra is the main exception: leave and licence agreements there must be registered whatever their length, though it can be done online.</p>
  <div class="rtip"><i>{RI['bulb']}</i><div><b>Tip</b><p>Set a reminder a month before the 11 months end, so the renewal and any rent increase are agreed in time, not on the last day.</p></div></div>

  <h2 id="special">Rent agreements in special situations</h2>
  <h3>NRI landlord</h3>
  <p>An NRI owner can sign through someone holding a power of attorney in India, or sign abroad and courier the agreement back. The tenant has to deduct tax at source on rent paid to an NRI landlord, so it's worth sorting this out before the first payment.</p>
  <h3>Company lease</h3>
  <p>When a company rents a flat for an employee, the company is the tenant and signs through an authorised person. Pick Company as the tenant type in the builder.</p>
  <h3>PG and hostel</h3>
  <p>Paying guest set-ups usually use a shorter licence agreement for each occupant, with house rules on food, visitors and timings. Add these as additional clauses.</p>
  <h3>Subletting</h3>
  <p>A tenant can sublet only if the main agreement allows it in writing. Our draft prohibits subletting by default; change it in additional clauses if the landlord agrees.</p>

  <h2 id="price">Price</h2>
  <div class="plans rplans">
   <div class="plan"><h3>e-Stamped PDF</h3><div class="pfee">{fee('pdf') or '<span class=pask>Price on request</span>'}<small> + stamp duty</small></div><ul><li>Draft checked by our team</li><li>e-Stamp of the right value</li><li>Stamped copy as PDF</li></ul><a class="btn gh" href="{CREATE}?delivery=e-Stamped%20PDF">Choose</a></div>
   <div class="plan pop"><span class="ptag">Most chosen</span><h3>Printed at your door</h3><div class="pfee">{fee('doorstep') or '<span class=pask>Price on request</span>'}<small> + stamp duty</small></div><ul><li>Everything in the PDF plan</li><li>Printed on stamp paper</li><li>Delivered for signing</li></ul><a class="btn y" href="{CREATE}?delivery=Printed%20copy%20at%20doorstep">Choose</a></div>
   <div class="plan"><h3>Registered</h3><div class="pfee">{fee('registered') or '<span class=pask>Price on request</span>'}<small> + duty + fees</small></div><ul><li>Everything in the printed plan</li><li>Sub-registrar appointment</li><li>Help on the day</li></ul><a class="btn gh" href="{CREATE}?delivery=Registered%20agreement">Choose</a></div>
  </div>
  <p class="note">Stamp duty and registration fees are paid to the government at actual cost. Moving in? Many cities also need <a href="{pv}">tenant police verification</a>, which we can help with too.</p>

  <h2 id="faq">Frequently asked questions</h2>
  <div class="rfaq">{faqs}</div>
 </article>
 <aside class="rasd">{start_card()}</aside>
</div>

<section class="rend"><div class="wrap rendg"><div><span class="smkick">Rent agreement</span><h2>Your rent agreement, <em>sorted today.</em></h2><p>Fill it in, read it, send it. We'll check the stamp duty and get it to you as a PDF or a printed copy.</p></div>
 <div class="rendb"><a class="btn y big" href="{CREATE}">Generate rent agreement →</a><a class="btn rendwa" href="#" data-wa="Hi BharatScheme, I need a rent agreement.">Ask on WhatsApp</a></div></div></section>

<section class="wrap sec"><h2>You might also like</h2><div class="agrid">{rel}</div></section>
<div class="rsticky"><a class="btn y" href="{CREATE}">Generate rent agreement →</a></div>
'''
    h += foot()
    h = h.replace('</body>', '<script src="rent.js"></script>\n</body>', 1)
    write('rent-agreement.html', h)
    shutil.copy(os.path.join(here, '..', 'assets', 'rent.js'), OUT)
    rent_ads_page()
    builder_page()
    account_pages()


# Landing page for rent agreement ads (rent-agreement-online.html).
# Google Ads reviews the whole landing page. This page is only about the rent agreement we sell:
# no menu of other services, nothing about police verification, ID cards or address changes,
# which fall under Google's "Government documents and services" policy. Same product, same price,
# same builder as rent-agreement.html. The sample agreement isn't shown here: its standard clauses mention
# police verification and ID types, which the ad review reads as in-scope text. noindex, so it doesn't compete with the main page in search.
LP = 'rent-agreement-online.html'
LP_SKIP = ('Aadhaar', 'address proof')

def rent_ads_page():
    faqs = [(q, a) for q, a in RENT_FAQS if not any(w in q + a for w in LP_SKIP)]
    ld = {"@context":"https://schema.org","@type":"Service","name":"Rent agreement with e-stamp paper",
          "provider":{"@type":"Organization","name":LEGAL_ENTITY},"areaServed":"IN",
          "offers":{"@type":"Offer","price":str(RENT_FEES['pdf']),"priceCurrency":"INR"}}
    h = head('Rent agreement online with e-stamp paper | BharatScheme',
             f'Make your rent agreement online. We check the draft, add e-stamp paper of the right value for your state and send a PDF or a printed copy. From {fee("start")} + stamp duty.',
             LP, f'<script type="application/ld+json">{json.dumps(ld)}</script>', noindex=True, active='services')
    # simple header: no services menu, no site search
    h = h[:h.index('<body')] + f'''<body class="lpg">
<div class="ann"><b>Private service</b>Not a government website · Help in Hindi or English on WhatsApp</div>
<header><div class="wrap hd">
 <a class="logo" href="{LP}" aria-label="BharatScheme rent agreement">{LOGO}<span>Bharat<i>Scheme</i></span></a>
 <nav class="main lpnav"><a href="#how">How it works</a><a href="#price">Price</a><a href="#duty">Stamp duty</a><a href="#faq">FAQs</a></nav>
 <a class="btn y" href="#" data-wa="Hi BharatScheme, I need a rent agreement.">WhatsApp us</a>
</div></header>
<a class="fwa" href="#" data-wa="Hi BharatScheme, I need a rent agreement." aria-label="Chat on WhatsApp">{WA_SVG}</a>
'''
    states = ''.join(f'<tr><td data-l="State"><b>{e(s)}</b></td><td data-l="Registration">{e(r)}</td><td data-l="Official site"><a href="https://{p}" target="_blank" rel="noopener nofollow">{e(p)} ↗</a></td></tr>' for s,r,p in STATES_TBL)
    fq = ''.join(f'<details><summary><span>{e(q)}</span><i aria-hidden="true"></i></summary><p>{e(a)}</p></details>' for q,a in faqs)
    h += f'''<section class="rh2"><div class="rh2glow"></div><div class="wrap rh2g">
 <div>
  <h1>Rent Agreement Online with e-Stamp Paper</h1>
  <p class="rh2p">Starting from <b>{fee('start')}</b> + stamp duty at actual cost</p>
  <p class="rh2d">Fill five short steps and watch your rent agreement build as you type. Our team checks the draft, adds e-stamp paper of the right value for your state, and sends it as a PDF or a printed copy at your door.</p>
  <div class="rh2b"><span><i>📜</i>e-Stamp paper</span><span><i>🚚</i>Printed copy at your door</span><span><i>💬</i>Help on WhatsApp</span></div>
  <div class="rh2s"><div><b>5 steps</b><span>short form, live draft</span></div><div><b>20+ clauses</b><span>from rent to repairs</span></div><div><b>Same day</b><span>checked draft, usually</span></div></div>
 </div><div></div>
</div></section>

<div class="wrap rbody">
 <article class="rart">
  <div class="rmcard">{start_card(' m')}</div>

  <div class="rfeat">
   <div><i>{RI['live']}</i><b>Read it before you pay</b><p>Every answer drops straight into the agreement, so you read exactly what you'll sign.</p></div>
   <div><i>{RI['stamp']}</i><b>Right stamp duty, checked</b><p>We confirm the duty for your state before you pay, so the agreement holds up.</p></div>
   <div><i>{RI['check']}</i><b>Checked by our team</b><p>We usually share the checked draft the same day and make any changes you ask for.</p></div>
   <div><i>{RI['lock']}</i><b>Only what the agreement needs</b><p>No ID numbers, no OTPs. Your draft stays on your device until you send it.</p></div>
  </div>

  <h2 id="how">How it works</h2>
  <ol class="rsteps2">
   <li><b>Open the builder.</b> Pick residential or commercial and click Generate rent agreement. No login needed to start.</li>
   <li><b>Fill five short sections.</b> Agreement, property, terms and rent, landlord and tenant. The draft updates as you type.</li>
   <li><b>Choose how you want it.</b> A stamped PDF, or a printed copy delivered to your door for signing.</li>
   <li><b>We check and stamp it.</b> We confirm the stamp duty for your state, make any changes you ask for, and add the e-stamp.</li>
   <li><b>Sign and keep it.</b> Landlord, tenant and two witnesses sign. You keep the original or the PDF.</li>
  </ol>

  <h2 id="price">Price</h2>
  <div class="plans rplans">
   <div class="plan"><h3>e-Stamped PDF</h3><div class="pfee">{fee('pdf')}<small> + stamp duty</small></div><ul><li>Draft checked by our team</li><li>e-Stamp of the right value</li><li>Stamped copy as PDF</li></ul><a class="btn gh" href="{CREATE}?delivery=e-Stamped%20PDF">Choose</a></div>
   <div class="plan pop"><span class="ptag">Most chosen</span><h3>Printed at your door</h3><div class="pfee">{fee('doorstep')}<small> + stamp duty</small></div><ul><li>Everything in the PDF plan</li><li>Printed on stamp paper</li><li>Delivered for signing</li></ul><a class="btn y" href="{CREATE}?delivery=Printed%20copy%20at%20doorstep">Choose</a></div>
  </div>
  <p class="note">Our fee is shown before you pay. Stamp duty is paid at actual cost, and we tell you the exact amount for your state first. Notary attestation is available as an add-on.</p>

  <h2 id="duty">Stamp duty and registration: state by state</h2>
  <p>Stamp duty depends on the state, the rent, the deposit and the length of the agreement. Rates change often, so we confirm the exact amount for your agreement before you pay.</p>
  <div class="rtbl"><table class="cmp rst"><thead><tr><th>State</th><th>Registration for an 11-month agreement?</th><th>Official site</th></tr></thead><tbody>{states}</tbody></table></div>
  <p class="note">General guidance only. For any state not listed here, we'll tell you what applies when you send your draft.</p>

  <h2 id="faq">Frequently asked questions</h2>
  <div class="rfaq">{fq}</div>
 </article>
 <aside class="rasd">{start_card()}</aside>
</div>

<section class="rend"><div class="wrap rendg"><div><span class="smkick">Rent agreement</span><h2>Your rent agreement, <em>sorted today.</em></h2><p>Fill it in, read it, send it. We'll check the stamp duty and get it to you as a PDF or a printed copy.</p></div>
 <div class="rendb"><a class="btn y big" href="{CREATE}">Generate rent agreement →</a><a class="btn rendwa" href="#" data-wa="Hi BharatScheme, I need a rent agreement.">Ask on WhatsApp</a></div></div></section>

<footer><div class="wrap">
 <div class="disc"><p><b style="color:#fff">BharatScheme</b> is a brand of {e(LEGAL_ENTITY)} · {LEGAL_IDS} · {e(LEGAL_DPIIT)}<br>Registered office: {e(CONTACT_ADDRESS)}</p>
 <p>BharatScheme is a private service, not a government website. Our fee is for drafting and checking your rent agreement; stamp duty is paid to the government at actual cost.</p>
 <p style="margin:0"><a href="privacy.html">Privacy policy</a> · <a href="terms.html">Terms and refunds</a> · © <span id="yr"></span> BharatScheme</p></div>
</div></footer>
<div class="rsticky"><a class="btn y" href="{CREATE}">Generate rent agreement →</a></div>
<script src="data.js"></script>
<script src="site.js"></script>
<script src="rent.js"></script>
</body>
</html>
'''
    write(LP, h)


def builder_page():
    def fld(label, inp, hint='', req=True, opt=False):
        return (f'<div class="fld"><label>{label}{" <i class=req>*</i>" if req else ""}{" <span class=optl>(optional)</span>" if opt else ""}</label>{inp}'
                + ('<small class="rq">Required</small>' if req else '') + (f'<small class="hint">{hint}</small>' if hint else '') + '</div>')
    def inp(k, ph='', t='text', extra=''):
        return f'<input type="{t}" data-k="{k}" placeholder="{ph}" {extra}>'
    def sel(k, opts, blank=True):
        return f'<select data-k="{k}">' + ('<option value="">Select…</option>' if blank else '') + ''.join(f'<option value="{v}">{l}</option>' for v,l in opts) + '</select>'
    sfx = lambda i: 'st' if i in (1,21,31) else 'nd' if i in (2,22) else 'rd' if i in (3,23) else 'th'
    days = [(str(i), f'{i}{sfx(i)}') for i in range(1,32)]
    ptype = [('Individual','Individual'),('Company','Company'),('Partnership','Partnership firm')]
    steps = ['Agreement','Property','Terms &amp; rent','Landlord(s)','Tenant(s)','Review']
    heads = [('Agreement','When and where this rent agreement is being signed.'),
             ('Property','The property that is being rented out.'),
             ('Terms &amp; rent','Rent, deposit, dates and the rules both sides agree on.'),
             ('Landlord(s)','The owner or owners letting out the property.'),
             ('Tenant(s)','The person, people or company taking the property on rent.'),
             ('Review','Check the summary and the draft. Next, you will log in and pick add-ons.')]
    h = head('Create your rent agreement | BharatScheme', 'Fill in the details and see your rent agreement build live, page by page.', CREATE, noindex=True, active='services')
    h = h[:h.index('<body')] + '<body class="rbapp">\n'
    h += f'''<div class="rbuild" id="rbuild">
 <aside class="rside">
  <a class="rlogo" href="index.html" aria-label="BharatScheme home">{LOGO}<span>Bharat<i>Scheme</i></span></a>
  <div class="rdoc"><span data-kindname>Residential Rent Agreement</span><em>✓ Standard format</em></div>
  <div class="rprog"><span class="rstat" id="rstatus">In progress</span><i><em id="rpbar"></em></i><div><span>Completed</span><b id="rpct">0%</b></div></div>
  <nav id="rsteps">{''.join(f'<button type="button" data-i="{i}"><span class="dot"></span>{t}</button>' for i,t in enumerate(steps))}</nav>
  <div class="rsidefoot"><button type="button" class="lnk" id="rfill">Fill with sample data</button><button type="button" class="lnk" id="rclear">Start over</button><button type="button" class="btn gh rsave" data-save>Save draft</button></div>
 </aside>

 <main class="rcenter">
  <div class="rcol">
  {''.join(f'<div class="rhead"{" hidden" if i else ""}><h1>{t}</h1><p>{p}</p></div>' for i,(t,p) in enumerate(heads))}
  <form class="rcard" id="rbform" novalidate onsubmit="return false">
   <div class="rstep">
    <div class="fld"><label>Agreement type <i class="req">*</i></label><div class="seg" role="radiogroup" aria-label="Agreement type"><label><input type="radio" data-k="kind" name="kind" value="Residential"><span>Residential</span></label><label><input type="radio" data-k="kind" name="kind" value="Commercial"><span>Commercial</span></label></div></div>
    {fld('Date of agreement', inp('agDate', t='date'))}
    {fld('City where the agreement is signed', inp('city','e.g. Noida', extra='autocomplete="address-level2"'))}
    {fld('State where the agreement is signed', '<select data-k="state" data-states></select>', 'Decides the stamp duty. Choose the state where the property is.')}
   </div>

   <div class="rstep" hidden>
    {fld('Full address of the property', '<textarea data-k="address" rows="3" placeholder="e.g. Flat 302, Sunrise Apartments, Sector 62, Noida 201301"></textarea>')}
    {fld('Fittings and furniture handed over', '<textarea data-k="furnished" rows="4" placeholder="One item per line"></textarea>', 'List what comes with the property, one per line, e.g. 2 ACs, geyser, wardrobe, fridge.', req=False, opt=True)}
   </div>

   <div class="rstep" hidden>
    {fld('Tenancy start date', inp('start', t='date'))}
    {fld('Period of tenancy (months)', inp('months','11','number','inputmode="numeric" min="1" max="120"'), '11 months is the most common. 12 months or more usually needs registration.')}
    {fld('Monthly rent (₹)', inp('rent','e.g. 18000','number','inputmode="numeric" min="0"'))}
    {fld('Rent due on (day of the month)', sel('due', days))}
    {fld('Security deposit (₹)', inp('deposit','e.g. 36000','number','inputmode="numeric" min="0"'))}
    {fld('Is society maintenance included in the rent?', sel('maint', [('yes','Yes, included in rent'),('no','No, tenant pays separately')]))}
    {fld('Lock-in period (months)', inp('lockin','e.g. 6','number','inputmode="numeric" min="0" max="60"'), 'Minimum stay before either side can end the agreement. Leave empty for none.', req=False, opt=True)}
    {fld('Notice period', sel('notice', [('1','1 month'),('2','2 months'),('3','3 months')], blank=False), req=False)}
    {fld('Rent increase on renewal (%)', inp('escalation','e.g. 5','number','inputmode="decimal" min="0" max="50"'), req=False, opt=True)}
    {fld('Late payment interest (% per month)', inp('latefee','e.g. 1.5','number','inputmode="decimal" min="0" max="5" step="0.5"'), 'Charged only if rent is more than seven days late.', req=False, opt=True)}
    {fld('Additional clauses', '<textarea data-k="custom" rows="3" maxlength="800" placeholder="One clause per line, e.g. No pets without the landlord\'s written consent."></textarea>', req=False, opt=True)}
   </div>

   <div class="rstep" hidden>
    {fld('Landlord party type', sel('ltype', ptype))}
    <div id="rland"></div>
   </div>

   <div class="rstep" hidden>
    {fld('Tenant party type', sel('ttype', ptype))}
    <div id="rten"></div>
   </div>

   <div class="rstep" hidden>
    <div class="rsum" id="rsummary"></div>
    <div class="rnext3"><b>Next: checkout</b><p>Log in with your mobile number or Google, pick add-ons like doorstep delivery or notary, and pay securely. You can still come back and edit the draft.</p></div>
    <div class="fld"><label class="chk"><input type="checkbox" data-k="consent"><span>I understand BharatScheme is a private service, and that stamp duty and any registration fee are paid to the government separately. <i class="req">*</i></span></label><small class="rq">Required</small></div>
   </div>
   <div id="rdone" hidden></div>
   <div class="rnav"><button class="btn gh" type="button" id="rback">← Back</button><span></span><button class="btn rnext" type="button" id="rnext">Next →</button><button class="btn rnext" type="button" id="rsend" hidden>Continue to checkout →</button></div>
  </form>
  <p class="rfine">This is a draft for review, not a stamped document. Never share OTPs or passwords with anyone, including us.</p>
  </div>
 </main>

 <div class="rpanel">
  <div class="rptop"><span id="rpcount">1 page</span><button type="button" class="lnk" id="rpdf">⤓ Save as PDF</button><button type="button" class="rclose" id="rclose" aria-label="Close preview">✕</button></div>
  <div class="rpscroll" id="preview"><div class="pgwrap" id="rpwrap"><div class="pages" id="rpages"></div></div></div>
  <div class="rzbar"><button type="button" id="rzout" aria-label="Zoom out">−</button><button type="button" id="rzoom" class="z" title="Fit to width">100%</button><button type="button" id="rzin" aria-label="Zoom in">+</button><button type="button" id="rfull" aria-label="Full screen">⛶</button></div>
 </div>
</div>
<div class="rmbar"><button type="button" class="btn gh" data-save>Save draft</button><button type="button" class="btn gh" id="rmprev">Preview</button><button type="button" class="btn rnext" id="rmnext">Next</button></div>
<script src="data.js"></script>
<script src="site.js"></script>
<script src="rent.js"></script>
</body>
</html>
'''
    write(CREATE, h)


rent_entry = BY.get('rent-agreement')
if rent_entry is not None:
    rent_entry['link'] = 'rent-agreement.html'
    rent_entry['keep_pages'] = True
