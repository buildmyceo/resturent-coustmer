export function saveDeviceCache<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
    (window as any).CeovaNative?.saveCache?.(key, serialized);
  } catch {}
}

export function loadDeviceCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const localRaw = localStorage.getItem(key);
    if (localRaw) {
      return JSON.parse(localRaw) as T;
    }
    const nativeRaw = (window as any).CeovaNative?.loadCache?.(key);
    if (nativeRaw) {
      localStorage.setItem(key, nativeRaw);
      return JSON.parse(nativeRaw) as T;
    }
  } catch {}
  return null;
}

export function removeDeviceCache(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
    (window as any).CeovaNative?.removeCache?.(key);
  } catch {}
}

export function flushNativeCookies(): void {
  if (typeof window === 'undefined') return;
  try {
    (window as any).CeovaNative?.flushCookies?.();
  } catch {}
}

export function signalAppReady(): void {
  if (typeof window === 'undefined') return;
  try {
    (window as any).__ceovaAppReady = true;
    window.dispatchEvent(new Event('ceova:app-ready'));
    (window as any).CeovaNative?.notifyAppReady?.();
  } catch {}
}

export function rememberCustomerOrderId(orderId?: string | null): void {
  if (typeof window === 'undefined' || !orderId) return;
  try {
    for (const key of ['ceova_recent_order_ids', 'ceova_order_history_ids']) {
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      const next = [orderId, ...(Array.isArray(existing) ? existing.filter((x: any) => x !== orderId) : [])].slice(0, 25);
      localStorage.setItem(key, JSON.stringify(next));
    }
  } catch {}
}

export async function sendCustomerMobileNotification(title: string, body: string, tagId?: string) {
  if (typeof window === 'undefined') return;

  try {
    const native = (window as any).CeovaNative;
    if (native?.showNotification) {
      const seed = tagId || `ceova-cust-${Date.now()}`;
      const id = Math.abs(Array.from(seed).reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 1));
      native.showNotification(title, body, id);
      return;
    }
  } catch {}

  try {
    const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
    if (localNotifs?.schedule) {
      await localNotifs.schedule({
        notifications: [
          {
            id: Math.floor(Math.random() * 2000000000) + 1,
            title,
            body,
            schedule: { at: new Date(Date.now() + 100) },
          },
        ],
      });
      return;
    }
  } catch {}

  if ('Notification' in window && Notification.permission === 'granted') {
    const opts: NotificationOptions = {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: tagId || `ceova-cust-${Date.now()}`,
    };
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(title, opts);
          return;
        }
      }
    } catch {}
    try {
      new Notification(title, opts);
    } catch {}
  }
}
