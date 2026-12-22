'use client';

import { useCallback, useEffect } from 'react';
import { readLocalProfile } from '@/lib/customer-profile';
import { createClient } from '@/lib/supabase/client';
import {
  loadDeviceCache,
  saveDeviceCache,
  sendCustomerMobileNotification,
} from '@/lib/device-cache';
import { cancelCartReminders, scheduleLeaveCartReminders } from '@/lib/cart-reminders';
import {
  checkWebCravingGeofences,
  syncCravingGeofencesFromServer,
} from '@/lib/craving-geofence';

interface CustomerNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

const NOTIFIED_IDS_KEY = 'ceova_mobile_notified_ids_v1';
const ORDER_STATUS_MAP_KEY = 'ceova_order_status_map_v1';
const ORDER_PAYMENT_MAP_KEY = 'ceova_order_payment_map_v1';
const GPS_CACHE_KEY = 'ceova_gps_coords_v1';

const ORDER_STATUS_LABELS: Record<string, string> = {
  sent_to_kitchen: 'Approved & Sent to Kitchen!',
  accepted: 'Accepted by Restaurant',
  accepted_by_kitchen: 'Accepted by Kitchen!',
  confirmed: 'Order Confirmed',
  preparing: 'Chef is Preparing Your Order',
  ready: 'Your Order is Ready!',
  out_for_delivery: 'Out for Delivery! On the way to you.',
  delivered: 'Delivered! Enjoy your meal.',
  served: 'Served to your table! Enjoy your meal.',
  completed: 'Completed! Thank you for dining with Ceova.',
  cancelled: 'Order Cancelled',
};

function getNotifiedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIFIED_IDS_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set();
}

function saveNotifiedId(id: string) {
  try {
    const existing = getNotifiedIds();
    existing.add(id);
    localStorage.setItem(NOTIFIED_IDS_KEY, JSON.stringify(Array.from(existing).slice(-100)));
  } catch {}
}

async function requestMobileNotificationPermission() {
  if (typeof window === 'undefined') return;
  try {
    const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
    if (localNotifs?.requestPermissions) {
      await localNotifs.requestPermissions();
    }
  } catch {}

  try {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  } catch {}
}

