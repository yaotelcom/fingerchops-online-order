import { DEFAULT_SETTINGS, DEMO_ORDERS } from '../data/catalog.js';

const SETTINGS_KEY = 'fc_order_settings_v1';
const ORDERS_KEY = 'fc_local_orders_v1';

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(next) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
}

export function loadLocalOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(DEMO_ORDERS));
      return DEMO_ORDERS;
    }
    return JSON.parse(raw);
  } catch {
    return DEMO_ORDERS;
  }
}

export function saveLocalOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export async function submitOrder(orderPayload, settings) {
  const url = (settings.appsScriptUrl || '').trim();
  if (!url) {
    const existing = loadLocalOrders();
    const savedOrder = { ...orderPayload, mode: 'demo' };
    saveLocalOrders([savedOrder, ...existing]);
    return { ok: true, mode: 'demo', order: savedOrder };
  }

  // Use text/plain to avoid CORS preflight with Google Apps Script Web Apps
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'create_order', ...orderPayload }),
  });

  if (!res.ok) {
    throw new Error(`Sheet API returned HTTP ${res.status}`);
  }
  const data = await res.json();
  if (data.status !== 'success') {
    throw new Error(data.message || 'Failed to save order to Google Sheet');
  }

  const finalOrder = {
    ...orderPayload,
    receiptUrl: data.receiptUrl || orderPayload.receiptUrl || '',
    receiptBase64: undefined,
    mode: 'live',
  };

  // Cache locally too for quick customer tracking on the same device
  const existing = loadLocalOrders();
  saveLocalOrders([finalOrder, ...existing.filter((o) => o.orderId !== finalOrder.orderId)]);
  return { ok: true, mode: 'live', order: finalOrder };
}

export async function fetchOrders(settings) {
  const url = (settings.appsScriptUrl || '').trim();
  if (!url) {
    return { mode: 'demo', orders: loadLocalOrders() };
  }

  const res = await fetch(`${url}?action=list`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.status !== 'success') {
    throw new Error(data.message || 'Could not load orders from Google Sheet');
  }
  return { mode: 'live', orders: data.orders || [] };
}

export async function trackOrders(query, settings) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { mode: settings.appsScriptUrl ? 'live' : 'demo', orders: [] };

  const url = (settings.appsScriptUrl || '').trim();
  if (!url) {
    const all = loadLocalOrders();
    const matches = all.filter((o) => {
      const idMatch = (o.orderId || '').toLowerCase().includes(q);
      const phoneDigits = (o.phone || '').replace(/\D/g, '');
      const qDigits = q.replace(/\D/g, '');
      const phoneMatch = qDigits.length >= 4 && phoneDigits.includes(qDigits);
      const nameMatch = (o.customerName || '').toLowerCase().includes(q);
      return idMatch || phoneMatch || nameMatch;
    });
    return { mode: 'demo', orders: matches };
  }

  const res = await fetch(`${url}?action=track&q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return { mode: 'live', orders: data.orders || [] };
}

export async function updateOrderStatus({ orderId, status, notifyVia, notifyMessage, sendAutoEmail, sendAutoSms }, settings) {
  const timestamp = new Date().toISOString();
  const url = (settings.appsScriptUrl || '').trim();

  if (!url) {
    const all = loadLocalOrders();
    const updated = all.map((o) =>
      o.orderId === orderId
        ? {
            ...o,
            status,
            lastNotifiedAt: notifyVia ? timestamp : o.lastNotifiedAt,
            lastNotifiedVia: notifyVia || o.lastNotifiedVia,
          }
        : o
    );
    saveLocalOrders(updated);
    return { ok: true, mode: 'demo', orders: updated };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'update_status',
      orderId,
      status,
      notifyVia: notifyVia || '',
      notifyMessage: notifyMessage || '',
      sendAutoEmail: Boolean(sendAutoEmail),
      sendAutoSms: Boolean(sendAutoSms),
      notifiedAt: notifyVia ? timestamp : '',
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.status !== 'success') {
    throw new Error(data.message || 'Status update failed');
  }
  return { ok: true, mode: 'live', emailSent: data.emailSent, smsSent: data.smsSent };
}
