# Central government schemes. tags: farmer woman student senior worker business disability girl youth lowincome all
# (name, category, tags, min_age, max_age, benefit, description, official_url, service_slug)
SCH = [
# Insurance and pension
('PM Jeevan Jyoti Bima Yojana (PMJJBY)','Insurance',['all'],18,50,'₹2 lakh life cover for ₹436 a year','Life cover on death from any cause, through your bank or post office account. Premium is auto-debited every year.','https://jansuraksha.gov.in/','pm-suraksha-bima'),
('PM Suraksha Bima Yojana (PMSBY)','Insurance',['all'],18,70,'₹2 lakh accident cover for ₹20 a year','Covers accidental death and disability. Join through your bank or post office savings account.','https://jansuraksha.gov.in/','pm-suraksha-bima'),
('Atal Pension Yojana (APY)','Pension',['all','worker'],18,40,'Pension of ₹1,000 to ₹5,000 a month from 60','A guaranteed pension for savings account holders. Income tax payers can\'t join.','https://www.npscra.nsdl.co.in/','atal-pension-yojana'),
('PM Shram Yogi Maandhan (PM-SYM)','Pension',['worker','lowincome'],18,40,'₹3,000 a month pension from 60','For unorganised workers earning up to ₹15,000 a month who aren\'t in EPFO, ESIC or NPS. The government matches your contribution.','https://maandhan.in/','e-shram-card'),
('PM Kisan Maandhan Yojana (PM-KMY)','Pension',['farmer'],18,40,'₹3,000 a month pension from 60','Voluntary pension scheme for small and marginal farmers. The government matches your contribution.','https://maandhan.in/',None),
('National Pension System (NPS)','Pension',['all'],18,70,'Market-linked retirement savings','Voluntary retirement account with extra tax benefits under the old regime. Open online or at a bank.','https://www.npstrust.org.in/',None),
('NPS Vatsalya','Savings',['all'],0,17,'Pension account for your child','Parents open an NPS account for a minor. It converts to a regular NPS account at 18.','https://www.npstrust.org.in/',None),
('Indira Gandhi National Old Age Pension','Pension',['senior','lowincome'],60,120,'Monthly pension for BPL seniors','Central support for elderly people from BPL families. States add their own amount, so the total varies by state.','https://nsap.nic.in/',None),
('Indira Gandhi National Widow Pension','Pension',['woman','lowincome'],40,79,'Monthly pension for BPL widows','Central support for widows from BPL families. States add their own share.','https://nsap.nic.in/',None),
('Indira Gandhi National Disability Pension','Pension',['disability','lowincome'],18,79,'Monthly pension for BPL persons with severe disability','For people with 80% or more disability from BPL families.','https://nsap.nic.in/','udid-card'),
('National Family Benefit Scheme','Welfare',['lowincome'],18,59,'One-time ₹20,000 to the family','Paid to a BPL family on the death of its main earner aged 18 to 59.','https://nsap.nic.in/','death-certificate'),
# Health
('Ayushman Bharat PM-JAY','Health',['lowincome','worker'],0,120,'₹5 lakh a year health cover per family','Free hospital treatment at empanelled hospitals for eligible families. Check eligibility with your Aadhaar or ration card.','https://beneficiary.nha.gov.in/','ayushman-card'),
('Ayushman Vay Vandana (70+)','Health',['senior'],70,120,'₹5 lakh a year health cover for seniors 70+','All citizens aged 70 and above qualify, regardless of income.','https://beneficiary.nha.gov.in/','ayushman-card'),
('ABHA (Ayushman Bharat Health Account)','Health',['all'],0,120,'Digital health ID and records','A 14-digit health ID that links your prescriptions and reports across hospitals and labs.','https://abha.abdm.gov.in/','abha-health-card'),
('PM Bhartiya Janaushadhi Pariyojana','Health',['all'],0,120,'Generic medicines at low prices','Buy quality generic medicines at Jan Aushadhi Kendras, usually far cheaper than branded ones.','https://janaushadhi.gov.in/',None),
('Ni-kshay Poshan Yojana','Health',['all'],0,120,'Monthly nutrition support for TB patients','Direct cash support to notified TB patients during treatment.','https://nikshay.in/',None),
('PM Matru Vandana Yojana (PMMVY)','Health',['woman'],19,55,'₹5,000 for the first child, ₹6,000 if the second child is a girl','Cash support for pregnant and lactating mothers, paid in instalments to the bank account.','https://pmmvy.wcd.gov.in/',None),
# Farmers
('PM-KISAN','Farmers',['farmer'],18,120,'₹6,000 a year in 3 instalments','Income support for landholding farmer families, paid directly to the bank account. eKYC is required.','https://pmkisan.gov.in/','pm-kisan'),
('PM Fasal Bima Yojana (PMFBY)','Farmers',['farmer'],18,120,'Crop insurance at low premium','Covers crop loss from natural calamities, pests and disease. Farmers pay a small share of the premium.','https://pmfby.gov.in/',None),
('Kisan Credit Card (KCC)','Farmers',['farmer'],18,75,'Low-interest crop loans','Short-term credit for farming, animal husbandry and fisheries, with interest subvention for prompt repayment.','https://www.myscheme.gov.in/schemes/kcc',None),
('PM-KUSUM','Farmers',['farmer'],18,120,'Subsidy on solar pumps','Central and state subsidy for standalone solar pumps and solarising grid-connected pumps.','https://pmkusum.mnre.gov.in/',None),
('Soil Health Card','Farmers',['farmer'],18,120,'Free soil testing and fertiliser advice','Your soil is tested and you get a card with nutrient status and fertiliser recommendations.','https://soilhealth.dac.gov.in/',None),
('e-NAM','Farmers',['farmer'],18,120,'Sell produce on an online market','Online trading platform that links mandis so farmers can get better prices.','https://www.enam.gov.in/',None),
# Workers and jobs
('e-Shram','Workers',['worker'],16,59,'National ID for unorganised workers','Free registration with a Universal Account Number. It links you to welfare schemes, including health cover being rolled out for platform workers.','https://eshram.gov.in/','e-shram-card'),
('MGNREGA','Workers',['worker','lowincome'],18,120,'Up to 100 days of paid work a year','Rural households can ask for unskilled manual work. Get a job card through your gram panchayat.','https://nrega.nic.in/',None),
('PM Vishwakarma','Business',['business','worker'],18,120,'₹15,000 toolkit, training stipend and loans up to ₹3 lakh at 5%','For artisans in 18 traditional trades like carpenters, tailors, potters and blacksmiths. One member per family.','https://pmvishwakarma.gov.in/',None),
('PM SVANidhi','Business',['business','worker'],18,120,'Collateral-free loans of ₹15,000, ₹25,000 and ₹50,000','Working-capital loans for street vendors in stages, with cashback on digital payments. Lending runs till March 2030.','https://pmsvanidhi.mohua.gov.in/',None),
('PM Kaushal Vikas Yojana (PMKVY)','Skills',['youth','student'],15,45,'Free skill training with certificate','Short-term job training courses at accredited centres across India.','https://www.skillindiadigital.gov.in/',None),
('DDU-GKY','Skills',['youth','lowincome'],15,35,'Free residential skill training and placement','Placement-linked training for rural youth from poor families.','https://ddugky.gov.in/',None),
('PM Internship Scheme','Skills',['youth','student'],18,25,'₹9,000 a month stipend in top companies','Paid internships of 6 to 9 months in leading companies. Family income limits apply.','https://pminternship.mca.gov.in/',None),
('National Apprenticeship (NAPS/NATS)','Skills',['youth','student'],14,35,'Paid on-the-job apprenticeship','Apprenticeships with a monthly stipend, part of which is supported by the government.','https://www.apprenticeshipindia.gov.in/',None),
('Employees\' Provident Fund (EPF)','Workers',['all'],18,58,'Retirement savings for salaried workers','Check your UAN, balance and claims online. Withdraw for housing, education, medical needs or job loss.','https://www.epfindia.gov.in/','pf-withdrawal'),
# Business
('Udyam Registration','Business',['business'],18,120,'Free MSME registration','Gives access to priority lending, collateral-free credit guarantee and protection against delayed payments.','https://udyamregistration.gov.in/','udyam-registration'),
('PM Mudra Yojana','Business',['business','woman'],18,120,'Business loans up to ₹20 lakh','Shishu, Kishore, Tarun and Tarun Plus loans for small non-farm businesses through banks and NBFCs.','https://www.mudra.org.in/',None),
('PMEGP','Business',['business','youth'],18,120,'Subsidy of 15% to 35% on a new unit','Credit-linked subsidy to start a new manufacturing or service unit. Higher subsidy for special categories and rural areas.','https://www.kviconline.gov.in/pmegpeportal/',None),
('Stand-Up India','Business',['business','woman'],18,120,'Loans from ₹10 lakh to ₹1 crore','For SC/ST and women entrepreneurs starting a new (greenfield) enterprise.','https://www.standupmitra.in/',None),
('Startup India (DPIIT recognition)','Business',['business','youth'],18,120,'Tax and compliance benefits for startups','Recognised startups get easier compliance, IPR support and can apply for tax exemption.','https://www.startupindia.gov.in/','startup-india-dpiit'),
('CGTMSE credit guarantee','Business',['business'],18,120,'Collateral-free business loans','Banks can lend to micro and small enterprises without collateral, backed by a government guarantee.','https://www.cgtmse.in/',None),
# Women and girls
('Sukanya Samriddhi Yojana','Savings',['girl','woman'],0,10,'High-interest savings for a girl child','Open for a daughter under 10 at a post office or bank. Interest rate is set every quarter.','https://www.indiapost.gov.in/','sukanya-samriddhi'),
('PM Ujjwala Yojana','Welfare',['woman','lowincome'],18,120,'Free LPG connection','Deposit-free LPG connection for adult women from poor households.','https://pmuy.gov.in/','ujjwala-lpg'),
('Lakhpati Didi / DAY-NRLM','Welfare',['woman','lowincome'],18,120,'Self-help group support and livelihood loans','Women in self-help groups get training, bank linkage and support to earn ₹1 lakh or more a year.','https://lakhpatididi.gov.in/',None),
('One Stop Centre (Sakhi)','Welfare',['woman','girl'],0,120,'Free help for women facing violence','Medical, police, legal and counselling support in one place. Call 181 for the women helpline.','https://wcd.gov.in/',None),
# Students
('National Scholarship Portal','Education',['student'],10,35,'Central and state scholarships','Apply for pre-matric, post-matric and merit scholarships from many ministries on one portal.','https://scholarships.gov.in/','income-certificate'),
('PM-USP Central Sector Scholarship','Education',['student'],17,30,'Yearly scholarship for college students','For top Class 12 scorers from families below the income limit, for graduation and post-graduation.','https://scholarships.gov.in/',None),
('PM Vidyalaxmi','Education',['student'],17,35,'Collateral-free education loans','Education loans for students admitted to top-ranked institutions, with interest subvention for lower-income families.','https://pmvidyalaxmi.co.in/',None),
('APAAR ID','Education',['student'],3,35,'Lifelong digital academic ID','One ID that keeps your marks, certificates and credits together.','https://apaar.education.gov.in/','apaar-id'),
# Housing, food, money
('PM Awas Yojana – Urban 2.0','Housing',['lowincome'],18,120,'Help to build or buy a pucca house in cities','Assistance and interest subsidy for EWS, LIG and MIG families without a pucca house.','https://pmay-urban.gov.in/',None),
('PM Awas Yojana – Gramin','Housing',['lowincome'],18,120,'Financial help to build a pucca house in villages','For eligible rural families without a pucca house, selected from survey lists.','https://pmayg.dord.gov.in/',None),
('PM Surya Ghar Muft Bijli Yojana','Housing',['all'],18,120,'Subsidy up to ₹78,000 on rooftop solar','Install rooftop solar on your home and get a central subsidy based on system size.','https://pmsuryaghar.gov.in/',None),
('PM Garib Kalyan Anna Yojana (NFSA)','Food',['lowincome'],0,120,'Free food grains every month','Free ration for families with an NFSA ration card. One Nation One Ration Card lets you collect anywhere in India.','https://nfsa.gov.in/','ration-card'),
('PM Jan Dhan Yojana','Banking',['all','lowincome'],10,120,'Zero-balance bank account with RuPay card','Basic savings account with accident cover on the RuPay card and an overdraft facility for eligible holders.','https://pmjdy.gov.in/',None),
('Senior Citizens Savings Scheme','Savings',['senior'],60,120,'Regular interest income for seniors','Safe post office or bank deposit with quarterly interest. Rate is set every quarter.','https://www.indiapost.gov.in/',None),
('Public Provident Fund (PPF)','Savings',['all'],0,120,'Tax-free long-term savings','15-year government savings account at post offices and banks. Rate is set every quarter.','https://www.indiapost.gov.in/',None),
# Disability and seniors
('UDID card','Disability',['disability'],0,120,'Single disability ID for all benefits','Unique Disability ID used for concessions, pensions and other benefits across India.','https://www.swavlambancard.gov.in/','udid-card'),
('ADIP scheme','Disability',['disability','lowincome'],0,120,'Free or subsidised aids and appliances','Hearing aids, wheelchairs, tricycles and other aids for persons with disabilities within the income limit.','https://depwd.gov.in/',None),
('Rashtriya Vayoshri Yojana','Welfare',['senior','lowincome'],60,120,'Free assistive devices for seniors','Walking sticks, hearing aids, spectacles and more for eligible senior citizens.','https://socialjustice.gov.in/',None),
]
