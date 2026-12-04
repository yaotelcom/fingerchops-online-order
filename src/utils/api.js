const API_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
const API_SECRET = (import.meta.env.VITE_API_SECRET || '').trim();

const SESSION_KEYS = {
  customer: 'fc_prod_customer_session',
  staff: 'fc_prod_staff_session',
};

export function isBackendConfigured() {
  return Boolean(API_URL && API_URL.startsWith('https://script.google.com/'));
}

export function loadCustomerSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEYS.customer) || 'null');
  } catch {
    return null;
  }
}

export function saveCustomerSession(cust) {
  if (!cust) sessionStorage.removeItem(SESSION_KEYS.customer);
  else sessionStorage.setItem(SESSION_KEYS.customer, JSON.stringify(cust));
}

export function loadStaffSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEYS.staff) || 'null');
  } catch {
    return null;
  }
}

export function saveStaffSession(staff) {
  if (!staff) sessionStorage.removeItem(SESSION_KEYS.staff);
  else sessionStorage.setItem(SESSION_KEYS.staff, JSON.stringify(staff));
}

async function apiGet(params) {
  if (!isBackendConfigured()) {
    throw new Error('VITE_APPS_SCRIPT_URL is not configured.');
  }
  const qs = new URLSearchParams({ ...params });
  if (API_SECRET) qs.set('apiKey', API_SECRET);

  const res = await fetch(`${API_URL}?${qs.toString()}`);
  if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
  const data = await res.json();
  if (data.status !== 'success') {
    const err = new Error(data.message || 'Request failed');
    err.code = data.code || '';
    throw err;
  }
  return data;
}

async function apiPost(body) {
  if (!isBackendConfigured()) {
    throw new Error('VITE_APPS_SCRIPT_URL is not configured.');
  }
  const payload = API_SECRET ? { ...body, apiKey: API_SECRET } : body;
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
  const data = await res.json();
  if (data.status !== 'success') {
    const err = new Error(data.message || 'Request failed');
    err.code = data.code || '';
    throw err;
  }
  return data;
}

// Public endpoints
export async function fetchBootstrap() {
  return await apiGet({ action: 'bootstrap' });
}

export async function loginCustomer(identifier, accessPin) {
  return await apiPost({ action: 'customer_login', identifier, accessPin });
}

export async function requestCustomerAccess(reqData) {
  return await apiPost({ action: 'request_customer_access', ...reqData });
}

export async function submitOrder(orderPayload) {
  return await apiPost({ action: 'create_order', ...orderPayload });
}

export async function trackOrders(query) {
  return await apiGet({ action: 'track', q: query });
}

// Staff authentication & operations
export async function loginStaff(username, pin) {
  return await apiPost({ action: 'staff_login', username, pin });
}

export async function fetchOrders(token) {
  return await apiGet({ action: 'list_orders', token });
}

export async function updateOrderStatus(params, token) {
  return await apiPost({ action: 'update_status', ...params, token });
}

// Admin-only endpoints
export async function fetchStaffList(token) {
  const data = await apiGet({ action: 'list_staff', token });
  return data.staff || [];
}

export async function saveStaffMember(staff, token) {
  return await apiPost({ action: 'save_staff', staff, token });
}

export async function fetchCustomersList(token) {
  const data = await apiGet({ action: 'list_customers', token });
  return data.customers || [];
}

export async function saveCustomerRecord(customer, token) {
  return await apiPost({ action: 'save_customer', customer, token });
}

export async function fetchAuditLogs(token) {
  const data = await apiGet({ action: 'list_audit', token });
  return data.logs || [];
}

export async function saveLiveSettings(settings, token) {
  return await apiPost({ action: 'save_settings', settings, token });
}

export async function saveLiveProduct(product, token) {
  return await apiPost({ action: 'save_product', product, token });
}
