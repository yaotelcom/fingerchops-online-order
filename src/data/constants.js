export const PICKUP_SLOTS = [
  '07:00 AM', '07:30 AM', '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM',
];

export const ALERT_CHANNELS = [
  { id: 'WhatsApp', label: 'WhatsApp', desc: 'Instant pickup alert' },
  { id: 'SMS', label: 'SMS Text', desc: 'Direct text message' },
  { id: 'Email', label: 'Email Alert', desc: 'Automated email slip' },
  { id: 'Phone Call', label: 'Phone Call', desc: 'Dispatch call when packed' },
];

export const ORDER_STATUSES = [
  'Pending Verification',
  'Payment Verified',
  'Packing / Baking',
  'Ready for Pickup',
  'Picked Up',
];

export const STAFF_ROLES = [
  {
    id: 'Admin',
    label: 'Super Admin',
    permissions: 'Full control: Staff Users, Customer Access, Product Pricing, Settings, Audit Log & Dispatch',
  },
  {
    id: 'Accounts',
    label: 'Accounts / Cashier',
    permissions: 'Verify bank transfer receipts and approve payment status',
  },
  {
    id: 'Dispatch',
    label: 'Dispatch / Storekeeper',
    permissions: 'Pack orders, mark Ready for Pickup, notify customers, mark Picked Up',
  },
];
