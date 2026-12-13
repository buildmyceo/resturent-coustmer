'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';

let lastTableTabIndex = 0;

function getTableTabIndex(pathname: string): number {
  if (pathname.endsWith('/cart')) return 1;
  if (pathname.endsWith('/orders')) return 2;
  if (pathname.endsWith('/bill')) return 3;
  return 0;
}

export default function TableTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const animClass = useMemo(() => {
    const currentIdx = getTableTabIndex(pathname || '');
    const directionClass =
      currentIdx < lastTableTabIndex ? 'animate-slide-left' : 'animate-slide-right';
    lastTableTabIndex = currentIdx;
    return directionClass;
  }, [pathname]);

  return (
    <div key={pathname} className={`${animClass} overflow-x-hidden`}>
      {children}
    </div>
  );
}
