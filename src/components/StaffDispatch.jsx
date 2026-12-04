import React, { useState, useMemo } from 'react';
import {
  RefreshCw, MessageCircle, Mail, Phone, Send, ExternalLink,
  CheckCircle2, PackageCheck, Bell, X, ShieldCheck
} from 'lucide-react';
import { ORDER_STATUSES } from '../data/constants.js';
import {
  formatNGN, buildReadyMessage, buildWhatsAppLink, buildSmsLink,
  buildMailtoLink, summarizeItems
} from '../utils/format.js';
import { updateOrderStatus } from '../utils/api.js';

export default function StaffDispatch({ settings, staffSession, orders, onRefresh, onSessionExpired, loading }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [notifyOrder, setNotifyOrder] = useState(null);
  const [customNote, setCustomNote] = useState('');
  const [sendAutoEmail, setSendAutoEmail] = useState(true);
  const [sendAutoSms, setSendAutoSms] = useState(false);
  const [savingId, setSavingId] = useState('');

  const role = staffSession.user.role;
  const token = staffSession.token;
  const canVerifyPayment = role === 'Admin' || role === 'Accounts';
  const canDispatchNotify = role === 'Admin' || role === 'Dispatch';

  const kpis = useMemo(() => {
    const totalRev = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const pending = orders.filter((o) => o.status === 'Pending Verification').length;
    const ready = orders.filter((o) => o.status === 'Ready for Pickup').length;
    return { count: orders.length, totalRev, pending, ready };
  }, [orders]);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const allowedStatusOptions = useMemo(() => {
    if (role === 'Admin') return ORDER_STATUSES;
    if (role === 'Accounts') return ['Pending Verification', 'Payment Verified'];
    return ['Payment Verified', 'Packing / Baking', 'Ready for Pickup', 'Picked Up'];
  }, [role]);

  const handleQuickStatus = async (orderId, nextStatus) => {
    setSavingId(orderId);
    try {
      await updateOrderStatus({ orderId, status: nextStatus }, token);
      await onRefresh();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message || 'Status update failed');
    } finally {
      setSavingId('');
    }
  };

  const handleMarkReadyAndLog = async (channelLabel) => {
    if (!notifyOrder) return;
    const message = buildReadyMessage(notifyOrder, settings, customNote);
    setSavingId(notifyOrder.orderId);
    try {
      await updateOrderStatus(
        {
          orderId: notifyOrder.orderId,
          status: 'Ready for Pickup',
          notifyVia: channelLabel,
          notifyMessage: message,
          notifiedAt: new Date().toISOString(),
          sendAutoEmail: sendAutoEmail && Boolean(notifyOrder.email),
          sendAutoSms,
        },
        token
      );
      await onRefresh();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message || 'Could not update order status');
    } finally {
      setSavingId('');
    }
  };

  const readyMessagePreview = notifyOrder ? buildReadyMessage(notifyOrder, settings, customNote) : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-slate-700">
          <ShieldCheck className="h-4 w-4 text-amber-600" />
          <span>
            Signed in as <strong>{staffSession.user.fullName}</strong> ({role})
          </span>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Live Orders
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Orders</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.count}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Order Value</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatNGN(kpis.totalRev)}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
          <p className="text-xs font-semibold text-amber-800">Pending Verification</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-900">{kpis.pending}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-xs font-semibold text-emerald-800">Ready for Pickup</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-900">{kpis.ready}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['All', ...ORDER_STATUSES].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === st ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No orders in this status yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <div key={order.orderId} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{order.orderId}</span>
                    <h3 className="text-base font-bold text-slate-900">{order.customerName}</h3>
                    {order.customerCode && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                        {order.customerCode}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{order.phone}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Pickup: <strong>{order.pickupDate} at {order.pickupTime}</strong> •{' '}
                    <strong>{order.totalUnits.toLocaleString()} loaves</strong> ({formatNGN(order.totalAmount)})
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{order.itemsSummary || summarizeItems(order.items)}</p>
                  {order.notes && <p className="mt-1 text-xs italic text-amber-800">Note: {order.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canVerifyPayment && order.status === 'Pending Verification' && (
                    <button
                      type="button"
                      disabled={savingId === order.orderId}
                      onClick={() => handleQuickStatus(order.orderId, 'Payment Verified')}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verify Payment
                    </button>
                  )}

                  <select
                    value={order.status}
                    disabled={savingId === order.orderId}
                    onChange={(e) => handleQuickStatus(order.orderId, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    {!allowedStatusOptions.includes(order.status) && <option value={order.status}>{order.status}</option>}
                    {allowedStatusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>

                  {canDispatchNotify && (
                    <button
                      type="button"
                      onClick={() => { setNotifyOrder(order); setCustomNote(''); }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Bell className="h-3.5 w-3.5" /> Mark Ready &amp; Notify
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-3">
                  <span>Prefers: <strong className="text-slate-700">{(order.notifyChannels || []).join(', ') || 'WhatsApp'}</strong></span>
                  {order.paymentRef && <span>Ref: <strong className="text-slate-700">{order.paymentRef}</strong></span>}
                  {order.receiptUrl && (
                    <a href={order.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline">
                      View Drive Receipt <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {order.lastNotifiedAt && (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Notified via {order.lastNotifiedVia} ({new Date(order.lastNotifiedAt).toLocaleTimeString()})
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {notifyOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <PackageCheck className="h-5 w-5 text-emerald-600" /> Notify Customer — Ready for Pickup
                </h3>
                <p className="text-xs text-slate-500">{notifyOrder.orderId} • {notifyOrder.customerName} ({notifyOrder.phone})</p>
              </div>
              <button onClick={() => setNotifyOrder(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Optional Dispatch Note</label>
                <input type="text" value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder="e.g. Loaded at Bay 2" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Message Preview</label>
                <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs text-slate-700">{readyMessagePreview}</pre>
              </div>

              <div className="flex flex-wrap gap-4 rounded-xl bg-slate-50 p-3 text-xs">
                <label className="flex items-center gap-1.5 font-medium text-slate-700">
                  <input type="checkbox" checked={sendAutoEmail} onChange={(e) => setSendAutoEmail(e.target.checked)} disabled={!notifyOrder.email} />
                  Auto-send Email via Apps Script {!notifyOrder.email && '(No email)'}
                </label>
                <label className="flex items-center gap-1.5 font-medium text-slate-700">
                  <input type="checkbox" checked={sendAutoSms} onChange={(e) => setSendAutoSms(e.target.checked)} />
                  Auto-send SMS via Termii API
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <a href={buildWhatsAppLink(notifyOrder.phone, readyMessagePreview)} target="_blank" rel="noreferrer" onClick={() => handleMarkReadyAndLog('WhatsApp')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700">
                  <MessageCircle className="h-4 w-4" /> Send WhatsApp
                </a>
                <a href={buildSmsLink(notifyOrder.phone, readyMessagePreview)} onClick={() => handleMarkReadyAndLog('SMS')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700">
                  <Send className="h-4 w-4" /> Send SMS
                </a>
                {notifyOrder.email ? (
                  <a href={buildMailtoLink(notifyOrder.email, notifyOrder.orderId, readyMessagePreview, settings.businessName)} onClick={() => handleMarkReadyAndLog('Email')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-900">
                    <Mail className="h-4 w-4" /> Send Email
                  </a>
                ) : (
                  <button type="button" disabled className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-400">
                    <Mail className="h-4 w-4" /> No Email
                  </button>
                )}
                <a href={`tel:${notifyOrder.phone}`} onClick={() => handleMarkReadyAndLog('Phone Call')} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50">
                  <Phone className="h-4 w-4" /> Call Customer
                </a>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await handleMarkReadyAndLog(sendAutoEmail || sendAutoSms ? 'Sheet Auto-Alert' : 'Marked Ready');
                  setNotifyOrder(null);
                }}
                className="w-full rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                Save "Ready for Pickup" to Sheet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
