'use client';

import { useEffect } from 'react';

export function CapacitorAppLinkHandler() {
  useEffect(() => {
    const cap = (window as any).Capacitor;
    const capApp = cap?.Plugins?.App;
    if (!capApp || typeof capApp.addListener !== 'function') return;

    let removeListener: (() => void) | undefined;

    const handleUrl = (rawUrl?: string) => {
      if (!rawUrl) return;
      try {
        cap?.Plugins?.Browser?.close?.().catch(() => {});

        if (rawUrl.startsWith('ceova-order://')) {
          const parsed = new URL(rawUrl.replace('ceova-order://', 'https://app.local/'));
          const targetPath = parsed.pathname.replace(/^\/+/, '/');
          window.location.href = `${targetPath}${parsed.search}${parsed.hash}`;
          return;
        }

        const parsed = new URL(rawUrl);
        if (parsed.hostname === 'qr.order.restaurant.ceovaai.com') {
          window.location.href = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        }
      } catch {
        // Ignore malformed deep link URLs
      }
    };

    const listenerPromise = capApp.addListener('appUrlOpen', (event: { url?: string }) => {
      handleUrl(event?.url);
    });

    if (typeof listenerPromise?.then === 'function') {
      listenerPromise.then((handle: { remove?: () => void }) => {
        removeListener = () => handle?.remove?.();
      });
    }

    return () => {
      removeListener?.();
    };
  }, []);

  return null;
}
