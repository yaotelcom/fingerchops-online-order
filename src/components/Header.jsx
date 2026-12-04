import React from 'react';
import { ShoppingBag, Search, Truck, Settings, CheckCircle2, Sparkles } from 'lucide-react';

export default function Header({ activeTab, setActiveTab, isLiveMode, onOpenSetup, cartUnits, pendingCount }) {
  const tabs = [
    { id: 'order', label: 'Place Order', icon: ShoppingBag, badge: cartUnits > 0 ? cartUnits : null },
    { id: 'track', label: 'Track Order', icon: Search, badge: null },
    { id: 'staff', label: 'Staff Dispatch', icon: Truck, badge: pendingCount > 0 ? pendingCount : null },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Finger Chops Ventures
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Wholesale Bakery Ordering</span>
              <span className="text-slate-300">•</span>
              {isLiveMode ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Google Sheet Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                  <Sparkles className="h-3.5 w-3.5" /> Demo Mode
                </span>
              )}
            </div>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
                {t.badge !== null && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      t.id === 'staff'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          onClick={onOpenSetup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
        >
          <Settings className="h-4 w-4 text-slate-500" />
          <span>Sheet & Alert Setup</span>
        </button>
      </div>
    </header>
  );
}
