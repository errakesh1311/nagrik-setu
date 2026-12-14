# Backend: lead API

A small Express API that saves enquiries from the website form.

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/leads` | Save a lead: `{ name, phone, state, service, lang, page, consent: true }`. Rate-limited to 10 per 15 minutes per IP. |
| GET | `/api/leads?status=&q=&limit=` | List leads (admin) |
| GET | `/api/leads/stats` | Dashboard counts (admin) |
| PATCH | `/api/leads/:id` | Update `status` / `notes` (admin) |
| GET | `/api/leads/export.csv` | CSV download (admin) |
| GET | `/admin` | Leads dashboard |

Admin routes need `Authorization: Bearer <ADMIN_TOKEN>` and are disabled if it's empty.

## Storage

- With `DB_HOST` set: MySQL. The table is created (and new columns added) automatically on start.
- Without it: `data/leads.jsonl`, for local development only.

## Run

```bash
cp .env.example .env
npm install
npm start
npm test
```

## Security notes

- No secrets in code: everything comes from environment variables.
- CORS allows only the origins in `ALLOWED_ORIGINS`.
- Input is validated and length-limited; a honeypot field blocks simple bots.
- The site never collects OTPs, passwords or payment details.

## Next steps

Payments (Cashfree/Razorpay), customer login and order tracking will be added here.
