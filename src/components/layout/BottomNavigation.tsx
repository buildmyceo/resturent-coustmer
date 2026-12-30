'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCustomer } from '@/context/CustomerContext';
import { getGuestSession } from '@/lib/guest-session';
import { QrCode, ShoppingBag, Clock, Receipt } from 'lucide-react';

export function BottomNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const prefetchedSessionRef = useRef<string | null>(null);
  const { session, cartTotals, orders } = useCustomer();

  const pathParts = (pathname || '').split('/');
  const routeSessionId = pathParts[1] === 'table' ? pathParts[2] : null;
  const sessionId = session?.id || routeSessionId || getGuestSession()?.sessionId;

  useEffect(() => {
    if (!sessionId || prefetchedSessionRef.current === sessionId) return;
    prefetchedSessionRef.current = sessionId;
    const hrefs = [
      `/table/${sessionId}`,
      `/table/${sessionId}/cart`,
      `/table/${sessionId}/orders`,
      `/table/${sessionId}/bill`,
    ];
    const prefetchAll = () => {
      hrefs.forEach((href, idx) => {
        if (href === pathname) return;
        setTimeout(() => {
          try {
            router.prefetch(href);
          } catch {}
        }, idx * 80);
      });
    };
    const w = window as any;
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetchAll, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(prefetchAll, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  if (!sessionId) return null;

  const hasUnpaidOrders = orders.some((o) => o.paymentStatus !== 'paid');
  const hasActiveOrders = orders.some((o) =>
    ['pending', 'accepted', 'preparing', 'ready'].includes(o.status)
  );

  const isMenu = pathname === `/table/${sessionId}` || pathname.includes('/dish/');
  const isCart = pathname === `/table/${sessionId}/cart`;
  const isOrders = pathname === `/table/${sessionId}/orders`;
  const isBill =
    pathname === `/table/${sessionId}/bill` ||
    pathname.includes('/payment') ||
    pathname.includes('/receipt');

  const navItems = [
    {
      label: 'QR Menu',
      href: `/table/${sessionId}`,
      icon: QrCode,
      active: isMenu,
      badge: undefined as number | string | undefined,
      dot: false,
    },
    {
      label: 'Cart',
      href: `/table/${sessionId}/cart`,
      icon: ShoppingBag,
      active: isCart,
      badge: cartTotals.itemCount > 0 ? (cartTotals.itemCount > 9 ? '9+' : cartTotals.itemCount) : undefined,
      dot: false,
    },
    {
      label: 'Orders',
      href: `/table/${sessionId}/orders`,
      icon: Clock,
      active: isOrders,
      badge: undefined as number | string | undefined,
      dot: hasActiveOrders,
    },
    {
      label: 'My Bill',
      href: `/table/${sessionId}/bill`,
      icon: Receipt,
      active: isBill,
      badge: undefined as number | string | undefined,
      dot: hasUnpaidOrders,
    },
  ];

  const activeIdx = navItems.findIndex((i) => i.active);

  return (
    <nav
      aria-label="Primary table navigation"
      className="fixed bottom-0 inset-x-0 z-50 pointer-events-none px-4 pb-[var(--ceova-customer-bottom,16px)]"
    >
      <div className="pointer-events-auto max-w-md mx-auto rounded-full bg-white/92 backdrop-blur-xl border border-slate-200/80 shadow-[0_10px_30px_rgba(15,23,42,0.14)] p-1.5">
        <div className="relative grid grid-cols-4 gap-1">
          {activeIdx >= 0 && (
            <span
              aria-hidden="true"
              style={{
                width: 'calc((100% - 12px) / 4)',
                transform: `translate3d(calc(${activeIdx} * (100% + 4px)), 0, 0)`,
              }}
              className="pointer-events-none absolute inset-y-0 left-0 transition-transform duration-320 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            >
              <span
                key={`pill-${activeIdx}`}
                className="block w-full h-full rounded-full bg-slate-900 shadow-md ceova-tab-pill-squash"
              />
            </span>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onMouseEnter={() => {
                  try {
                    router.prefetch(item.href);
                  } catch {}
                }}
                onTouchStart={() => {
                  try {
                    router.prefetch(item.href);
                  } catch {}
                }}
                className={`no-tap-scale relative z-10 flex flex-col items-center justify-center py-2 px-2 rounded-full text-[11px] font-semibold transition-all duration-200 ease-out active:scale-x-110 active:scale-y-90 ${
                  item.active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <div
                  key={item.active ? `active-${item.label}` : `idle-${item.label}`}
                  className={`relative flex flex-col items-center ${
                    item.active ? 'ceova-tab-icon-squash' : 'transition-transform duration-200'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon className="w-[18px] h-[18px] stroke-[2.2]" />
                    {item.badge !== undefined && (
                      <span
                        className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold leading-none flex items-center justify-center tabular-nums shadow-xs ring-2 ${
                          item.active ? 'ring-slate-900' : 'ring-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {item.dot && !item.badge && (
                      <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-xs" />
                    )}
                  </div>
                  <span className="mt-1 leading-none truncate">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
