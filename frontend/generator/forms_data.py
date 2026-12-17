# Booking forms: the details we collect when a customer books a service.
# One schema drives the booking page (apply.html), the API's checks (backend/src/lib/forms.json)
# and how the details show in /admin and My Orders.
#
# Field keys:  k key · l label · t type · req required · max length · o options · d default
#              show [key, value] shows the field only when another field has that value
#              ph placeholder · hint help text · full spans both columns · up uppercase A-Z0-9
# Types: text, textarea, date, month, select, radio, pin, mobile, state
# Never collect full Aadhaar, PAN, bank numbers, OTPs or passwords here.

PASSPORT_SECTIONS = [
    {'h': 'Passport type', 'f': [
        {'k': 'apply', 'l': 'Applying for', 't': 'radio', 'req': 1, 'd': 'fresh', 'full': 1,
         'o': [['fresh', 'Fresh passport', 'Your first passport'], ['reissue', 'Re-issue', 'Renewal, expired, pages full or change of details']]},
        {'k': 'scheme', 'l': 'Application type', 't': 'radio', 'req': 1, 'd': 'normal', 'full': 1,
         'o': [['normal', 'Normal', 'Usual processing time'], ['tatkaal', 'Tatkaal', 'Faster, higher official fee']]},
        {'k': 'pages', 'l': 'Booklet', 't': 'radio', 'req': 1, 'd': '36', 'full': 1,
         'o': [['36', '36 pages', 'Enough for most people'], ['60', '60 pages', 'For frequent travellers']]},
    ]},
    {'h': 'Applicant details', 'f': [
        {'k': 'given', 'l': 'Given name', 't': 'text', 'req': 1, 'max': 60, 'ph': 'First and middle name, no initials'},
        {'k': 'surname', 'l': 'Surname', 't': 'text', 'max': 40, 'ph': 'Leave empty if you have none'},
        {'k': 'dob', 'l': 'Date of birth', 't': 'date', 'req': 1},
        {'k': 'gender', 'l': 'Gender', 't': 'select', 'req': 1, 'o': ['Male', 'Female', 'Transgender']},
        {'k': 'pob', 'l': 'Place of birth', 't': 'text', 'req': 1, 'max': 60, 'ph': 'Village, town or city'},
        {'k': 'pobDistrict', 'l': 'District of birth', 't': 'text', 'req': 1, 'max': 40},
        {'k': 'pobState', 'l': 'State of birth', 't': 'state', 'req': 1},
        {'k': 'marital', 'l': 'Marital status', 't': 'select', 'req': 1, 'o': ['Single', 'Married', 'Divorced', 'Widow or widower', 'Separated']},
        {'k': 'employment', 'l': 'Employment', 't': 'select', 'req': 1,
         'o': ['Private job', 'Government', 'PSU', 'Self-employed', 'Student', 'Homemaker', 'Retired', 'Not employed', 'Other']},
        {'k': 'edu', 'l': 'Education', 't': 'select', 'req': 1, 'o': ['7th pass or less', '8th or 9th pass', '10th pass and above', 'Graduate and above']},
        {'k': 'nonEcr', 'l': 'Eligible for Non-ECR?', 't': 'radio', 'd': 'unsure', 'full': 1,
         'o': [['yes', 'Yes', '10th pass or above, or another listed reason'], ['no', 'No', 'ECR will be printed'], ['unsure', 'Not sure', 'We check it with you']]},
        {'k': 'alias', 'l': 'Known by any other name?', 't': 'radio', 'd': 'no', 'o': [['no', 'No', ''], ['yes', 'Yes', '']]},
        {'k': 'aliasName', 'l': 'Other name', 't': 'text', 'req': 1, 'max': 80, 'show': ['alias', 'yes']},
        {'k': 'mark', 'l': 'Visible distinguishing mark', 't': 'text', 'max': 60, 'ph': 'Optional, e.g. mole on right cheek'},
    ]},
    {'h': 'Family details', 'f': [
        {'k': 'father', 'l': "Father's full name", 't': 'text', 'req': 1, 'max': 80},
        {'k': 'mother', 'l': "Mother's full name", 't': 'text', 'req': 1, 'max': 80},
        {'k': 'spouse', 'l': "Spouse's full name", 't': 'text', 'req': 1, 'max': 80, 'show': ['marital', 'Married']},
    ]},
    {'h': 'Present address', 'f': [
        {'k': 'addr', 'l': 'House number and street', 't': 'textarea', 'req': 1, 'max': 200, 'full': 1},
        {'k': 'city', 'l': 'Village, town or city', 't': 'text', 'req': 1, 'max': 60},
        {'k': 'district', 'l': 'District', 't': 'text', 'req': 1, 'max': 40},
        {'k': 'ps', 'l': 'Police station', 't': 'text', 'req': 1, 'max': 60, 'hint': 'For your address. Police verification is done from here.'},
        {'k': 'pin', 'l': 'PIN code', 't': 'pin', 'req': 1},
        {'k': 'since', 'l': 'Living here since', 't': 'month', 'req': 1, 'hint': 'Less than a year? We also need your earlier address.'},
        {'k': 'samePerm', 'l': 'Permanent address same as present?', 't': 'radio', 'd': 'yes', 'o': [['yes', 'Yes', ''], ['no', 'No', '']]},
        {'k': 'permAddr', 'l': 'Permanent address', 't': 'textarea', 'req': 1, 'max': 300, 'full': 1, 'show': ['samePerm', 'no'], 'ph': 'House, street, city, district, state, PIN'},
    ]},
    {'h': 'Emergency contact', 'f': [
        {'k': 'emName', 'l': 'Name', 't': 'text', 'req': 1, 'max': 80},
        {'k': 'emMobile', 'l': 'Mobile', 't': 'mobile', 'req': 1},
        {'k': 'emRel', 'l': 'Relation', 't': 'text', 'max': 30, 'ph': 'e.g. Brother'},
    ]},
    {'h': 'Previous passport', 'f': [
        {'k': 'prev', 'l': 'Ever held or applied for an Indian passport?', 't': 'radio', 'd': 'no', 'full': 1,
         'o': [['no', 'No', ''], ['held', 'Yes, I held one', 'Expired or current'], ['applied', 'Applied, not issued', '']]},
        {'k': 'prevNo', 'l': 'Old passport number', 't': 'text', 'req': 1, 'max': 12, 'up': 1, 'show': ['prev', 'held']},
        {'k': 'prevExp', 'l': 'Old passport expiry', 't': 'date', 'show': ['prev', 'held']},
    ]},
    {'h': 'Other details', 'f': [
        {'k': 'legal', 'l': 'Any criminal case pending against you, or a conviction, in India?', 't': 'radio', 'd': 'no', 'full': 1,
         'o': [['no', 'No', ''], ['yes', 'Yes', 'We guide you on the extra documents']]},
        {'k': 'psk', 'l': 'Preferred Passport Seva Kendra', 't': 'text', 'max': 80, 'ph': 'Optional, e.g. PSK in your city'},
    ]},
]


