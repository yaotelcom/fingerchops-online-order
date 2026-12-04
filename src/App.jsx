import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header.jsx';
import OrderForm from './components/OrderForm.jsx';
import TrackOrder from './components/TrackOrder.jsx';
import StaffDispatch from './components/StaffDispatch.jsx';
import SetupModal from './components/SetupModal.jsx';
import { loadSettings, saveSettings, fetchOrders } from './utils/api.js';

export default function App() {
  const [activeTab, setActiveTab] = useState('order');
  const [settings, setSettings] = useState(() => loadSettings());
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [trackQuery, setTrackQuery] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);

  const refreshOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await fetchOrders(settings);
      setOrders(res.orders || []);
    } catch {
      // Keep previous orders on transient network error
    } finally {
      setLoadingOrders(false);
    }
  }, [settings]);

  useEffect(() => {
    refreshOrders();
  }, [refreshOrders]);

  const cartUnits = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const pendingCount = orders.filter((o) => o.status === 'Pending Verification').length;

  const handleSaveSettings = (next) => {
    saveSettings(next);
    setSettings(next);
  };

  const handleOrderSubmitted = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev.filter((o) => o.orderId !== newOrder.orderId)]);
  };

  const handleTrackFromSlip = (orderId) => {
    setTrackQuery(orderId);
    setActiveTab('track');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isLiveMode={Boolean((settings.appsScriptUrl || '').trim())}
        onOpenSetup={() => setSetupOpen(true)}
        cartUnits={cartUnits}
        pendingCount={pendingCount}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {activeTab === 'order' && (
          <OrderForm
            settings={settings}
            cart={cart}
            setCart={setCart}
            onOrderSubmitted={handleOrderSubmitted}
            onTrackOrder={handleTrackFromSlip}
          />
        )}

        {activeTab === 'track' && (
          <TrackOrder
            settings={settings}
            initialQuery={trackQuery}
            recentOrders={orders}
          />
        )}

        {activeTab === 'staff' && (
          <StaffDispatch
            settings={settings}
            orders={orders}
            onRefresh={refreshOrders}
            onOrdersChange={setOrders}
            loading={loadingOrders}
          />
        )}
      </main>

      {setupOpen && (
        <SetupModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setSetupOpen(false)}
        />
      )}
    </div>
  );
}
