'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';

const LAST_ONLINE_PATH_KEY = "ceova_customer_last_online_path";
const PING_PATH = "/manifest.json";
const OFFLINE_CSS = "/* Ceova Shared Offline Screen Styles (zero external deps, zero preview toolbar) */\n:root,\n[data-theme=\"admin\"] {\n  --bg-color: #ffffff;\n  --brand-black: #0a0a0a;\n  --brand-muted: #555555;\n  --card-bg: #fffaf6;\n  --card-border: rgba(255, 85, 0, 0.14);\n\n  --accent: #ff5500;\n  --accent-mid: #ff8c2b;\n  --accent-soft: rgba(255, 85, 0, 0.1);\n  --accent-glow: rgba(255, 140, 43, 0.24);\n\n  --wave-1: #ffe3c7;\n  --wave-2: #ff8c2b;\n  --wave-3-start: #ff5500;\n  --wave-3-end: #ff8c2b;\n}\n\n[data-theme=\"customer\"] {\n  --bg-color: #ffffff;\n  --brand-black: #0a0a0a;\n  --brand-muted: #555555;\n  --card-bg: #fffdf5;\n  --card-border: rgba(255, 158, 0, 0.18);\n\n  --accent: #ff6b00;\n  --accent-mid: #ff9e00;\n  --accent-soft: rgba(255, 158, 0, 0.13);\n  --accent-glow: rgba(255, 208, 0, 0.3);\n\n  --wave-1: #ffe89e;\n  --wave-2: #ff9e00;\n  --wave-3-start: #ff5500;\n  --wave-3-end: #ffd000;\n}\n\n[data-theme=\"kitchen\"] {\n  --bg-color: #ffffff;\n  --brand-black: #0a0a0a;\n  --brand-muted: #555555;\n  --card-bg: #f6faff;\n  --card-border: rgba(0, 112, 255, 0.14);\n\n  --accent: #0070ff;\n  --accent-mid: #52a8ff;\n  --accent-soft: rgba(0, 112, 255, 0.1);\n  --accent-glow: rgba(82, 168, 255, 0.24);\n\n  --wave-1: #dceeff;\n  --wave-2: #52a8ff;\n  --wave-3-start: #003fe0;\n  --wave-3-end: #0070ff;\n}\n\n[data-theme=\"staff\"] {\n  --bg-color: #ffffff;\n  --brand-black: #0a0a0a;\n  --brand-muted: #555555;\n  --card-bg: #f6fdf8;\n  --card-border: rgba(24, 184, 82, 0.15);\n\n  --accent: #18b852;\n  --accent-mid: #25c95f;\n  --accent-soft: rgba(24, 184, 82, 0.11);\n  --accent-glow: rgba(122, 230, 157, 0.28);\n\n  --wave-1: #d8f8e2;\n  --wave-2: #7ae69d;\n  --wave-3-start: #18b852;\n  --wave-3-end: #25c95f;\n}\n\n.ceova-offline-root *,\n.ceova-offline-root *::before,\n.ceova-offline-root *::after {\n  box-sizing: border-box;\n}\n\n.ceova-offline-root {\n  position: fixed;\n  inset: 0;\n  z-index: 9998;\n  width: 100vw;\n  height: 100dvh;\n  background-color: var(--bg-color, #ffffff);\n  color: var(--brand-black, #0a0a0a);\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  overflow: hidden;\n  -webkit-font-smoothing: antialiased;\n  -moz-osx-font-smoothing: grayscale;\n  user-select: none;\n  -webkit-user-select: none;\n}\n\n.ceova-offline-root .offline-screen {\n  position: relative;\n  width: 100%;\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  background-color: var(--bg-color, #ffffff);\n  padding:\n    max(24px, env(safe-area-inset-top))\n    max(24px, env(safe-area-inset-right))\n    max(64px, calc(env(safe-area-inset-bottom) + 52px))\n    max(24px, env(safe-area-inset-left));\n  overflow: hidden;\n}\n\n.ceova-offline-root .wave {\n  position: absolute;\n  pointer-events: none;\n  user-select: none;\n  width: clamp(165px, 50vw, 330px);\n  height: auto;\n  z-index: 1;\n  will-change: transform, opacity;\n}\n\n.ceova-offline-root .wave-top-left {\n  top: 0;\n  left: 0;\n  animation:\n    ceovaWaveInTL 1s cubic-bezier(0.22, 1, 0.36, 1) forwards,\n    ceovaWaveFloatTL 8.5s ease-in-out 1s infinite alternate;\n}\n\n.ceova-offline-root .wave-bottom-right {\n  bottom: 0;\n  right: 0;\n  animation:\n    ceovaWaveInBR 1s cubic-bezier(0.22, 1, 0.36, 1) 0.08s forwards,\n    ceovaWaveFloatBR 8.5s ease-in-out 1.08s infinite alternate;\n}\n\n@keyframes ceovaWaveInTL {\n  from { opacity: 0; transform: translate(-18px, -18px); }\n  to   { opacity: 1; transform: translate(0, 0); }\n}\n\n@keyframes ceovaWaveInBR {\n  from { opacity: 0; transform: translate(18px, 18px); }\n  to   { opacity: 1; transform: translate(0, 0); }\n}\n\n@keyframes ceovaWaveFloatTL {\n  from { transform: translate(0, 0) scale(1); }\n  to   { transform: translate(-4px, -3px) scale(1.018); }\n}\n\n@keyframes ceovaWaveFloatBR {\n  from { transform: translate(0, 0) scale(1); }\n  to   { transform: translate(4px, 3px) scale(1.018); }\n}\n\n.ceova-offline-root .content-stage {\n  position: relative;\n  z-index: 2;\n  width: 100%;\n  max-width: 390px;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  text-align: center;\n}\n\n.ceova-offline-root .illustration-btn {\n  position: relative;\n  width: 176px;\n  height: 146px;\n  margin-bottom: 24px;\n  border: 1px solid var(--card-border);\n  border-radius: 28px;\n  background: var(--card-bg);\n  cursor: pointer;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  outline: none;\n  box-shadow: 0 12px 30px -18px var(--accent-glow);\n  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);\n}\n\n.ceova-offline-root .illustration-btn:active {\n  transform: scale(0.97);\n}\n\n.ceova-offline-root .illustration-halo {\n  position: absolute;\n  width: 120px;\n  height: 120px;\n  border-radius: 9999px;\n  background: radial-gradient(circle, var(--accent-glow) 0%, rgba(255, 255, 255, 0) 72%);\n  animation: ceovaHaloBreathe 3.8s ease-in-out infinite;\n  pointer-events: none;\n}\n\n@keyframes ceovaHaloBreathe {\n  0%, 100% { transform: scale(0.92); opacity: 0.7; }\n  50%      { transform: scale(1.08); opacity: 1; }\n}\n\n.ceova-offline-root .profile-svg {\n  display: none;\n  position: relative;\n  width: 152px;\n  height: 124px;\n  overflow: visible;\n}\n\n.ceova-offline-root[data-theme=\"admin\"] .svg-admin,\n.ceova-offline-root[data-theme=\"customer\"] .svg-customer,\n.ceova-offline-root[data-theme=\"kitchen\"] .svg-kitchen,\n.ceova-offline-root[data-theme=\"staff\"] .svg-staff {\n  display: block;\n}\n\n.ceova-offline-root .cloche-float {\n  animation: ceovaGentleFloat 3.4s ease-in-out infinite;\n}\n\n@keyframes ceovaGentleFloat {\n  0%, 100% { transform: translateY(0); }\n  50%      { transform: translateY(-4px); }\n}\n\n.ceova-offline-root .cloche-lid {\n  transform-origin: 76px 86px;\n  transition: transform 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);\n}\n\n.ceova-offline-root .illustration-btn.is-tapped .cloche-lid {\n  transform: translateY(-9px) rotate(-4deg);\n}\n\n.ceova-offline-root .status-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 6px 14px;\n  border-radius: 9999px;\n  background-color: var(--accent-soft);\n  color: var(--accent);\n  font-size: 0.72rem;\n  font-weight: 700;\n  letter-spacing: 0.1em;\n  text-transform: uppercase;\n  margin-bottom: 22px;\n}\n\n.ceova-offline-root .status-dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 9999px;\n  background-color: var(--accent);\n  position: relative;\n  flex-shrink: 0;\n}\n\n.ceova-offline-root .status-dot::after {\n  content: '';\n  position: absolute;\n  inset: -3px;\n  border-radius: 9999px;\n  background-color: var(--accent);\n  opacity: 0.45;\n  animation: ceovaDotPulse 1.9s cubic-bezier(0.22, 1, 0.36, 1) infinite;\n}\n\n@keyframes ceovaDotPulse {\n  0%   { transform: scale(0.8); opacity: 0.55; }\n  100% { transform: scale(2.2); opacity: 0; }\n}\n\n.ceova-offline-root .headline {\n  font-size: clamp(1.6rem, 6.2vw, 2.05rem);\n  font-weight: 800;\n  letter-spacing: -0.035em;\n  line-height: 1.15;\n  color: var(--brand-black);\n  margin-bottom: 28px;\n}\n\n.ceova-offline-root .cta-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  min-width: 172px;\n  height: 48px;\n  padding: 0 28px;\n  border: none;\n  border-radius: 9999px;\n  background-color: var(--brand-black);\n  color: #ffffff;\n  font-family: inherit;\n  font-size: 0.94rem;\n  font-weight: 600;\n  letter-spacing: 0.01em;\n  cursor: pointer;\n  box-shadow: 0 10px 24px -10px rgba(10, 10, 10, 0.36);\n  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;\n}\n\n.ceova-offline-root .cta-btn:active {\n  transform: scale(0.96);\n}\n\n.ceova-offline-root .cta-btn:disabled {\n  opacity: 0.85;\n  cursor: wait;\n}\n\n.ceova-offline-root .cta-icon {\n  width: 17px;\n  height: 17px;\n  flex-shrink: 0;\n}\n\n.ceova-offline-root .cta-btn.is-checking .cta-icon {\n  animation: ceovaSpinRefresh 0.75s linear infinite;\n}\n\n@keyframes ceovaSpinRefresh {\n  from { transform: rotate(0deg); }\n  to   { transform: rotate(360deg); }\n}\n\n.ceova-offline-root .feedback-line {\n  min-height: 20px;\n  margin-top: 14px;\n  font-size: 0.8rem;\n  font-weight: 500;\n  color: var(--brand-muted);\n  opacity: 0;\n  transform: translateY(4px);\n  transition: opacity 0.28s ease, transform 0.28s ease;\n}\n\n.ceova-offline-root .feedback-line.is-visible {\n  opacity: 1;\n  transform: translateY(0);\n}\n\n.ceova-offline-root .brand-footer {\n  position: absolute;\n  bottom: max(22px, calc(env(safe-area-inset-bottom) + 14px));\n  left: 50%;\n  transform: translateX(-50%);\n  width: calc(100% - 48px);\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 4px;\n  text-align: center;\n  z-index: 2;\n  user-select: none;\n}\n\n.ceova-offline-root .profile-eyebrow {\n  font-size: 0.78rem;\n  font-weight: 700;\n  letter-spacing: 0.14em;\n  text-transform: lowercase;\n  color: rgba(10, 10, 10, 0.48);\n}\n\n.ceova-offline-root .profile-eyebrow span {\n  color: var(--accent);\n}\n\n.ceova-offline-root .brand-tagline {\n  font-size: clamp(0.6rem, 2.1vw, 0.7rem);\n  font-weight: 600;\n  letter-spacing: 0.22em;\n  padding-left: 0.22em;\n  color: rgba(10, 10, 10, 0.34);\n  text-transform: uppercase;\n}\n";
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
            <g class="customer-sparkle">
              <path d="M27 52L29 46L31 52L37 54L31 56L29 62L27 56L21 54L27 52Z" fill="#FF9E00" />
              <circle cx="124" cy="54" r="3.2" fill="#FFD000" />
            </g>
            <path class="wifi-arc-2" d="M55 24C61.2 19 68.3 16.5 76 16.5C83.7 16.5 90.8 19 97 24" stroke="#0A0A0A" stroke-width="2.8" stroke-linecap="round" />
            <path class="wifi-arc-1" d="M64 33C67.5 30.3 71.6 29 76 29C80.4 29 84.5 30.3 88 33" stroke="#0A0A0A" stroke-width="2.8" stroke-linecap="round" />
            <path d="M62 15L90 38" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" />
            <path d="M62 15L90 38" stroke="#FF5500" stroke-width="2.8" stroke-linecap="round" />
            <path class="aroma-curl" d="M44 52C44 48.5 47 47.5 47 44" stroke="#FF9E00" stroke-width="2.2" stroke-linecap="round" />
            <path class="aroma-curl aroma-curl-2" d="M108 52C108 48.5 111 47.5 111 44" stroke="#FFD000" stroke-width="2.2" stroke-linecap="round" />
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
      <style dangerouslySetInnerHTML={{ __html: OFFLINE_CSS }} />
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
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => { reg.update().catch(() => {}); }).catch(() => {});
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
    document.addEventListener('visibilitychange', syncStatus);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', syncStatus);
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