def _with_defaults(sections, **defaults):
    out = []
    for s in sections:
        out.append({'h': s['h'], 'f': [dict(f, d=defaults[f['k']]) if f['k'] in defaults else dict(f) for f in s['f']]})
    return out


FORMS = {
    'passport-fresh': {
        'title': 'Passport application details',
        'intro': 'We fill these on the Passport Seva portal with you, so enter them exactly as on your documents.',
        'kind': 'passport',
        'sections': PASSPORT_SECTIONS,
    },
    'passport-renewal': {
        'title': 'Passport application details',
        'intro': 'We fill these on the Passport Seva portal with you, so enter them exactly as on your documents.',
        'kind': 'passport',
        'sections': _with_defaults(PASSPORT_SECTIONS, apply='reissue', prev='held'),
    },
}


# ---- Extra sections on the passport service pages ----
# Official fees: Passports (Amendment) Rules, 2026. Shown with a pointer to the official portal.
_PP = {
 'en': dict(
  mk='Before you apply', mh='Small mistakes that delay a passport',
  ms='Most delays come from details that do not match, not from the rules themselves. We check these before anything is submitted.',
  mist=[('Name not matching', 'Spelling, initials or surname differ between your birth certificate, 10th marksheet and ID. The PSK can put the file on hold.'),
        ('Wrong police station', 'Police verification goes to the station you pick. A wrong one means the file travels back and forth.'),
        ('ECR or Non-ECR', 'Choosing Non-ECR without proof (like a 10th pass certificate) gets questioned at the PSK.'),
        ('Missing documents', 'One missing original or annexure on the day can mean booking a new appointment.'),
        ('Wrong application type', 'Fresh vs re-issue, Normal vs Tatkaal, 36 vs 60 pages: each changes the fee and the documents.'),
        ('Address history', 'Less than a year at your present address? Your earlier address is needed too.')],
  ck='Your choice', ch='On your own, or with us',
  cmp_h=['', 'On your own', 'With BharatScheme'],
  cmp=[('Cost', 'Only the official fee', 'Official fee + ₹499 service fee'),
       ('Form filling', 'You fill every field yourself', 'We fill it with you, field by field'),
       ('Document check', 'You find out at the PSK', 'Checked on WhatsApp before you apply'),
       ('Appointment', 'You find and book a slot', 'We help you book a PSK or POPSK slot'),
       ('After the PSK visit', 'You track it yourself', 'We help with police verification and status')],
  cnote='You can always apply yourself on the official portal. We are a private helpdesk, not a government office.',
  fk='Official fees', fh='Passport fee (paid on Passport Seva)',
  ft=['Application', 'Normal', 'Tatkaal'],
  fees=[('Fresh or re-issue, 36 pages (adult)', '₹2,500', '₹5,000'), ('Fresh or re-issue, 60 pages (adult)', '₹3,500', '₹6,000'),
        ('Minor (below 18), 36 pages', '₹1,750', '₹4,250')],
  fnote='Lost or damaged passport replacements cost more. Fees can change, so the amount on passportindia.gov.in is the one that counts. Our ₹499 is separate and covers our help only.',
  sk='After you book', sh='What happens next',
  steps=[('Book and pay ₹499', 'Only our fee now. Takes about 5 minutes, and you get an order ID to track.'),
         ('Document check', 'We check your documents on WhatsApp and flag anything that does not match.'),
         ('Form filled with you', 'You sign in to your own Passport Seva account and we guide every field. We never ask your password.'),
         ('Fee and appointment', 'You pay the government fee at this step and we book your PSK or POPSK slot.'),
         ('PSK visit', 'We send you a checklist of the originals to carry.'),
         ('Verification and dispatch', 'Police verification, then the passport comes by Speed Post. We help you track it.')]),
 'hi': dict(
  mk='आवेदन से पहले', mh='छोटी गलतियां जो पासपोर्ट में देरी करती हैं',
  ms='ज़्यादातर देरी नियमों से नहीं, बल्कि मेल न खाती जानकारी से होती है। हम सबमिट करने से पहले ये सब जांचते हैं।',
  mist=[('नाम मेल नहीं खाता', 'जन्म प्रमाणपत्र, 10वीं की मार्कशीट और ID में स्पेलिंग, इनिशियल या सरनेम अलग हो तो PSK फाइल रोक सकता है।'),
        ('गलत पुलिस स्टेशन', 'पुलिस वेरिफिकेशन उसी थाने में जाता है जो आप चुनते हैं। गलत थाना चुनने पर फाइल इधर-उधर घूमती है।'),
        ('ECR या Non-ECR', 'बिना प्रमाण (जैसे 10वीं पास सर्टिफिकेट) के Non-ECR चुनने पर PSK पर सवाल होते हैं।'),
        ('दस्तावेज़ कम', 'उस दिन एक भी ओरिजिनल या एनेक्सचर कम हो तो नया अपॉइंटमेंट लेना पड़ सकता है।'),
        ('गलत आवेदन प्रकार', 'नया या री-इश्यू, नॉर्मल या तत्काल, 36 या 60 पेज: हर एक से फीस और दस्तावेज़ बदलते हैं।'),
        ('पते का इतिहास', 'मौजूदा पते पर एक साल से कम? तो पिछला पता भी चाहिए।')],
  ck='आपकी पसंद', ch='खुद करें, या हमारे साथ',
  cmp_h=['', 'खुद से', 'BharatScheme के साथ'],
  cmp=[('खर्च', 'सिर्फ सरकारी फीस', 'सरकारी फीस + ₹499 सर्विस फीस'),
       ('फॉर्म भरना', 'हर फील्ड खुद भरें', 'हम आपके साथ एक-एक फील्ड भरते हैं'),
       ('दस्तावेज़ जांच', 'PSK पर पता चलता है', 'आवेदन से पहले WhatsApp पर जांच'),
       ('अपॉइंटमेंट', 'स्लॉट खुद ढूंढें और बुक करें', 'PSK या POPSK स्लॉट बुक करने में मदद'),
       ('PSK के बाद', 'स्टेटस खुद ट्रैक करें', 'पुलिस वेरिफिकेशन और स्टेटस में मदद')],
  cnote='आप हमेशा आधिकारिक पोर्टल पर खुद भी आवेदन कर सकते हैं। हम एक प्राइवेट हेल्पडेस्क हैं, सरकारी दफ्तर नहीं।',
  fk='सरकारी फीस', fh='पासपोर्ट फीस (Passport Seva पर भुगतान)',
  ft=['आवेदन', 'नॉर्मल', 'तत्काल'],
  fees=[('नया या री-इश्यू, 36 पेज (वयस्क)', '₹2,500', '₹5,000'), ('नया या री-इश्यू, 60 पेज (वयस्क)', '₹3,500', '₹6,000'),
        ('नाबालिग (18 से कम), 36 पेज', '₹1,750', '₹4,250')],
  fnote='खोया या खराब पासपोर्ट बदलवाने की फीस ज़्यादा है। फीस बदल सकती है, इसलिए passportindia.gov.in पर दिखी राशि ही मान्य है। हमारे ₹499 अलग हैं और सिर्फ हमारी मदद के लिए हैं।',
  sk='बुक करने के बाद', sh='आगे क्या होता है',
  steps=[('बुक करें और ₹499 दें', 'अभी सिर्फ हमारी फीस। लगभग 5 मिनट, और ट्रैक करने के लिए ऑर्डर ID मिलती है।'),
         ('दस्तावेज़ जांच', 'हम WhatsApp पर दस्तावेज़ जांचते हैं और जो मेल न खाए वो बताते हैं।'),
         ('आपके साथ फॉर्म', 'आप अपने Passport Seva खाते में लॉगिन करते हैं, हम हर फील्ड में गाइड करते हैं। पासवर्ड कभी नहीं मांगते।'),
         ('फीस और अपॉइंटमेंट', 'इसी समय आप सरकारी फीस देते हैं और हम PSK या POPSK स्लॉट बुक करते हैं।'),
         ('PSK विज़िट', 'साथ ले जाने वाले ओरिजिनल्स की चेकलिस्ट भेजते हैं।'),
         ('वेरिफिकेशन और डिलीवरी', 'पुलिस वेरिफिकेशन, फिर स्पीड पोस्ट से पासपोर्ट। ट्रैक करने में मदद करते हैं।')]),
}


