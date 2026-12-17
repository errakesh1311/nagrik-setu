# Deployment (Hostinger)

## 1. Website (frontend)

### Option A: Hostinger Node.js app from GitHub (auto-deploy on every push)

Use these build settings in hPanel:

| Setting | Value |
|---|---|
| Framework | Express |
| Root directory | `frontend` |
| Entry file | `src/server.js` |
| Node version | 18 or newer |
| Package manager | npm |

`frontend/src/server.js` serves the pre-built pages in `frontend/public/`. There's no build step on the server. Run `./build.sh` locally after changing content, then commit and push.

### Option B: plain file upload


1. Run `cd frontend && ./build.sh`.
2. In Hostinger hPanel, open **File Manager** for your domain and go to `public_html`.
3. Upload everything inside `frontend/public/` (not the folder itself).
4. Visit your domain and check the home page, a service page, a guide and the Hindi version.

## 2. Lead API (backend), optional

1. In hPanel, create a **MySQL database** and user. The `leads` table is created automatically when the API starts.
2. Create a **Node.js app** (for example on `api.bharatscheme.com`) and deploy the `backend/` folder.
3. Set environment variables from `.env.example` in the Node.js app settings:
   `ALLOWED_ORIGINS`, `ADMIN_TOKEN`, `DB_HOST=127.0.0.1`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
4. Open `https://api.bharatscheme.com/api/health`; it should show `"db":"connected"`. If it shows an error code, the database settings are wrong.
5. Open `https://api.bharatscheme.com/admin` and log in with your `ADMIN_TOKEN` to see leads.
6. In `frontend/assets/site.js`, set `api: 'https://api.bharatscheme.com'`, rebuild and re-upload the website.

## Login and payments (rent agreement checkout)

The rent agreement now has a checkout: the builder → log in → add-ons → pay with Cashfree → order page.
Everything below goes in the **api** app's environment variables on Hostinger (never in the frontend app, never in GitHub). The tables (users, sessions, orders) are created automatically.

**Always needed**

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `AUTH_SECRET` | a long random string (64+ characters). Changing it logs everyone out |
| `COOKIE_DOMAIN` | `.bharatscheme.com` |
| `ALLOWED_ORIGINS` | `https://bharatscheme.com,https://www.bharatscheme.com` |
| `SITE_URL` / `API_URL` | `https://bharatscheme.com` / `https://api.bharatscheme.com` |

**SMS OTP** (pick one)
- MSG91: create an OTP template on MSG91 (DLT-approved, with the OTP as a variable), then set `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`.
- 2Factor: set `SMS_PROVIDER=2factor`, `TWOFACTOR_API_KEY`, and `TWOFACTOR_TEMPLATE` if you made a template.

