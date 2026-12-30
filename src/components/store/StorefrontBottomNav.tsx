'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { UtensilsCrossed, ShoppingBag, Clock } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';

interface StorefrontBottomNavProps {
  restaurantSlug: string;
}

export function StorefrontBottomNav({ restaurantSlug }: StorefrontBottomNavProps) {
  const rawPathname = usePathname() || '';
  const router = useRouter();
  const prefetchedSlugRef = useRef<string | null>(null);
  const pathname = decodeURIComponent(rawPathname).toLowerCase();
  const slugLower = decodeURIComponent(restaurantSlug || '').toLowerCase();
  const { cartTotals } = useCustomer();

  useEffect(() => {
    if (!restaurantSlug || prefetchedSlugRef.current === restaurantSlug) return;
    prefetchedSlugRef.current = restaurantSlug;
    const hrefs = [
      `/store/${restaurantSlug}`,
      `/store/${restaurantSlug}/checkout`,
      `/store/${restaurantSlug}/orders`,
      `/store/${restaurantSlug}/bills`,
      `/store/${restaurantSlug}/book`,
      `/store/${restaurantSlug}/profile`,
    ];
    const prefetchAll = () => {
      hrefs.forEach((href, idx) => {
        if (href.toLowerCase() === pathname) return;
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
  }, [restaurantSlug]);

  const items = [
    {
      key: 'menu-tab',
      label: 'Menu',
      href: `/store/${restaurantSlug}`,
      isActive:
        pathname === '/' ||
        pathname === `/store/${slugLower}` ||
        pathname === `/${slugLower}`,
      icon: UtensilsCrossed,
    },
    {
      key: 'cart-tab',
      label: 'Cart',
      href: `/store/${restaurantSlug}/checkout`,
      isActive: pathname.endsWith('/checkout'),
      icon: ShoppingBag,
      badge: cartTotals.itemCount > 0 ? cartTotals.itemCount : undefined,
    },
    {
      key: 'orders-tab',
      label: 'Orders',
      href: `/store/${restaurantSlug}/orders`,
      isActive: pathname.includes('/orders'),
      icon: Clock,
    },
  ];

  const activeIdx = items.findIndex((i) => i.isActive);

  return (
    <nav
      aria-label="Storefront Navigation"
      className="fixed bottom-0 inset-x-0 z-50 pointer-events-none px-4 pb-[var(--ceova-customer-bottom,16px)]"
    >
      <div className="pointer-events-auto max-w-sm mx-auto rounded-full bg-white/92 backdrop-blur-xl border border-slate-200/80 shadow-[0_10px_30px_rgba(15,23,42,0.14)] p-1.5">
        <div className="relative grid grid-cols-3 gap-1">
          {activeIdx >= 0 && (
            <span
              aria-hidden="true"
              style={{
                width: 'calc((100% - 8px) / 3)',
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
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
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
                className={`no-tap-scale relative z-10 flex flex-col items-center justify-center py-2 px-3 rounded-full text-[11px] font-semibold transition-all duration-200 ease-out active:scale-x-110 active:scale-y-90 ${
                  item.isActive
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <div
                  key={item.isActive ? `active-${item.key}` : `idle-${item.key}`}
                  className={`relative flex flex-col items-center ${
                    item.isActive ? 'ceova-tab-icon-squash' : 'transition-transform duration-200'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon className="w-[18px] h-[18px] stroke-[2.2]" />
                    {item.badge !== undefined && (
                      <span
                        className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold leading-none flex items-center justify-center shadow-xs ring-2 ${
                          item.isActive ? 'ring-slate-900' : 'ring-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="mt-1 leading-none">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
