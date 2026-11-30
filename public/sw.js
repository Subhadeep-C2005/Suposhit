/**
 * SUPOSHIT – Progressive Web App Service Worker
 * Version: v1.0.1
 * 
 * Strict Privacy & Architectural Mandates:
 * 1. FRONTEND NAVIGATION REQUESTS:
 *    - All client-side SPA navigation routes (e.g. /, /overview, /children,
 *      /children/:id, /measurements, /supervisor) serve the cached application
 *      shell (/index.html) when offline.
 * 2. BACKEND API REQUESTS:
 *    - All backend API endpoints (/api/*) strictly bypass Cache Storage.
 *    - When offline, returns an explicit HTTP 503 JSON notification that
 *      sensitive medical records require live connectivity.
 * 3. AUTHENTICATED & SENSITIVE REQUESTS:
 *    - Requests carrying Authorization / tokens or mutating methods (POST/PUT/DELETE)
 *      are strictly excluded from Cache Storage.
 * 4. STATIC ASSETS:
 *    - Essential UI assets (JS bundles, CSS, icons, fonts) are cached for offline shell boot.
 */

const CACHE_NAME = 'suposhit-app-shell-v1.0.1';

// Essential static application shell resources required for offline app boot
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/icons/apple-touch-icon-180x180.png',
];

/**
 * Identify frontend SPA navigation requests.
 * Direct browser address bar entries, reloads, and page loads for any client route
 * must be served the application shell (/index.html).
 */
function isFrontendNavigation(request) {
  return request.mode === 'navigate' ||
    (request.method === 'GET' && request.headers.get('accept')?.includes('text/html'));
}

/**
 * Identify backend API endpoints or dynamic data requests.
 * These queries must NEVER enter Cache Storage.
 */
function isBackendApiRequest(request) {
  const url = new URL(request.url);
  return url.pathname.startsWith('/api/') ||
    url.pathname.includes('/api/') ||
    request.headers.get('accept')?.includes('application/json');
}

/**
 * Identify requests with credentials, mutations, or sensitive medical payloads.
 * Strictly forbidden from entering Cache Storage.
 */
function isSensitiveOrDisallowed(request) {
  // Only GET requests can ever be cached
  if (request.method !== 'GET') {
    return true;
  }

  // Requests carrying auth headers must never be cached
  if (request.headers.has('Authorization') || request.headers.has('x-auth-token')) {
    return true;
  }

  const url = new URL(request.url);

  // Sensitive paths that represent data queries
  const sensitiveDataPatterns = [
    /\/auth\//i,
    /\/login/i,
    /\/session/i,
    /\/token/i,
    /\/supervisor\/data/i,
    /\/patient/i,
    /\/records\//i,
    /\/growth-assessment\//i,
  ];

  for (const pattern of sensitiveDataPatterns) {
    if (pattern.test(url.pathname)) {
      return true;
    }
  }

  return false;
}

// ----------------------------------------------------------------------------
// 1. Service Worker Installation
// ----------------------------------------------------------------------------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[PWA ServiceWorker] Pre-cache warning for non-essential asset:', err);
      });
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// ----------------------------------------------------------------------------
// 2. Service Worker Activation & Cache Cleanup
// ----------------------------------------------------------------------------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log('[PWA ServiceWorker] Purging stale application cache:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// ----------------------------------------------------------------------------
// 3. Request Interception & Caching Strategies
// ----------------------------------------------------------------------------
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // CATEGORY 1: FRONTEND SPA NAVIGATION (Direct Reloads & Deep Links)
  // Network-First with Fallback to Cached Application Shell (/index.html)
  // This applies to ALL client routes: /, /overview, /children, /children/:id,
  // /measurements, /supervisor, etc.
  if (isFrontendNavigation(request)) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', responseClone);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          // When offline, serve the cached SPA application shell
          const cachedShell = (await caches.match('/index.html')) || (await caches.match('/'));
          if (cachedShell) {
            return cachedShell;
          }
          return new Response(
            '<!doctype html><html><head><title>SUPOSHIT Offline</title></head><body><h1>SUPOSHIT Offline Shell</h1><p>Please connect to the internet to initialize application cache.</p></body></html>',
            { headers: { 'Content-Type': 'text/html' } }
          );
        })
    );
    return;
  }

  // CATEGORY 2: BACKEND API & SENSITIVE DATA (Strictly Excluded from Cache Storage)
  // Live network only; never enters Cache Storage
  if (isBackendApiRequest(request) || isSensitiveOrDisallowed(request)) {
    event.respondWith(
      fetch(request).catch(() => {
        // Return clear, privacy-safe synthetic offline response for API calls
        return new Response(
          JSON.stringify({
            offline: true,
            error: 'Offline: Network connectivity required. Medical records and child data are strictly excluded from browser Cache Storage.',
          }),
          {
            status: 503,
            statusText: 'Service Unavailable (Offline)',
            headers: { 'Content-Type': 'application/json' },
          }
        );
      })
    );
    return;
  }

  // CATEGORY 3: STATIC APPLICATION ASSETS (Vite bundles, CSS, JS, fonts, icons)
  // Cache-First with Stale-While-Revalidate
  const isStaticAsset =
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/assets/') ||
     url.pathname.startsWith('/icons/') ||
     url.pathname.endsWith('.js') ||
     url.pathname.endsWith('.css') ||
     url.pathname.endsWith('.svg') ||
     url.pathname.endsWith('.png') ||
     url.pathname.endsWith('.woff2') ||
     url.pathname.endsWith('.webmanifest'));

  const isFontAsset =
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com';

  if (isStaticAsset || isFontAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseClone);
              });
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // Default: pass through to standard network fetch
  event.respondWith(fetch(request));
});

// ----------------------------------------------------------------------------
// 4. Client Communication & Updates
// ----------------------------------------------------------------------------
self.addEventListener('message', (event) => {
  if (event.data) {
    if (event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
    if (event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
      event.ports[0].postMessage({ version: CACHE_NAME });
    }
  }
});
