'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCustomer } from '@/context/CustomerContext';
import { getGuestSession } from '@/lib/guest-session';
import { createClient } from '@/lib/supabase/client';
import { recoverAuthenticatedUser } from '@/lib/session-persistence';
import { ArrowLeft, Bell, Clock, AlertTriangle, User, UtensilsCrossed } from 'lucide-react';

export function CustomerHeader() {
  const { restaurant, table, session, setIsCallWaiterModalOpen, orders, deactivateSession } =
    useCustomer();
  const [storedSession, setStoredSession] = useState<{
    tableNumber?: string;
    restaurantSlug?: string;
    lastActiveTimestamp?: number;
  } | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [userTitle, setUserTitle] = useState<string>('Profile');

  useEffect(() => {
    const s = getGuestSession();
    if (s) queueMicrotask(() => setStoredSession(s));
    const supabase = createClient();
    recoverAuthenticatedUser(supabase).then(({ user }) => {
      if (user) {
        setAvatarUrl(user.user_metadata?.avatar_url || user.user_metadata?.picture || null);
        setUserTitle(user.user_metadata?.full_name || user.email || 'Profile');
      }
    });
  }, []);

  const displayName =
    restaurant?.name ||
    (storedSession?.restaurantSlug ? storedSession.restaurantSlug.replace(/-.*$/, '') : 'Menu');
  const displayTable = table?.number || storedSession?.tableNumber || 'T-01';

  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const [isWarning, setIsWarning] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  const hasOrders = (orders && orders.length > 0) || session?.isClaimPermanent === true;
  const hasActiveOrders = orders.some((o) =>
    ['pending', 'accepted', 'preparing', 'ready'].includes(o.status)
  );

  useEffect(() => {
    if (hasOrders) {
      queueMicrotask(() => setTimeLeft(null));
      return;
    }

    const expiresTimestamp = session?.initialClaimExpiresAt
      ? new Date(session.initialClaimExpiresAt).getTime()
      : session?.openedAt
      ? new Date(session.openedAt).getTime() + 60 * 60 * 1000
      : storedSession?.lastActiveTimestamp
      ? storedSession.lastActiveTimestamp + 60 * 60 * 1000
      : null;

    if (!expiresTimestamp) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const diffMs = expiresTimestamp - now;

      if (diffMs <= 0) {
        setTimeLeft('00:00');
        setIsExpired(true);
        clearInterval(interval);
        deactivateSession('1 hour online without placing an order');
      } else {
        const totalSeconds = Math.floor(diffMs / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        const formatted =
          hours > 0
            ? `${hours}h ${String(minutes).padStart(2, '0')}m`
            : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        setTimeLeft(formatted);
        setIsWarning(hours === 0 && minutes < 5);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    session?.initialClaimExpiresAt,
    session?.openedAt,
    storedSession?.lastActiveTimestamp,
    hasOrders,
    deactivateSession,
  ]);

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/70 pt-[max(calc(env(safe-area-inset-top)+6px),14px)] shadow-2xs">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-xs font-semibold shrink-0 transition-colors"
            aria-label="Back to Restaurants"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Home</span>
          </Link>

          <div className="relative w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
            {restaurant?.logoUrl ? (
              <Image src={restaurant.logoUrl} alt={displayName} fill className="object-cover" />
            ) : (
              <span className="text-xs font-black">
                {displayName.trim().charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <span className="font-headline text-sm font-bold text-slate-900 truncate">
            {displayName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200/80 text-slate-800 px-2.5 py-1 rounded-full whitespace-nowrap text-xs font-bold font-mono">
            <UtensilsCrossed className="w-3 h-3 text-slate-600 shrink-0" />
            <span>{displayTable}</span>
          </span>

          <button
            onClick={() => setIsCallWaiterModalOpen(true)}
            type="button"
            aria-label="Call waiter"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {hasActiveOrders && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            )}
          </button>

          <Link
            href="/profile"
            title={userTitle}
            aria-label="Profile"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-800 flex items-center justify-center overflow-hidden hover:bg-slate-50 shadow-2xs shrink-0"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={userTitle} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-slate-700" />
            )}
          </Link>
        </div>
      </div>

      {!hasOrders && timeLeft && (
        <div
          className={`px-4 py-1 text-center text-[11px] font-semibold flex items-center justify-center gap-1.5 border-t ${
            isExpired
              ? 'bg-rose-600 text-white border-rose-700'
              : isWarning
              ? 'bg-amber-500 text-white border-amber-600'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {isExpired ? (
            <>
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span>Session expired. Deactivating table...</span>
            </>
          ) : (
            <>
              <Clock className="w-3 h-3 shrink-0" />
              <span>
                Table reserved · Order within <strong className="font-mono underline">{timeLeft}</strong>
              </span>
            </>
          )}
        </div>
      )}
    </header>
  );
}
