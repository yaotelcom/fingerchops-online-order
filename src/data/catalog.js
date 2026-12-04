export const WHOLESALE_PRODUCTS = [
  { id: 'mini-bread', name: 'Fingerchops Mini Bread (Wholesale)', price: 290, tag: 'Top Seller', unit: 'loaf' },
  { id: 'delight', name: 'Delight Bread (Wholesale)', price: 300, tag: 'Popular', unit: 'loaf' },
  { id: 'crown-delight', name: 'Crown Delight Bread (Wholesale)', price: 400, tag: 'Popular', unit: 'loaf' },
  { id: 'small-large', name: 'Small Large Bread (Wholesale)', price: 600, tag: 'Standard', unit: 'loaf' },
  { id: 'normal-large', name: 'Normal Large Bread (Wholesale)', price: 1080, tag: 'Standard', unit: 'loaf' },
  { id: 'wheat', name: 'Wheat Bread (Wholesale)', price: 1150, tag: 'Specialty', unit: 'loaf' },
  { id: 'economy', name: 'Economy Loaf (Wholesale)', price: 1400, tag: 'Value', unit: 'loaf' },
  { id: 'extra-large', name: 'Extra Large Bread (Wholesale)', price: 1620, tag: 'Top Revenue', unit: 'loaf' },
  { id: 'mixed-fruit', name: 'Mixed Fruit Bread (Wholesale)', price: 1680, tag: 'Premium', unit: 'loaf' },
];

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

export const DEFAULT_SETTINGS = {
  appsScriptUrl: import.meta.env.VITE_APPS_SCRIPT_URL || '',
  staffPin: import.meta.env.VITE_STAFF_PIN || '1234',
  businessName: import.meta.env.VITE_BUSINESS_NAME || 'Finger Chops Ventures',
  bankName: import.meta.env.VITE_BANK_NAME || 'Update Bank Name in Setup',
  accountName: import.meta.env.VITE_ACCOUNT_NAME || 'Finger Chops Ventures',
  accountNumber: import.meta.env.VITE_ACCOUNT_NUMBER || '0123456789',
  dispatchWhatsApp: import.meta.env.VITE_DISPATCH_WHATSAPP || '2348012345678',
  pickupLocation: import.meta.env.VITE_PICKUP_LOCATION || 'Finger Chops Bakery Dispatch Bay',
};

export const DEMO_ORDERS = [
  {
    orderId: 'FC-20261204-101',
    createdAt: '2026-12-04T07:15:00.000Z',
    customerName: 'Agboro',
    phone: '08031234567',
    email: 'agboro.wholesale@example.com',
    pickupDate: '2026-12-04',
    pickupTime: '09:30 AM',
    notifyChannels: ['WhatsApp', 'SMS'],
    notes: 'Toyota Hiace van — Driver: Emeka',
    items: [
      { id: 'extra-large', name: 'Extra Large Bread (Wholesale)', price: 1620, qty: 200 },
      { id: 'mini-bread', name: 'Fingerchops Mini Bread (Wholesale)', price: 290, qty: 150 },
    ],
    totalUnits: 350,
    totalAmount: 367500,
    paymentRef: 'NIP-88291044',
    receiptName: 'agboro_transfer_receipt.jpg',
    receiptUrl: '',
    status: 'Ready for Pickup',
    lastNotifiedAt: '2026-12-04T08:50:00.000Z',
    lastNotifiedVia: 'WhatsApp',
  },
  {
    orderId: 'FC-20261204-102',
    createdAt: '2026-12-04T08:05:00.000Z',
    customerName: 'Ginika',
    phone: '08059876543',
    email: 'ginika.stores@example.com',
    pickupDate: '2026-12-04',
    pickupTime: '11:00 AM',
    notifyChannels: ['WhatsApp', 'Email'],
    notes: 'Pack Delight Bread in crates',
    items: [
      { id: 'delight', name: 'Delight Bread (Wholesale)', price: 300, qty: 250 },
      { id: 'normal-large', name: 'Normal Large Bread (Wholesale)', price: 1080, qty: 60 },
    ],
    totalUnits: 310,
    totalAmount: 139800,
    paymentRef: 'TRF-44902181',
    receiptName: 'ginika_receipt.png',
    receiptUrl: '',
    status: 'Packing / Baking',
    lastNotifiedAt: '',
    lastNotifiedVia: '',
  },
  {
    orderId: 'FC-20261204-103',
    createdAt: '2026-12-04T08:40:00.000Z',
    customerName: 'Hon Evans',
    phone: '08123456789',
    email: '',
    pickupDate: '2026-12-04',
    pickupTime: '01:00 PM',
    notifyChannels: ['WhatsApp', 'Phone Call'],
    notes: 'Call 15 mins before loading',
    items: [
      { id: 'mini-bread', name: 'Fingerchops Mini Bread (Wholesale)', price: 290, qty: 400 },
      { id: 'crown-delight', name: 'Crown Delight Bread (Wholesale)', price: 400, qty: 120 },
    ],
    totalUnits: 520,
    totalAmount: 164000,
    paymentRef: 'GTB-77192011',
    receiptName: 'hon_evans_payment.pdf',
    receiptUrl: '',
    status: 'Pending Verification',
    lastNotifiedAt: '',
    lastNotifiedVia: '',
  },
];
