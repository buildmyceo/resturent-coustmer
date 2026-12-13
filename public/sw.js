// Ceova Order (Customer) - Service Worker for Background, Offline Page & Push Notifications
const CACHE_NAME = 'ceova-order-v4';
const OFFLINE_URL = '/offline';

let swCartTimer1 = null;
let swCartTimer2 = null;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll([OFFLINE_URL, '/icon-192.png']))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : undefined))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  if (data.type === 'CANCEL_CART_REMINDER') {
    if (swCartTimer1) {
      clearTimeout(swCartTimer1);
      swCartTimer1 = null;
    }
    if (swCartTimer2) {
      clearTimeout(swCartTimer2);
      swCartTimer2 = null;
    }
    return;
  }

  if (data.type === 'SCHEDULE_CART_REMINDER') {
    if (swCartTimer1) clearTimeout(swCartTimer1);
    if (swCartTimer2) clearTimeout(swCartTimer2);

    const delay1 = Number(data.delayFirstMs || 5000);
    const delay2 = Number(data.delaySecondMs || 120000);

    swCartTimer1 = setTimeout(() => {
      self.registration.showNotification(data.firstTitle || 'Your cravings are waiting!', {
        body: data.firstBody || 'Complete your order now!',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'cart-reminder-5s',
        renotify: true,
        requireInteraction: true,
        vibrate: [300, 150, 300],
        data: { url: '/cart' },
      }).catch(() => {});
    }, delay1);

    swCartTimer2 = setTimeout(() => {
      self.registration.showNotification(data.secondTitle || 'Last reminder: Complete your order', {
        body: data.secondBody || 'Your cart items are still waiting.',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'cart-reminder-2m',
        renotify: true,
        requireInteraction: true,
        vibrate: [300, 150, 300],
        data: { url: '/cart' },
      }).catch(() => {});
    }, delay2);
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(OFFLINE_URL);
        return cached || Response.error();
      })
    );
  }
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Ceova Order';
  const options = {
    body: data.body || 'Your order status has been updated.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: data.url || '/' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
