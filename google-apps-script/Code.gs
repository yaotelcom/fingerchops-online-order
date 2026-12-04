/**
 * Finger Chops Ventures — Production Google Sheets & Drive Backend (v2.1)
 *
 * ZERO DEMO DATA. Manages 6 live sheets automatically:
 *   1. Orders       — Wholesale orders, Drive receipt links, pickup schedule, status & alert logs
 *   2. Customers    — Registered wholesale customer accounts, access PINs & approval status
 *   3. Staff_Users  — Staff accounts, roles (Admin, Accounts, Dispatch), PINs & last login
 *   4. Products     — Live NGN wholesale bread catalog (editable in Sheet or Admin UI)
 *   5. Settings     — Live Bank Details, Dispatch WhatsApp, Pickup Location & Access Policy
 *   6. Audit_Log    — Timestamped accountability log of logins, approvals & order status updates
 *
 * ONE-TIME SETUP IN GOOGLE APPS SCRIPT:
 *   1. Open your Google Sheet ("Finger Chops Online Orders") -> Extensions -> Apps Script.
 *   2. Paste this entire file into Code.gs and click Save.
 *   3. Go to Project Settings (gear icon) -> Script Properties -> Add Script Properties:
 *        - INITIAL_ADMIN_USER : admin (or your preferred username)
 *        - INITIAL_ADMIN_PIN  : (set a strong 6-digit PIN, e.g. 482910)
 *        - API_SECRET         : (optional random secret string matching VITE_API_SECRET in Vercel)
 *        - TERMII_API_KEY     : (optional, for automated Nigerian SMS alerts)
 *        - TERMII_SENDER_ID   : FingerChops (optional, for Termii SMS)
 *   4. Select function "setupProductionSheets" in the toolbar and click Run once (authorize permissions).
 *   5. Update your real Bank Name, Account Number, and Dispatch WhatsApp in the "Settings" tab.
 *   6. Click Deploy -> New deployment -> Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   7. Copy the Web App URL (ends with /exec) into Vercel Environment Variable:
 *        VITE_APPS_SCRIPT_URL
 *   8. (Optional) Triggers -> Add Trigger -> onOrderStatusEdit (From spreadsheet -> On edit).
 */

const SHEETS = {
  ORDERS: 'Orders',
  CUSTOMERS: 'Customers',
  STAFF: 'Staff_Users',
  PRODUCTS: 'Products',
  SETTINGS: 'Settings',
  AUDIT: 'Audit_Log',
};

const RECEIPT_FOLDER_NAME = 'Finger Chops Payment Receipts';
const SESSION_TTL_SECONDS = 21600; // 6 hours

const ORDER_HEADERS = [
  'Order ID', 'Timestamp', 'Customer Name', 'Phone / WhatsApp', 'Email',
  'Pickup Date', 'Pickup Time', 'Notify Channels', 'Items Ordered',
  'Total Units', 'Total Amount (NGN)', 'Payment Ref', 'Receipt Link',
  'Status', 'Last Notified At', 'Last Notified Via', 'Driver / Pickup Notes',
  'Items JSON', 'Customer Code'
];

const STAFF_HEADERS = [
  'Staff ID', 'Full Name', 'Username', 'Role', 'PIN', 'Status', 'Created At', 'Last Login'
];

const CUSTOMER_HEADERS = [
  'Customer Code', 'Customer / Business Name', 'Phone / WhatsApp', 'Email',
  'Access PIN', 'Status', 'Default Notes', 'Created At'
];

const PRODUCT_HEADERS = [
  'Product ID', 'Product Name', 'Wholesale Price (NGN)', 'Tag', 'Unit', 'Active'
];

const SETTINGS_HEADERS = ['Key', 'Value'];

const AUDIT_HEADERS = ['Timestamp', 'Actor', 'Role', 'Action', 'Details'];

