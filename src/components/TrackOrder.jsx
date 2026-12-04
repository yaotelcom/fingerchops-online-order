import React, { useState, useEffect } from 'react';
import {
  Search, CheckCircle2, Clock, PackageCheck, BellRing, MessageCircle, RefreshCw
} from 'lucide-react';
import { ORDER_STATUSES } from '../data/catalog.js';
import { formatNGN, buildWhatsAppLink } from '../utils/format.js';
import { trackOrders } from '../utils/api.js';

export default function TrackOrder({ settings, initialQuery, recentOrders }) {
  const [query, setQuery] = useState(initialQuery || '');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [browserAlertOn, setBrowserAlertOn] = useState(false);

  const runSearch = async (qStr) => {
    const target = (qStr ?? query).trim();
    if (!target) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await trackOrders(target, settings);
      setResults(res.orders || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      runSearch(initialQuery);
    }
  }, [initialQuery]);

  const enableBrowserAlert = async () => {
    if (!('Notification' in window)) {
      alert('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setBrowserAlertOn(true);
      const ready = results.find((r) => r.status === 'Ready for Pickup');
      if (ready) {
        new Notification('Finger Chops — Ready for Pickup!', {
          body: `Order ${ready.orderId} (${ready.totalUnits} loaves) is ready at ${settings.pickupLocation}.`,
        });
      }
    }
  };

  const getStepIndex = (status) => {
    const idx = ORDER_STATUSES.indexOf(status);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Track Your Wholesale Order</h2>
        <p className="mt-1 text-xs text-slate-500">
          Enter your Order ID (e.g. FC-20261204-101), Phone Number, or Customer Name to check pickup status.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mt-4 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Order ID, phone number, or customer name..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Track'}
          </button>
        </form>

        {recentOrders.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500">Quick lookup:</span>
            {recentOrders.slice(0, 4).map((o) => (
              <button
                key={o.orderId}
                type="button"
                onClick={() => {
                  setQuery(o.orderId);
                  runSearch(o.orderId);
                }}
                className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-amber-100 hover:text-amber-900"
              >
                {o.orderId} ({o.customerName})
              </button>
            ))}
          </div>
        )}
      </div>

      {searched && results.length === 0 && !loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No matching orders found for <strong className="text-slate-800">"{query}"</strong>. Check your Order ID or phone number.
        </div>
      )}

      {results.map((order) => {
        const stepIdx = getStepIndex(order.status);
        const isReady = order.status === 'Ready for Pickup';
        const isPickedUp = order.status === 'Picked Up';
        const dispatchMsg = `Hello ${settings.businessName} Dispatch, checking pickup status for Order ${order.orderId} (${order.customerName}).`;

        return (
          <div key={order.orderId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {isReady && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-600 px-5 py-3 text-white">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <PackageCheck className="h-5 w-5 animate-pulse" />
                  READY FOR PICKUP — Proceed to {settings.pickupLocation}
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                  Slot: {order.pickupTime}
                </span>
              </div>
            )}

            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{order.orderId}</p>
                  <h3 className="text-lg font-bold text-slate-900">{order.customerName}</h3>
                  <p className="text-xs text-slate-500">
                    Pickup: <strong className="text-slate-700">{order.pickupDate} at {order.pickupTime}</strong> •{' '}
                    {order.totalUnits.toLocaleString()} loaves ({formatNGN(order.totalAmount)})
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    isReady
                      ? 'bg-emerald-100 text-emerald-800'
                      : isPickedUp
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.status}
                </span>
              </div>

              {/* 4-step progress tracker */}
              <div className="grid grid-cols-4 gap-2">
                {ORDER_STATUSES.slice(0, 4).map((label, i) => {
                  const done = stepIdx >= i;
                  return (
                    <div key={label} className="space-y-1.5">
                      <div className={`h-2 rounded-full ${done ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                      <div className="flex items-center gap-1 text-[11px] font-semibold">
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                        <span className={done ? 'text-slate-900' : 'text-slate-400'}>{label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {order.lastNotifiedAt && (
                <p className="text-xs text-emerald-700">
                  Last pickup alert sent via <strong>{order.lastNotifiedVia}</strong> on{' '}
                  {new Date(order.lastNotifiedAt).toLocaleString()}.
                </p>
              )}

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={enableBrowserAlert}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    browserAlertOn
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <BellRing className="h-4 w-4" />
                  {browserAlertOn ? 'Browser Ready Alert Active' : 'Enable Browser Ready Alert'}
                </button>

                <a
                  href={buildWhatsAppLink(settings.dispatchWhatsApp, dispatchMsg)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" /> Chat with Dispatch on WhatsApp
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
