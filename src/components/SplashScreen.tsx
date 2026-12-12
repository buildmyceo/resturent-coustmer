'use client';

import React, { useEffect, useState } from 'react';

const CACHE_KEY = 'ceova_splash_cache_order_v1';
const SHOWN_KEY = 'ceova_splash_shown_order_v1';

const DEFAULT_CFG = {
  appName: 'Ceova Order',
  bg: '#0f172a',
  fg: '#ffffff',
};

export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [cfg, setCfg] = useState(DEFAULT_CFG);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.appName && parsed?.bg && parsed?.fg) {
          setCfg(parsed);
        }
      } else {
        localStorage.setItem(CACHE_KEY, JSON.stringify(DEFAULT_CFG));
      }

      if (sessionStorage.getItem(SHOWN_KEY) === '1') {
        return;
      }
      sessionStorage.setItem(SHOWN_KEY, '1');
    } catch {}

    setVisible(true);
    const fadeTimer = setTimeout(() => setFading(true), 650);
    const hideTimer = setTimeout(() => setVisible(false), 950);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      style={{ backgroundColor: cfg.bg, color: cfg.fg }}
      className={`fixed inset-0 z-[10000] flex items-center justify-center transition-opacity duration-300 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <span className="text-2xl sm:text-3xl font-extrabold tracking-tight select-none">
        {cfg.appName}
      </span>
    </div>
  );
}
