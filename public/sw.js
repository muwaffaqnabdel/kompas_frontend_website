/* ============================================================================
 * KOMPAS Progressive Web App (PWA) & Web Push Service Worker
 * - Smart offline shell & static asset caching (aman untuk Vite HMR & RBAC)
 * - Web Push notifications + DP 1–4 live call alerts
 * ============================================================================ */

const CACHE_VERSION = 'v4';
const SHELL_CACHE = `kompas-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `kompas-runtime-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  '/offline.html',
  '/manifest.json?v=4',
  '/kompas-icon-192.png?v=4',
  '/kompas-icon.png?v=4',
  '/kompas-logo.png?v=4',
];

const DEV_BYPASS_PREFIXES = [
  '/@vite',
  '/@react-refresh',
  '/@fs',
  '/@id',
  '/src/',
  '/node_modules/',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(SHELL_CACHE);
        await cache.addAll(PRECACHE_URLS);
      } catch (err) {
        // Jangan gagalkan install jika salah satu asset sementara tidak terjangkau
        console.warn('[KOMPAS SW] Precache partial skip:', err);
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ----------------------------------------------------------------------------
// SMART FETCH CACHING (Network-First Navigation + Stale-While-Revalidate Assets)
// ----------------------------------------------------------------------------
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Hanya tangani GET same-origin
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Jangan pernah cache endpoint API (jaga kesegaran live DB, skor, DP & keamanan RBAC)
  if (url.pathname.startsWith('/api/')) return;

  // Jangan pernah ganggu Vite dev HMR
  if (DEV_BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  // 1. Navigasi halaman HTML: Network-First -> fallback SPA shell -> /offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok) {
            const cache = await caches.open(RUNTIME_CACHE);
            cache.put('/', networkRes.clone()).catch(() => {});
          }
          return networkRes;
        } catch {
          const cachedRoot = await caches.match('/');
          if (cachedRoot) return cachedRoot;
          const offlineFallback = await caches.match('/offline.html');
          if (offlineFallback) return offlineFallback;
          return new Response('Anda sedang offline.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // 2. Static production assets (/assets/*, gambar, ikon, font): Stale-While-Revalidate
  const isStaticAsset =
    url.pathname.startsWith('/assets/') ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|ttf|css|js)$/i.test(url.pathname);

  if (isStaticAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME_CACHE);
        const cached = await cache.match(request);

        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.ok && res.type === 'basic') {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkFetch);
          return cached;
        }

        const fresh = await networkFetch;
        if (fresh) return fresh;

        return new Response('', { status: 504 });
      })()
    );
  }
});

// ----------------------------------------------------------------------------
// WEB PUSH NOTIFICATIONS (Panggilan DP 1–4 & Notifikasi Peserta)
// ----------------------------------------------------------------------------
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Panggilan Masuk Pos DP 1',
    body: 'Segera menuju Pos DP 1 (Pengecekan Dokumen) bersama danton dan berkas fisik.',
    tag: 'kompas-dp1-call',
    url: '/dashboard',
    dpOrder: 1,
    forceShow: false,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      const hasVisibleFocusedClient = windowClients.some(
        (client) => client.visibilityState === 'visible' && client.focused
      );

      // Kirim sinyal instan ke tab yang terbuka agar pop-up dalam website langsung muncul tanpa menunggu polling
      for (const client of windowClients) {
        try {
          client.postMessage({
            type: 'KOMPAS_DP_PUSH',
            payload,
          });
        } catch {}
      }

      // Jika pengguna sedang aktif di dalam website & bukan simulasi paksa, biarkan pop-up + getar dalam web yang tampil
      if (hasVisibleFocusedClient && !payload.forceShow) {
        return;
      }

      const options = {
        body: payload.body,
        icon: '/kompas-icon-192.png?v=4',
        badge: '/kompas-icon-192.png?v=4',
        tag: payload.tag || 'kompas-dp-push',
        renotify: true,
        requireInteraction: payload.dpOrder === 1 || Boolean(payload.requireInteraction),
        vibrate:
          payload.dpOrder === 1
            ? [280, 120, 280, 120, 320]
            : [160, 80, 160],
        data: {
          url: payload.url || '/dashboard',
          dpOrder: payload.dpOrder || null,
          participantId: payload.participantId || null,
        },
      };

      await self.registration.showNotification(payload.title, options);
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/dashboard';

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        if ('focus' in client) {
          await client.focus();
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});
