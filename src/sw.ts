export interface PrecacheManifestEntry {
  url: string;
  revision: string | null;
}

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwFetchEvent extends SwExtendableEvent {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface SwPushEvent extends SwExtendableEvent {
  data: {
    json(): unknown;
    text(): string;
  } | null;
}

interface SwNotificationLike {
  data?: {url?: unknown};
  close(): void;
}

interface SwNotificationEvent extends SwExtendableEvent {
  notification: SwNotificationLike;
}

interface SwWindowClient {
  url: string;
  focused?: boolean;
  focus(): Promise<SwWindowClient>;
  navigate?(url: string): Promise<SwWindowClient | null>;
}

interface SwScope {
  __WB_MANIFEST: Array<PrecacheManifestEntry | string>;
  location: Location;
  registration: {
    showNotification(title: string, options?: NotificationOptions): Promise<void>;
  };
  clients: {
    claim(): Promise<void>;
    matchAll(options?: {type?: 'window'; includeUncontrolled?: boolean}): Promise<SwWindowClient[]>;
    openWindow(url: string): Promise<SwWindowClient | null>;
  };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'install' | 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void;
  addEventListener(type: 'push', listener: (event: SwPushEvent) => void): void;
  addEventListener(type: 'notificationclick', listener: (event: SwNotificationEvent) => void): void;
}

declare global {
  interface Window {
    __WB_MANIFEST?: Array<PrecacheManifestEntry | string>;
  }
}

const sw = self as unknown as SwScope;

const PRECACHE_NAME = 'placefest-precache-v1';
const PAGES_CACHE = 'pages-cache';
const EVENTS_API_CACHE = 'events-api-cache';
const FONTS_CACHE = 'google-fonts-cache';
const ALLOWED_CACHES = new Set([PRECACHE_NAME, PAGES_CACHE, EVENTS_API_CACHE, FONTS_CACHE]);

const RAW_MANIFEST = self.__WB_MANIFEST || [];
const PRECACHE_URLS = Array.from(
  new Set(
    RAW_MANIFEST.map((entry) => {
      const rawUrl = typeof entry === 'string' ? entry : entry.url;
      return rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
    }).filter((url) => !url.includes('/assets/aistudio/')),
  ),
);
const PRECACHE_SET = new Set(PRECACHE_URLS);

function sanitizeSameOriginUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return '/';
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  if (/[\r\n]/.test(trimmed)) return '/';
  return trimmed;
}

async function networkFirstWithCache(
  request: Request,
  cacheName: string,
  timeoutMs: number,
  fallbackUrl?: string,
): Promise<Response> {
  const cache = await caches.open(cacheName);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(request, {signal: controller.signal});
    if (response && (response.status === 200 || response.type === 'opaque')) {
      void cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const precache = await caches.open(PRECACHE_NAME);
      const offline = (await precache.match(fallbackUrl)) || (await caches.match(fallbackUrl));
      if (offline) return offline;
    }
    throw new Error('Network error and no cached response');
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(request: Request, cacheName: string): Promise<Response> {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && (response.status === 200 || response.type === 'opaque')) {
    void cache.put(request, response.clone());
  }
  return response;
}

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, {cache: 'reload'})).catch(() => undefined),
          ),
        ),
      )
      .then(() => sw.skipWaiting()),
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ALLOWED_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => sw.clients.claim()),
  );
});

sw.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;

  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (request.mode === 'navigate' && url.origin === sw.location.origin) {
    event.respondWith(networkFirstWithCache(request, PAGES_CACHE, 5000, '/offline.html'));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(request, FONTS_CACHE));
    return;
  }

  if (url.origin === sw.location.origin && /^\/api\/v1\/events/i.test(url.pathname)) {
    event.respondWith(networkFirstWithCache(request, EVENTS_API_CACHE, 8000));
    return;
  }

  if (url.origin === sw.location.origin && PRECACHE_SET.has(url.pathname)) {
    event.respondWith(cacheFirst(request, PRECACHE_NAME));
  }
});

sw.addEventListener('push', (event) => {
  let title = 'PlaceFest';
  let body = 'У вас новое уведомление';
  let targetUrl = '/';
  let tag = 'placefest-push';

  if (event.data) {
    try {
      const parsed = event.data.json() as {
        title?: unknown;
        body?: unknown;
        url?: unknown;
        tag?: unknown;
      };
      if (typeof parsed?.title === 'string' && parsed.title.trim()) {
        title = parsed.title.trim().slice(0, 120);
      }
      if (typeof parsed?.body === 'string' && parsed.body.trim()) {
        body = parsed.body.trim().slice(0, 320);
      }
      targetUrl = sanitizeSameOriginUrl(parsed?.url);
      if (typeof parsed?.tag === 'string' && parsed.tag.trim()) {
        tag = parsed.tag.trim().slice(0, 80);
      }
    } catch {
      const rawText = event.data.text();
      if (rawText && rawText.trim()) {
        body = rawText.trim().slice(0, 320);
      }
    }
  }

  event.waitUntil(
    sw.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag,
      renotify: Boolean(tag),
      data: {url: targetUrl},
    } as NotificationOptions),
  );
});

sw.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const safePath = sanitizeSameOriginUrl(event.notification.data?.url);
  const targetUrl = new URL(safePath, sw.location.origin).href;

  event.waitUntil(
    sw.clients
      .matchAll({type: 'window', includeUncontrolled: true})
      .then((windowClients) => {
        for (const client of windowClients) {
          try {
            if (new URL(client.url).origin === sw.location.origin) {
              if (typeof client.navigate === 'function' && client.url !== targetUrl) {
                void client.navigate(targetUrl);
              }
              return client.focus();
            }
          } catch {
            // ignore malformed client URL
          }
        }
        return sw.clients.openWindow(targetUrl);
      }),
  );
});
