import { loadDeviceCache, sendCustomerMobileNotification } from '@/lib/device-cache';

const REMINDER_5S_ID = 901001;
const REMINDER_2M_ID = 901002;
const REMINDER_META_KEY = 'ceova_cart_reminder_meta_v1';
const PERSISTENT_CART_KEY = 'ceova_persistent_cart_v1';

let webTimer5s: ReturnType<typeof setTimeout> | null = null;
let webTimer2m: ReturnType<typeof setTimeout> | null = null;

function clearWebTimers() {
  if (webTimer5s) {
    clearTimeout(webTimer5s);
    webTimer5s = null;
  }
  if (webTimer2m) {
    clearTimeout(webTimer2m);
    webTimer2m = null;
  }
}

function postSwReminder(type: 'SCHEDULE_CART_REMINDER' | 'CANCEL_CART_REMINDER', payload?: any) {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type, ...payload });
    } else {
      navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage({ type, ...payload }))
        .catch(() => {});
    }
  } catch {}
}

export function cancelCartReminders() {
  if (typeof window === 'undefined') return;
  clearWebTimers();
  postSwReminder('CANCEL_CART_REMINDER');

  try {
    localStorage.removeItem(REMINDER_META_KEY);
  } catch {}

  try {
    const native = (window as any).CeovaNative;
    native?.cancelNotification?.(REMINDER_5S_ID);
    native?.cancelNotification?.(REMINDER_2M_ID);
  } catch {}

  try {
    const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
    if (localNotifs?.cancel) {
      localNotifs.cancel({
        notifications: [{ id: REMINDER_5S_ID }, { id: REMINDER_2M_ID }],
      }).catch?.(() => {});
    }
  } catch {}
}

export function scheduleCartReminders(restaurantName: string, itemCount: number) {
  if (typeof window === 'undefined') return;
  if (itemCount <= 0) {
    cancelCartReminders();
    return;
  }

  clearWebTimers();

  const label = restaurantName ? ` at ${restaurantName}` : '';
  const firstTitle = "Your cravings are waiting!";
  const firstBody = `You added ${itemCount} item${itemCount > 1 ? 's' : ''} to your cart${label}. Complete your order now!`;

  const secondTitle = "Last reminder: Complete your order";
  const secondBody = `Your ${itemCount} cart item${itemCount > 1 ? 's are' : ' is'} still waiting${label}. Place your order before checkout closes!`;

  try {
    localStorage.setItem(
      REMINDER_META_KEY,
      JSON.stringify({
        restaurantName,
        itemCount,
        scheduledAt: Date.now(),
        due5s: Date.now() + 5_000,
        due2m: Date.now() + 120_000,
        sent5s: false,
        sent2m: false,
      })
    );
  } catch {}

  // 1. Native Android exact Handler + AlarmManager (fires cleanly in 5s & 2m even when app is left/closed)
  try {
    const native = (window as any).CeovaNative;
    if (native?.scheduleNotification) {
      native.cancelNotification?.(REMINDER_5S_ID);
      native.cancelNotification?.(REMINDER_2M_ID);
      native.scheduleNotification(REMINDER_5S_ID, firstTitle, firstBody, 5_000);
      native.scheduleNotification(REMINDER_2M_ID, secondTitle, secondBody, 120_000);
    } else {
      const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
      if (localNotifs?.schedule) {
        localNotifs.cancel?.({
          notifications: [{ id: REMINDER_5S_ID }, { id: REMINDER_2M_ID }],
        });
        localNotifs.schedule({
          notifications: [
            {
              id: REMINDER_5S_ID,
              title: firstTitle,
              body: firstBody,
              schedule: { at: new Date(Date.now() + 5_000) },
            },
            {
              id: REMINDER_2M_ID,
              title: secondTitle,
              body: secondBody,
              schedule: { at: new Date(Date.now() + 120_000) },
            },
          ],
        }).catch?.(() => {});
      }
    }
  } catch {}

  // 2. Service Worker notification schedule (works on Android Chrome / PWA when tab is backgrounded)
  if (!(window as any).CeovaNative?.scheduleNotification) {
    postSwReminder('SCHEDULE_CART_REMINDER', {
      firstTitle,
      firstBody,
      secondTitle,
      secondBody,
      delayFirstMs: 5_000,
      delaySecondMs: 120_000,
    });
  }

  // 3. In-page fallback timers (guarded against firing inside APK where CeovaNative handles it)
  webTimer5s = setTimeout(() => {
    try {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') return;
      const metaRaw = localStorage.getItem(REMINDER_META_KEY);
      if (!metaRaw) return;
      const meta = JSON.parse(metaRaw);
      if (!meta || meta.sent5s) return;
      meta.sent5s = true;
      localStorage.setItem(REMINDER_META_KEY, JSON.stringify(meta));
      if (!(window as any).CeovaNative?.scheduleNotification) {
        void sendCustomerMobileNotification(firstTitle, firstBody, 'cart-reminder-5s');
      }
    } catch {}
  }, 5_000);

  webTimer2m = setTimeout(() => {
    try {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') return;
      const metaRaw = localStorage.getItem(REMINDER_META_KEY);
      if (!metaRaw) return;
      const meta = JSON.parse(metaRaw);
      if (!meta || meta.sent2m) return;
      meta.sent2m = true;
      localStorage.setItem(REMINDER_META_KEY, JSON.stringify(meta));
      if (!(window as any).CeovaNative?.scheduleNotification) {
        void sendCustomerMobileNotification(secondTitle, secondBody, 'cart-reminder-2m');
      }
    } catch {}
  }, 120_000);
}

/**
 * Triggered when user minimizes / leaves the app: checks persistent cart
 * and schedules exact 5-second and 2-minute reminders if items are waiting.
 */
export function scheduleLeaveCartReminders() {
  if (typeof window === 'undefined') return;
  try {
    const saved = loadDeviceCache<{ restaurantName?: string; items?: any[] }>(PERSISTENT_CART_KEY);
    const items = Array.isArray(saved?.items) ? saved.items : [];
    const totalCount = items.reduce((s, item) => s + Number(item?.quantity || 1), 0);
    if (totalCount > 0) {
      scheduleCartReminders(saved?.restaurantName || '', totalCount);
    }
  } catch {}
}
