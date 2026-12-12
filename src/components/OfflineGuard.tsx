'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

export function OfflineView({ onRetry, retrying }: { onRetry?: () => void; retrying?: boolean }) {
  return (
    <div className="fixed inset-0 z-[9999] bg-slate-50 flex items-center justify-center p-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-sm w-full bg-white border border-slate-200 rounded-3xl p-7 text-center shadow-xl space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <WifiOff className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
            No Internet Connection
          </span>
          <h1 className="text-xl font-extrabold text-slate-900">You are offline</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Please check your Wi-Fi or mobile data connection. Once you are back online, Ceova Order will resume automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-md disabled:opacity-60 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'Checking connection...' : 'Try Again'}</span>
        </button>

        <p className="text-[11px] text-slate-400">Ceova Order · Restaurant Dining Platform</p>
      </div>
    </div>
  );
}

export function OfflineGuard() {
  const [isOffline, setIsOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const syncStatus = () => {
      setIsOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
    };
    syncStatus();

    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await fetch('/manifest.json', { cache: 'no-store' });
      if (res.ok) {
        setIsOffline(false);
        window.location.reload();
        return;
      }
    } catch {
      // still offline
    } finally {
      setRetrying(false);
    }
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      setIsOffline(false);
    }
  };

  if (!isOffline) return null;
  return <OfflineView onRetry={handleRetry} retrying={retrying} />;
}
