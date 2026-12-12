'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';

let lastGlobalTabIndex = 0;

function getGlobalTabIndex(pathname: string): number {
  if (pathname === '/cart' || pathname.endsWith('/checkout')) return 1;
  if (pathname === '/orders' || pathname.includes('/orders')) return 2;
  if (pathname === '/profile') return 3;
  return 0;
}

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const animClass = useMemo(() => {
    const currentIdx = getGlobalTabIndex(pathname || '');
    const directionClass =
      currentIdx < lastGlobalTabIndex ? 'animate-slide-left' : 'animate-slide-right';
    lastGlobalTabIndex = currentIdx;
    return directionClass;
  }, [pathname]);

  return (
    <div key={pathname} className={`${animClass} overflow-x-hidden`}>
      {children}
    </div>
  );
}
