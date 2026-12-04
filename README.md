# Finger Chops Ventures — Wholesale Online Ordering & Pickup App

React + Vite + Tailwind CSS web application connected to **Google Sheets** and **Google Drive** via Google Apps Script, ready for **GitHub** and **Vercel** deployment.

## Features
- **Wholesale Ordering:** All 9 Finger Chops bread SKUs with verified NGN wholesale pricing, quick `+10` / `+50` steppers, pickup date/time scheduler, and bank transfer details.
- **Payment Receipt Upload:** Customers attach JPG, PNG, WEBP, or PDF transfer receipts (up to 5 MB), automatically saved to a `Finger Chops Payment Receipts` folder in Google Drive with the file link logged in Google Sheets.
- **Live Order Tracking:** Customers look up orders by Order ID, phone number, or name to view the 4-stage progress tracker and enable Browser Ready Alerts.
- **Staff Dispatch & Pickup Alerts:** PIN-protected staff view with 1-click **WhatsApp (`wa.me`)**, **SMS (`sms:` or Termii API)**, **Email (`MailApp` / `mailto:`)**, and **Phone Call (`tel:`)** notifications, plus an optional Google Sheet `onOrderStatusEdit` auto-alert trigger.

---

## 1. Connect Your Google Sheet (Apps Script Backend)

1. Open your **Finger Chops Online Orders** Google Sheet.
2. Click **Extensions → Apps Script**.
3. Replace the default code with the contents of `google-apps-script/Code.gs` and click **Save**.
4. Click **Deploy → New deployment → Select type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. Click **Deploy**, authorize permissions, and copy the **Web App URL** (ends with `/exec`).
6. *(Optional — Automatic alerts when editing the Sheet directly)*: In Apps Script, go to **Triggers → Add Trigger**, select `onOrderStatusEdit`, event source `From spreadsheet`, event type `On edit`.
7. *(Optional — Automated Nigerian SMS via Termii)*: In Apps Script **Project Settings → Script Properties**, add `TERMII_API_KEY` and `TERMII_SENDER_ID`.

---

## 2. Push to GitHub

```bash
cd fingerchops-online-order
npm install
git init
git add .
git commit -m "Initial commit: Finger Chops online ordering and pickup alerts"
git branch -M main
git remote add origin https://github.com/yaotelcom/fingerchops-online-order.git
git push -u origin main
```

---

## 3. Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `yaotelcom/fingerchops-online-order`.
2. Vercel auto-detects **Vite** (`npm run build` → `dist`).
3. Expand **Environment Variables** and add:
   - `VITE_APPS_SCRIPT_URL` = your Google Apps Script `/exec` URL
   - `VITE_STAFF_PIN` = your private staff PIN (e.g., `4829`)
   - `VITE_BANK_NAME` = your bank name
   - `VITE_ACCOUNT_NAME` = `Finger Chops Ventures`
   - `VITE_ACCOUNT_NUMBER` = your real account number
   - `VITE_DISPATCH_WHATSAPP` = dispatch WhatsApp in `234...` format
   - `VITE_PICKUP_LOCATION` = your bakery pickup address
4. Click **Deploy**. Any future `git push` to `main` automatically redeploys your live Vercel site.
