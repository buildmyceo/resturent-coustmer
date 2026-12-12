'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';

let lastTabIndex = 0;

function getTabIndex(pathname: string): number {
  if (pathname.endsWith('/checkout')) return 1;
  if (pathname.includes('/orders')) return 2;
  if (pathname.includes('/profile') || pathname.includes('/bills')) return 3;
  if (pathname.includes('/book')) return 4;
  return 0;
}

export default function StoreTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const animClass = useMemo(() => {
    const currentIdx = getTabIndex(pathname || '');
    const directionClass =
      currentIdx < lastTabIndex ? 'animate-slide-left' : 'animate-slide-right';
    lastTabIndex = currentIdx;
    return directionClass;
  }, [pathname]);

  return (
    <div key={pathname} className={`${animClass} overflow-x-hidden`}>
      {children}
    </div>
  );
}
