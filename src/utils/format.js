export function formatNGN(amount) {
  return '₦' + Number(amount || 0).toLocaleString('en-NG');
}

export function normalizeNGPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('234')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return '234' + digits.slice(1);
  if (digits.length === 10) return '234' + digits;
  return digits;
}

export function generateOrderId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(100 + Math.random() * 900);
  return `FC-${y}${m}${d}-${rand}`;
}

export function generatePin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildReadyMessage(order, settings, customNote = '') {
  const lines = [
    `Hello ${order.customerName},`,
    ``,
    `Your ${settings.businessName || 'Finger Chops Ventures'} wholesale order (${order.orderId}) is READY FOR PICKUP!`,
    `• Items: ${order.totalUnits} loaves (${formatNGN(order.totalAmount)})`,
    `• Scheduled Pickup: ${order.pickupDate} at ${order.pickupTime}`,
    `• Location: ${settings.pickupLocation || 'Bakery Dispatch Bay'}`,
  ];
  if (customNote && customNote.trim()) {
    lines.push(`• Dispatch Note: ${customNote.trim()}`);
  }
  lines.push(``, `Please present your Order ID (${order.orderId}) at the dispatch bay. Thank you!`);
  return lines.join('\n');
}

export function buildCustomerInviteMessage(customer, settings, portalUrl) {
  const link = `${portalUrl}?customer=${encodeURIComponent(customer.customerCode)}`;
  return [
    `Hello ${customer.customerName},`,
    ``,
    `Your ${settings.businessName || 'Finger Chops Ventures'} Wholesale Ordering Portal access is active!`,
    `• Order Portal Link: ${link}`,
    `• Customer Code: ${customer.customerCode}`,
    `• Access PIN: ${customer.accessPin}`,
    ``,
    `Open the link, sign in with your PIN, place your order, attach your payment receipt, and schedule your pickup time.`,
  ].join('\n');
}

export function buildWhatsAppLink(phone, message) {
  return `https://wa.me/${normalizeNGPhone(phone)}?text=${encodeURIComponent(message)}`;
}

export function buildSmsLink(phone, message) {
  return `sms:+${normalizeNGPhone(phone)}?body=${encodeURIComponent(message)}`;
}

export function buildMailtoLink(email, orderId, message, businessName) {
  const subject = `${businessName || 'Finger Chops Ventures'} — Order ${orderId} Ready for Pickup`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

export function summarizeItems(items) {
  if (!Array.isArray(items)) return String(items || '');
  return items.map((i) => `${i.name} x${i.qty}`).join('; ');
}
