import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, Plus, Minus, Calendar, Clock, Upload, Check, Copy,
  Bell, Printer, ArrowRight, FileCheck2, AlertCircle, Trash2, UserCheck
} from 'lucide-react';
import { PICKUP_SLOTS, ALERT_CHANNELS } from '../data/constants.js';
import { formatNGN, generateOrderId, getTodayISO } from '../utils/format.js';
import { submitOrder } from '../utils/api.js';

export default function OrderForm({ settings, products, customerSession, cart, setCart, onTrackOrder }) {
  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState(customerSession?.customerName || '');
  const [phone, setPhone] = useState(customerSession?.phone || '');
  const [email, setEmail] = useState(customerSession?.email || '');
  const [pickupDate, setPickupDate] = useState(getTodayISO());
  const [pickupTime, setPickupTime] = useState('10:00 AM');
  const [customTime, setCustomTime] = useState('');
  const [notifyChannels, setNotifyChannels] = useState(['WhatsApp']);
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState(customerSession?.defaultNotes || '');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [receiptBase64, setReceiptBase64] = useState('');
  const [copiedAcct, setCopiedAcct] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(null);

  useEffect(() => {
    if (customerSession && !customerSession.isGuest) {
      setCustomerName(customerSession.customerName || '');
      setPhone(customerSession.phone || '');
      setEmail(customerSession.email || '');
      setNotes(customerSession.defaultNotes || '');
    }
  }, [customerSession]);

  const activeProducts = useMemo(() => (products || []).filter((p) => p.active), [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeProducts;
    return activeProducts.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.tag || '').toLowerCase().includes(q)
    );
  }, [search, activeProducts]);

  const cartItems = useMemo(() => {
    return activeProducts
      .filter((p) => (cart[p.id] || 0) > 0)
      .map((p) => ({ id: p.id, name: p.name, price: p.price, qty: cart[p.id] }));
  }, [cart, activeProducts]);

  const totalUnits = useMemo(() => cartItems.reduce((s, i) => s + i.qty, 0), [cartItems]);
  const totalAmount = useMemo(() => cartItems.reduce((s, i) => s + i.qty * i.price, 0), [cartItems]);

  const updateQty = (id, delta) => {
    setCart((prev) => {
      const nextVal = Math.max(0, (prev[id] || 0) + delta);
      const updated = { ...prev };
      if (nextVal === 0) delete updated[id];
      else updated[id] = nextVal;
      return updated;
    });
  };

  const setExactQty = (id, raw) => {
    const parsed = Math.max(0, parseInt(raw, 10) || 0);
    setCart((prev) => {
      const updated = { ...prev };
      if (parsed === 0) delete updated[id];
      else updated[id] = parsed;
      return updated;
    });
  };

  const toggleChannel = (ch) => {
    setNotifyChannels((prev) =>
      prev.includes(ch) ? (prev.length > 1 ? prev.filter((c) => c !== ch) : prev) : [...prev, ch]
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Receipt file must be 5 MB or smaller.');
      return;
    }
    setError('');
    setReceiptFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setReceiptBase64(result);
      setReceiptPreview(file.type.startsWith('image/') ? result : '');
    };
    reader.readAsDataURL(file);
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(settings.accountNumber || '');
      setCopiedAcct(true);
      setTimeout(() => setCopiedAcct(false), 2000);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (cartItems.length === 0) return setError('Select at least one bread product before submitting.');
    if (!customerName.trim() || !phone.trim()) return setError('Enter Customer Name and Phone / WhatsApp.');
    if (notifyChannels.includes('Email') && !email.trim()) return setError('Enter an email address because Email Alert is selected.');
    if (!receiptFile) return setError('Attach your bank transfer payment receipt (JPG, PNG, WEBP, or PDF).');

    const finalTime = pickupTime === 'Custom' ? customTime.trim() || 'Custom Time' : pickupTime;
    const orderId = generateOrderId();

    const orderPayload = {
      orderId,
      customerCode: customerSession?.customerCode || '',
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      pickupDate,
      pickupTime: finalTime,
      notifyChannels,
      notes: notes.trim(),
      items: cartItems,
      paymentRef: paymentRef.trim(),
      receiptName: receiptFile.name,
      receiptMimeType: receiptFile.type,
      receiptBase64,
    };

    setSubmitting(true);
    try {
      const res = await submitOrder(orderPayload);
      setSubmittedOrder({
        ...orderPayload,
        receiptBase64: undefined,
        receiptUrl: res.receiptUrl || '',
        items: res.items || cartItems,
        totalUnits: res.totalUnits ?? totalUnits,
        totalAmount: res.totalAmount ?? totalAmount,
        status: 'Pending Verification',
      });
      setCart({});
    } catch (err) {
      setError(err.message || 'Order submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <Check className="h-3.5 w-3.5" /> Order Saved to Google Sheets &amp; Receipt Uploaded
            </span>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">Pickup Slip — {submittedOrder.orderId}</h2>
            <p className="text-sm text-slate-500">{settings.businessName} • {settings.pickupLocation}</p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print Slip
          </button>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Customer Details</p>
            <p className="mt-1 font-bold text-slate-900">
              {submittedOrder.customerName} {submittedOrder.customerCode ? `(${submittedOrder.customerCode})` : ''}
            </p>
            <p className="text-slate-600">{submittedOrder.phone}</p>
            {submittedOrder.email && <p className="text-slate-600">{submittedOrder.email}</p>}
          </div>
          <div className="rounded-xl bg-amber-50 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Scheduled Pickup</p>
            <p className="mt-1 font-bold text-slate-900">{submittedOrder.pickupDate} at {submittedOrder.pickupTime}</p>
            <p className="mt-1 text-xs text-amber-900">Alerts: {submittedOrder.notifyChannels.join(', ')}</p>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Product</th>
                <th className="px-4 py-2 text-right">Qty</th>
                <th className="px-4 py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submittedOrder.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 font-medium text-slate-800">{item.name}</td>
                  <td className="px-4 py-2 text-right">{item.qty.toLocaleString()}</td>
                  <td className="px-4 py-2 text-right font-semibold">{formatNGN(item.qty * item.price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold">
              <tr>
                <td className="px-4 py-2.5">Total ({submittedOrder.totalUnits.toLocaleString()} loaves)</td>
                <td></td>
                <td className="px-4 py-2.5 text-right text-emerald-700">{formatNGN(submittedOrder.totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 no-print">
          <button
            onClick={() => onTrackOrder(submittedOrder.orderId)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Track This Order Live <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setSubmittedOrder(null);
              setReceiptFile(null);
              setReceiptPreview('');
              setReceiptBase64('');
              setPaymentRef('');
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Place Another Order
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        {customerSession && !customerSession.isGuest && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900">
            <UserCheck className="h-4 w-4 text-emerald-700" />
            <span>
              Signed in as <strong>{customerSession.customerName}</strong> ({customerSession.customerCode}) — your contact details are pre-filled.
            </span>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">1. Select Wholesale Bread</h2>
              <p className="text-xs text-slate-500">Live wholesale prices synced from Google Sheets.</p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter bread SKUs..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {filteredProducts.map((product) => {
              const qty = cart[product.id] || 0;
              return (
                <div
                  key={product.id}
                  className={`flex flex-wrap items-center justify-between gap-3 py-3.5 transition ${
                    qty > 0 ? '-mx-2 rounded-xl bg-amber-50/40 px-2' : ''
                  }`}
                >
                  <div className="min-w-[180px] flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{product.name}</span>
                      {product.tag && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {product.tag}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-amber-700">
                      {formatNGN(product.price)} <span className="font-normal text-slate-500">/ {product.unit}</span>
                      {qty > 0 && <span className="ml-2 text-emerald-700">• Line: {formatNGN(qty * product.price)}</span>}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => updateQty(product.id, -1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={qty || ''}
                      placeholder="0"
                      onChange={(e) => setExactQty(product.id, e.target.value)}
                      className="h-8 w-16 rounded-lg border border-slate-200 text-center text-sm font-semibold text-slate-900 focus:border-amber-500 focus:outline-none"
                    />
                    <button type="button" onClick={() => updateQty(product.id, 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => updateQty(product.id, 10)} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-100 hover:text-amber-900">+10</button>
                    <button type="button" onClick={() => updateQty(product.id, 50)} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-100 hover:text-amber-900">+50</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Order Total</span>
            {totalUnits > 0 && (
              <button type="button" onClick={() => setCart({})} className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold tracking-tight text-amber-400">{formatNGN(totalAmount)}</span>
            <span className="text-sm font-medium text-slate-300">{totalUnits.toLocaleString()} loaves ({cartItems.length} SKUs)</span>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">2. Customer &amp; Pickup Schedule</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Customer / Business Name *</label>
              <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone / WhatsApp *</label>
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email {notifyChannels.includes('Email') ? '*' : '(Optional)'}</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700"><Calendar className="h-3.5 w-3.5 text-slate-400" /> Pickup Date *</label>
              <input type="date" required value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700"><Clock className="h-3.5 w-3.5 text-slate-400" /> Pickup Time *</label>
              <select value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                {PICKUP_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                <option value="Custom">Custom exact time...</option>
              </select>
            </div>
            {pickupTime === 'Custom' && (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Custom Pickup Time</label>
                <input type="text" value={customTime} onChange={(e) => setCustomTime(e.target.value)} placeholder="e.g. 06:15 AM" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Bell className="h-3.5 w-3.5 text-amber-600" /> Pickup Ready Notification Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ALERT_CHANNELS.map((ch) => {
                const selected = notifyChannels.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChannel(ch.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      selected ? 'border-amber-500 bg-amber-50 text-amber-950' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{ch.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-amber-600" />}
                    </div>
                    <p className="text-[10px] text-slate-500">{ch.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Driver / Vehicle / Packing Notes</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Driver name, vehicle, or crate notes" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">3. Bank Transfer &amp; Receipt Upload</h2>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-amber-900">{settings.bankName}</p>
                <p className="text-slate-700">{settings.accountName}</p>
                <p className="mt-1 font-mono text-base font-bold tracking-wider text-slate-900">{settings.accountNumber}</p>
              </div>
              <button type="button" onClick={handleCopyAccount} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
                {copiedAcct ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedAcct ? 'Copied' : 'Copy No.'}
              </button>
            </div>
            {totalAmount > 0 && (
              <p className="mt-2 border-t border-amber-200/70 pt-2 font-semibold text-amber-900">
                Transfer Exact Amount: {formatNGN(totalAmount)}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Payment Reference / Sender Name</label>
            <input type="text" value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="Bank transfer reference or sender name" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Attach Payment Receipt (JPG, PNG, WEBP, PDF — max 5MB) *</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-amber-500 hover:bg-amber-50/30">
              {receiptFile ? (
                <div className="space-y-2">
                  {receiptPreview ? (
                    <img src={receiptPreview} alt="Receipt preview" className="mx-auto max-h-36 rounded-lg border border-slate-200 object-contain" />
                  ) : (
                    <FileCheck2 className="mx-auto h-8 w-8 text-emerald-600" />
                  )}
                  <p className="text-xs font-semibold text-emerald-700">{receiptFile.name}</p>
                  <p className="text-[11px] text-slate-500">Click to replace receipt</p>
                </div>
              ) : (
                <>
                  <Upload className="h-7 w-7 text-slate-400" />
                  <p className="mt-1.5 text-xs font-semibold text-slate-700">Tap to upload payment receipt</p>
                  <p className="text-[11px] text-slate-500">Saved directly to Google Drive</p>
                </>
              )}
              <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-amber-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60">
            {submitting ? 'Uploading Receipt & Saving Order...' : `Submit Order & Schedule Pickup (${formatNGN(totalAmount)})`}
          </button>
        </div>
      </div>
    </form>
  );
}
