'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import './ceova-offline.css';

const LAST_ONLINE_PATH_KEY = "ceova_customer_last_online_path";
const PING_PATH = "/manifest.json";
const OFFLINE_HTML = `<main class="offline-screen" role="main" aria-live="polite">
    <svg class="wave wave-top-left" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="tlWaveGrad" x1="0" y1="0" x2="240" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style="stop-color: var(--wave-3-start); stop-opacity: 0.48;" />
          <stop offset="100%" style="stop-color: var(--wave-3-end); stop-opacity: 0.28;" />
        </linearGradient>
      </defs>
      <path d="M0 0H350C280 98 180 98 112 184C62 246 42 304 0 348V0Z" style="fill: var(--wave-1);" fill-opacity="0.52" />
      <path d="M0 0H268C208 82 128 88 76 164C40 216 26 266 0 298V0Z" style="fill: var(--wave-2);" fill-opacity="0.34" />
      <path d="M0 0H194C146 60 88 70 48 128C22 168 12 208 0 236V0Z" fill="url(#tlWaveGrad)" />
    </svg>

    <section id="contentStage" class="content-stage">
      <div class="status-pill">
        <span class="status-dot" aria-hidden="true"></span>
        <span>Offline</span>
      </div>

      <button
        id="illustrationBtn"
        type="button"
        class="illustration-btn"
        aria-label="Offline illustration. Tap to interact."
        title="Tap to interact"
      >
        <div class="illustration-halo" aria-hidden="true"></div>
        <svg class="profile-svg svg-customer" viewBox="0 0 152 124" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g class="cloche-float">
            <path class="wifi-arc-2" d="M55 24C61.2 19 68.3 16.5 76 16.5C83.7 16.5 90.8 19 97 24" stroke="#0A0A0A" stroke-width="2.8" stroke-linecap="round" />
            <path class="wifi-arc-1" d="M64 33C67.5 30.3 71.6 29 76 29C80.4 29 84.5 30.3 88 33" stroke="#0A0A0A" stroke-width="2.8" stroke-linecap="round" />
            <path d="M62 15L90 38" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" />
            <path d="M62 15L90 38" stroke="#FF5500" stroke-width="2.8" stroke-linecap="round" />
            <g class="cloche-lid">
              <circle cx="76" cy="52" r="4.8" fill="#FFD000" stroke="#0A0A0A" stroke-width="2.4" />
              <path d="M35 88C35 66 53 57 76 57C99 57 117 66 117 88H35Z" fill="#FFE89E" fill-opacity="0.82" />
              <path d="M48 80C50.5 71 57.5 66 67 64.5" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" />
              <path d="M35 88C35 66 53 57 76 57C99 57 117 66 117 88H35Z" stroke="#0A0A0A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
            </g>
            <path d="M25 88H127" stroke="#0A0A0A" stroke-width="3" stroke-linecap="round" />
            <path d="M36 95.5H116" stroke="#FF9E00" stroke-width="2.5" stroke-linecap="round" />
          </g>
        </svg>
      </button>

      <h1 id="headlineText" class="headline">Great taste needs a signal.</h1>

      <button id="retryBtn" type="button" class="cta-btn">
        <svg class="cta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
        <span id="retryBtnText">Try Again</span>
      </button>

      <p id="feedbackLine" class="feedback-line" aria-live="polite"></p>
    </section>

    <footer class="brand-footer">
      <p id="profileEyebrow" class="profile-eyebrow">ceova <span>&middot;</span> dining</p>
      <p id="brandTagline" class="brand-tagline">CRAFTED FOR EVERY CRAVING</p>
    </footer>

    <svg class="wave wave-bottom-right" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="brWaveGrad" x1="400" y1="400" x2="160" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style="stop-color: var(--wave-3-start); stop-opacity: 0.46;" />
          <stop offset="100%" style="stop-color: var(--wave-3-end); stop-opacity: 0.26;" />
        </linearGradient>
      </defs>
      <path d="M400 400H50C120 302 220 302 288 216C338 154 358 96 400 52V400Z" style="fill: var(--wave-1);" fill-opacity="0.52" />
      <path d="M400 400H132C192 318 272 312 324 236C360 184 374 134 400 102V400Z" style="fill: var(--wave-2);" fill-opacity="0.34" />
      <path d="M400 400H206C254 340 312 330 352 272C378 232 388 192 400 164V400Z" fill="url(#brWaveGrad)" />
    </svg>
  </main>`;