export function MobileNotificationListener() {
  const syncBackgroundLocation = useCallback(async () => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;
    try {
      const cached = loadDeviceCache<{ latitude: number; longitude: number; updatedAt?: number }>(GPS_CACHE_KEY);
      // Throttle background GPS fixes to every 2 minutes
      if (cached?.updatedAt && Date.now() - cached.updatedAt < 120_000) {
        return;
      }
      if ('permissions' in navigator && (navigator as any).permissions?.query) {
        const status = await (navigator as any).permissions.query({ name: 'geolocation' }).catch(() => null);
        if (status && status.state === 'denied') return;
        // Avoid triggering an unexpected prompt in background unless already granted or running inside Android APK
        if (status && status.state === 'prompt' && !(window as any).CeovaNative) return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          saveDeviceCache(GPS_CACHE_KEY, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            updatedAt: Date.now(),
          });
          void checkWebCravingGeofences(pos.coords.latitude, pos.coords.longitude);
        },
        () => {},
        { enableHighAccuracy: false, timeout: 7000, maximumAge: 120_000 }
      );
    } catch {}
  }, []);

  const checkOrderStatusUpdates = useCallback(async () => {
    try {
      let localIds: string[] = [];
      try {
        const recent = JSON.parse(localStorage.getItem('ceova_recent_order_ids') || '[]');
        const history = JSON.parse(localStorage.getItem('ceova_order_history_ids') || '[]');
        localIds = Array.from(new Set([...(Array.isArray(recent) ? recent : []), ...(Array.isArray(history) ? history : [])])).slice(0, 20);
      } catch {}

      const qs = localIds.length > 0 ? `?orderIds=${encodeURIComponent(localIds.join(','))}` : '';
      const res = await fetch(`/api/customer/history${qs}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!json?.success || !Array.isArray(json.orders)) return;

      const prevMap = loadDeviceCache<Record<string, string>>(ORDER_STATUS_MAP_KEY);
      const prevPayMap = loadDeviceCache<Record<string, string>>(ORDER_PAYMENT_MAP_KEY) || {};
      const isFirstRun = !prevMap;
      const nextMap: Record<string, string> = prevMap ? { ...prevMap } : {};
      const nextPayMap: Record<string, string> = { ...prevPayMap };

      for (const ord of json.orders) {
        if (!ord?.id || !ord?.status) continue;
        const effectiveStatus =
          ord.order_type === 'delivery' &&
          (ord.delivery_status === 'out_for_delivery' || ord.delivery_status === 'delivered')
            ? ord.delivery_status
            : ord.status;
        const restName = ord.restaurants?.name || 'Your Restaurant';
        const orderLabel = ord.order_number || String(ord.id).slice(0, 6);
        const previousStatus = nextMap[ord.id];
        const ageMs = ord.created_at ? Date.now() - new Date(ord.created_at).getTime() : 999999;

        const shouldNotifyStatus =
          (!isFirstRun && previousStatus && previousStatus !== effectiveStatus) ||
          (!isFirstRun && !previousStatus && ageMs < 3 * 60 * 1000 && effectiveStatus !== 'pending' && effectiveStatus !== 'waiting_for_waiter');

        if (shouldNotifyStatus) {
          const statusLabel =
            ord.order_type === 'delivery' && effectiveStatus === 'ready'
              ? 'Order Prepared · Waiting for Dispatch'
              : ORDER_STATUS_LABELS[effectiveStatus] || `Status updated to ${effectiveStatus}`;
          await sendCustomerMobileNotification(
            `${restName} • Order #${orderLabel}`,
            statusLabel,
            `order-${ord.id}-${effectiveStatus}`
          );
        }
        nextMap[ord.id] = effectiveStatus;

        const prevPaid = nextPayMap[ord.id];
        if (!isFirstRun && prevPaid && prevPaid !== 'paid' && ord.payment_status === 'paid') {
          await sendCustomerMobileNotification(
            `${restName} • Payment Confirmed`,
            `Payment received for Order #${orderLabel}. Thank you!`,
            `order-paid-${ord.id}`
          );
        }
        nextPayMap[ord.id] = ord.payment_status || 'pending';
      }

      saveDeviceCache(ORDER_STATUS_MAP_KEY, nextMap);
      saveDeviceCache(ORDER_PAYMENT_MAP_KEY, nextPayMap);
    } catch {
      // ignore offline
    }
  }, []);

  const checkNotifications = useCallback(async () => {
    try {
      const localProf = readLocalProfile();
      const locText = [
        localProf.defaultAddress || '',
        ...(localProf.savedAddresses || []).map((a) => `${a.address || ''} ${a.landmark || ''}`),
      ]
        .join(' ')
        .trim();

      const qs = locText ? `?location=${encodeURIComponent(locText)}` : '';
      const res = await fetch(`/api/customer/notifications${qs}`, { cache: 'no-store' });
      const json = await res.json();
      if (!json.success) return;

      const list: CustomerNotification[] = json.notifications || [];
      const notified = getNotifiedIds();

      // Prevent backlogged unread broadcast rows from firing one-by-one every 5 seconds on login.
      // Only fire the newest truly unseen notification, and mark older unread items as already notified.
      const unseen = list.filter((n) => !n.read && !notified.has(n.id));
      if (unseen.length > 0) {
        const isInitialHydration = notified.size === 0;
        for (const n of unseen) saveNotifiedId(n.id);
        if (!isInitialHydration) {
          const newest = unseen[0];
          await sendCustomerMobileNotification(newest.title, newest.message, `ceova-notif-${newest.id}`);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    requestMobileNotificationPermission();
    checkNotifications();
    checkOrderStatusUpdates();
    syncBackgroundLocation();
    void syncCravingGeofencesFromServer();

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        scheduleLeaveCartReminders();
      } else if (document.visibilityState === 'visible') {
        cancelCartReminders();
        checkNotifications();
        checkOrderStatusUpdates();
        void syncCravingGeofencesFromServer();
      }
    };
    const handlePageHide = () => {
      scheduleLeaveCartReminders();
    };
    const handleFocus = () => {
      checkOrderStatusUpdates();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('focus', handleFocus);

    // Realtime fallback subscription on orders changes so updates trigger mobile alerts immediately
    let rtChannel: any = null;
    try {
      const supabase = createClient();
      rtChannel = supabase
        .channel('ceova-customer-order-status-alerts')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders' },
          () => {
            checkOrderStatusUpdates();
          }
        )
        .subscribe();
    } catch {}

    const interval = setInterval(() => {
      checkNotifications();
      checkOrderStatusUpdates();
      syncBackgroundLocation();
    }, 5000);
    const geofenceSyncInterval = setInterval(() => {
      void syncCravingGeofencesFromServer();
    }, 5 * 60 * 1000);
    return () => {
      clearInterval(interval);
      clearInterval(geofenceSyncInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('focus', handleFocus);
      if (rtChannel) {
        try {
          createClient().removeChannel(rtChannel);
        } catch {}
      }
    };
  }, [checkNotifications, checkOrderStatusUpdates, syncBackgroundLocation]);

  return null;
}
