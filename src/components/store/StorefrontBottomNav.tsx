'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UtensilsCrossed, ShoppingBag, Clock } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';

interface StorefrontBottomNavProps {
  restaurantSlug: string;
}

export function StorefrontBottomNav({ restaurantSlug }: StorefrontBottomNavProps) {
  const pathname = usePathname();
  const { cartTotals } = useCustomer();

  const items = [
    {
      key: 'menu-tab',
      label: 'Menu',
      href: `/store/${restaurantSlug}`,
      isActive:
        pathname === '/' ||
        pathname === `/store/${restaurantSlug}` ||
        pathname === `/${restaurantSlug}`,
      icon: UtensilsCrossed,
      dissolve: true,
    },
    {
      key: 'cart-tab',
      label: 'Cart',
      href: `/store/${restaurantSlug}/checkout`,
      isActive: pathname.endsWith('/checkout'),
      icon: ShoppingBag,
      badge: cartTotals.itemCount > 0 ? cartTotals.itemCount : undefined,
      dissolve: false,
    },
    {
      key: 'orders-tab',
      label: 'Orders',
      href: `/store/${restaurantSlug}/orders`,
      isActive: pathname.includes('/orders'),
      icon: Clock,
      dissolve: false,
    },
  ];

  const activeIdx = items.findIndex((i) => i.isActive);

  return (
    <nav
      aria-label="Storefront Navigation"
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto max-w-sm mx-auto rounded-full bg-white/75 backdrop-blur-xl border border-white/80 shadow-[0_10px_30px_rgba(15,23,42,0.12)] p-1.5">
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
                className={`relative z-10 flex flex-col items-center justify-center py-2 px-3 rounded-full text-[11px] font-semibold transition-all duration-200 ease-out active:scale-x-110 active:scale-y-90 ${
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
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {item.badge !== undefined && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
