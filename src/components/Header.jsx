import React from 'react';
import {
  ShoppingBag, Search, Truck, ShieldCheck, CheckCircle2, LogOut, UserCheck
} from 'lucide-react';

export default function Header({
  settings,
  activeTab,
  setActiveTab,
  cartUnits,
  pendingCount,
  pendingCustomersCount,
  customerSession,
  staffSession,
  onLogoutCustomer,
  onLogoutStaff,
}) {
  const isStaffView = activeTab === 'staff' || activeTab === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setActiveTab('order')}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {settings.businessName || 'Finger Chops Ventures'}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{isStaffView ? 'Staff Operations & Admin' : 'Wholesale Customer Portal'}</span>
              <span className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Live Connected
              </span>
            </div>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setActiveTab('order')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === 'order' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Order Page</span>
            {cartUnits > 0 && (
              <span className="ml-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                {cartUnits}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('track')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === 'track' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Search className="h-4 w-4" />
            <span>Track Order</span>
          </button>

          <button
            onClick={() => setActiveTab('staff')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === 'staff' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="h-4 w-4" />
            <span>Staff Dispatch</span>
            {staffSession && pendingCount > 0 && (
              <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Staff Admin</span>
            {staffSession?.user?.role === 'Admin' && pendingCustomersCount > 0 && (
              <span className="ml-0.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                {pendingCustomersCount}
              </span>
            )}
          </button>
        </nav>

        <div className="flex items-center gap-2">
          {staffSession ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
              <span className="font-bold text-slate-800">{staffSession.user.fullName}</span>
              <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                {staffSession.user.role}
              </span>
              <button onClick={onLogoutStaff} className="ml-1 text-slate-500 hover:text-red-600" title="Sign out">
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : customerSession ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs">
              <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
              <span className="font-bold text-emerald-900">{customerSession.customerName}</span>
              {customerSession.customerCode && (
                <span className="font-mono text-[10px] text-emerald-700">{customerSession.customerCode}</span>
              )}
              <button onClick={onLogoutCustomer} className="ml-1 text-emerald-700 hover:text-red-600" title="Sign out">
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
