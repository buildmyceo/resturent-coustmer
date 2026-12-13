'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

function getInternalHref(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
  if (!anchor) return null;
  if (anchor.hasAttribute('download') || anchor.getAttribute('target') === '_blank') {
    return null;
  }
  const raw = anchor.getAttribute('href') || '';
  if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) {
    return null;
  }
  try {
    const url = new URL(anchor.href, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

export function CeovaInstantNav({ accentColor = '#0f172a' }: { accentColor?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefetchedRef = useRef<Set<string>>(new Set());
  const timeoutRef = useRef<number | null>(null);
  const doneTimeoutRef = useRef<number | null>(null);
  const [navState, setNavState] = useState<'idle' | 'loading' | 'finishing'>('idle');

  useEffect(() => {
    setNavState((prev) => {
      if (prev === 'idle') return 'idle';
      if (doneTimeoutRef.current) window.clearTimeout(doneTimeoutRef.current);
      doneTimeoutRef.current = window.setTimeout(() => {
        setNavState('idle');
      }, 220);
      return 'finishing';
    });
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [pathname]);

  useEffect(() => {
    const tryPrefetch = (href: string | null) => {
      if (!href || prefetchedRef.current.has(href)) return;
      if (prefetchedRef.current.size > 80) prefetchedRef.current.clear();
      prefetchedRef.current.add(href);
      try {
        router.prefetch(href);
      } catch {
        // Ignore prefetch error
      }
    };

    const handleWarmup = (event: Event) => {
      tryPrefetch(getInternalHref(event.target));
    };

    const handleClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      const href = getInternalHref(event.target);
      if (!href) return;
      const current = `${window.location.pathname}${window.location.search}`;
      const targetPath = href.split('#')[0];
      if (targetPath === current || (targetPath === window.location.pathname && !href.includes('?'))) {
        return;
      }
      tryPrefetch(href);
      if (doneTimeoutRef.current) window.clearTimeout(doneTimeoutRef.current);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      setNavState('loading');
      timeoutRef.current = window.setTimeout(() => {
        setNavState('idle');
      }, 4500);
    };

    document.addEventListener('pointerdown', handleWarmup, { passive: true, capture: true });
    document.addEventListener('mouseenter', handleWarmup, { passive: true, capture: true });
    document.addEventListener('focusin', handleWarmup, { passive: true, capture: true });
    document.addEventListener('click', handleClick, { passive: true, capture: true });

    return () => {
      document.removeEventListener('pointerdown', handleWarmup, { capture: true });
      document.removeEventListener('mouseenter', handleWarmup, { capture: true });
      document.removeEventListener('focusin', handleWarmup, { capture: true });
      document.removeEventListener('click', handleClick, { capture: true });
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if (doneTimeoutRef.current) window.clearTimeout(doneTimeoutRef.current);
    };
  }, [router]);

  if (navState === 'idle') return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[9999] pointer-events-none h-[3px] overflow-hidden"
    >
      <div
        className={`h-full rounded-r-full transition-all ease-out ${
          navState === 'finishing'
            ? 'w-full duration-200 opacity-0'
            : 'ceova-nav-progress opacity-100'
        }`}
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
}
