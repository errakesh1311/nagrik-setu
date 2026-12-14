# Nagrik Setu

Website for a citizen services helpdesk. People come here to understand how to get a passport, PAN, Aadhaar update, driving licence, HSRP plate, GST registration and so on, and if they want, they can ask us to help them with it.

The site is in English and Hindi. It is a private service, not a government site, and it says so on every page.

## What's in the repo

There are two parts.

**frontend/** is the website itself. It's plain HTML/CSS/JS, but I don't write the pages by hand. A small Python script builds all of them from content files. This keeps 179 pages consistent, and adding a new service takes a few minutes. The built site sits in `frontend/public/` and can be uploaded straight to Hostinger.

**backend/** is a small Node/Express API. Right now it does one thing: it saves enquiries from the contact form to MySQL. Payments and login will go here later.

```
frontend/
  generator/   build scripts (run gen3.py)
  content/     services, Hindi text, articles, schemes, tools
  assets/      site.css, site.js, HSRP page source
  public/      built site, don't edit by hand
  build.sh
backend/
  src/         express app, routes, db
  test/
  schema.sql
  .env.example
docs/
  DEPLOYMENT.md
  CONTENT.md
```

## What the site has

- 60 service pages, each with documents needed, steps, official portal link, FAQs and an enquiry form. All of them have a Hindi version too (`hi-*.html`).
- 41 guides. The newer ones have highlights, a table of contents, FAQs and related guides.
- A scheme finder with 56 central schemes. You can filter by age, category, or who you are (farmer, student, senior, etc).
- Tools: old vs new tax regime, GST eligibility, APY contribution, Udyam category, FSSAI licence type, vehicle compliance, gig worker benefits and a document checklist.
- A separate HSRP booking help page, with its own Hindi toggle.
- Sitemap, OG image, FAQ/Article schema, search, WhatsApp button.

## Running it

Website:

```
cd frontend
pip install pillow
./build.sh
```

Then open `public/index.html`.

Backend:

```
cd backend
cp .env.example .env
npm install
npm start
```

`http://localhost:3000/api/health` should return `{"ok":true}`. If you leave `DB_HOST` empty, leads go to a local file (`data/leads.jsonl`). That's only meant for testing.

`npm test` runs the form validation tests.

## Things to change before going live

- `frontend/assets/site.js`: put the real WhatsApp number in `CFG.whatsapp`. If the backend is deployed, also set `CFG.api`.
- `frontend/generator/gen.py`: set `DOMAIN`.
- Company name, address, contact details and grievance officer are still placeholders in the footer, about page and legal pages.
- Privacy policy and terms are templates. Get them checked by a lawyer.

Then run `./build.sh` again and upload the contents of `frontend/public/`.

## Backend API

```
GET  /api/health
POST /api/leads    { name, phone, state, service, lang, page, consent: true }
GET  /api/leads    needs Authorization: Bearer <ADMIN_TOKEN>
```

POST is limited to 10 requests per 15 minutes per IP. CORS only allows the domains in `ALLOWED_ORIGINS`. All settings come from `.env`, see `.env.example`. Don't commit `.env`.

Hostinger setup (MySQL + Node app) is written up in `docs/DEPLOYMENT.md`.

## Adding content

Everything is in `frontend/content/`. Edit, rebuild, upload. `docs/CONTENT.md` explains the fields for services, articles and schemes.

A few rules I'm following for content:
- Check fees and rules against the official site before publishing. They change often (passport fees changed in July 2026, for example).
- Show the government fee and our charge separately.
- No government logos, no fake reviews or numbers.
- Never ask anyone for an OTP, password or PIN.

## Google Ads note

Some services (passport, HSRP, etc.) come under Google's policy on government documents and services, and need certification before you can run ads. `ads-guide.html` (not linked anywhere, noindex) lists which pages fall where. Check the current policy before launching campaigns.

## To do

- Real business details and final legal pages
- Payment gateway (Cashfree or Razorpay)
- Login and order tracking
- WhatsApp Business API
- Hindi for guides, tools and schemes
- More guides

## License

Private project. © 2026 Rakesh Kumar. Please don't copy or reuse without asking.
