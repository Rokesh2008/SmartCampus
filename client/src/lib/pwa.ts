export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    if (import.meta.env.DEV) {
      navigator.serviceWorker.getRegistrations()
        .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
        .then(() => {
          console.log('[PWA] Development mode detected. Existing service workers were unregistered.');
        })
        .catch((err) => {
          console.error('[PWA] Failed to unregister service workers in development: ', err);
        });
      return;
    }

    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('[PWA] ServiceWorker registration successful with scope: ', registration.scope);
      })
      .catch((err) => {
        console.error('[PWA] ServiceWorker registration failed: ', err);
      });
  });
}

export function clearDevelopmentCaches() {
  if (!import.meta.env.DEV || !('caches' in window)) return;

  caches.keys()
    .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
    .then(() => {
      console.log('[PWA] Development caches cleared.');
    })
    .catch((err) => {
      console.error('[PWA] Failed to clear development caches: ', err);
    });
}