const DEFAULT_PRODUCTS_SEED = [
  ['mini-bread', 'Fingerchops Mini Bread (Wholesale)', 290, 'Top Seller', 'loaf', 'TRUE'],
  ['delight', 'Delight Bread (Wholesale)', 300, 'Popular', 'loaf', 'TRUE'],
  ['crown-delight', 'Crown Delight Bread (Wholesale)', 400, 'Popular', 'loaf', 'TRUE'],
  ['small-large', 'Small Large Bread (Wholesale)', 600, 'Standard', 'loaf', 'TRUE'],
  ['normal-large', 'Normal Large Bread (Wholesale)', 1080, 'Standard', 'loaf', 'TRUE'],
  ['wheat', 'Wheat Bread (Wholesale)', 1150, 'Specialty', 'loaf', 'TRUE'],
  ['economy', 'Economy Loaf (Wholesale)', 1400, 'Value', 'loaf', 'TRUE'],
  ['extra-large', 'Extra Large Bread (Wholesale)', 1620, 'Top Revenue', 'loaf', 'TRUE'],
  ['mixed-fruit', 'Mixed Fruit Bread (Wholesale)', 1680, 'Premium', 'loaf', 'TRUE'],
];

const DEFAULT_SETTINGS_SEED = [
  ['businessName', 'Finger Chops Ventures'],
  ['bankName', 'UPDATE BANK NAME IN SETTINGS'],
  ['accountName', 'Finger Chops Ventures'],
  ['accountNumber', '0000000000'],
  ['dispatchWhatsApp', '2348000000000'],
  ['pickupLocation', 'Finger Chops Bakery Dispatch Bay'],
  ['customerAccessMode', 'registered_only'],
];

/**
 * Run this function ONCE from the Apps Script editor before deploying.
 */
function setupProductionSheets() {
  getOrdersSheet_();
  getCustomersSheet_();
  getStaffSheet_();
  getProductsSheet_();
  getSettingsSheet_();
  getAuditSheet_();
  getOrCreateReceiptFolder_();
  Logger.log('All 6 Finger Chops production sheets and Drive folder initialized successfully.');
}

function getOrCreateSheet_(name, headers, seedRows) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#1B365D')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
    if (seedRows && seedRows.length) {
      seedRows.forEach(r => sheet.appendRow(r));
    }
  }
  return sheet;
}

function getOrdersSheet_() { return getOrCreateSheet_(SHEETS.ORDERS, ORDER_HEADERS, []); }
function getCustomersSheet_() { return getOrCreateSheet_(SHEETS.CUSTOMERS, CUSTOMER_HEADERS, []); }
function getProductsSheet_() { return getOrCreateSheet_(SHEETS.PRODUCTS, PRODUCT_HEADERS, DEFAULT_PRODUCTS_SEED); }
function getSettingsSheet_() { return getOrCreateSheet_(SHEETS.SETTINGS, SETTINGS_HEADERS, DEFAULT_SETTINGS_SEED); }
function getAuditSheet_() { return getOrCreateSheet_(SHEETS.AUDIT, AUDIT_HEADERS, []); }

function getStaffSheet_() {
  const props = PropertiesService.getScriptProperties();
  const initUser = props.getProperty('INITIAL_ADMIN_USER') || 'admin';
  const initPin = props.getProperty('INITIAL_ADMIN_PIN') || 'ChangeMe123';
  return getOrCreateSheet_(SHEETS.STAFF, STAFF_HEADERS, [
    ['STF-001', 'Primary Administrator', initUser, 'Admin', initPin, 'Active', new Date().toISOString(), '']
  ]);
}

