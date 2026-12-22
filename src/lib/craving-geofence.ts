import { calculateDistanceMeters } from '@/lib/geofence';
import { loadDeviceCache, saveDeviceCache } from '@/lib/device-cache';

export const CRAVING_ALERTS_ENABLED_KEY = 'ceova_craving_alerts_enabled_v1';
export const CRAVING_GEOFENCES_CACHE_KEY = 'ceova_craving_geofences_v1';
export const CRAVING_COOLDOWN_KEY = 'ceova_craving_cooldown_v1';
export const CRAVING_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours per restaurant

export interface CravingGeofenceTarget {
  restaurantId: string;
  restaurantName: string;
  slug: string;
  latitude: number;
  longitude: number;
  qrRadiusMeters: number;
  cravingRadiusMeters: number;
  orderCount: number;
  topDishName: string | null;
  latestDishName: string | null;
  recommendedDishName: string | null;
  dishImageUrl?: string | null;
  restaurantImageUrl?: string | null;
  title: string;
  body: string;
  orderUrl: string;
  directionUrl: string;
}

export function getCravingAlertsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const native = (window as any).CeovaNative;
    if (typeof native?.isCravingAlertsEnabled === 'function') {
      return Boolean(native.isCravingAlertsEnabled());
    }
  } catch {}
  try {
    const raw = localStorage.getItem(CRAVING_ALERTS_ENABLED_KEY);
    if (raw === 'false' || raw === '0') return false;
    if (raw === 'true' || raw === '1') return true;
  } catch {}
  return true; // Default ON
}

export function setCravingAlertsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CRAVING_ALERTS_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {}
  try {
    const native = (window as any).CeovaNative;
    native?.saveCache?.(CRAVING_ALERTS_ENABLED_KEY, enabled ? 'true' : 'false');
    if (typeof native?.setCravingAlertsEnabled === 'function') {
      native.setCravingAlertsEnabled(Boolean(enabled));
    }
    if (!enabled) {
      native?.syncCravingGeofences?.('[]');
    } else {
      const cached = loadDeviceCache<CravingGeofenceTarget[]>(CRAVING_GEOFENCES_CACHE_KEY);
      if (Array.isArray(cached) && cached.length > 0) {
        native?.syncCravingGeofences?.(JSON.stringify(cached));
      }
    }
  } catch {}
}

export function getCachedCravingGeofences(): CravingGeofenceTarget[] {
  const cached = loadDeviceCache<CravingGeofenceTarget[]>(CRAVING_GEOFENCES_CACHE_KEY);
  return Array.isArray(cached) ? cached : [];
}

function collectLocalOrderIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const recent = JSON.parse(localStorage.getItem('ceova_recent_order_ids') || '[]');
    const history = JSON.parse(localStorage.getItem('ceova_order_history_ids') || '[]');
    return Array.from(
      new Set([
        ...(Array.isArray(recent) ? recent : []),
        ...(Array.isArray(history) ? history : []),
      ])
    )
      .filter((x) => typeof x === 'string' && x.length >= 8)
      .slice(0, 40);
  } catch {
    return [];
  }
}

export async function syncCravingGeofencesFromServer(): Promise<CravingGeofenceTarget[]> {
  if (typeof window === 'undefined') return [];
  try {
    const ids = collectLocalOrderIds();
    const qs = ids.length > 0 ? `?orderIds=${encodeURIComponent(ids.join(','))}` : '';
    const res = await fetch(`/api/customer/craving-geofences${qs}`, { cache: 'no-store' });
    const json = await res.json().catch(() => null);
    if (!json?.success || !Array.isArray(json.geofences)) {
      return getCachedCravingGeofences();
    }

    const list: CravingGeofenceTarget[] = json.geofences;
    saveDeviceCache(CRAVING_GEOFENCES_CACHE_KEY, list);

    const enabled = getCravingAlertsEnabled();
    try {
      const native = (window as any).CeovaNative;
      if (native?.syncCravingGeofences) {
        native.syncCravingGeofences(enabled ? JSON.stringify(list) : '[]');
      }
    } catch {}

    return list;
  } catch {
    return getCachedCravingGeofences();
  }
}

export async function showCravingNotificationWithActions(target: CravingGeofenceTarget) {
  if (typeof window === 'undefined') return;
  const tag = `craving-${target.restaurantId}`;
  const richImage = target.dishImageUrl || target.restaurantImageUrl || undefined;
  const richIcon = target.dishImageUrl || target.restaurantImageUrl || '/icon-192.png';

  // 1. Native Android APK 2-button notification ("Order Now" + "Direction")
  try {
    const native = (window as any).CeovaNative;
    if (typeof native?.showCravingNotification === 'function') {
      try {
        native.showCravingNotification(
          target.restaurantId,
          target.title,
          target.body,
          target.orderUrl,
          target.directionUrl,
          richImage || ''
        );
      } catch {
        native.showCravingNotification(
          target.restaurantId,
          target.title,
          target.body,
          target.orderUrl,
          target.directionUrl
        );
      }
      return;
    }
  } catch {}

  // 2. Web / PWA Service Worker rich notification with dish photo & action buttons
  if ('Notification' in window && Notification.permission === 'granted') {
    const options: NotificationOptions & {
      image?: string;
      actions?: Array<{ action: string; title: string }>;
      data?: Record<string, string>;
    } = {
      body: target.body,
      icon: richIcon,
      badge: '/icon-192.png',
      tag,
      data: {
        url: target.orderUrl,
        orderUrl: target.orderUrl,
        directionUrl: target.directionUrl,
      },
      actions: [
        { action: 'order_now', title: 'Order Now' },
        { action: 'direction', title: 'Direction' },
      ],
    };
    if (richImage) {
      options.image = richImage;
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(target.title, options);
          return;
        }
      }
    } catch {}
    try {
      const notif = new Notification(target.title, {
        body: target.body,
        icon: richIcon,
        tag,
      });
      notif.onclick = () => {
        window.open(target.orderUrl, '_self');
      };
    } catch {}
  }
}

export async function checkWebCravingGeofences(lat: number, lng: number): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!getCravingAlertsEnabled()) return;

  const list = getCachedCravingGeofences();
  if (list.length === 0) return;

  let cooldownMap: Record<string, number> = {};
  try {
    cooldownMap = JSON.parse(localStorage.getItem(CRAVING_COOLDOWN_KEY) || '{}') || {};
  } catch {}

  const now = Date.now();
  for (const target of list) {
    if (!target || typeof target.latitude !== 'number' || typeof target.longitude !== 'number') continue;
    const dist = calculateDistanceMeters(lat, lng, target.latitude, target.longitude);
    if (dist <= target.cravingRadiusMeters) {
      const lastSent = Number(cooldownMap[target.restaurantId] || 0);
      if (now - lastSent < CRAVING_COOLDOWN_MS) continue;

      cooldownMap[target.restaurantId] = now;
      try {
        localStorage.setItem(CRAVING_COOLDOWN_KEY, JSON.stringify(cooldownMap));
      } catch {}

      await showCravingNotificationWithActions(target);
      break; // Send at most one craving alert per GPS fix
    }
  }
}
