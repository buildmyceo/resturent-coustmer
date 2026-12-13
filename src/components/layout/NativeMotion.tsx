'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useCustomer } from '@/context/CustomerContext';

export function NativeMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { restaurant } = useCustomer();

  useEffect(() => {
    const baseRoutes = ['/', '/orders', '/cart', '/profile', '/login'];
    const storeSlug = restaurant?.slug;
    const storeRoutes = storeSlug
      ? [
          `/store/${storeSlug}`,
          `/store/${storeSlug}/orders`,
          `/store/${storeSlug}/checkout`,
          `/store/${storeSlug}/bills`,
          `/store/${storeSlug}/book`,
        ]
      : [];

    const timer = setTimeout(() => {
      [...baseRoutes, ...storeRoutes].forEach((route) => {
        try {
          router.prefetch(route);
        } catch {}
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [restaurant?.slug, router]);

  return (
    <div key={pathname} className="ceova-screen-transition min-h-screen">
      {children}
    </div>
  );
}