function getOrCreateReceiptFolder_() {
  const folders = DriveApp.getFoldersByName(RECEIPT_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(RECEIPT_FOLDER_NAME);
}

function saveReceiptToDrive_(base64Data, mimeType, fileName, orderId) {
  if (!base64Data) return '';
  const folder = getOrCreateReceiptFolder_();
  const cleanBase64 = base64Data.indexOf(',') > -1 ? base64Data.split(',')[1] : base64Data;
  const decoded = Utilities.base64Decode(cleanBase64);
  const safeName = `${orderId}_${fileName || 'receipt'}`;
  const blob = Utilities.newBlob(decoded, mimeType || 'application/octet-stream', safeName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function logAudit_(actor, role, action, details) {
  try {
    getAuditSheet_().appendRow([new Date().toISOString(), actor || 'System', role || 'System', action, details || '']);
  } catch (e) {}
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyApiSecret_(providedSecret) {
  const configured = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  if (!configured) return true;
  return String(providedSecret || '') === String(configured);
}

function createStaffToken_(staffUser) {
  const token = Utilities.getUuid() + '-' + Utilities.getUuid();
  const sessionObj = {
    staffId: staffUser.staffId,
    fullName: staffUser.fullName,
    username: staffUser.username,
    role: staffUser.role,
  };
  CacheService.getScriptCache().put('STAFF_TOK_' + token, JSON.stringify(sessionObj), SESSION_TTL_SECONDS);
  return token;
}

function verifyStaffToken_(token, requiredRole) {
  if (!token) return null;
  const raw = CacheService.getScriptCache().get('STAFF_TOK_' + token);
  if (!raw) return null;
  const session = JSON.parse(raw);
  if (requiredRole && session.role !== requiredRole) return null;
  return session;
}

function normalizeDigits_(val) {
  let d = String(val || '').replace(/\D/g, '');
  if (d.startsWith('234') && d.length === 13) d = '0' + d.slice(3);
  return d;
}

function readSettingsMap_() {
  const sheet = getSettingsSheet_();
  const lr = sheet.getLastRow();
  const map = {};
  if (lr > 1) {
    const rows = sheet.getRange(2, 1, lr - 1, 2).getValues();
    rows.forEach(r => {
      if (r[0]) map[String(r[0]).trim()] = String(r[1] === null || r[1] === undefined ? '' : r[1]).trim();
    });
  }
  return map;
}

function readProductsList_() {
  const sheet = getProductsSheet_();
  const lr = sheet.getLastRow();
  if (lr <= 1) return [];
  return sheet.getRange(2, 1, lr - 1, PRODUCT_HEADERS.length).getValues().map(r => ({
    id: String(r[0] || ''),
    name: String(r[1] || ''),
    price: Number(r[2] || 0),
    tag: String(r[3] || ''),
    unit: String(r[4] || 'loaf'),
    active: String(r[5]).toUpperCase() !== 'FALSE',
  }));
}

function rowToOrder_(row) {
  let parsedItems = [];
  try { parsedItems = row[17] ? JSON.parse(row[17]) : []; } catch (e) { parsedItems = []; }
  return {
    orderId: String(row[0] || ''),
    createdAt: String(row[1] || ''),
    customerName: String(row[2] || ''),
    phone: String(row[3] || ''),
    email: String(row[4] || ''),
    pickupDate: String(row[5] || ''),
    pickupTime: String(row[6] || ''),
    notifyChannels: String(row[7] || '').split(',').map(s => s.trim()).filter(Boolean),
    itemsSummary: String(row[8] || ''),
    totalUnits: Number(row[9] || 0),
    totalAmount: Number(row[10] || 0),
    paymentRef: String(row[11] || ''),
    receiptUrl: String(row[12] || ''),
    status: String(row[13] || 'Pending Verification'),
    lastNotifiedAt: String(row[14] || ''),
    lastNotifiedVia: String(row[15] || ''),
    notes: String(row[16] || ''),
    items: parsedItems,
    customerCode: String(row[18] || ''),
  };
}

function rowToStaff_(row) {
  return {
    staffId: String(row[0] || ''),
    fullName: String(row[1] || ''),
    username: String(row[2] || ''),
    role: String(row[3] || 'Dispatch'),
    pin: String(row[4] || ''),
    status: String(row[5] || 'Active'),
    createdAt: String(row[6] || ''),
    lastLogin: String(row[7] || ''),
  };
}

function rowToCustomer_(row) {
  return {
    customerCode: String(row[0] || ''),
    customerName: String(row[1] || ''),
    phone: String(row[2] || ''),
    email: String(row[3] || ''),
    accessPin: String(row[4] || ''),
    status: String(row[5] || 'Approved'),
    defaultNotes: String(row[6] || ''),
    createdAt: String(row[7] || ''),
  };
}

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (!verifyApiSecret_(p.apiKey)) {
      return jsonOut_({ status: 'error', message: 'Unauthorized API key.' });
    }

    const action = p.action || 'bootstrap';

    // Public bootstrap: settings + active products (safe for customers)
    if (action === 'bootstrap') {
      return jsonOut_({
        status: 'success',
        settings: readSettingsMap_(),
        products: readProductsList_(),
      });
    }

    // Public order tracking (by Order ID, Customer Code, or Phone)
    if (action === 'track') {
      const q = String(p.q || '').trim().toLowerCase();
      if (!q || q.length < 3) return jsonOut_({ status: 'success', orders: [] });
      const sheet = getOrdersSheet_();
      const lr = sheet.getLastRow();
      if (lr <= 1) return jsonOut_({ status: 'success', orders: [] });
      const allOrders = sheet.getRange(2, 1, lr - 1, ORDER_HEADERS.length).getValues().map(rowToOrder_).reverse();
      const qDigits = normalizeDigits_(q);
      const matches = allOrders.filter(o => {
        const idMatch = o.orderId.toLowerCase() === q || (q.length >= 6 && o.orderId.toLowerCase().includes(q));
        const codeMatch = o.customerCode && o.customerCode.toLowerCase() === q;
        const phoneMatch = qDigits.length >= 7 && normalizeDigits_(o.phone) === qDigits;
        return idMatch || codeMatch || phoneMatch;
      });
      return jsonOut_({ status: 'success', orders: matches.slice(0, 25) });
    }

    // Authenticated Staff Endpoints
    const staffSession = verifyStaffToken_(p.token, null);
    if (!staffSession) {
      return jsonOut_({ status: 'error', code: 'UNAUTHORIZED', message: 'Staff session expired. Please sign in again.' });
    }

    if (action === 'list_orders') {
      const sheet = getOrdersSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, ORDER_HEADERS.length).getValues() : [];
      return jsonOut_({ status: 'success', orders: rows.map(rowToOrder_).reverse() });
    }

    // Admin-Only Endpoints
    if (staffSession.role !== 'Admin') {
      return jsonOut_({ status: 'error', code: 'FORBIDDEN', message: 'Administrator privileges required.' });
    }

    if (action === 'list_staff') {
      const sheet = getStaffSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, STAFF_HEADERS.length).getValues() : [];
      return jsonOut_({ status: 'success', staff: rows.map(rowToStaff_) });
    }

    if (action === 'list_customers') {
      const sheet = getCustomersSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, CUSTOMER_HEADERS.length).getValues() : [];
      return jsonOut_({ status: 'success', customers: rows.map(rowToCustomer_).reverse() });
    }

    if (action === 'list_audit') {
      const sheet = getAuditSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, AUDIT_HEADERS.length).getValues() : [];
      return jsonOut_({
        status: 'success',
        logs: rows.map(r => ({
          timestamp: String(r[0] || ''),
          actor: String(r[1] || ''),
          role: String(r[2] || ''),
          action: String(r[3] || ''),
          details: String(r[4] || ''),
        })).reverse().slice(0, 150)
      });
    }

    return jsonOut_({ status: 'error', message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ status: 'error', message: err.message });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    if (!verifyApiSecret_(payload.apiKey)) {
      return jsonOut_({ status: 'error', message: 'Unauthorized API key.' });
    }

    const action = payload.action;

    // --- 1. STAFF LOGIN ---
    if (action === 'staff_login') {
      const sheet = getStaffSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, STAFF_HEADERS.length).getValues() : [];
      const uTarget = String(payload.username || '').trim().toLowerCase();
      const pTarget = String(payload.pin || '').trim();
      for (let i = 0; i < rows.length; i++) {
        const st = rowToStaff_(rows[i]);
        if (st.username.toLowerCase() === uTarget && st.pin === pTarget) {
          if (st.status !== 'Active') {
            return jsonOut_({ status: 'error', message: 'This staff account is disabled. Contact Admin.' });
          }
          sheet.getRange(i + 2, 8).setValue(new Date().toISOString());
          const token = createStaffToken_(st);
          logAudit_(st.fullName, st.role, 'STAFF_LOGIN', `Authenticated (${st.username})`);
          return jsonOut_({
            status: 'success',
            token,
            user: { staffId: st.staffId, fullName: st.fullName, username: st.username, role: st.role }
          });
        }
      }
      return jsonOut_({ status: 'error', message: 'Invalid staff username or PIN.' });
    }

    // --- 2. CUSTOMER LOGIN ---
    if (action === 'customer_login') {
      const sheet = getCustomersSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, CUSTOMER_HEADERS.length).getValues() : [];
      const idOrPhone = String(payload.identifier || '').trim().toLowerCase();
      const idDigits = normalizeDigits_(idOrPhone);
      const pin = String(payload.accessPin || '').trim();
      for (let i = 0; i < rows.length; i++) {
        const c = rowToCustomer_(rows[i]);
        const codeMatch = c.customerCode.toLowerCase() === idOrPhone;
        const phoneMatch = idDigits.length >= 7 && normalizeDigits_(c.phone) === idDigits;
        if ((codeMatch || phoneMatch) && c.accessPin === pin) {
          if (c.status === 'Pending Approval') {
            return jsonOut_({ status: 'error', message: 'Your account is awaiting Staff Admin approval.' });
          }
          if (c.status !== 'Approved') {
            return jsonOut_({ status: 'error', message: 'Your customer access is suspended. Contact Finger Chops.' });
          }
          return jsonOut_({
            status: 'success',
            customer: {
              customerCode: c.customerCode,
              customerName: c.customerName,
              phone: c.phone,
              email: c.email,
              defaultNotes: c.defaultNotes,
            }
          });
        }
      }
      return jsonOut_({ status: 'error', message: 'Customer Phone/Code or Access PIN not recognized.' });
    }

    // --- 3. CUSTOMER ACCESS REQUEST ---
    if (action === 'request_customer_access') {
      const sheet = getCustomersSheet_();
      const lr = sheet.getLastRow();
      const newCode = 'FC-C' + String(100 + lr);
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      sheet.appendRow([
        newCode,
        String(payload.customerName || '').trim(),
        String(payload.phone || '').trim(),
        String(payload.email || '').trim(),
        pin,
        'Pending Approval',
        String(payload.defaultNotes || '').trim(),
        new Date().toISOString()
      ]);
      logAudit_(payload.customerName, 'Customer', 'ACCESS_REQUEST', `Requested access (${newCode})`);
      return jsonOut_({ status: 'success', customerCode: newCode, accessPin: pin });
    }

    // --- 4. CREATE ORDER ---
    if (action === 'create_order') {
      const settingsMap = readSettingsMap_();
      // Server-side validation of registered_only policy
      if (settingsMap.customerAccessMode === 'registered_only' && !payload.customerCode) {
        return jsonOut_({ status: 'error', message: 'Registered customer login is required to place orders.' });
      }
      // Server-side price verification against Products sheet
      const liveProducts = readProductsList_();
      const priceMap = {};
      liveProducts.forEach(p => { priceMap[p.id] = p; });

      const verifiedItems = [];
      let totalUnits = 0;
      let totalAmount = 0;
      (payload.items || []).forEach(it => {
        const prod = priceMap[it.id];
        const qty = Math.max(0, parseInt(it.qty, 10) || 0);
        if (prod && prod.active && qty > 0) {
          verifiedItems.push({ id: prod.id, name: prod.name, price: prod.price, qty });
          totalUnits += qty;
          totalAmount += qty * prod.price;
        }
      });
      if (verifiedItems.length === 0) {
        return jsonOut_({ status: 'error', message: 'No valid active products in order.' });
      }

      const receiptUrl = saveReceiptToDrive_(
        payload.receiptBase64,
        payload.receiptMimeType,
        payload.receiptName,
        payload.orderId
      );
      const itemsSummary = verifiedItems.map(i => `${i.name} x${i.qty}`).join('; ');

      getOrdersSheet_().appendRow([
        payload.orderId,
        new Date().toISOString(),
        String(payload.customerName || '').trim(),
        String(payload.phone || '').trim(),
        String(payload.email || '').trim(),
        String(payload.pickupDate || ''),
        String(payload.pickupTime || ''),
        (payload.notifyChannels || []).join(', '),
        itemsSummary,
        totalUnits,
        totalAmount,
        String(payload.paymentRef || '').trim(),
        receiptUrl,
        'Pending Verification',
        '',
        '',
        String(payload.notes || '').trim(),
        JSON.stringify(verifiedItems),
        String(payload.customerCode || '')
      ]);
      logAudit_(payload.customerName, 'Customer', 'NEW_ORDER', `${payload.orderId}: ${totalUnits} loaves (NGN ${totalAmount})`);
      return jsonOut_({ status: 'success', orderId: payload.orderId, receiptUrl, totalUnits, totalAmount, items: verifiedItems });
    }

    // --- AUTHENTICATED STAFF ACTIONS BELOW ---
    const staffSession = verifyStaffToken_(payload.token, null);
    if (!staffSession) {
      return jsonOut_({ status: 'error', code: 'UNAUTHORIZED', message: 'Staff session expired. Please sign in again.' });
    }

    // --- 5. UPDATE ORDER STATUS (Role-Enforced) ---
    if (action === 'update_status') {
      const nextStatus = String(payload.status || '');
      if (staffSession.role === 'Accounts' && ['Pending Verification', 'Payment Verified'].indexOf(nextStatus) === -1) {
        return jsonOut_({ status: 'error', message: 'Accounts role can only verify payments.' });
      }
      if (staffSession.role === 'Dispatch' && ['Payment Verified', 'Packing / Baking', 'Ready for Pickup', 'Picked Up'].indexOf(nextStatus) === -1) {
        return jsonOut_({ status: 'error', message: 'Dispatch role cannot revert payment verification.' });
      }

      const sheet = getOrdersSheet_();
      const lr = sheet.getLastRow();
      if (lr <= 1) return jsonOut_({ status: 'error', message: 'No orders found.' });
      const ids = sheet.getRange(2, 1, lr - 1, 1).getValues();
      let targetRow = -1;
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === String(payload.orderId)) { targetRow = i + 2; break; }
      }
      if (targetRow === -1) return jsonOut_({ status: 'error', message: 'Order ID not found.' });

      sheet.getRange(targetRow, 14).setValue(nextStatus);
      if (payload.notifiedAt) sheet.getRange(targetRow, 15).setValue(payload.notifiedAt);
      if (payload.notifyVia) sheet.getRange(targetRow, 16).setValue(payload.notifyVia);

      const order = rowToOrder_(sheet.getRange(targetRow, 1, 1, ORDER_HEADERS.length).getValues()[0]);
      let emailSent = false;
      let smsSent = false;
      if (payload.sendAutoEmail && order.email) emailSent = sendReadyEmail_(order, payload.notifyMessage);
      if (payload.sendAutoSms && order.phone) smsSent = sendTermiiSms_(order.phone, payload.notifyMessage);

      logAudit_(staffSession.fullName, staffSession.role, 'ORDER_STATUS', `${payload.orderId} -> ${nextStatus}${payload.notifyVia ? ' via ' + payload.notifyVia : ''}`);
      return jsonOut_({ status: 'success', emailSent, smsSent });
    }

    // --- ADMIN-ONLY ACTIONS BELOW ---
    if (staffSession.role !== 'Admin') {
      return jsonOut_({ status: 'error', code: 'FORBIDDEN', message: 'Administrator privileges required.' });
    }

    if (action === 'save_staff') {
      const sheet = getStaffSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, STAFF_HEADERS.length).getValues() : [];
      const st = payload.staff;
      let targetRow = -1;
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) === String(st.staffId)) { targetRow = i + 2; break; }
      }
      if (targetRow > -1) {
        sheet.getRange(targetRow, 2, 1, 5).setValues([[st.fullName, st.username, st.role, st.pin, st.status]]);
        logAudit_(staffSession.fullName, 'Admin', 'UPDATE_STAFF', `${st.fullName} (${st.role} - ${st.status})`);
      } else {
        const newId = 'STF-' + String(lr).padStart(3, '0');
        sheet.appendRow([newId, st.fullName, st.username, st.role, st.pin, st.status || 'Active', new Date().toISOString(), '']);
        logAudit_(staffSession.fullName, 'Admin', 'ADD_STAFF', `Added ${st.fullName} (${st.role})`);
      }
      return jsonOut_({ status: 'success' });
    }

    if (action === 'save_customer') {
      const sheet = getCustomersSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, CUSTOMER_HEADERS.length).getValues() : [];
      const c = payload.customer;
      let targetRow = -1;
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) === String(c.customerCode)) { targetRow = i + 2; break; }
      }
      if (targetRow > -1) {
        sheet.getRange(targetRow, 2, 1, 6).setValues([[c.customerName, c.phone, c.email || '', c.accessPin, c.status, c.defaultNotes || '']]);
        logAudit_(staffSession.fullName, 'Admin', 'UPDATE_CUSTOMER', `${c.customerCode} (${c.customerName}) -> ${c.status}`);
      } else {
        const newCode = 'FC-C' + String(100 + lr);
        sheet.appendRow([newCode, c.customerName, c.phone, c.email || '', c.accessPin, c.status || 'Approved', c.defaultNotes || '', new Date().toISOString()]);
        logAudit_(staffSession.fullName, 'Admin', 'ADD_CUSTOMER', `Registered ${c.customerName} (${newCode})`);
      }
      return jsonOut_({ status: 'success' });
    }

    if (action === 'save_settings') {
      const sheet = getSettingsSheet_();
      const lr = sheet.getLastRow();
      const existingRows = lr > 1 ? sheet.getRange(2, 1, lr - 1, 2).getValues() : [];
      const rowMap = {};
      existingRows.forEach((r, idx) => { rowMap[String(r[0]).trim()] = idx + 2; });
      const updates = payload.settings || {};
      Object.keys(updates).forEach(k => {
        if (rowMap[k]) sheet.getRange(rowMap[k], 2).setValue(String(updates[k]));
        else sheet.appendRow([k, String(updates[k])]);
      });
      logAudit_(staffSession.fullName, 'Admin', 'UPDATE_SETTINGS', 'Updated business, bank or access settings');
      return jsonOut_({ status: 'success', settings: readSettingsMap_() });
    }

    if (action === 'save_product') {
      const sheet = getProductsSheet_();
      const lr = sheet.getLastRow();
      const rows = lr > 1 ? sheet.getRange(2, 1, lr - 1, PRODUCT_HEADERS.length).getValues() : [];
      const pr = payload.product;
      let targetRow = -1;
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) === String(pr.id)) { targetRow = i + 2; break; }
      }
      const activeStr = pr.active ? 'TRUE' : 'FALSE';
      if (targetRow > -1) {
        sheet.getRange(targetRow, 2, 1, 5).setValues([[pr.name, Number(pr.price), pr.tag || '', pr.unit || 'loaf', activeStr]]);
        logAudit_(staffSession.fullName, 'Admin', 'UPDATE_PRODUCT', `${pr.name} -> NGN ${pr.price} (Active: ${activeStr})`);
      } else {
        const newId = pr.id || pr.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        sheet.appendRow([newId, pr.name, Number(pr.price), pr.tag || 'Standard', pr.unit || 'loaf', activeStr]);
        logAudit_(staffSession.fullName, 'Admin', 'ADD_PRODUCT', `Added ${pr.name} at NGN ${pr.price}`);
      }
      return jsonOut_({ status: 'success', products: readProductsList_() });
    }

    return jsonOut_({ status: 'error', message: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut_({ status: 'error', message: err.message });
  }
}

