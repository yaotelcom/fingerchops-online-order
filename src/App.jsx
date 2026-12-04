import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import BackendConfigGuard from './components/BackendConfigGuard.jsx';
import Header from './components/Header.jsx';
import CustomerAccessGate from './components/CustomerAccessGate.jsx';
import OrderForm from './components/OrderForm.jsx';
import TrackOrder from './components/TrackOrder.jsx';
import StaffLogin from './components/StaffLogin.jsx';
import StaffDispatch from './components/StaffDispatch.jsx';
import StaffAdminPanel from './components/StaffAdminPanel.jsx';
import {
  isBackendConfigured,
  fetchBootstrap,
  fetchOrders,
  fetchCustomersList,
  loadCustomerSession,
  saveCustomerSession,
  loadStaffSession,
  saveStaffSession,
} from './utils/api.js';

function getInitialRoute() {
  if (typeof window === 'undefined') return 'order';
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/admin')) return 'admin';
  if (path.includes('/staff') || path.includes('/dispatch')) return 'staff';
  if (path.includes('/track')) return 'track';
  return 'order';
}

function getCustomerParamFromUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return params.get('customer') || params.get('code') || '';
}

export default function App() {
  if (!isBackendConfigured()) {
    return <BackendConfigGuard />;
  }

  const [activeTab, setActiveTab] = useState(getInitialRoute);
  const [settings, setSettings] = useState(null);
  const [products, setProducts] = useState([]);
  const [bootError, setBootError] = useState('');
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [trackQuery, setTrackQuery] = useState('');
  const [customerSession, setCustomerSession] = useState(() => loadCustomerSession());
  const [staffSession, setStaffSession] = useState(() => loadStaffSession());
  const [prefillCustomerCode] = useState(getCustomerParamFromUrl);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    if (typeof window !== 'undefined' && window.history?.pushState) {
      const targetPath = nextTab === 'order' ? '/' : `/${nextTab}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  };

  useEffect(() => {
    const onPop = () => setActiveTab(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadBootstrap = useCallback(async () => {
    setBootError('');
    try {
      const data = await fetchBootstrap();
      setSettings(data.settings || {});
      setProducts(data.products || []);
    } catch (err) {
      setBootError(err.message || 'Could not reach Google Sheets backend.');
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleLogoutStaff = useCallback(() => {
    saveStaffSession(null);
    setStaffSession(null);
    setOrders([]);
    setCustomers([]);
  }, []);

  const refreshStaffOrders = useCallback(async () => {
    if (!staffSession?.token) return;
    setLoadingOrders(true);
    try {
      const res = await fetchOrders(staffSession.token);
      setOrders(res.orders || []);
      if (staffSession.user.role === 'Admin') {
        const custList = await fetchCustomersList(staffSession.token);
        setCustomers(custList);
      }
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') handleLogoutStaff();
    } finally {
      setLoadingOrders(false);
    }
  }, [staffSession, handleLogoutStaff]);

  useEffect(() => {
    if (staffSession?.token && (activeTab === 'staff' || activeTab === 'admin')) {
      refreshStaffOrders();
    }
  }, [staffSession, activeTab, refreshStaffOrders]);

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Connection Error</h2>
          <p className="mt-1 text-xs text-slate-600">{bootError}</p>
          <button onClick={loadBootstrap} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
            <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin text-amber-600" /> Loading Finger Chops Portal...
      </div>
    );
  }

  const cartUnits = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const pendingCount = orders.filter((o) => o.status === 'Pending Verification').length;
  const pendingCustomersCount = customers.filter((c) => c.status === 'Pending Approval').length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Header
        settings={settings}
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        cartUnits={cartUnits}
        pendingCount={pendingCount}
        pendingCustomersCount={pendingCustomersCount}
        customerSession={customerSession}
        staffSession={staffSession}
        onLogoutCustomer={() => { saveCustomerSession(null); setCustomerSession(null); setCart({}); }}
        onLogoutStaff={handleLogoutStaff}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {activeTab === 'order' && (
          customerSession ? (
            <OrderForm
              settings={settings}
              products={products}
              customerSession={customerSession}
              cart={cart}
              setCart={setCart}
              onTrackOrder={(orderId) => { setTrackQuery(orderId); handleTabChange('track'); }}
            />
          ) : (
            <CustomerAccessGate
              settings={settings}
              prefillCode={prefillCustomerCode}
              onAuthenticated={(c) => { saveCustomerSession(c); setCustomerSession(c); }}
              onGuestContinue={() => {
                const g = { isGuest: true, customerName: '', customerCode: '' };
                saveCustomerSession(g);
                setCustomerSession(g);
              }}
            />
          )
        )}

        {activeTab === 'track' && (
          <TrackOrder
            settings={settings}
            initialQuery={trackQuery}
            customerSession={customerSession}
          />
        )}

        {activeTab === 'staff' && (
          staffSession ? (
            <StaffDispatch
              settings={settings}
              staffSession={staffSession}
              orders={orders}
              onRefresh={refreshStaffOrders}
              onSessionExpired={handleLogoutStaff}
              loading={loadingOrders}
            />
          ) : (
            <StaffLogin
              title="Staff Dispatch & Payment Verification Login"
              onLoginSuccess={(sess) => { saveStaffSession(sess); setStaffSession(sess); }}
            />
          )
        )}

        {activeTab === 'admin' && (
          staffSession ? (
            <StaffAdminPanel
              settings={settings}
              products={products}
              staffSession={staffSession}
              onSettingsUpdated={setSettings}
              onProductsUpdated={setProducts}
              onCustomersUpdated={setCustomers}
              onSessionExpired={handleLogoutStaff}
            />
          ) : (
            <StaffLogin
              title="Staff Administration Login"
              onLoginSuccess={(sess) => { saveStaffSession(sess); setStaffSession(sess); }}
            />
          )
        )}
      </main>
    </div>
  );
}
