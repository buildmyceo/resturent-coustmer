'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Clock, ShoppingBag, Store } from 'lucide-react';
import { useCustomer } from '@/context/CustomerContext';

export function HomeBottomNav() {
  const pathname = usePathname();
  const { restaurant, cartTotals } = useCustomer();

  const cartHref = restaurant?.slug ? `/store/${restaurant.slug}/checkout` : '/cart';
  const ordersHref = '/orders';

  const items = [
    {
      label: 'Restaurants',
      href: '/',
      isActive: pathname === '/',
      icon: Store,
    },
    {
      label: 'Cart',
      href: cartHref,
      isActive: pathname === '/cart' || pathname.endsWith('/checkout'),
      icon: ShoppingBag,
      badge: cartTotals.itemCount > 0 ? cartTotals.itemCount : undefined,
    },
    {
      label: 'Orders',
      href: ordersHref,
      isActive: pathname === '/orders',
      icon: Clock,
    },
  ];

  return (
    <nav
      aria-label="Main Navigation"
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto max-w-sm mx-auto grid grid-cols-3 gap-1 rounded-full bg-white/75 backdrop-blur-xl border border-white/80 shadow-[0_10px_30px_rgba(15,23,42,0.12)] p-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              prefetch={true}
              className={`relative flex flex-col items-center justify-center py-2 px-3 rounded-full text-[11px] font-semibold transition-all duration-200 ease-out active:scale-95 ${
                item.isActive
                  ? 'text-white bg-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <div
                className={`relative flex flex-col items-center ${
                  item.label === 'Restaurants' ? 'animate-dissolve' : ''
                }`}
              >
                <div
                  className={`relative transition-transform duration-200 ease-out ${
                    item.isActive ? 'scale-110' : 'scale-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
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
    </nav>
  );
}
