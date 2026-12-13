'use client';

import React, { useEffect, useState, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCustomer } from '@/context/CustomerContext';
import { saveGuestSession } from '@/lib/guest-session';
import { createClient } from '@/lib/supabase/client';
import { recoverAuthenticatedUser } from '@/lib/session-persistence';
import { isValidEmail, isValidPhone } from '@/lib/validation/customer';
import { isTesterSession, TESTER_CUSTOMER_USER } from '@/lib/tester-sandbox';
import { signalAppReady } from '@/lib/device-cache';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';
import {
  UtensilsCrossed,
  Users,
  ArrowRight,
  AlertCircle,
  User,
  Phone,
  Mail,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

interface PageProps {
  params: Promise<{
    restaurantSlug: string;
    tableNumber: string;
    uniqueCode: string;
  }>;
}

export default function TableLandingPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const { restaurantSlug, tableNumber, uniqueCode } = resolvedParams;
  const router = useRouter();

  const { setRestaurant, setTable, setSession, setParticipant } = useCustomer();

  const [isLoading, setIsLoading] = useState(true);
  const [autoJoining, setAutoJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [resolvedTableData, setResolvedTableData] = useState<any>(null);

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const joinTableSession = useCallback(
    async ({
      name,
      email,
      phone,
      tableData,
    }: {
      name: string;
      email?: string;
      phone?: string;
      tableData: any;
    }) => {
      const cleanName = (name || 'Guest').trim();
      const cleanEmail = (email || '').trim();
      const cleanPhone = (phone || '').trim();

      const res = await fetch('/api/session/start-or-join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publicIdentifier: uniqueCode,
          restaurantSlug: tableData.restaurantSlug || restaurantSlug,
          tableNumber: tableData.tableNumber || tableNumber,
          tableId: tableData.tableId,
          restaurantId: tableData.restaurantId,
          guestName: cleanName,
          guestEmail: cleanEmail,
          guestPhone: cleanPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to initialize table session.');
      }

      saveGuestSession({
        sessionId: data.sessionId,
        participantId: data.participantId,
        guestToken: data.guestToken,
        guestName: data.guestName || cleanName,
        guestEmail: cleanEmail || data.guestEmail,
        guestPhone: cleanPhone || data.guestPhone,
        isHost: data.isHost,
        tableId: data.tableId,
        tableNumber: data.tableNumber,
        tableName: data.tableName,
        restaurantId: data.restaurantId,
        restaurantSlug: data.restaurantSlug,
      });

      try {
        localStorage.setItem(
          'ceova_customer_profile',
          JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
          })
        );
      } catch {}

      setTable({
        id: data.tableId,
        restaurantId: data.restaurantId,
        number: data.tableNumber,
        name: data.tableName,
        capacity: 4,
        isActive: true,
      });

      setRestaurant({
        id: data.restaurantId,
        name: data.restaurantName || tableData?.restaurantName || 'Restaurant',
        slug: data.restaurantSlug || tableData?.restaurantSlug || restaurantSlug,
        description: tableData?.description || '',
        logoUrl: tableData?.logoUrl || null,
        coverImageUrl: tableData?.coverImageUrl || null,
        restaurantType: 'Restaurant',
        phone: '',
        email: '',
        address: '',
        city: '',
        state: '',
        country: '',
        postalCode: '',
        currency: tableData?.currency || 'INR',
        timezone: 'Asia/Kolkata',
        status: 'active',
        settings: {
          taxEnabled: true,
          taxPercentage: 5,
          serviceChargeEnabled: false,
          serviceChargePercentage: 0,
          currency: tableData?.currency || 'INR',
          timezone: 'Asia/Kolkata',
          receiptFooter: 'Thank you for dining with us!',
          geofence: (tableData as any)?.geofence || {
            enabled: false,
            latitude: 0,
            longitude: 0,
            radiusMeters: 100,
            address: '',
          },
        },
      });

      setSession({
        id: data.sessionId,
        restaurantId: data.restaurantId,
        tableId: data.tableId,
        status: data.sessionStatus || 'occupied',
        guestCount: 1,
        customerName: data.guestName || cleanName,
        openedAt: new Date().toISOString(),
        subtotal: 0,
        taxAmount: 0,
        serviceFee: 0,
        discountAmount: 0,
        totalAmount: 0,
        totalPaid: 0,
        initialClaimExpiresAt: data.initialClaimExpiresAt,
        isClaimPermanent: data.isClaimPermanent,
      });

      setParticipant({
        id: data.participantId,
        sessionId: data.sessionId,
        name: data.guestName || cleanName,
        guestToken: data.guestToken,
        isHost: data.isHost,
        joinedAt: new Date().toISOString(),
      });

      // Prefetch unified table tabs before switching
      router.prefetch(`/table/${data.sessionId}`);
      router.prefetch(`/table/${data.sessionId}/cart`);
      router.prefetch(`/table/${data.sessionId}/orders`);
      router.prefetch(`/table/${data.sessionId}/bill`);
      router.replace(`/table/${data.sessionId}`);
    },
    [
      uniqueCode,
      restaurantSlug,
      tableNumber,
      router,
      setTable,
      setRestaurant,
      setSession,
      setParticipant,
    ]
  );

  // Resolve table + check logged-in user in parallel; auto-enter if already logged in with email or phone
  useEffect(() => {
    let active = true;
    async function bootQrScan() {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const supabase = createClient();
        const [qrRes, authOutcome] = await Promise.all([
          fetch('/api/qr/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              restaurantSlug,
              tableNumber,
              uniqueCode,
              token: uniqueCode,
            }),
          }).then((r) => r.json().then((d) => ({ ok: r.ok, data: d }))),
          isTesterSession()
            ? Promise.resolve({ user: TESTER_CUSTOMER_USER as any, isTransientFailure: false })
            : recoverAuthenticatedUser(supabase).catch(() => ({ user: null, isTransientFailure: true })),
        ]);

        if (!active) return;

        if (!qrRes.ok || !qrRes.data?.success || !qrRes.data?.table) {
          setErrorMsg(qrRes.data?.error || 'Unable to resolve table or restaurant.');
          setIsLoading(false);
          signalAppReady();
          return;
        }

        const tableData = qrRes.data.table;
        setResolvedTableData(tableData);

        let user = authOutcome?.user || null;
        if (!user && typeof window !== 'undefined') {
          try {
            const cachedUserRaw = localStorage.getItem('ceova_customer_user_cache_v1');
            if (cachedUserRaw) {
              const parsed = JSON.parse(cachedUserRaw);
              if (parsed?.id) user = parsed;
            }
          } catch {}
        }

        if (user) {
          const meta = user.user_metadata || {};
          const resolvedName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Guest';
          const resolvedEmail = user.email || '';
          const resolvedPhone = meta.phone || '';

          setGuestName(resolvedName);
          if (resolvedEmail) setGuestEmail(resolvedEmail);
          if (resolvedPhone) setGuestPhone(resolvedPhone);

          // Already logged in with verified email or phone -> skip check-in form seamlessly!
          if (isValidEmail(resolvedEmail) || isValidPhone(resolvedPhone)) {
            setAutoJoining(true);
            try {
              await joinTableSession({
                name: resolvedName,
                email: resolvedEmail,
                phone: resolvedPhone,
                tableData,
              });
              return;
            } catch (joinErr: any) {
              if (!active) return;
              setAutoJoining(false);
              setFormError(joinErr?.message || 'Unable to open table session.');
            }
          }
        } else if (typeof window !== 'undefined') {
          try {
            const localProf = JSON.parse(localStorage.getItem('ceova_customer_profile') || 'null');
            if (localProf) {
              if (localProf.name) setGuestName(localProf.name);
              if (localProf.email) setGuestEmail(localProf.email);
              if (localProf.phone) setGuestPhone(localProf.phone);
            }
          } catch {}
        }

        if (active) {
          setIsLoading(false);
          signalAppReady();
        }
      } catch {
        if (active) {
          setErrorMsg('Network error connecting to restaurant. Please try scanning again.');
          setIsLoading(false);
          signalAppReady();
        }
      }
    }

    bootQrScan();
    return () => {
      active = false;
    };
  }, [restaurantSlug, tableNumber, uniqueCode, joinTableSession]);

  const handleJoinSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedTableData || isJoining) return;

    const cleanName = guestName.trim();
    const cleanPhone = guestPhone.trim();
    const cleanEmail = guestEmail.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }

    const hasValidPhone = cleanPhone.length > 0 && isValidPhone(cleanPhone);
    const hasValidEmail = cleanEmail.length > 0 && isValidEmail(cleanEmail);

    if (!hasValidPhone && !hasValidEmail) {
      setFormError('Please enter a valid mobile number or email address to continue.');
      return;
    }

    if (cleanPhone && !hasValidPhone) {
      setFormError('Please enter a valid 10–15 digit phone number.');
      return;
    }
    if (cleanEmail && !hasValidEmail) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setIsJoining(true);
    setFormError(null);
    setErrorMsg(null);

    try {
      await joinTableSession({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        tableData: resolvedTableData,
      });
    } catch (err: any) {
      setFormError(err?.message || 'Error joining table session. Please try again.');
      setIsJoining(false);
    }
  };

  if (isLoading || autoJoining) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md mb-3 animate-pulse">
          <UtensilsCrossed className="w-6 h-6" />
        </div>
        <h2 className="text-sm font-bold text-slate-900">
          Opening Table {tableNumber}...
        </h2>
        <p className="text-xs text-slate-500 mt-1">Loading your dining menu in background</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-xl border border-slate-200 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Unable to Open Menu</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{errorMsg}</p>
          </div>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 text-white py-3 text-xs font-bold hover:bg-black transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Restaurants
          </Link>
        </div>
      </div>
    );
  }

  const isExistingSession = Boolean(resolvedTableData?.activeSessionId);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pt-[max(calc(env(safe-area-inset-top)+12px),20px)] pb-[max(calc(env(safe-area-inset-bottom)+16px),24px)] px-4">
      <div className="max-w-md w-full mx-auto flex items-center justify-between mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Restaurants</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-bold">
          <UtensilsCrossed className="w-3.5 h-3.5" />
          <span>{resolvedTableData?.tableNumber || tableNumber}</span>
        </span>
      </div>

      <div className="max-w-md w-full mx-auto my-auto bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="text-center space-y-2.5">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto font-black text-2xl text-slate-900 overflow-hidden shadow-2xs">
            {resolvedTableData?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedTableData.logoUrl}
                alt={resolvedTableData.restaurantName || 'Restaurant'}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>
                {(resolvedTableData?.restaurantName || 'R').trim().charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              {resolvedTableData?.restaurantName}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your details once to open the QR Menu
            </p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 flex items-center justify-around text-xs">
          <div className="text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              Table
            </span>
            <span className="font-bold text-slate-900 text-sm">
              {resolvedTableData?.tableNumber}
            </span>
          </div>
          <div className="h-7 w-px bg-slate-200" />
          <div className="text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              Area
            </span>
            <span className="font-semibold text-slate-800 text-xs">
              {resolvedTableData?.tableName || `Table ${tableNumber}`}
            </span>
          </div>
          <div className="h-7 w-px bg-slate-200" />
          <div className="text-center">
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              Status
            </span>
            <span className={`font-bold text-xs ${isExistingSession ? 'text-amber-600' : 'text-emerald-600'}`}>
              {isExistingSession ? 'Active' : 'Ready'}
            </span>
          </div>
        </div>

        {isExistingSession && (
          <div className="p-3 bg-amber-50 text-amber-900 border border-amber-200 rounded-2xl flex items-start gap-2.5 text-xs">
            <Users className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Shared Table Session:</strong> You will join the active bill on this table.
            </span>
          </div>
        )}

        <form onSubmit={handleJoinSession} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Your Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your name"
                maxLength={40}
                className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mobile Number <span className="text-slate-400 font-normal">(or enter Email below)</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="10-digit mobile number"
                maxLength={20}
                className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Email Address <span className="text-slate-400 font-normal">(required if no phone)</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="you@example.com"
                maxLength={100}
                className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={isJoining}
            className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-black text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <span>{isJoining ? 'Opening QR Menu...' : 'Open QR Menu'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Already have a Ceova account? Sign in once</span>
          </button>
        </div>
      </div>

      <CustomerAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={async (signedInUser) => {
          setAuthModalOpen(false);
          if (!resolvedTableData) return;
          const meta = signedInUser?.user_metadata || {};
          const resolvedName = meta.full_name || meta.name || signedInUser?.email?.split('@')[0] || 'Guest';
          const resolvedEmail = signedInUser?.email || '';
          const resolvedPhone = meta.phone || '';
          if (isValidEmail(resolvedEmail) || isValidPhone(resolvedPhone)) {
            setAutoJoining(true);
            try {
              await joinTableSession({
                name: resolvedName,
                email: resolvedEmail,
                phone: resolvedPhone,
                tableData: resolvedTableData,
              });
            } catch (err: any) {
              setAutoJoining(false);
              setFormError(err?.message || 'Unable to join table.');
            }
          }
        }}
      />
    </div>
  );
}