export function triggerSplashShield() {
  if (typeof window === 'undefined') return;
  try {
    (window as any).__ceovaAppReady = false;
    sessionStorage.removeItem('ceova_splash_shown_order_v2');
    window.dispatchEvent(new Event('ceova:show-splash'));
    (window as any).CeovaNative?.showSplashUntilReady?.();
  } catch {}
}

export function CeovaOfflineScreen({
  onOnlineRecovered,
}: {
  onOnlineRecovered?: () => void;
}) {
  useEffect(() => {
    const retryBtn = document.getElementById('retryBtn') as HTMLButtonElement | null;
    const retryBtnText = document.getElementById('retryBtnText');
    const feedbackLine = document.getElementById('feedbackLine');
    const illustrationBtn = document.getElementById('illustrationBtn');

    let feedbackTimer: ReturnType<typeof setTimeout> | null = null;

    const showFeedback = (msg: string) => {
      if (!feedbackLine) return;
      if (feedbackTimer) clearTimeout(feedbackTimer);
      feedbackLine.textContent = msg;
      feedbackLine.classList.add('is-visible');
      feedbackTimer = setTimeout(() => {
        feedbackLine.classList.remove('is-visible');
      }, 3400);
    };

    const onIllustClick = () => {
      if (!illustrationBtn) return;
      illustrationBtn.classList.remove('is-tapped');
      void illustrationBtn.offsetWidth;
      illustrationBtn.classList.add('is-tapped');
      setTimeout(() => illustrationBtn.classList.remove('is-tapped'), 760);
    };
    illustrationBtn?.addEventListener('click', onIllustClick);

    const onRetryClick = async () => {
      if (!retryBtn || !retryBtnText) return;
      retryBtn.classList.add('is-checking');
      retryBtn.disabled = true;
      retryBtnText.textContent = 'Checking...';

      let reachable = typeof navigator !== 'undefined' && navigator.onLine;
      if (reachable) {
        try {
          const res = await fetch(PING_PATH, { cache: 'no-store', method: 'HEAD' });
          reachable = res.ok;
        } catch {
          reachable = false;
        }
      }

      setTimeout(() => {
        retryBtn.classList.remove('is-checking');
        retryBtn.disabled = false;
        retryBtnText.textContent = 'Try Again';
        if (reachable) {
          triggerSplashShield();
          onOnlineRecovered?.();
        } else {
          showFeedback('Still no connection');
        }
      }, 450);
    };
    retryBtn?.addEventListener('click', onRetryClick);

    return () => {
      if (feedbackTimer) clearTimeout(feedbackTimer);
      illustrationBtn?.removeEventListener('click', onIllustClick);
      retryBtn?.removeEventListener('click', onRetryClick);
    };
  }, [onOnlineRecovered]);

  return (
    <div className="ceova-offline-root" data-theme="customer">
      <div dangerouslySetInnerHTML={{ __html: OFFLINE_HTML }} />
    </div>
  );
}

export function OfflineView({ onRetry }: { onRetry?: () => void; retrying?: boolean }) {
  return <CeovaOfflineScreen onOnlineRecovered={onRetry} />;
}

export function OfflineGuard() {
  const pathname = usePathname();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    if (pathname && pathname !== '/offline') {
      try {
        sessionStorage.setItem(LAST_ONLINE_PATH_KEY, pathname);
      } catch {}
    }

    const syncStatus = () => {
      setIsOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
    };
    syncStatus();

    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      triggerSplashShield();
      setIsOffline(false);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [pathname]);

  const handleRecovered = useCallback(() => {
    triggerSplashShield();
    setIsOffline(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/offline') {
      window.location.reload();
    }
  }, []);

  if (!isOffline || pathname === '/offline') return null;
  return <CeovaOfflineScreen onOnlineRecovered={handleRecovered} />;
}
