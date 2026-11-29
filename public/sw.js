// The production build supplies offlineRelease, including the actual worker
// chunks, floor data and route graph from the same release as the app shell.
const scope = new URL(self.registration.scope);
const cachePrefix = `mirea-v78-map:${scope.href}:`;
const cacheName = `${cachePrefix}${offlineRelease.version}`;
const shell = new URL("index.html", scope);
const assets = new Set(
  offlineRelease.assets.map((file) => new URL(file, scope).href),
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        await cache.addAll(
          [...assets].map((url) => new Request(url, { cache: "reload" })),
        );
      } catch (error) {
        await caches.delete(cacheName);
        throw error;
      }
    })(),
  );
  // Let existing tabs finish using the previous release before activating this one.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const opensMap =
    request.mode === "navigate" &&
    url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === shell.pathname);
  const asset = opensMap ? shell.href : url.href;
  if (!assets.has(asset)) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(asset, { cacheName });
      return cached || fetch(request);
    })(),
  );
});
