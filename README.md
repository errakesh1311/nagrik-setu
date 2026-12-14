# Nagrik Setu

A private citizen-services helpdesk website: guides, tools and expert help for passport, PAN, Aadhaar, driving licence, HSRP, GST, schemes and more. English and Hindi.

> Nagrik Setu is a private service, not a government website.

## Project structure

```
nagrik-setu/
├── frontend/              Static website (deploy the public/ folder)
│   ├── generator/         Python scripts that build every page
│   ├── content/           All content: services, Hindi text, articles, schemes, tools
│   ├── assets/            site.css, site.js, HSRP landing page source
│   ├── public/            Built website, ready to upload (generated, don't edit by hand)
│   └── build.sh           Rebuilds public/
├── backend/               Node.js API that saves leads from the website form
│   ├── src/               Express app, routes, storage, validation
│   ├── test/              Unit tests
│   ├── schema.sql         MySQL table
│   └── .env.example       Settings template
└── docs/
    ├── DEPLOYMENT.md      How to put it live on Hostinger
    └── CONTENT.md         How to add services, articles and schemes
```

## Quick start

**Frontend**

```bash
cd frontend
./build.sh            # needs Python 3 and Pillow (pip install pillow)
# open public/index.html in a browser
```

**Backend**

```bash
cd backend
cp .env.example .env  # fill in your values
npm install
npm start             # http://localhost:3000/api/health
npm test
```

## Before going live

1. In `frontend/assets/site.js`, set your WhatsApp number (and the API URL if you deploy the backend).
2. Replace placeholder contact details, company name and grievance officer in the generator and legal pages.
3. Set `DOMAIN` in `frontend/generator/gen.py` to your real domain (used in sitemap and canonical links).
4. Rebuild with `./build.sh` and upload `frontend/public/`.

See `docs/DEPLOYMENT.md` for full steps.
