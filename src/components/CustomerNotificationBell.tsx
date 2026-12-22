'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { readLocalProfile } from '@/lib/customer-profile';

interface CustomerNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

const SHARED_NOTIFIED_KEY = 'ceova_mobile_notified_ids_v1';
const READ_BROADCAST_KEY = 'ceova_read_broadcast_notifs_v1';

function getNotifiedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SHARED_NOTIFIED_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set();
}

function addNotifiedId(id: string) {
  try {
    const existing = getNotifiedIds();
    existing.add(id);
    localStorage.setItem(SHARED_NOTIFIED_KEY, JSON.stringify(Array.from(existing).slice(-100)));
  } catch {}
}

function getReadBroadcastIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_BROADCAST_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set();
}

function addReadBroadcastIds(ids: string[]) {
  try {
    const existing = getReadBroadcastIds();
    for (const id of ids) existing.add(id);
    localStorage.setItem(READ_BROADCAST_KEY, JSON.stringify(Array.from(existing).slice(-100)));
  } catch {}
}

async function triggerDeviceNotification(n: CustomerNotification) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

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

export function CustomerNotificationBell() {
  const [notifications, setNotifications] = useState<CustomerNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [livePopup, setLivePopup] = useState<CustomerNotification | null>(null);

  const loadNotifications = useCallback(async () => {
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
      if (json.success) {
        const readBroadcast = getReadBroadcastIds();
        const list: CustomerNotification[] = (json.notifications || []).map((n: CustomerNotification) => ({
          ...n,
          read: n.read || readBroadcast.has(n.id),
        }));
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.read).length);

        const latestUnread = list.find((n) => !n.read);
        if (latestUnread) {
          const notified = getNotifiedIds();
          if (!notified.has(latestUnread.id)) {
            addNotifiedId(latestUnread.id);
            setLivePopup(latestUnread);
            triggerDeviceNotification(latestUnread);
            setTimeout(() => {
              setLivePopup((curr) => (curr?.id === latestUnread.id ? null : curr));
            }, 6000);
          }
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 10000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  const handleOpen = () => {
    setOpen(true);
    setLivePopup(null);
    loadNotifications();
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  const markAllRead = async () => {
    addReadBroadcastIds(notifications.map((n) => n.id));
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch('/api/customer/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
    } catch {}
  };

  const markOneRead = async (id: string) => {
    addReadBroadcastIds([id]);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await fetch('/api/customer/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {}
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Notifications"
        title="Notifications"
        className="relative w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 shadow-2xs shrink-0 cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {livePopup && !open && (
        <div className="fixed top-[max(calc(env(safe-area-inset-top)+3.75rem),4.75rem)] inset-x-4 z-[9995] max-w-md mx-auto animate-dissolve">
          <button
            type="button"
            onClick={handleOpen}
            className="w-full text-left bg-slate-900 text-white rounded-2xl p-3.5 shadow-2xl border border-slate-800 flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-xl bg-rose-600 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold truncate">{livePopup.title}</p>
              <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{livePopup.message}</p>
            </div>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[9990] bg-black/40 flex items-start justify-center p-4 pt-[max(calc(env(safe-area-inset-top)+3.5rem),4.5rem)]">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-dissolve">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-rose-600" />
                <span className="text-sm font-extrabold text-slate-900">Notifications</span>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="py-10 text-center space-y-1">
                  <Bell className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">No notifications yet</p>
                  <p className="text-[11px] text-slate-400">
                    Updates and offers from Ceova will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => !n.read && markOneRead(n.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      n.read ? 'bg-white' : 'bg-rose-50/50 hover:bg-rose-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{n.title}</p>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 whitespace-pre-line">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