**Email OTP (quickest to start, no DLT needed)**
1. hPanel → Emails → create a mailbox, e.g. `no-reply@bharatscheme.com`.
2. Set `SMTP_HOST=smtp.hostinger.com`, `SMTP_PORT=465`, `SMTP_USER=no-reply@bharatscheme.com`, `SMTP_PASS=` (that mailbox's password), `MAIL_FROM=no-reply@bharatscheme.com`.
3. The login page then shows "Use email instead" (or email only, if SMS isn't set up yet).

**Google sign-in**
1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID → *Web application*.
2. Authorised JavaScript origins: `https://bharatscheme.com` and `https://www.bharatscheme.com`.
3. Put the client ID in `GOOGLE_CLIENT_ID`. (No secret needed.)

**Cashfree**
1. Cashfree dashboard → Developers → API keys. Start with the **test** keys: `CASHFREE_ENV=sandbox`, `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`.
2. Developers → Webhooks: add `https://api.bharatscheme.com/api/payments/cashfree/webhook` for payment events.
3. For live money: whitelist `bharatscheme.com` in Cashfree, switch to the production keys and set `CASHFREE_ENV=production`.

**Prices:** rent agreement prices live in `backend/src/lib/pricing.js`. Every other service's fee is set in `frontend/generator/gen11_services.py` (by category, with per-service overrides); `./build.sh` copies it to `backend/src/lib/services.json`, so redeploy both apps after changing a price. Fee 0 means free help (no payment). The website reads them from the API, and the amount charged is always worked out on the server. Stamp duty is not charged online: the team confirms it and collects it at actual cost.

**Check:** open `https://api.bharatscheme.com/api/health`. It shows `login.otp`, `login.google` and `payments`. Anything that says "not set up" is missing a variable. Orders also appear in the leads dashboard (`/admin`) as "Rent agreement (order)", and the note changes to PAID once Cashfree confirms.

## Orders: emails and the admin dashboard

- Add `ADMIN_EMAIL=you@example.com` in the api app. You get an email for every new order and every payment. Customers get a receipt by email when they pay (if they gave an email).
- Open `https://api.bharatscheme.com/admin`, log in with `ADMIN_TOKEN`, and click **Orders**.
  - Change the **Work step** (Order received, Checking your details, Waiting for you, Work in progress, Ready, Completed) and write a message. The customer sees both in My Orders, and gets an email if "Email the customer" is ticked.
  - **Mark paid (offline)** for orders paid by UPI or cash outside the website. **Cancel order** if the customer cancels.
- `ESIGN_ENABLED`: leave empty until an Aadhaar eSign provider is connected. Then set it to `true` here, and set `ESIGN_LIVE = True` in `frontend/generator/gen6_rent.py` to remove the "Coming soon" labels.

## 3. Before running ads

- Fill in real business name, address, contact details and grievance officer.
- Publish final privacy, terms and refund policies reviewed by a lawyer.
- Complete Google Ads advertiser verification. See the internal `ads-guide.html` page for per-service policy notes.

## Pay by UPI (until a payment gateway is approved)

Set these on the **api** app and redeploy:

- `UPI_ID`: your business UPI ID, for example `bharatscheme@ybl`. Use a business account in the name BharatScheme, not a personal UPI ID.
- `UPI_NAME`: the name customers see in their UPI app, for example `BharatScheme`.

The order page then shows a UPI QR code, a "Pay with PhonePe, Google Pay or Paytm" button on phones, and a box for the 12-digit UTR. You get an email, and the order shows "UPI paid? Check UTR" in the admin panel. Check the money arrived in your UPI or bank app, then click **Mark as paid**. When Cashfree (or another gateway) is switched on, the UPI box goes away by itself.

## PayU payments

Used automatically when the Cashfree keys are empty. Set these on the **api** app and redeploy:

- `PAYU_KEY` and `PAYU_SALT`: from the PayU dashboard (Developers / API keys). Never put them in GitHub or chat.
- `PAYU_ENV`: `test` while you try it with PayU's test keys, then `production` with the live keys once your account is activated.

In the PayU dashboard, set the **webhook** (payment success and failure) to `https://api.bharatscheme.com/api/payments/payu/webhook`.

How it works: the customer is sent to PayU's payment page (UPI, cards, net banking, wallets) and comes back to `/rent-agreement-order?order_id=…`. The server checks PayU's hash and then asks PayU's verify API before it marks an order paid, so a faked "success" can't mark anything paid. When a gateway is on, the UPI box on the order page goes away by itself.

## Razorpay payments

Set these on the **api** app and redeploy:

- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`: Razorpay Dashboard → Account & Settings → API Keys. `rzp_test_…` keys take test payments only; switch to `rzp_live_…` keys when your account is activated.
- `PAYMENT_GATEWAY=razorpay`: needed if PayU keys are also set, otherwise PayU is used first.
- Optional webhook: Razorpay Dashboard → Webhooks → URL `https://api.bharatscheme.com/api/payments/razorpay/webhook`, events `payment.captured` and `payment.failed`, and put the same secret in `RAZORPAY_WEBHOOK_SECRET`.

How it works: when a customer pays, the server creates a Razorpay order (`POST /v1/orders`, amount in paise, receipt = our order ID). The Razorpay window opens on our page. On success the browser sends `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature` to `POST /api/payments/razorpay/verify`, which checks `HMAC-SHA256(order_id|payment_id, KEY_SECRET)` and marks the order paid only if it matches. If the browser closes early, the order page asks Razorpay for the order's payments, and the webhook catches it too.

Test card in test mode: see https://razorpay.com/docs/payments/payments/test-card-details/ (use any future expiry and any CVV). UPI test ID: `success@razorpay`.
