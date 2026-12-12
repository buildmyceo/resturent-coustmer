'use client';

import { useCallback, useEffect } from 'react';
import { readLocalProfile } from '@/lib/customer-profile';

interface CustomerNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

const NOTIFIED_IDS_KEY = 'ceova_mobile_notified_ids_v1';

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

async function sendToMobileNotificationTray(n: CustomerNotification) {
  if (typeof window === 'undefined') return;

  // 1. Native Android / iOS Capacitor LocalNotifications
  try {
    const localNotifs = (window as any).Capacitor?.Plugins?.LocalNotifications;
    if (localNotifs?.schedule) {
      await localNotifs.schedule({
        notifications: [
          {
            id: Math.floor(Math.random() * 2000000000) + 1,
            title: n.title,
            body: n.message,
            schedule: { at: new Date(Date.now() + 100) },
          },
        ],
      });
      return;
    }
  } catch {}

  // 2. Mobile PWA / Chrome Service Worker Notification
  if ('Notification' in window && Notification.permission === 'granted') {
    const opts: NotificationOptions = {
      body: n.message,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: `ceova-notif-${n.id}`,
    };

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(n.title, opts);
          return;
        }
      }
    } catch {}

    try {
      new Notification(n.title, opts);
    } catch {}
  }
}

export function MobileNotificationListener() {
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

      for (const n of list) {
        if (!n.read && !notified.has(n.id)) {
          saveNotifiedId(n.id);
          await sendToMobileNotificationTray(n);
          break; // show newest unread notification in mobile tray
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    requestMobileNotificationPermission();
    checkNotifications();
    const interval = setInterval(checkNotifications, 12000);
    return () => clearInterval(interval);
  }, [checkNotifications]);

  return null;
}
