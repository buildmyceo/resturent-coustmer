'use client';

import React, { useState } from 'react';
import { OfflineView } from '@/components/OfflineGuard';

export default function OfflinePage() {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await fetch('/manifest.json', { cache: 'no-store' });
      if (res.ok) {
        window.location.href = '/';
        return;
      }
    } catch {
      // still offline
    } finally {
      setRetrying(false);
    }
  };

  return <OfflineView onRetry={handleRetry} retrying={retrying} />;
}
