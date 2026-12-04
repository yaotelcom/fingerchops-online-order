import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, UserCheck, ShieldAlert, Settings, Plus, Check,
  MessageCircle, RefreshCw, Save, ClipboardList, Link2, Package
} from 'lucide-react';
import { STAFF_ROLES } from '../data/constants.js';
import {
  fetchStaffList, saveStaffMember, fetchCustomersList, saveCustomerRecord,
  fetchAuditLogs, saveLiveSettings, saveLiveProduct
} from '../utils/api.js';
import { buildCustomerInviteMessage, buildWhatsAppLink, generatePin, formatNGN } from '../utils/format.js';

export default function StaffAdminPanel({
  settings,
  products,
  staffSession,
  onSettingsUpdated,
  onProductsUpdated,
  onCustomersUpdated,
  onSessionExpired,
}) {
  const [subTab, setSubTab] = useState('customers');
  const [staffList, setStaffList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const [newStaff, setNewStaff] = useState({ fullName: '', username: '', role: 'Dispatch', pin: generatePin() });
  const [newCust, setNewCust] = useState({ customerName: '', phone: '', email: '', accessPin: generatePin(), defaultNotes: '' });
  const [newProd, setNewProd] = useState({ name: '', price: '', tag: 'Standard', unit: 'loaf' });
  const [copiedId, setCopiedId] = useState('');
  const [settingsForm, setSettingsForm] = useState({ ...settings });
  const [savedBanner, setSavedBanner] = useState(false);

  const token = staffSession.token;
  const isAdmin = staffSession.user.role === 'Admin';

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [st, cu, au] = await Promise.all([
        fetchStaffList(token),
        fetchCustomersList(token),
        fetchAuditLogs(token),
      ]);
      setStaffList(st);
      setCustomers(cu);
      setAuditLogs(au);
      onCustomersUpdated(cu);
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') onSessionExpired();
    } finally {
      setLoading(false);
    }
  }, [isAdmin, token, onCustomersUpdated, onSessionExpired]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setSettingsForm({ ...settings });
  }, [settings]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Administrator Access Required</h2>
        <p className="mt-1 text-xs text-slate-600">
          Your current account (<strong>{staffSession.user.fullName}</strong> — {staffSession.user.role}) does not have Admin privileges.
        </p>
      </div>
    );
  }

  const portalBaseUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '';

  const handleAddStaff = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await saveStaffMember(
        {
          fullName: newStaff.fullName.trim(),
          username: newStaff.username.trim().toLowerCase(),
          role: newStaff.role,
          pin: newStaff.pin.trim(),
          status: 'Active',
        },
        token
      );
      setNewStaff({ fullName: '', username: '', role: 'Dispatch', pin: generatePin() });
      await loadAll();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStaffStatus = async (member) => {
    setLoading(true);
    try {
      await saveStaffMember({ ...member, status: member.status === 'Active' ? 'Disabled' : 'Active' }, token);
      await loadAll();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await saveCustomerRecord(
        {
          customerName: newCust.customerName.trim(),
          phone: newCust.phone.trim(),
          email: newCust.email.trim(),
          accessPin: newCust.accessPin.trim() || generatePin(),
          status: 'Approved',
          defaultNotes: newCust.defaultNotes.trim(),
        },
        token
      );
      setNewCust({ customerName: '', phone: '', email: '', accessPin: generatePin(), defaultNotes: '' });
      await loadAll();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerStatus = async (cust, nextStatus) => {
    setLoading(true);
    try {
      await saveCustomerRecord({ ...cust, status: nextStatus }, token);
      await loadAll();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAccessPolicyChange = async (mode) => {
    setLoading(true);
    try {
      const res = await saveLiveSettings({ customerAccessMode: mode }, token);
      onSettingsUpdated(res.settings);
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettingsForm = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await saveLiveSettings(settingsForm, token);
      onSettingsUpdated(res.settings);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleProductSave = async (prod) => {
    setLoading(true);
    try {
      const res = await saveLiveProduct(prod, token);
      onProductsUpdated(res.products);
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') return onSessionExpired();
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNewProduct = async (e) => {
    e.preventDefault();
    if (!newProd.name.trim() || !Number(newProd.price)) return;
    await handleProductSave({
      name: newProd.name.trim(),
      price: Number(newProd.price),
      tag: newProd.tag.trim() || 'Standard',
      unit: newProd.unit.trim() || 'loaf',
      active: true,
    });
    setNewProd({ name: '', price: '', tag: 'Standard', unit: 'loaf' });
  };

  const handleCopyAccessLink = async (cust) => {
    const link = `${portalBaseUrl}?customer=${encodeURIComponent(cust.customerCode)}`;
    try {
      await navigator.clipboard.writeText(`${link} (Code: ${cust.customerCode} | PIN: ${cust.accessPin})`);
      setCopiedId(cust.customerCode);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {}
  };

  const pendingCusts = customers.filter((c) => c.status === 'Pending Approval').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'customers', label: 'Customer Access', icon: UserCheck, badge: pendingCusts || null },
            { id: 'staff', label: 'Staff Users & Roles', icon: Users, badge: staffList.length || null },
            { id: 'products', label: 'Catalog Pricing', icon: Package, badge: null },
            { id: 'audit', label: 'Audit Log', icon: ClipboardList, badge: null },
            { id: 'settings', label: 'Business & Bank Settings', icon: Settings, badge: null },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge !== null && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-800'}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button onClick={loadAll} disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Sync Sheet
        </button>
      </div>

      {/* CUSTOMER ACCESS */}
      {subTab === 'customers' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Order Page Access Policy</h3>
              <p className="mt-1 text-xs text-slate-500">Stored live in Google Sheets for all visitors.</p>
              <div className="mt-3 space-y-2">
                {[
                  { id: 'registered_only', title: 'Registered Customers Only', desc: 'Strict gate: Phone/Code + Access PIN required.' },
                  { id: 'open_and_registered', title: 'Open + Registered Login', desc: 'Registered buyers auto-fill; walk-ins can also order.' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleAccessPolicyChange(opt.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      settings.customerAccessMode === opt.id ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">{opt.title}</p>
                    <p className="text-[11px] text-slate-500">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Plus className="h-4 w-4 text-amber-600" /> Register Wholesale Customer
              </h3>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Customer / Business Name *</label>
                <input type="text" required value={newCust.customerName} onChange={(e) => setNewCust({ ...newCust, customerName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone / WhatsApp *</label>
                  <input type="tel" required value={newCust.phone} onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">4-Digit PIN *</label>
                  <input type="text" required value={newCust.accessPin} onChange={(e) => setNewCust({ ...newCust, accessPin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email (Optional)</label>
                <input type="email" value={newCust.email} onChange={(e) => setNewCust({ ...newCust, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Default Pickup Notes</label>
                <input type="text" value={newCust.defaultNotes} onChange={(e) => setNewCust({ ...newCust, defaultNotes: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800">
                Create &amp; Approve Customer
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
            <h3 className="text-base font-bold text-slate-900">Wholesale Customer Directory ({customers.length})</h3>
            {customers.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No registered customers yet. Add your first wholesale buyer on the left.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {customers.map((c) => {
                  const inviteMsg = buildCustomerInviteMessage(c, settings, portalBaseUrl);
                  return (
                    <div key={c.customerCode} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">{c.customerCode}</span>
                            <h4 className="text-sm font-bold text-slate-900">{c.customerName}</h4>
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${c.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : c.status === 'Pending Approval' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'}`}>
                              {c.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Phone: <strong>{c.phone}</strong> • PIN: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-900">{c.accessPin}</code>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {c.status !== 'Approved' ? (
                            <button type="button" onClick={() => handleCustomerStatus(c, 'Approved')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">Approve</button>
                          ) : (
                            <button type="button" onClick={() => handleCustomerStatus(c, 'Suspended')} className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100">Suspend</button>
                          )}
                          <button type="button" onClick={() => handleCopyAccessLink(c)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                            {copiedId === c.customerCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Link2 className="h-3.5 w-3.5" />}
                            {copiedId === c.customerCode ? 'Copied' : 'Copy Link'}
                          </button>
                          <a href={buildWhatsAppLink(c.phone, inviteMsg)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Invite
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAFF USERS */}
      {subTab === 'staff' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={handleAddStaff} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><Plus className="h-4 w-4 text-amber-600" /> Add Staff Account</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
              <input type="text" required value={newStaff.fullName} onChange={(e) => setNewStaff({ ...newStaff, fullName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Username *</label>
                <input type="text" required value={newStaff.username} onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">PIN *</label>
                <input type="text" required value={newStaff.pin} onChange={(e) => setNewStaff({ ...newStaff, pin: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Role *</label>
              <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                {STAFF_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label} ({r.id})</option>)}
              </select>
            </div>
            <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
              {STAFF_ROLES.map((r) => <p key={r.id}><strong>{r.id}:</strong> {r.permissions}</p>)}
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800">
              Create Staff Account
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
            <h3 className="text-base font-bold text-slate-900">Staff Directory ({staffList.length})</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Staff</th>
                    <th className="px-3 py-2.5">Username / PIN</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffList.map((m) => (
                    <tr key={m.staffId}>
                      <td className="px-3 py-3"><p className="font-bold text-slate-900">{m.fullName}</p><p className="font-mono text-[10px] text-slate-400">{m.staffId}</p></td>
                      <td className="px-3 py-3 font-mono text-slate-700">{m.username} / <strong>{m.pin}</strong></td>
                      <td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-800">{m.role}</span></td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 font-bold ${m.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{m.status}</span></td>
                      <td className="px-3 py-3 text-right">
                        {m.staffId !== staffSession.user.staffId && (
                          <button type="button" onClick={() => handleToggleStaffStatus(m)} className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50">
                            {m.status === 'Active' ? 'Disable' : 'Re-Enable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* LIVE PRODUCT CATALOG PRICING */}
      {subTab === 'products' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={handleAddNewProduct} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><Plus className="h-4 w-4 text-amber-600" /> Add Bread SKU</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Product Name *</label>
              <input type="text" required value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} placeholder="e.g. Coconut Bread (Wholesale)" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Wholesale Price (NGN) *</label>
                <input type="number" min="1" required value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tag</label>
                <input type="text" value={newProd.tag} onChange={(e) => setNewProd({ ...newProd, tag: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800">
              Add to Live Sheet Catalog
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
            <h3 className="text-base font-bold text-slate-900">Live Wholesale Bread Catalog ({products.length} SKUs)</h3>
            <p className="text-xs text-slate-500">Price changes update the Google Sheet and take effect immediately on the Customer Order Page.</p>
            <div className="mt-4 space-y-2">
              {products.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{p.name}</p>
                    <p className="text-amber-700 font-semibold">{formatNGN(p.price)} / {p.unit}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextPrice = window.prompt(`New NGN wholesale price for ${p.name}:`, String(p.price));
                        if (nextPrice && Number(nextPrice) > 0) handleProductSave({ ...p, price: Number(nextPrice) });
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit Price
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProductSave({ ...p, active: !p.active })}
                      className={`rounded-lg px-2.5 py-1.5 font-bold ${p.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                    >
                      {p.active ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOG */}
      {subTab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Server-Side Audit Log</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-500">{log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{log.actor}</td>
                    <td className="px-3 py-2.5"><span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">{log.role}</span></td>
                    <td className="px-3 py-2.5 font-mono font-bold text-amber-800">{log.action}</td>
                    <td className="px-3 py-2.5 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BUSINESS & BANK SETTINGS */}
      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettingsForm} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-900">Live Business, Bank &amp; Dispatch Settings</h3>
            <p className="text-xs text-slate-500">Saved directly to the <code className="font-mono">Settings</code> tab in Google Sheets for all customers immediately.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Business Name</label>
              <input type="text" value={settingsForm.businessName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, businessName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Bank Name</label>
              <input type="text" value={settingsForm.bankName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, bankName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Account Name</label>
              <input type="text" value={settingsForm.accountName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, accountName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Account Number</label>
              <input type="text" value={settingsForm.accountNumber || ''} onChange={(e) => setSettingsForm({ ...settingsForm, accountNumber: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Dispatch WhatsApp (234...)</label>
              <input type="text" value={settingsForm.dispatchWhatsApp || ''} onChange={(e) => setSettingsForm({ ...settingsForm, dispatchWhatsApp: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Pickup Location</label>
              <input type="text" value={settingsForm.pickupLocation || ''} onChange={(e) => setSettingsForm({ ...settingsForm, pickupLocation: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            {savedBanner ? <span className="text-xs font-bold text-emerald-700">Saved to live Google Sheet!</span> : <span />}
            <button type="submit" disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
              <Save className="h-4 w-4" /> Save Live Settings
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
