'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowLeft,
  Mail,
  User,
  Phone,
  Store,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isTesterSession } from '@/lib/tester-sandbox';

export default function CustomerAccountRequestPage() {
  const [requestType, setRequestType] = useState<'delete_account' | 'share_data'>('delete_account');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [reason, setReason] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (isTesterSession()) return;
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        const u = data?.user;
        if (!u) return;
        const meta = u.user_metadata || {};
        if (u.email) setEmail((prev) => prev || u.email || '');
        if (meta.full_name || meta.name) setFullName((prev) => prev || meta.full_name || meta.name || '');
        if (meta.phone) setPhone((prev) => prev || meta.phone || '');
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim()) {
      setError('Please enter your full name and registered email address.');
      return;
    }
    if (requestType === 'delete_account' && !confirmDelete) {
      setError('Please confirm that you understand account deletion is permanent.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/account-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          restaurantName: restaurantName.trim() || undefined,
          reason: reason.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Could not submit your request.');
        return;
      }
      setSubmittedId(json.requestId || 'SUBMITTED');
    } catch (err: any) {
      setError(err?.message || 'Network error submitting request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between px-4 sm:px-8 py-8 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-900 p-1.5 flex items-center justify-center shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/ceova-logo.png" alt="Ceova" className="w-full h-full object-contain" />
          </div>
          <div>
            <span className="font-extrabold text-sm text-slate-900 block leading-tight">
              Ceova Order
            </span>
            <span className="text-[11px] text-slate-500 block leading-tight">
              Customer Account Deletion &amp; Data Access
            </span>
          </div>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
      </header>

      <main className="max-w-2xl w-full mx-auto my-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>DPDP Act 2023 &amp; Rules 2025</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
            Delete Account or Share My Account Details
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Submit an official request for your <strong>Ceova Customer Portal</strong> account to erase your personal data or receive a complete summary of your stored profile, saved addresses, and order records.
          </p>
        </div>

        {submittedId ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2.5 text-emerald-800">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <h2 className="text-base font-extrabold">Request Submitted Successfully</h2>
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Your <strong>{requestType === 'delete_account' ? 'Account Deletion' : 'Account Details Export'}</strong> request for <strong>{email}</strong> has been received by the Ceova Control Center.
            </p>
            <div className="bg-white/80 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-800">
              Reference ID: {submittedId}
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  setReason('');
                  setConfirmDelete(false);
                }}
                className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
              >
                Submit Another Request
              </button>
              <Link
                href="/privacy"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-black"
              >
                View Privacy Policy
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Select Request Type *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRequestType('delete_account')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    requestType === 'delete_account'
                      ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                    <Trash2 className={`w-4 h-4 ${requestType === 'delete_account' ? 'text-rose-600' : 'text-slate-500'}`} />
                    <span>Delete My Account</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Erase my customer account, saved addresses, and personal profile info.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setRequestType('share_data')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    requestType === 'share_data'
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                    <Download className={`w-4 h-4 ${requestType === 'share_data' ? 'text-blue-600' : 'text-slate-500'}`} />
                    <span>Share All Account Details</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Receive a structured copy of your profile, addresses, and order history.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full pl-10 pr-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Registered Email ID *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full pl-10 pr-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Restaurant Ordered From (Optional)
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    placeholder="Optional restaurant name"
                    className="w-full pl-10 pr-3 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Reason or Additional Details (Optional)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Share any context, order number, or specific details..."
                className="w-full p-3 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-900"
              />
            </div>

            {requestType === 'delete_account' && (
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.checked)}
                  className="mt-0.5 rounded border-rose-300"
                />
                <span>
                  I understand that deleting my Customer account is permanent once processed, except for invoices/order records retained under statutory tax laws.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3 px-4 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                requestType === 'delete_account'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-slate-900 hover:bg-black'
              }`}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {submitting
                  ? 'Submitting Request...'
                  : requestType === 'delete_account'
                  ? 'Submit Account Deletion Request'
                  : 'Request My Account Details'}
              </span>
            </button>
          </form>
        )}
      </main>

      <footer className="max-w-3xl w-full mx-auto text-center text-xs text-slate-400 space-y-2 border-t border-slate-200/80 pt-5">
        <div className="flex items-center justify-center gap-5">
          <Link href="/privacy" className="hover:text-slate-700">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-slate-700">Terms &amp; Conditions</Link>
          <a href="mailto:support@ceovaai.com" className="hover:text-slate-700">support@ceovaai.com</a>
        </div>
        <p>Ceova &bull; Patna, Bihar, India</p>
      </footer>
    </div>
  );
}
