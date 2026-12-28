/*
 * Service worker Allz — PWA (front only).
 *
 * Stratégie volontairement simple :
 * - pages publiques : réseau d'abord, cache en secours (jamais de page connectée en cache) ;
 * - assets statiques (JS/CSS/images) : cache d'abord, réseau ensuite ;
 * - hors ligne : page /hors-ligne.
 *
 * Les données du catalogue restent gérées par le CMS/backend : rien de métier ici.
 */

const VERSION = 'allz-v2';
const OFFLINE_URL = '/hors-ligne';

/** Pages publiques dont on garde une copie pour la consultation hors ligne. */
const PAGES = ['/', '/boutique', '/bienvenue', OFFLINE_URL];

/** Fichiers indispensables à l'écran hors ligne et à l'installation. */
const ASSETS = ['/icons/icon-192.png', '/icons/icon-512.png', '/images/logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) =>
        Promise.allSettled(
          [...PAGES, ...ASSETS].map((url) => cache.add(new Request(url, { cache: 'reload' }))),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function save(request, response) {
  if (!response || response.status !== 200 || response.type === 'opaque') return;
  const copy = response.clone();
  caches.open(VERSION).then((cache) => cache.put(request, copy));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Jamais de cache pour l'API ni pour les routes privées.
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    const isProtected = [
      '/favoris',
      '/compte',
      '/admin',
      '/livreur',
      '/dropshipper',
      '/comptable',
    ].some((route) => url.pathname === route || url.pathname.startsWith(`${route}/`));
    if (isProtected) return;

    const cacheable = PAGES.includes(url.pathname);

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (cacheable) save(request, response);
          return response;
        })
        .catch(async () => {
          if (cacheable) {
            const cached = await caches.match(request);
            if (cached) return cached;
          }
          const offline = await caches.match(OFFLINE_URL);
          return offline || Response.error();
        }),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest';

  if (!isStatic) return;

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          save(request, response);
          return response;
        }),
    ),
  );
});
