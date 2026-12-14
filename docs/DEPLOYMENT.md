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

## 3. Before running ads

- Fill in real business name, address, contact details and grievance officer.
- Publish final privacy, terms and refund policies reviewed by a lawyer.
- Complete Google Ads advertiser verification. See the internal `ads-guide.html` page for per-service policy notes.