def svc_extra(s, L='en'):
    if not s['slug'].startswith('passport-') or s['slug'] not in FORMS:
        return ''
    from html import escape as e
    t = _PP[L]
    mist = ''.join(f'<div class="pmc"><i>{i + 1}</i><h3>{e(a)}</h3><p>{e(b)}</p></div>' for i, (a, b) in enumerate(t['mist']))
    cmp = ''.join(f'<tr><th>{e(a)}</th><td>{e(b)}</td><td class="us">{e(c)}</td></tr>' for a, b, c in t['cmp'])
    fees = ''.join(f'<tr><td>{e(a)}</td><td><b>{b}</b></td><td><b>{c}</b></td></tr>' for a, b, c in t['fees'])
    steps = ''.join(f'<li><b>{e(a)}</b><span>{e(b)}</span></li>' for a, b in t['steps'])
    return f'''<section class="wrap sec pxs"><div class="ctr" style="margin-bottom:26px"><span class="kick">{t['mk']}</span><h2 class="bar">{t['mh']}</h2><p class="sub">{t['ms']}</p></div>
 <div class="pmist">{mist}</div></section>
<section class="sec pxs" style="background:var(--sky)"><div class="wrap"><div class="ctr" style="margin-bottom:24px"><span class="kick" style="background:#fff">{t['ck']}</span><h2 class="bar">{t['ch']}</h2></div>
 <div class="scroll pcmpw"><table class="pcmp"><thead><tr>{''.join(f'<th>{e(x)}</th>' for x in t['cmp_h'])}</tr></thead><tbody>{cmp}</tbody></table></div>
 <p class="pnote">{t['cnote']}</p></div></section>
<section class="wrap sec pxs"><div class="two" style="align-items:start">
 <div><span class="kick">{t['sk']}</span><h2>{t['sh']}</h2><ol class="pstep">{steps}</ol></div>
 <div class="box"><span class="kick">{t['fk']}</span><h2 style="font-size:24px">{t['fh']}</h2>
  <div class="scroll"><table class="pfee"><thead><tr>{''.join(f'<th>{e(x)}</th>' for x in t['ft'])}</tr></thead><tbody>{fees}</tbody></table></div>
  <p class="pnote">{t['fnote']}</p></div>
</div></section>
'''
