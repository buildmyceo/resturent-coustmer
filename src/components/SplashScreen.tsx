'use client';

import React, { useEffect, useState } from 'react';

const CACHE_KEY = 'ceova_splash_cache_order_v2';
const SHOWN_KEY = 'ceova_splash_shown_order_v2';

const DEFAULT_CFG = {
  pillars: ['Scan', '·', 'Order', '·', 'Savor'],
  taglineWords: ['Crafted', 'For', 'Every', 'Craving'],
  tlOuter: '#FFE89E',
  tlMid: '#FFD000',
  tlGradStart: '#FFD000',
  tlGradEnd: '#FF9E00',
  brMid: '#FFB300',
  brGradStart: '#FF5500',
  brGradEnd: '#FF9E00',
};

export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [cfg, setCfg] = useState(DEFAULT_CFG);

  useEffect(() => {
    try {
      const isNative = Boolean(
        (window as any).CeovaNative ||
        (window as any).Capacitor?.isNativePlatform?.() ||
        /;\s*wv\)/.test(navigator.userAgent || '')
      );
      if (isNative) {
        document.documentElement.dataset.ceovaNative = 'true';
      }
      if ((window as any).CeovaNative?.hasNativeSplash?.()) {
        return;
      }
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.pillars && parsed?.taglineWords) {
          setCfg({ ...DEFAULT_CFG, ...parsed });
        }
      } else {
        localStorage.setItem(CACHE_KEY, JSON.stringify(DEFAULT_CFG));
      }
    } catch {}

    let active = true;
    let minTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let minElapsed = false;
    let appReady = Boolean((window as any).__ceovaAppReady);
    let closed = false;

    const clearAllTimers = () => {
      if (minTimer) { clearTimeout(minTimer); minTimer = null; }
      if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    };

    const tryDismiss = () => {
      if (!active || closed || !minElapsed || !appReady) return;
      closed = true;
      setFading(true);
      hideTimer = setTimeout(() => {
        if (active) setVisible(false);
      }, 320);
    };

    const startSplash = (minMs: number) => {
      clearAllTimers();
      closed = false;
      minElapsed = false;
      appReady = Boolean((window as any).__ceovaAppReady);
      setFading(false);
      setVisible(true);
      minTimer = setTimeout(() => {
        minElapsed = true;
        tryDismiss();
      }, minMs);
      fallbackTimer = setTimeout(() => {
        if (!active || closed) return;
        closed = true;
        setFading(true);
        hideTimer = setTimeout(() => {
          if (active) setVisible(false);
        }, 320);
      }, 15000);
    };

    const onReady = () => {
      appReady = true;
      tryDismiss();
    };

    const onShowSplash = () => {
      startSplash(650);
    };

    window.addEventListener('ceova:app-ready', onReady);
    window.addEventListener('ceova:show-splash', onShowSplash);

    let alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(SHOWN_KEY) === '1';
      if (!alreadyShown) {
        sessionStorage.setItem(SHOWN_KEY, '1');
      }
    } catch {}

    if (!alreadyShown) {
      startSplash(1500);
    }

    return () => {
      active = false;
      window.removeEventListener('ceova:app-ready', onReady);
      window.removeEventListener('ceova:show-splash', onShowSplash);
      clearAllTimers();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`ceova-splash-root fixed inset-0 z-[10000] transition-opacity duration-350 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="banner"
      aria-label="Ceova Customer Portal"
    >
      <style>{`
        .ceova-splash-root {
          background-color: #ffffff;
          font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          width: 100vw;
          height: 100dvh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding: env(safe-area-inset-top) max(24px, env(safe-area-inset-right)) env(safe-area-inset-bottom) max(24px, env(safe-area-inset-left));
        }
        .ceova-splash-root .cs-wave { position: absolute; pointer-events: none; user-select: none; width: clamp(220px, 66vw, 440px); height: auto; z-index: 1; }
        .ceova-splash-root .cs-wave-tl { top: 0; left: 0; }
        .ceova-splash-root .cs-wave-br { bottom: 0; right: 0; }
        .ceova-splash-root .cs-wave-tl .wl-1 { opacity: 0; transform: translate(-34px, -34px); animation: csWaveInTop 2.2s cubic-bezier(0.22, 1, 0.36, 1) 0.05s forwards; }
        .ceova-splash-root .cs-wave-tl .wl-2 { opacity: 0; transform: translate(-38px, -38px); animation: csWaveInTop 2.0s cubic-bezier(0.22, 1, 0.36, 1) 0.22s forwards; }
        .ceova-splash-root .cs-wave-tl .wl-3 { opacity: 0; transform: translate(-42px, -42px); animation: csWaveInTop 1.85s cubic-bezier(0.22, 1, 0.36, 1) 0.38s forwards; }
        .ceova-splash-root .cs-wave-br .wl-1 { opacity: 0; transform: translate(34px, 34px); animation: csWaveInBottom 2.2s cubic-bezier(0.22, 1, 0.36, 1) 0.08s forwards; }
        .ceova-splash-root .cs-wave-br .wl-2 { opacity: 0; transform: translate(38px, 38px); animation: csWaveInBottom 2.0s cubic-bezier(0.22, 1, 0.36, 1) 0.25s forwards; }
        .ceova-splash-root .cs-wave-br .wl-3 { opacity: 0; transform: translate(42px, 42px); animation: csWaveInBottom 1.85s cubic-bezier(0.22, 1, 0.36, 1) 0.42s forwards; }
        .ceova-splash-root .cs-brand { display: inline-flex; align-items: baseline; justify-content: center; overflow: hidden; padding: 0.08em 0.06em 0.14em; font-size: clamp(3.8rem, 15vw, 5.4rem); font-weight: 800; color: #0a0a0a; letter-spacing: -0.045em; line-height: 0.94; text-transform: lowercase; margin: 0; }
        .ceova-splash-root .cs-letter { display: inline-block; opacity: 0; transform: translateY(115%); animation: csLetterRise 1.0s cubic-bezier(0.22, 1, 0.36, 1) calc(0.32s + var(--i) * 100ms) forwards; }
        .ceova-splash-root .cs-pillars { margin-top: 12px; display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.55em; font-size: clamp(0.76rem, 2.9vw, 0.96rem); font-weight: 600; color: #0a0a0a; letter-spacing: 0.24em; text-transform: uppercase; padding-left: 0.24em; }
        .ceova-splash-root .cs-pitem { display: inline-block; opacity: 0; transform: translateY(16px); animation: csPillarReveal 1.0s cubic-bezier(0.22, 1, 0.36, 1) calc(0.92s + var(--p) * 100ms) forwards; }
        .ceova-splash-root .cs-pdot { color: #ff8c00; font-weight: 800; letter-spacing: 0; }
        .ceova-splash-root .cs-tagline { position: absolute; bottom: max(34px, calc(env(safe-area-inset-bottom) + 22px)); left: 50%; transform: translateX(-50%); width: calc(100% - 48px); z-index: 2; display: flex; flex-wrap: wrap; justify-content: center; column-gap: 0.55em; row-gap: 0.3em; font-size: clamp(0.62rem, 2.2vw, 0.74rem); font-weight: 500; color: #525252; letter-spacing: 0.2em; text-transform: uppercase; text-align: center; padding-left: 0.2em; margin: 0; }
        .ceova-splash-root .cs-tw { display: inline-block; opacity: 0; transform: translateY(10px); animation: csWordFadeUp 0.9s cubic-bezier(0.22, 1, 0.36, 1) calc(1.45s + var(--t) * 95ms) forwards; }
        @keyframes csWaveInTop { to { opacity: 1; transform: translate(0, 0); } }
        @keyframes csWaveInBottom { to { opacity: 1; transform: translate(0, 0); } }
        @keyframes csLetterRise { 0% { opacity: 0; transform: translateY(115%); } 35% { opacity: 1; } 100% { opacity: 1; transform: translateY(0); } }
        @keyframes csPillarReveal { from { opacity: 0; transform: translateY(16px); letter-spacing: 0.14em; } to { opacity: 1; transform: translateY(0); letter-spacing: 0.24em; } }
        @keyframes csWordFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      <svg className="cs-wave cs-wave-tl" viewBox="0 0 400 400" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="custTlGrad" x1="0" y1="0" x2="250" y2="250" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={cfg.tlGradStart} />
            <stop offset="100%" stopColor={cfg.tlGradEnd} />
          </linearGradient>
        </defs>
        <path className="wl-1" d="M0 0H368C296 106 190 106 118 196C66 260 44 322 0 368V0Z" fill={cfg.tlOuter} fillOpacity="0.78" />
        <path className="wl-2" d="M0 0H296C232 90 144 96 86 178C46 235 30 288 0 322V0Z" fill={cfg.tlMid} fillOpacity="0.72" />
        <path className="wl-3" d="M0 0H222C168 68 102 78 56 144C26 188 15 232 0 264V0Z" fill="url(#custTlGrad)" />
      </svg>

      <div className="relative z-10 flex flex-col items-center text-center select-none px-4">
        <h1 className="cs-brand" aria-label="ceova">
          {['c', 'e', 'o', 'v', 'a'].map((ch, idx) => (
            <span key={ch + idx} className="cs-letter" style={{ ['--i' as any]: idx }} aria-hidden="true">
              {ch}
            </span>
          ))}
        </h1>
        <p className="cs-pillars" aria-label="Scan, Order, Savor">
          {cfg.pillars.map((item, idx) => (
            <span
              key={item + idx}
              className={`cs-pitem ${item === '·' ? 'cs-pdot' : ''}`}
              style={{ ['--p' as any]: idx }}
              aria-hidden="true"
            >
              {item}
            </span>
          ))}
        </p>
      </div>

      <p className="cs-tagline select-none" aria-label="Crafted for every craving">
        {cfg.taglineWords.map((w, idx) => (
          <span key={w + idx} className="cs-tw" style={{ ['--t' as any]: idx }} aria-hidden="true">
            {w}
          </span>
        ))}
      </p>

      <svg className="cs-wave cs-wave-br" viewBox="0 0 400 400" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="custBrGrad" x1="400" y1="400" x2="155" y2="155" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={cfg.brGradStart} />
            <stop offset="100%" stopColor={cfg.brGradEnd} />
          </linearGradient>
        </defs>
        <path className="wl-1" d="M400 400H32C104 294 210 294 282 204C334 140 356 78 400 32V400Z" fill={cfg.tlOuter} fillOpacity="0.78" />
        <path className="wl-2" d="M400 400H104C168 310 256 304 314 222C354 165 370 112 400 78V400Z" fill={cfg.brMid} fillOpacity="0.82" />
        <path className="wl-3" d="M400 400H178C232 332 298 322 344 256C374 212 385 168 400 136V400Z" fill="url(#custBrGrad)" />
      </svg>
    </div>
  );
}
