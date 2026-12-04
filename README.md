# Finger Chops Ventures — Production Wholesale Order & Staff Admin Portal

Production-ready React + Vite + Tailwind CSS web application backed by **Google Sheets** and **Google Drive** (zero demo data, server-side token authentication, live catalog pricing, receipt upload, pickup scheduling, and multi-channel pickup notifications).

---

## Step 1: Configure Google Sheets & Apps Script Backend

1. Open your **Finger Chops Online Orders** Google Sheet.
2. Click **Extensions → Apps Script**.
3. Delete any default code, paste the full contents of `google-apps-script/Code.gs`, and click **Save**.
4. Click **Project Settings** (gear icon) → scroll to **Script Properties** → click **Add script property** and add:
   - `INITIAL_ADMIN_USER` = `admin` (or your preferred username)
   - `INITIAL_ADMIN_PIN` = a private 6-digit PIN (e.g., `482910`)
   - `API_SECRET` = a random shared secret string (optional, must match `VITE_API_SECRET` in Vercel)
   - *(Optional for automated Nigerian SMS)* `TERMII_API_KEY` and `TERMII_SENDER_ID` (`FingerChops`)
5. Return to the **Editor** tab, select `setupProductionSheets` in the top function dropdown, and click **Run**. Authorize Google Drive, Sheets, and Gmail permissions when prompted.
   - *Verification:* Refresh your Google Sheet and confirm 6 tabs were created (`Orders`, `Customers`, `Staff_Users`, `Products`, `Settings`, `Audit_Log`) plus a `Finger Chops Payment Receipts` folder in Google Drive.
6. Click **Deploy → New deployment → Select type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
7. Click **Deploy** and copy the **Web App URL** (ends with `/exec`).
8. *(Optional auto-alerts on sheet edit)*: Open **Triggers** (clock icon) → **Add Trigger** → Function: `onOrderStatusEdit`, Event source: `From spreadsheet`, Event type: `On edit`.

---

## Step 2: Test Locally & Push to GitHub

```bash
cd fingerchops-online-order-prod
npm install
cp .env.example .env.local
```

Edit `.env.local` and paste your Apps Script `/exec` URL into `VITE_APPS_SCRIPT_URL` (and `VITE_API_SECRET` if set). Start locally to verify:

```bash
npm run dev
```

Push to GitHub (`.env.local` is ignored by `.gitignore`):

```bash
git init
git add .
git commit -m "Production release: Finger Chops wholesale order portal and staff admin"
git branch -M main
git remote add origin https://github.com/yaotelcom/fingerchops-online-order.git
git push -u origin main
```

---

## Step 3: Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `yaotelcom/fingerchops-online-order`.
2. Confirm Framework Preset is **Vite**, Build Command is `npm run build`, and Output Directory is `dist`.
3. Open **Environment Variables** and add:
   - `VITE_APPS_SCRIPT_URL` = your Google Apps Script `/exec` URL
   - `VITE_API_SECRET` = same value as `API_SECRET` in Apps Script (leave blank if unused)
4. Click **Deploy**.

---

## Step 4: First-Time Production Go-Live Checklist

1. Visit `https://your-app.vercel.app/admin` and sign in with `INITIAL_ADMIN_USER` and `INITIAL_ADMIN_PIN`.
2. Open **Business & Bank Settings** and enter your real Bank Name, Account Number, Dispatch WhatsApp (`234...`), and Pickup Location.
3. Open **Catalog Pricing** to verify or update wholesale NGN prices for all 9 bread SKUs.
4. Open **Staff Users & Roles** to create individual accounts for `Accounts` (payment verification) and `Dispatch` (packing & notifications).
5. Open **Customer Access** to register your top wholesale buyers and send their direct Order Page links (`/?customer=FC-C101`) via WhatsApp.
