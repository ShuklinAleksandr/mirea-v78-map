// The production build supplies offlineRelease, including the actual worker
// chunks, floor data and route graph from the same release as the app shell.
const scope = new URL(self.registration.scope);
const cachePrefix = `mirea-v78-map:${scope.href}:`;
const cacheName = `${cachePrefix}${offlineRelease.version}`;
const shell = new URL("index.html", scope);
// A CDN edge may still serve the preceding index or map under its stable URL.
// Download and verify each mutable asset at its release URL before activation.
const assets = new Map(
  offlineRelease.assets.map((file) => {
    const url = new URL(file, scope);
    const canonical = url.href;
    const integrity = offlineRelease.integrity[file];
    if (integrity) url.searchParams.set("revision", offlineRelease.version);
    return [
      canonical,
      new Request(url.href, { cache: "reload", integrity: integrity || "" }),
    ];
  }),
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        await cache.addAll([...assets.values()]);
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
  const releaseRequest = assets.get(asset);
  if (!releaseRequest) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(releaseRequest.url, { cacheName });
      return cached || fetch(releaseRequest);
    })(),
  );
});
