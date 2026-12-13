'use client';

import React, { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CeovaOfflineScreen, triggerSplashShield } from '@/components/OfflineGuard';

const LAST_ONLINE_PATH_KEY = "ceova_customer_last_online_path";
const DEFAULT_PATH = "/";

export default function OfflinePage() {
  const router = useRouter();

  const navigateOnline = useCallback(() => {
    triggerSplashShield();
    let target = DEFAULT_PATH;
    try {
      const saved = sessionStorage.getItem(LAST_ONLINE_PATH_KEY);
      if (saved && saved !== '/offline') target = saved;
    } catch {}
    router.replace(target);
  }, [router]);

  useEffect(() => {
    const onOnline = () => navigateOnline();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [navigateOnline]);

  return <CeovaOfflineScreen onOnlineRecovered={navigateOnline} />;
}
