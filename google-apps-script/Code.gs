/**
 * Finger Chops Ventures — Google Sheets + Drive + Pickup Notification Backend
 *
 * SETUP:
 * 1. Open your Google Sheet ("Finger Chops Online Orders") -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and click Save.
 * 3. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 4. Copy the Web App URL (ends with /exec) and add it to Vercel Environment Variable:
 *      VITE_APPS_SCRIPT_URL
 * 5. (Optional SMS via Termii): In Apps Script -> Project Settings -> Script Properties, add:
 *      TERMII_API_KEY = your_termii_api_key
 *      TERMII_SENDER_ID = FingerChops
 * 6. (Optional Auto-Alert on Manual Sheet Edit): In Apps Script -> Triggers -> Add Trigger:
 *      Function: onOrderStatusEdit | Event source: From spreadsheet | Event type: On edit
 */

const SHEET_NAME = 'Orders';
const RECEIPT_FOLDER_NAME = 'Finger Chops Payment Receipts';

const HEADERS = [
  'Order ID',
  'Timestamp',
  'Customer Name',
  'Phone / WhatsApp',
  'Email',
  'Pickup Date',
  'Pickup Time',
  'Notify Channels',
  'Items Ordered',
  'Total Units',
  'Total Amount (NGN)',
  'Payment Ref',
  'Receipt Link',
  'Status',
  'Last Notified At',
  'Last Notified Via',
  'Driver / Pickup Notes',
  'Items JSON'
];

function getOrCreateOrdersSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#1B365D')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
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

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function rowToOrder_(row) {
  let parsedItems = [];
  try {
    parsedItems = row[17] ? JSON.parse(row[17]) : [];
  } catch (e) {
    parsedItems = [];
  }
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
    items: parsedItems
  };
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    const sheet = getOrCreateOrdersSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonOut_({ status: 'success', orders: [] });
    }
    const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const allOrders = rows.map(rowToOrder_).reverse();

    if (action === 'track') {
      const q = String((e.parameter && e.parameter.q) || '').trim().toLowerCase();
      const qDigits = q.replace(/\D/g, '');
      const matches = allOrders.filter(o => {
        const idMatch = o.orderId.toLowerCase().includes(q);
        const phoneDigits = o.phone.replace(/\D/g, '');
        const phoneMatch = qDigits.length >= 4 && phoneDigits.includes(qDigits);
        const nameMatch = o.customerName.toLowerCase().includes(q);
        return idMatch || phoneMatch || nameMatch;
      });
      return jsonOut_({ status: 'success', orders: matches });
    }

    return jsonOut_({ status: 'success', orders: allOrders });
  } catch (err) {
    return jsonOut_({ status: 'error', message: err.message });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const sheet = getOrCreateOrdersSheet_();

    if (payload.action === 'update_status') {
      const lastRow = sheet.getLastRow();
      if (lastRow <= 1) return jsonOut_({ status: 'error', message: 'No orders found' });

      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      let targetRow = -1;
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === String(payload.orderId)) {
          targetRow = i + 2;
          break;
        }
      }
      if (targetRow === -1) {
        return jsonOut_({ status: 'error', message: 'Order ID not found' });
      }

      sheet.getRange(targetRow, 14).setValue(payload.status);
      if (payload.notifiedAt) {
        sheet.getRange(targetRow, 15).setValue(payload.notifiedAt);
      }
      if (payload.notifyVia) {
        sheet.getRange(targetRow, 16).setValue(payload.notifyVia);
      }

      const orderRow = sheet.getRange(targetRow, 1, 1, HEADERS.length).getValues()[0];
      const order = rowToOrder_(orderRow);
      let emailSent = false;
      let smsSent = false;

      if (payload.sendAutoEmail && order.email) {
        emailSent = sendReadyEmail_(order, payload.notifyMessage);
      }
      if (payload.sendAutoSms && order.phone) {
        smsSent = sendTermiiSms_(order.phone, payload.notifyMessage);
      }

      return jsonOut_({ status: 'success', emailSent, smsSent });
    }

    // Default: create_order
    const receiptUrl = saveReceiptToDrive_(
      payload.receiptBase64,
      payload.receiptMimeType,
      payload.receiptName,
      payload.orderId
    );

    const itemsSummary = (payload.items || [])
      .map(i => `${i.name} x${i.qty}`)
      .join('; ');

    sheet.appendRow([
      payload.orderId,
      payload.createdAt || new Date().toISOString(),
      payload.customerName,
      payload.phone,
      payload.email || '',
      payload.pickupDate,
      payload.pickupTime,
      (payload.notifyChannels || []).join(', '),
      itemsSummary,
      Number(payload.totalUnits || 0),
      Number(payload.totalAmount || 0),
      payload.paymentRef || '',
      receiptUrl,
      payload.status || 'Pending Verification',
      '',
      '',
      payload.notes || '',
      JSON.stringify(payload.items || [])
    ]);

    return jsonOut_({ status: 'success', orderId: payload.orderId, receiptUrl });
  } catch (err) {
    return jsonOut_({ status: 'error', message: err.message });
  }
}

function sendReadyEmail_(order, customMessage) {
  try {
    const subject = `Finger Chops Ventures — Order ${order.orderId} is Ready for Pickup!`;
    const body = customMessage || (
      `Hello ${order.customerName},\n\n` +
      `Your wholesale order (${order.orderId}) for ${order.totalUnits} loaves (NGN ${Number(order.totalAmount).toLocaleString()}) ` +
      `is now READY FOR PICKUP.\n` +
      `Scheduled Pickup: ${order.pickupDate} at ${order.pickupTime}\n\n` +
      `Please show your Order ID at the dispatch bay.`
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
      payload: JSON.stringify({
        to: digits,
        from: senderId,
        sms: message,
        type: 'plain',
        channel: 'generic',
        api_key: apiKey
      }),
      muteHttpExceptions: true
    });
    return resp.getResponseCode() >= 200 && resp.getResponseCode() < 300;
  } catch (e) {
    return false;
  }
}

/**
 * Installable On-Edit Trigger: automatically sends Email / Termii SMS
 * whenever staff change Column N (Status) in the Google Sheet to "Ready for Pickup".
 */
function onOrderStatusEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_NAME) return;
  if (e.range.getColumn() !== 14 || e.range.getRow() <= 1) return;
  if (String(e.value) !== 'Ready for Pickup') return;

  const rowIdx = e.range.getRow();
  const row = sheet.getRange(rowIdx, 1, 1, HEADERS.length).getValues()[0];
  const order = rowToOrder_(row);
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
  }
}
