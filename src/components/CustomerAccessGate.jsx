import React, { useState, useEffect } from 'react';
import {
  KeyRound, UserPlus, ArrowRight, CheckCircle2, AlertCircle, ShoppingBag, ShieldCheck
} from 'lucide-react';
import { loginCustomer, requestCustomerAccess } from '../utils/api.js';

export default function CustomerAccessGate({
  settings,
  prefillCode,
  onAuthenticated,
  onGuestContinue,
}) {
  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState(prefillCode || '');
  const [accessPin, setAccessPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [reqResult, setReqResult] = useState(null);

  useEffect(() => {
    if (prefillCode) setIdentifier(prefillCode);
  }, [prefillCode]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !accessPin.trim()) {
      setError('Enter your registered Phone Number or Customer Code and Access PIN.');
      return;
    }
    setLoading(true);
    try {
      const res = await loginCustomer(identifier, accessPin);
      onAuthenticated(res.customer);
    } catch (err) {
      setError(err.message || 'Unable to verify customer access.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!reqName.trim() || !reqPhone.trim()) {
      setError('Please enter your Business / Customer Name and Phone / WhatsApp number.');
      return;
    }
    setLoading(true);
    try {
      const res = await requestCustomerAccess({
        customerName: reqName,
        phone: reqPhone,
        email: reqEmail,
        defaultNotes: reqNotes,
      });
      setReqResult(res);
    } catch (err) {
      setError(err.message || 'Could not submit access request.');
    } finally {
      setLoading(false);
    }
  };

  const allowGuest = settings.customerAccessMode === 'open_and_registered';

  return (
    <div className="mx-auto max-w-xl">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-slate-900 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{settings.businessName || 'Finger Chops Ventures'} — Customer Portal</h2>
              <p className="text-xs text-slate-300">
                Sign in with your approved wholesale phone or customer code to order and schedule pickup.
              </p>
            </div>
          </div>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-6 py-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" /> Registered Login
            </button>
            <button
              type="button"
              onClick={() => { setMode('request'); setError(''); }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'request' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" /> Request Access
            </button>
          </div>
        </div>

        <div className="p-6">
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              {prefillCode && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Direct portal link detected for <strong>{prefillCode}</strong>. Enter your PIN below.</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Registered Phone Number or Customer Code *
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. 08031234567 or FC-C101"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Access PIN *</label>
                <input
                  type="password"
                  required
                  value={accessPin}
                  onChange={(e) => setAccessPin(e.target.value)}
                  placeholder="Enter your PIN"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest focus:border-amber-500 focus:outline-none"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Enter Wholesale Order Page'}
                <ArrowRight className="h-4 w-4" />
              </button>

              {allowGuest && (
                <button
                  type="button"
                  onClick={onGuestContinue}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Continue as Walk-In / Guest Customer
                </button>
              )}
            </form>
          ) : reqResult ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Access Request Submitted</h3>
              <p className="text-xs text-slate-600">
                Your registration has been sent to <strong>{settings.businessName}</strong> Staff Administration for approval.
              </p>
              <div className="mx-auto max-w-xs space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-xs">
                <p>Customer Code: <strong className="font-mono text-slate-900">{reqResult.customerCode}</strong></p>
                <p>Assigned PIN: <strong className="font-mono text-slate-900">{reqResult.accessPin}</strong></p>
                <p className="text-amber-800">Status: <strong>Pending Approval</strong></p>
              </div>
              <p className="text-[11px] text-slate-500">
                Save your Code and PIN. You can log in immediately after Staff Admin approves your account.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIdentifier(reqResult.customerCode);
                  setAccessPin(reqResult.accessPin);
                  setReqResult(null);
                  setMode('login');
                }}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Back to Customer Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleRequestSubmit} className="space-y-3.5">
              <p className="text-xs text-slate-500">
                Register your wholesale account. Once approved by Staff Admin, your PIN activates for online ordering.
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Customer / Business Name *</label>
                <input
                  type="text"
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  placeholder="Business or Full Name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    placeholder="0803 123 4567"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email (Optional)</label>
                  <input
                    type="email"
                    value={reqEmail}
                    onChange={(e) => setReqEmail(e.target.value)}
                    placeholder="buyer@email.com"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Default Pickup / Vehicle Notes</label>
                <input
                  type="text"
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  placeholder="Driver name, vehicle, or crate preference"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? 'Submitting Request...' : 'Submit Access Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
