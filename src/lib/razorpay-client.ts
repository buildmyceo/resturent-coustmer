/**
 * Client-side Razorpay Checkout.js loader + safe-area native frame flagging
 */

function syncNativeEnvironmentFlag() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const isNative = Boolean(
    (window as any).CeovaNative ||
    (window as any).Capacitor?.isNativePlatform?.() ||
    /;\s*wv\)/.test(navigator.userAgent || '')
  );
  if (isNative) {
    document.documentElement.dataset.ceovaNative = 'true';
  }
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  syncNativeEnvironmentFlag();
  if ((window as any).Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
