'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';

const LAST_ONLINE_PATH_KEY = "ceova_customer_last_online_path";
const PING_PATH = "/manifest.json";
const OFFLINE_CSS = "\n    /* ============================================================\n       11. Accessibility: Reduced Motion\n       ============================================================ */\n    @media (prefers-reduced-motion: reduce) {\n      .wave-top-left,\n      .wave-bottom-right,\n      .illustration-halo,\n      .cloche-float,\n      .aroma-curl,\n      .ticket-card-1,\n      .ticket-card-2,\n      .admin-bar,\n      .wifi-arc-1,\n      .wifi-arc-2,\n      .status-dot::after {\n        animation: none !important;\n        opacity: 1 !important;\n        transform: none !important;\n      }\n    }\n  ";
const OFFLINE_HTML = "<main class=\"offline-screen\" role=\"main\" aria-live=\"polite\">\n    <!-- Top-Left Layered Brand Wave -->\n    <svg class=\"wave wave-top-left\" viewBox=\"0 0 400 400\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n      <defs>\n        <linearGradient id=\"tlWaveGrad\" x1=\"0\" y1=\"0\" x2=\"240\" y2=\"240\" gradientUnits=\"userSpaceOnUse\">\n          <stop offset=\"0%\" style=\"stop-color: var(--wave-3-start); stop-opacity: 0.48;\" />\n          <stop offset=\"100%\" style=\"stop-color: var(--wave-3-end); stop-opacity: 0.28;\" />\n        </linearGradient>\n      </defs>\n      <path d=\"M0 0H350C280 98 180 98 112 184C62 246 42 304 0 348V0Z\" style=\"fill: var(--wave-1);\" fill-opacity=\"0.52\" />\n      <path d=\"M0 0H268C208 82 128 88 76 164C40 216 26 266 0 298V0Z\" style=\"fill: var(--wave-2);\" fill-opacity=\"0.34\" />\n      <path d=\"M0 0H194C146 60 88 70 48 128C22 168 12 208 0 236V0Z\" fill=\"url(#tlWaveGrad)\" />\n    </svg>\n\n    <!-- Centerpiece Profile Stage -->\n    <section id=\"contentStage\" class=\"content-stage\">\n      <!-- Offline-Only Status Pill -->\n      <div class=\"status-pill\">\n        <span class=\"status-dot\" aria-hidden=\"true\"></span>\n        <span>Offline</span>\n      </div>\n\n      <!-- Interactive Custom Illustration Card (4 Profile-Specific Inline SVGs) -->\n      <button\n        id=\"illustrationBtn\"\n        type=\"button\"\n        class=\"illustration-btn\"\n        aria-label=\"Offline illustration. Tap to interact.\"\n        title=\"Tap to interact\"\n      >\n        <div class=\"illustration-halo\" aria-hidden=\"true\"></div>\n\n        <!-- 1. ADMIN SVG: Live-Metrics Dashboard Card + Paused Pulse + Radar Beacon -->\n        <svg class=\"profile-svg svg-admin\" viewBox=\"0 0 152 124\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n          <!-- Dashboard Frame -->\n          <rect x=\"20\" y=\"24\" width=\"112\" height=\"76\" rx=\"14\" fill=\"#FFFFFF\" stroke=\"#0A0A0A\" stroke-width=\"2.6\" />\n          <!-- Top Bar Dots -->\n          <circle cx=\"33\" cy=\"36\" r=\"2.5\" fill=\"#0A0A0A\" fill-opacity=\"0.25\" />\n          <circle cx=\"42\" cy=\"36\" r=\"2.5\" fill=\"#0A0A0A\" fill-opacity=\"0.25\" />\n          <!-- Paused KPI Bars -->\n          <rect class=\"admin-bar\" x=\"32\" y=\"70\" width=\"11\" height=\"18\" rx=\"3.5\" fill=\"#FFE3C7\" />\n          <rect class=\"admin-bar admin-bar-2\" x=\"48\" y=\"60\" width=\"11\" height=\"28\" rx=\"3.5\" fill=\"#FF8C2B\" />\n          <rect class=\"admin-bar admin-bar-3\" x=\"64\" y=\"66\" width=\"11\" height=\"22\" rx=\"3.5\" fill=\"#FFE3C7\" />\n          <!-- Flatlined / Paused Live-Revenue Pulse Line -->\n          <path d=\"M82 76H93L98 63L104 83L109 76H120\" stroke=\"#FF5500\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-dasharray=\"4 3\" />\n          <!-- Disconnected Beacon Node + Tap Radar Ring -->\n          <circle class=\"admin-radar-ring\" cx=\"112\" cy=\"34\" r=\"12\" stroke=\"#FF5500\" stroke-width=\"2.2\" />\n          <circle cx=\"112\" cy=\"34\" r=\"11\" fill=\"#FFE3C7\" stroke=\"#0A0A0A\" stroke-width=\"2.4\" />\n          <path d=\"M107 29L117 39\" stroke=\"#FF5500\" stroke-width=\"2.4\" stroke-linecap=\"round\" />\n          <path d=\"M117 29L107 39\" stroke=\"#FF5500\" stroke-width=\"2.4\" stroke-linecap=\"round\" />\n        </svg>\n\n        <!-- 2. CUSTOMER SVG: Editorial Restaurant Cloche + Aroma Curls + Broken Wi-Fi -->\n        <svg class=\"profile-svg svg-customer\" viewBox=\"0 0 152 124\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n          <g class=\"cloche-float\">\n            <!-- Tap Golden Sparkles -->\n            <g class=\"customer-sparkle\">\n              <path d=\"M27 52L29 46L31 52L37 54L31 56L29 62L27 56L21 54L27 52Z\" fill=\"#FF9E00\" />\n              <circle cx=\"124\" cy=\"54\" r=\"3.2\" fill=\"#FFD000\" />\n            </g>\n            <!-- Broken Golden Wi-Fi Arcs -->\n            <path class=\"wifi-arc-2\" d=\"M55 24C61.2 19 68.3 16.5 76 16.5C83.7 16.5 90.8 19 97 24\" stroke=\"#0A0A0A\" stroke-width=\"2.8\" stroke-linecap=\"round\" />\n            <path class=\"wifi-arc-1\" d=\"M64 33C67.5 30.3 71.6 29 76 29C80.4 29 84.5 30.3 88 33\" stroke=\"#0A0A0A\" stroke-width=\"2.8\" stroke-linecap=\"round\" />\n            <!-- Disconnected Slash -->\n            <path d=\"M62 15L90 38\" stroke=\"#FFFFFF\" stroke-width=\"6.5\" stroke-linecap=\"round\" />\n            <path d=\"M62 15L90 38\" stroke=\"#FF5500\" stroke-width=\"2.8\" stroke-linecap=\"round\" />\n            <!-- Gently Rising Aroma Curls -->\n            <path class=\"aroma-curl\" d=\"M44 52C44 48.5 47 47.5 47 44\" stroke=\"#FF9E00\" stroke-width=\"2.2\" stroke-linecap=\"round\" />\n            <path class=\"aroma-curl aroma-curl-2\" d=\"M108 52C108 48.5 111 47.5 111 44\" stroke=\"#FFD000\" stroke-width=\"2.2\" stroke-linecap=\"round\" />\n            <!-- Cloche Lid (Lifts on Tap) -->\n            <g class=\"cloche-lid\">\n              <circle cx=\"76\" cy=\"52\" r=\"4.8\" fill=\"#FFD000\" stroke=\"#0A0A0A\" stroke-width=\"2.4\" />\n              <path d=\"M35 88C35 66 53 57 76 57C99 57 117 66 117 88H35Z\" fill=\"#FFE89E\" fill-opacity=\"0.82\" />\n              <path d=\"M48 80C50.5 71 57.5 66 67 64.5\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" />\n              <path d=\"M35 88C35 66 53 57 76 57C99 57 117 66 117 88H35Z\" stroke=\"#0A0A0A\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />\n            </g>\n            <!-- Serving Plate -->\n            <path d=\"M25 88H127\" stroke=\"#0A0A0A\" stroke-width=\"3\" stroke-linecap=\"round\" />\n            <path d=\"M36 95.5H116\" stroke=\"#FF9E00\" stroke-width=\"2.5\" stroke-linecap=\"round\" />\n          </g>\n        </svg>\n\n        <!-- 3. KITCHEN SVG: KDS Ticket Rail + Hanging KOT #42 + Paused Sync -->\n        <svg class=\"profile-svg svg-kitchen\" viewBox=\"0 0 152 124\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n          <g class=\"ticket-rail-group\">\n            <!-- Top Metal Ticket Rail -->\n            <rect x=\"20\" y=\"24\" width=\"112\" height=\"10\" rx=\"5\" fill=\"#DCEEFF\" stroke=\"#0A0A0A\" stroke-width=\"2.5\" />\n            <!-- Ticket 1: KOT #42 -->\n            <g class=\"ticket-card-1\">\n              <path d=\"M34 34H74V90L67 85L60 90L54 85L48 90L41 85L34 90V34Z\" fill=\"#FFFFFF\" stroke=\"#0A0A0A\" stroke-width=\"2.4\" stroke-linejoin=\"round\" />\n              <rect x=\"41\" y=\"42\" width=\"26\" height=\"8\" rx=\"3\" fill=\"#0070FF\" />\n              <path d=\"M41 58H67M41 66H61M41 74H55\" stroke=\"#0A0A0A\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-opacity=\"0.55\" />\n            </g>\n            <!-- Ticket 2: Secondary Order -->\n            <g class=\"ticket-card-2\">\n              <path d=\"M82 34H118V82L112 78L106 82L100 78L94 82L88 78L82 82V34Z\" fill=\"#F2F8FF\" stroke=\"#0A0A0A\" stroke-width=\"2.4\" stroke-linejoin=\"round\" />\n              <rect x=\"89\" y=\"42\" width=\"22\" height=\"7\" rx=\"3\" fill=\"#52A8FF\" />\n              <path d=\"M89 56H111M89 64H105\" stroke=\"#0A0A0A\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-opacity=\"0.45\" />\n            </g>\n            <!-- Paused Sync Badge -->\n            <circle cx=\"114\" cy=\"90\" r=\"13\" fill=\"#003FE0\" stroke=\"#FFFFFF\" stroke-width=\"2.5\" />\n            <rect x=\"109.5\" y=\"84.5\" width=\"3\" height=\"11\" rx=\"1.5\" fill=\"#FFFFFF\" />\n            <rect x=\"115.5\" y=\"84.5\" width=\"3\" height=\"11\" rx=\"1.5\" fill=\"#FFFFFF\" />\n          </g>\n        </svg>\n\n        <!-- 4. STAFF SVG: Hospitality Service Bell + Order Pad + Disconnected Arcs -->\n        <svg class=\"profile-svg svg-staff\" viewBox=\"0 0 152 124\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n          <!-- Tap Ripple Ring -->\n          <circle class=\"bell-ripple\" cx=\"68\" cy=\"66\" r=\"24\" stroke=\"#18B852\" stroke-width=\"2.4\" />\n          <!-- Floating Disconnected Emerald Signal Arcs -->\n          <path class=\"wifi-arc-2\" d=\"M49 27C54.5 22.5 61 20 68 20C75 20 81.5 22.5 87 27\" stroke=\"#18B852\" stroke-width=\"2.6\" stroke-linecap=\"round\" />\n          <path class=\"wifi-arc-1\" d=\"M57 35C60.2 32.5 64 31.2 68 31.2C72 31.2 75.8 32.5 79 35\" stroke=\"#18B852\" stroke-width=\"2.6\" stroke-linecap=\"round\" />\n          <path d=\"M56 19L80 39\" stroke=\"#FFFFFF\" stroke-width=\"6\" stroke-linecap=\"round\" />\n          <path d=\"M56 19L80 39\" stroke=\"#0A0A0A\" stroke-width=\"2.5\" stroke-linecap=\"round\" />\n          <!-- Service Bell Plunger (Presses down on tap) -->\n          <g class=\"bell-plunger\">\n            <path d=\"M68 47V54\" stroke=\"#0A0A0A\" stroke-width=\"2.8\" stroke-linecap=\"round\" />\n            <rect x=\"60\" y=\"43\" width=\"16\" height=\"5\" rx=\"2.5\" fill=\"#25C95F\" stroke=\"#0A0A0A\" stroke-width=\"2.2\" />\n          </g>\n          <!-- Service Bell Dome -->\n          <path d=\"M36 86C36 66.5 50.3 54 68 54C85.7 54 100 66.5 100 86H36Z\" fill=\"#D8F8E2\" stroke=\"#0A0A0A\" stroke-width=\"2.6\" stroke-linejoin=\"round\" />\n          <path d=\"M47 78C49 70 54.5 64.5 62 62.5\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" />\n          <!-- Bell Base -->\n          <rect x=\"30\" y=\"86\" width=\"76\" height=\"8\" rx=\"4\" fill=\"#18B852\" stroke=\"#0A0A0A\" stroke-width=\"2.4\" />\n          <!-- Minimalist Handheld Order Pad -->\n          <rect x=\"96\" y=\"54\" width=\"32\" height=\"44\" rx=\"7\" fill=\"#FFFFFF\" stroke=\"#0A0A0A\" stroke-width=\"2.4\" />\n          <path d=\"M103 65H121M103 73H118M103 81H114\" stroke=\"#18B852\" stroke-width=\"2.2\" stroke-linecap=\"round\" />\n        </svg>\n      </button>\n\n      <!-- Unique Profile Headline -->\n      <h1 id=\"headlineText\" class=\"headline\">Great taste needs a signal.</h1>\n\n      <!-- Primary \"Try Again\" Action Button -->\n      <button id=\"retryBtn\" type=\"button\" class=\"cta-btn\">\n        <svg class=\"cta-icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n          <path d=\"M21 12a9 9 0 1 1-2.64-6.36\" />\n          <path d=\"M21 3v6h-6\" />\n        </svg>\n        <span id=\"retryBtnText\">Try Again</span>\n      </button>\n\n      <!-- Subtle Inline Feedback -->\n      <p id=\"feedbackLine\" class=\"feedback-line\" aria-live=\"polite\"></p>\n    </section>\n\n    <!-- Minimal Bottom Brand & Tagline -->\n    <footer class=\"brand-footer\">\n      <p id=\"profileEyebrow\" class=\"profile-eyebrow\">ceova <span>&middot;</span> dining</p>\n      <p id=\"brandTagline\" class=\"brand-tagline\">CRAFTED FOR EVERY CRAVING</p>\n    </footer>\n\n    <!-- Bottom-Right Layered Brand Wave -->\n    <svg class=\"wave wave-bottom-right\" viewBox=\"0 0 400 400\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n      <defs>\n        <linearGradient id=\"brWaveGrad\" x1=\"400\" y1=\"400\" x2=\"160\" y2=\"160\" gradientUnits=\"userSpaceOnUse\">\n          <stop offset=\"0%\" style=\"stop-color: var(--wave-3-start); stop-opacity: 0.46;\" />\n          <stop offset=\"100%\" style=\"stop-color: var(--wave-3-end); stop-opacity: 0.26;\" />\n        </linearGradient>\n      </defs>\n      <path d=\"M400 400H50C120 302 220 302 288 216C338 154 358 96 400 52V400Z\" style=\"fill: var(--wave-1);\" fill-opacity=\"0.52\" />\n      <path d=\"M400 400H132C192 318 272 312 324 236C360 184 374 134 400 102V400Z\" style=\"fill: var(--wave-2);\" fill-opacity=\"0.34\" />\n      <path d=\"M400 400H206C254 340 312 330 352 272C378 232 388 192 400 164V400Z\" fill=\"url(#brWaveGrad)\" />\n    </svg>\n  </main>";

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
          onOnlineRecovered?.();
        } else {
          showFeedback('Still no connection');
        }
      }, 650);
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
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [pathname]);

  const handleRecovered = useCallback(() => {
    setIsOffline(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/offline') {
      window.location.reload();
    }
  }, []);

  if (!isOffline || pathname === '/offline') return null;
  return <CeovaOfflineScreen onOnlineRecovered={handleRecovered} />;
}