function sendReadyEmail_(order, customMessage) {
  try {
    const settings = readSettingsMap_();
    const subject = `${settings.businessName || 'Finger Chops Ventures'} — Order ${order.orderId} is Ready for Pickup!`;
    const body = customMessage || (
      `Hello ${order.customerName},\n\n` +
      `Your wholesale order (${order.orderId}) for ${order.totalUnits} loaves (NGN ${Number(order.totalAmount).toLocaleString()}) ` +
      `is now READY FOR PICKUP.\nScheduled Pickup: ${order.pickupDate} at ${order.pickupTime}\n` +
      `Location: ${settings.pickupLocation || 'Dispatch Bay'}\n\nPlease present your Order ID at pickup.`
    );
    MailApp.sendEmail(order.email, subject, body);
    return true;
  } catch (e) {
    return false;
  }
}

function sendTermiiSms_(phone, message) {
  try {
    const props = PropertiesService.getScriptProperties();
    const apiKey = props.getProperty('TERMII_API_KEY');
    const senderId = props.getProperty('TERMII_SENDER_ID') || 'FingerChops';
    if (!apiKey) return false;
    let digits = String(phone).replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 11) digits = '234' + digits.slice(1);
    const resp = UrlFetchApp.fetch('https://api.ng.termii.com/api/sms/send', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ to: digits, from: senderId, sms: message, type: 'plain', channel: 'generic', api_key: apiKey }),
      muteHttpExceptions: true
    });
    return resp.getResponseCode() >= 200 && resp.getResponseCode() < 300;
  } catch (e) {
    return false;
  }
}

function onOrderStatusEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEETS.ORDERS) return;
  if (e.range.getColumn() !== 14 || e.range.getRow() <= 1) return;
  if (String(e.value) !== 'Ready for Pickup') return;

  const rowIdx = e.range.getRow();
  const order = rowToOrder_(sheet.getRange(rowIdx, 1, 1, ORDER_HEADERS.length).getValues()[0]);
  const sentChannels = [];
  if (order.email && order.notifyChannels.indexOf('Email') > -1) {
    if (sendReadyEmail_(order, '')) sentChannels.push('Auto-Email');
  }
  if (order.phone && order.notifyChannels.indexOf('SMS') > -1) {
    const smsText = `Finger Chops: Order ${order.orderId} (${order.totalUnits} loaves) is READY FOR PICKUP at ${order.pickupTime}. Present Order ID at dispatch.`;
    if (sendTermiiSms_(order.phone, smsText)) sentChannels.push('Auto-SMS');
  }
  if (sentChannels.length > 0) {
    sheet.getRange(rowIdx, 15).setValue(new Date().toISOString());
    sheet.getRange(rowIdx, 16).setValue(sentChannels.join(' + '));
    logAudit_('Sheet Trigger', 'Automation', 'AUTO_NOTIFY', `${order.orderId} via ${sentChannels.join(' + ')}`);
  }
}
