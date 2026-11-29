const offlineRelease = {"version":"795a20cc63ddf586683cd8fd","assets":["assets/index-CPcZOutg.css","assets/index-DrQHnnjR.js","assets/index-_bAmvb6-.js","assets/nearby-worker-DXeTZixO.js","assets/route-worker-DWiEbR59.js","assets/three-bTOEtXEg.js","assets/web-7taEaDPg.js","assets/web-BsYl06Hd.js","assets/web-DRdLeb6D.js","data/assumptions.json","data/campuses/v-78/v-78-floor0.json","data/campuses/v-78/v-78-floor1.json","data/campuses/v-78/v-78-floor2.json","data/campuses/v-78/v-78-floor3.json","data/campuses/v-78/v-78-floor4.json","data/exterior-context.json","data/exterior-hall.json","data/exterior-overrides.json","data/exterior-shells.json","data/exterior-special.json","data/facade-style.json","data/lidar/report.json","data/manifest.json","data/photo-index.json","data/plans/v-78/v-78-floor0.svg","data/plans/v-78/v-78-floor1.svg","data/plans/v-78/v-78-floor2.svg","data/plans/v-78/v-78-floor3.svg","data/plans/v-78/v-78-floor4.svg","data/routing/v-78.json","data/search-index.json","data/stair-assumptions.json","data/stair-layouts.json","index.html"]};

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
