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
      href: '/orders',
      isActive: pathname === '/orders' || pathname.includes('/orders'),
      icon: Clock,
      dissolve: false,
    },
  ];

  return (
    <nav
      aria-label="Storefront Navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch={true}
              className={`relative flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-all duration-200 ease-out active:scale-95 ${
                item.isActive
                  ? 'text-slate-900 bg-slate-100 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <div
                className={`relative flex flex-col items-center ${item.dissolve ? 'animate-dissolve' : ''}`}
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
