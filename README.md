<p align="center">
  <img src="docs/images/banner.png" alt="BharatScheme" width="100%">
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#running-it">Run locally</a> ·
  <a href="#things-to-change-before-going-live">Go live</a> ·
  <a href="#backend-api">API</a> ·
  <a href="docs/DEPLOYMENT.md">Deploy on Hostinger</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/pages-179-022b50?style=flat-square" alt="179 pages">
  <img src="https://img.shields.io/badge/services-60-022b50?style=flat-square" alt="60 services">
  <img src="https://img.shields.io/badge/guides-41-022b50?style=flat-square" alt="41 guides">
  <img src="https://img.shields.io/badge/हिंदी-✓-fcd209?style=flat-square&labelColor=022b50" alt="Hindi">
  <img src="https://img.shields.io/badge/node-18%2B-2f5bd8?style=flat-square" alt="Node 18+">
  <img src="https://img.shields.io/badge/python-3-2f5bd8?style=flat-square" alt="Python 3">
</p>

Website for BharatScheme ([bharatscheme.com](https://bharatscheme.com)), a citizen services helpdesk. People come here to understand how to get a passport, PAN, Aadhaar update, driving licence, HSRP plate, GST registration and so on, and if they want, they can ask us to help them with it.

The site is in English and Hindi. It is a private service, not a government site, and it says so on every page.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/home.jpg" alt="Home page"><p align="center"><sub>Home</sub></p></td>
    <td width="50%"><img src="docs/images/service.jpg" alt="Service page"><p align="center"><sub>Service page with enquiry form</sub></p></td>
  </tr>
  <tr>
    <td><img src="docs/images/guides.jpg" alt="Guides"><p align="center"><sub>Guides</sub></p></td>
    <td><img src="docs/images/article.jpg" alt="Article"><p align="center"><sub>Article layout</sub></p></td>
  </tr>
  <tr>
    <td><img src="docs/images/schemes.jpg" alt="Scheme finder"><p align="center"><sub>Scheme finder</sub></p></td>
    <td><img src="docs/images/tool.jpg" alt="Tax regime calculator"><p align="center"><sub>Tax regime calculator</sub></p></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/m-home.jpg" width="24%" alt="Mobile home">&nbsp;
  <img src="docs/images/m-article.jpg" width="24%" alt="Mobile article">&nbsp;
  <img src="docs/images/m-hsrp.jpg" width="24%" alt="Mobile HSRP page">
  <br><sub>On mobile</sub>
</p>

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
- Links have no `.html` (`/rent-agreement`, `/about`). `frontend/src/server.js` serves them and redirects old `.html` links. If you ever upload `public/` as plain files instead, the included `.htaccess` does the same on Apache. For previewing files straight from disk, build with `CLEAN_URLS=0 ./build.sh`.
- `DOMAIN` in `frontend/generator/gen.py` is already `https://bharatscheme.com/`. Change it only if the domain changes.
- Create the `help@bharatscheme.com` mailbox, or change the email in the generator.
- Company name, address, contact details and grievance officer are still placeholders in the footer, about page and legal pages.
- Privacy policy and terms are templates. Get them checked by a lawyer.

Then run `./build.sh` again and upload the contents of `frontend/public/`.

## Backend API

```
GET   /api/health               shows if the database is connected
POST  /api/leads                { name, phone, state, service, lang, page, consent: true, details? }
GET   /api/leads                ?status=new&q=search   (admin)
GET   /api/leads/stats          counts for the dashboard (admin)
PATCH /api/leads/:id            { status, notes }      (admin)
GET   /api/leads/export.csv     (admin)
GET   /admin                    the leads dashboard
```

Admin calls need `Authorization: Bearer <ADMIN_TOKEN>`. POST is limited to 10 requests per 15 minutes per IP, and wrong admin tokens are limited too. CORS only allows the domains in `ALLOWED_ORIGINS`. All settings come from `.env`, see `.env.example`. Don't commit `.env`.

The `leads` table is created automatically on first start, so `schema.sql` is only there for reference.

### Leads dashboard

Open `https://api.bharatscheme.com/admin` and log in with the `ADMIN_TOKEN`. It shows today's and this week's leads, lets you call or WhatsApp a person in one tap, change the status (new, contacted, in progress, done, closed), keep notes, search, and download everything as CSV. It refreshes every minute.

Every enquiry form on the site sends leads here, including the HSRP booking form (vehicle number, type, PIN and so on go into `details`).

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
