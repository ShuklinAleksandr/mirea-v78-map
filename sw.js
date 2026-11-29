const offlineRelease = {"version":"060486ba7e4965ba3d49b5ba","assets":["assets/index-B9g4BvNH.css","assets/index-BQksIlfh.js","assets/index-K1iZEb30.js","assets/nearby-worker-DXeTZixO.js","assets/route-worker-B9Fu7qKh.js","assets/three-pT4hRLR6.js","assets/web-C_4nM16g.js","assets/web-Dro-qCC1.js","assets/web-aoQXAef9.js","data/assumptions.json","data/campuses/v-78/v-78-floor0.json","data/campuses/v-78/v-78-floor1.json","data/campuses/v-78/v-78-floor2.json","data/campuses/v-78/v-78-floor3.json","data/campuses/v-78/v-78-floor4.json","data/exterior-context.json","data/exterior-hall.json","data/exterior-overrides.json","data/exterior-shells.json","data/exterior-special.json","data/facade-style.json","data/lidar/report.json","data/manifest.json","data/photo-index.json","data/plans/v-78/v-78-floor0.svg","data/plans/v-78/v-78-floor1.svg","data/plans/v-78/v-78-floor2.svg","data/plans/v-78/v-78-floor3.svg","data/plans/v-78/v-78-floor4.svg","data/routing/v-78.json","data/search-index.json","data/stair-assumptions.json","data/stair-layouts.json","index.html"],"integrity":{"data/assumptions.json":"sha256-WUDORTK12D5/y3yknl92YBPwQqvGr64jJ7P5VmOKByY=","data/campuses/v-78/v-78-floor0.json":"sha256-GWNgmz1S1o8tIMGZnLNBHNb6k1/pfOvV69EmRUxslLU=","data/campuses/v-78/v-78-floor1.json":"sha256-AGYu+vDUTmi6YV4OjLLTp3teikptDq+t6uAFK5CE2nw=","data/campuses/v-78/v-78-floor2.json":"sha256-cHS/baODOCcaRGW/xtue3pwOp14Drv8tBq1FfnGu1Cc=","data/campuses/v-78/v-78-floor3.json":"sha256-E2MsgBead9YxYlel2R3C3bDbMdATtZo4UFb72Dp6arM=","data/campuses/v-78/v-78-floor4.json":"sha256-fSEH4a8BdZvfxYdIduNSZz/Q4MIfj6jqMKLesvVzSFA=","data/exterior-context.json":"sha256-gUIDaPkqdhqHkRxGW/rvcIzNvriExm09/5Yk0QGpq94=","data/exterior-hall.json":"sha256-ieIAFgl1GXoZrHC+k4jx3t9moOpffdpthahcagJ+aDg=","data/exterior-overrides.json":"sha256-+vTjVBj8dGtXrx1RTA4A5Zf3LadjJXB/L1b/dmR3f+o=","data/exterior-shells.json":"sha256-sB+5jCo2lbMywEzhYMivK3ncxY4+gCSJruHuNsbixIc=","data/exterior-special.json":"sha256-s2j39yFon5iDXnRidatSgx9bx+UR74HruPFNfWTauBA=","data/facade-style.json":"sha256-a/lkbeW6VenSacpkEzhxHZdK//dG1zY3kG1YkL0VGE4=","data/lidar/report.json":"sha256-uPi1jVAHgWGAZFk0JbsEwPmC0uPleEtaB0SLoGejOMc=","data/manifest.json":"sha256-DoRh/NqzovGdhatyzCojCMRJBqGCwonwz28URRlFnAA=","data/photo-index.json":"sha256-vmpi8+XZaQvUOIhYqXnswVk0MTmxECyxwDCJbe1t6LY=","data/plans/v-78/v-78-floor0.svg":"sha256-bQaUuuGtLke5aJNBdJyS4e+DuRmWZ2xBIOl9ISSGe+w=","data/plans/v-78/v-78-floor1.svg":"sha256-C9Rq1I651NoTDnS099pRu43bLq3wM8NDlXjwpShsA7k=","data/plans/v-78/v-78-floor2.svg":"sha256-6OinoALkNw9iE7BB+tyS1yRN/DrPnu4S1vSceNOtuCg=","data/plans/v-78/v-78-floor3.svg":"sha256-dCcADMZeu3BQAmz6XmtiEcNG04I35s5n7WfXicPvn04=","data/plans/v-78/v-78-floor4.svg":"sha256-6pFp+fTIwuPNzHe3uP1LJp1EYXgnUwGiozvM5RH6xcs=","data/routing/v-78.json":"sha256-5DAhS6xfH1OpfGe6m8vAEHFDybI9qm8gC24pT4x9e2U=","data/search-index.json":"sha256-L0nDc4lyoidIMKNY17T/umv0awzPNg+Ip7Rt6SxxOhk=","data/stair-assumptions.json":"sha256-9DmSAkD1JFRNR0pMuSgiRP5TKfvpaGCAcjEy+hOHwqc=","data/stair-layouts.json":"sha256-pKmdzMsJr2UbsLZfP0muxuTnRdr/RLFEI5v8P45h/9I=","index.html":"sha256-iplPHQFWtvrLvsA/hYr/7NZpg8uKUW3tGqrBYfNBw0s="}};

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
