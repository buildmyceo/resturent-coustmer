import { sendCustomerMobileNotification } from '@/lib/device-cache';

const REMINDER_10S_ID = 901001;
const REMINDER_2M_ID = 901002;
const REMINDER_META_KEY = 'ceova_cart_reminder_meta_v1';

let webTimer10s: ReturnType<typeof setTimeout> | null = null;
let webTimer2m: ReturnType<typeof setTimeout> | null = null;

function clearWebTimers() {
  if (webTimer10s) {
    clearTimeout(webTimer10s);
    webTimer10s = null;
  }
  if (webTimer2m) {
    clearTimeout(webTimer2m);
    webTimer2m = null;
  }
}

export function cancelCartReminders() {
  if (typeof window === 'undefined') return;
  clearWebTimers();

  try {
    localStorage.removeItem(REMINDER_META_KEY);
  } catch {}

  try {
    const native = (window as any).CeovaNative;
    native?.cancelNotification?.(REMINDER_10S_ID);
    native?.cancelNotification?.(REMINDER_2M_ID);
  } catch {}

  try {
    const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
    if (localNotifs?.cancel) {
      localNotifs.cancel({
        notifications: [{ id: REMINDER_10S_ID }, { id: REMINDER_2M_ID }],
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
        due10s: Date.now() + 10_000,
        due2m: Date.now() + 120_000,
        sent10s: false,
        sent2m: false,
      })
    );
  } catch {}

  // 1. Native Android AlarmManager (fires reliably even if app is minimized or killed)
  try {
    const native = (window as any).CeovaNative;
    if (native?.scheduleNotification) {
      native.cancelNotification?.(REMINDER_10S_ID);
      native.cancelNotification?.(REMINDER_2M_ID);
      native.scheduleNotification(REMINDER_10S_ID, firstTitle, firstBody, 10_000);
      native.scheduleNotification(REMINDER_2M_ID, secondTitle, secondBody, 120_000);
    } else {
      const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
      if (localNotifs?.schedule) {
        localNotifs.cancel?.({
          notifications: [{ id: REMINDER_10S_ID }, { id: REMINDER_2M_ID }],
        });
        localNotifs.schedule({
          notifications: [
            {
              id: REMINDER_10S_ID,
              title: firstTitle,
              body: firstBody,
              schedule: { at: new Date(Date.now() + 10_000) },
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

  // 2. Web / PWA fallback timers (fires notification if user switched tabs or backgrounded browser)
  webTimer10s = setTimeout(() => {
    try {
      const metaRaw = localStorage.getItem(REMINDER_META_KEY);
      if (!metaRaw) return;
      const meta = JSON.parse(metaRaw);
      if (!meta || meta.sent10s) return;
      meta.sent10s = true;
      localStorage.setItem(REMINDER_META_KEY, JSON.stringify(meta));
      // Only fire Web Notification if not inside CeovaNative APK (AlarmManager handles APK)
      if (!(window as any).CeovaNative?.scheduleNotification) {
        void sendCustomerMobileNotification(firstTitle, firstBody, 'cart-reminder-10s');
      }
    } catch {}
  }, 10_000);

  webTimer2m = setTimeout(() => {
    try {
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
