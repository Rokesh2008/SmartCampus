const STATIC_CACHE = "smart-campus-static-v2";
const API_CACHE = "smart-campus-api-v2";
const TILE_CACHE = "smart-campus-tiles-v2";

const ASSETS_TO_CACHE = [
  "/",
  "/manifest.json",
  "/favicon.png",
];

// The service worker keeps the smart campus dashboard demoable even without network access.
// It caches app shell assets, smart-campus APIs, and third-party map tiles on a best-effort basis.

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(ASSETS_TO_CACHE)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => ![STATIC_CACHE, API_CACHE, TILE_CACHE].includes(key))
          .map((key) => caches.delete(key)),
      ),
    ),
  );
  self.clients.claim();
});

async function networkThenCache(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw new Error("Offline and no cached response available.");
  }
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (event.request.method !== "GET") return;

  if (
    url.pathname.startsWith("/api/locations") ||
    url.pathname.startsWith("/api/paths") ||
    url.pathname.startsWith("/api/smart-campus")
  ) {
    event.respondWith(networkThenCache(event.request, API_CACHE));
    return;
  }

  if (
    url.hostname.includes("tile.openstreetmap.org") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".jpg")
  ) {
    event.respondWith(networkThenCache(event.request, TILE_CACHE));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, response.clone()));
        }
        return response;
      });
    }),
  );
});
