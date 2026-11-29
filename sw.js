const offlineRelease = {"version":"44384c8ceb1f2c3750837e29","assets":["assets/index-B0gCDTMY.js","assets/index-DFRG-l0D.js","assets/index-DKsczE6J.css","assets/nearby-worker-DXeTZixO.js","assets/route-worker-B9Fu7qKh.js","assets/three-pT4hRLR6.js","assets/web-Cp5GhT26.js","assets/web-DdL5XKC3.js","assets/web-YEN-4qFb.js","data/assumptions.json","data/campuses/v-78/v-78-floor0.json","data/campuses/v-78/v-78-floor1.json","data/campuses/v-78/v-78-floor2.json","data/campuses/v-78/v-78-floor3.json","data/campuses/v-78/v-78-floor4.json","data/exterior-context.json","data/exterior-hall.json","data/exterior-overrides.json","data/exterior-shells.json","data/exterior-special.json","data/facade-style.json","data/lidar/report.json","data/manifest.json","data/photo-index.json","data/plans/v-78/v-78-floor0.svg","data/plans/v-78/v-78-floor1.svg","data/plans/v-78/v-78-floor2.svg","data/plans/v-78/v-78-floor3.svg","data/plans/v-78/v-78-floor4.svg","data/routing/v-78.json","data/search-index.json","data/stair-assumptions.json","data/stair-layouts.json","index.html"],"integrity":{"data/assumptions.json":"sha256-WUDORTK12D5/y3yknl92YBPwQqvGr64jJ7P5VmOKByY=","data/campuses/v-78/v-78-floor0.json":"sha256-GWNgmz1S1o8tIMGZnLNBHNb6k1/pfOvV69EmRUxslLU=","data/campuses/v-78/v-78-floor1.json":"sha256-AGYu+vDUTmi6YV4OjLLTp3teikptDq+t6uAFK5CE2nw=","data/campuses/v-78/v-78-floor2.json":"sha256-cHS/baODOCcaRGW/xtue3pwOp14Drv8tBq1FfnGu1Cc=","data/campuses/v-78/v-78-floor3.json":"sha256-E2MsgBead9YxYlel2R3C3bDbMdATtZo4UFb72Dp6arM=","data/campuses/v-78/v-78-floor4.json":"sha256-fSEH4a8BdZvfxYdIduNSZz/Q4MIfj6jqMKLesvVzSFA=","data/exterior-context.json":"sha256-gUIDaPkqdhqHkRxGW/rvcIzNvriExm09/5Yk0QGpq94=","data/exterior-hall.json":"sha256-ieIAFgl1GXoZrHC+k4jx3t9moOpffdpthahcagJ+aDg=","data/exterior-overrides.json":"sha256-+vTjVBj8dGtXrx1RTA4A5Zf3LadjJXB/L1b/dmR3f+o=","data/exterior-shells.json":"sha256-sB+5jCo2lbMywEzhYMivK3ncxY4+gCSJruHuNsbixIc=","data/exterior-special.json":"sha256-s2j39yFon5iDXnRidatSgx9bx+UR74HruPFNfWTauBA=","data/facade-style.json":"sha256-a/lkbeW6VenSacpkEzhxHZdK//dG1zY3kG1YkL0VGE4=","data/lidar/report.json":"sha256-uPi1jVAHgWGAZFk0JbsEwPmC0uPleEtaB0SLoGejOMc=","data/manifest.json":"sha256-DoRh/NqzovGdhatyzCojCMRJBqGCwonwz28URRlFnAA=","data/photo-index.json":"sha256-vmpi8+XZaQvUOIhYqXnswVk0MTmxECyxwDCJbe1t6LY=","data/plans/v-78/v-78-floor0.svg":"sha256-bQaUuuGtLke5aJNBdJyS4e+DuRmWZ2xBIOl9ISSGe+w=","data/plans/v-78/v-78-floor1.svg":"sha256-C9Rq1I651NoTDnS099pRu43bLq3wM8NDlXjwpShsA7k=","data/plans/v-78/v-78-floor2.svg":"sha256-6OinoALkNw9iE7BB+tyS1yRN/DrPnu4S1vSceNOtuCg=","data/plans/v-78/v-78-floor3.svg":"sha256-dCcADMZeu3BQAmz6XmtiEcNG04I35s5n7WfXicPvn04=","data/plans/v-78/v-78-floor4.svg":"sha256-6pFp+fTIwuPNzHe3uP1LJp1EYXgnUwGiozvM5RH6xcs=","data/routing/v-78.json":"sha256-5DAhS6xfH1OpfGe6m8vAEHFDybI9qm8gC24pT4x9e2U=","data/search-index.json":"sha256-L0nDc4lyoidIMKNY17T/umv0awzPNg+Ip7Rt6SxxOhk=","data/stair-assumptions.json":"sha256-9DmSAkD1JFRNR0pMuSgiRP5TKfvpaGCAcjEy+hOHwqc=","data/stair-layouts.json":"sha256-pKmdzMsJr2UbsLZfP0muxuTnRdr/RLFEI5v8P45h/9I=","index.html":"sha256-Hrvx6lcUHMLKE9QRBC3QvREIUxKXfA7Om8oVkJ6R3v8="}};

// The production build supplies the complete release and integrity for mutable files.
const scope = new URL(self.registration.scope);
const cachePrefix = `mirea-v78-map:${scope.href}:`;
const cacheName = `${cachePrefix}${offlineRelease.version}`;
const pinsCache = `${cachePrefix}client-pins`;
const pinsKey = new URL(".client-pins", scope).href;
const shell = new URL("index.html", scope);
const documents = new Set([
  scope.pathname,
  shell.pathname,
  new URL("index", scope).pathname,
]);
// A CDN edge may still serve the preceding index or map under its stable URL.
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
let statePromise;
let activationPromise;
let pendingWrite = Promise.resolve();

function releaseCache(name) {
  return (
    typeof name === "string" &&
    name.startsWith(cachePrefix) &&
    /^[a-f0-9]{24}$/.test(name.slice(cachePrefix.length))
  );
}

function getState() {
  return (statePromise ??= (async () => {
    const saved = await caches.match(pinsKey, { cacheName: pinsCache });
    const state = (await saved?.json()) || {};
    return {
      active: state.active,
      pins: new Map(state.pins),
      retired: new Set(state.retired),
    };
  })());
}

function saveState(state) {
  const write = pendingWrite.then(async () => {
    const cache = await caches.open(pinsCache);
    await cache.put(
      pinsKey,
      new Response(
        JSON.stringify({
          active: state.active,
          pins: [...state.pins],
          retired: [...state.retired],
        }),
      ),
    );
  });
  pendingWrite = write.catch(() => {});
  return write;
}

function isDocument(url) {
  return url.origin === scope.origin && documents.has(url.pathname);
}

function assetPath(url) {
  if (
    url.origin !== scope.origin ||
    url.search ||
    !url.pathname.startsWith(scope.pathname)
  )
    return "";
  return url.pathname.slice(scope.pathname.length);
}

function isMapClient(client) {
  const url = new URL(client.url);
  return (
    (client.type === "window" && isDocument(url)) ||
    (client.type === "worker" &&
      /^assets\/(route|nearby)-worker-[^/]+\.js$/.test(assetPath(url)))
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const alreadyStored = (await caches.keys()).includes(cacheName);
      const cache = await caches.open(cacheName);
      try {
        await cache.addAll([...assets.values()]);
      } catch (error) {
        if (!alreadyStored) await caches.delete(cacheName);
        throw error;
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  activationPromise = (async () => {
    const state = await getState();
    const names = await caches.keys();
    // Before the first rolling update, the old worker retained only its active
    // cache plus any cache prepared later by a waiting worker.
    const previous =
      (releaseCache(state.active) && state.active) ||
      names.slice(0, names.indexOf(cacheName)).find(releaseCache);
    // SkipWaiting already transferred previously controlled clients. Snapshot
    // them before claim() so an uncontrolled new page is not stamped as old.
    const clients = (await self.clients.matchAll({ type: "all" })).filter(
      isMapClient,
    );
    const pins = new Map();
    for (const client of clients) {
      const release = state.pins.get(client.id) || previous;
      if (release && release !== cacheName) pins.set(client.id, release);
    }
    if (previous && previous !== cacheName) state.retired.add(previous);
    state.active = cacheName;
    state.pins = pins;
    state.retired.delete(cacheName);
    await saveState(state);

    const inUse = new Set(pins.values());
    const unused = [...state.retired].filter((name) => !inUse.has(name));
    // Only retire releases we know were active. An untracked scoped cache may
    // already be staging a newer deployment.
    if (
      unused.length &&
      !self.registration.installing &&
      !self.registration.waiting
    ) {
      for (const name of unused) {
        await caches.delete(name);
        state.retired.delete(name);
      }
      await saveState(state);
    }

    await self.clients.claim();
    // controllerchange may reach the old page before its pin is committed.
    // Send the notice after activation has recorded the old release.
    for (const client of clients)
      if (client.type === "window" && pins.has(client.id))
        client.postMessage({
          type: "MAP_RELEASE_READY",
          version: offlineRelease.version,
        });
  })();
  event.waitUntil(activationPromise);
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const opensMap = request.mode === "navigate" && isDocument(url);
  const releaseRequest = assets.get(opensMap ? shell.href : url.href);
  const path = assetPath(url);
  const legacyAsset =
    path.startsWith("assets/") ||
    (path.startsWith("data/") && !path.startsWith("data/photos/"));
  if (request.mode === "navigate" ? !opensMap : !releaseRequest && !legacyAsset)
    return;

  event.respondWith(
    (async () => {
      const state = await getState();
      const previous = !opensMap && state.pins.get(event.clientId);
      if (previous) {
        const revised = new URL(url);
        if (url.href === shell.href || path.startsWith("data/"))
          revised.searchParams.set(
            "revision",
            previous.slice(cachePrefix.length),
          );
        const cached =
          (await caches.match(revised.href, { cacheName: previous })) ||
          (revised.href !== url.href &&
            (await caches.match(url.href, { cacheName: previous })));
        if (cached) {
          if (request.destination === "worker" && event.resultingClientId) {
            state.pins.set(event.resultingClientId, previous);
            await saveState(state);
          }
          return cached;
        }
        // A missing old managed asset cannot be replaced with current release data.
        if (releaseRequest) return Response.error();
        return fetch(request);
      }
      if (!releaseRequest) return fetch(request);
      const cached = await caches.match(releaseRequest.url, { cacheName });
      return cached || fetch(releaseRequest);
    })(),
  );
});

self.addEventListener("message", (event) => {
  const client = event.source;
  const { type, version } = event.data || {};
  if (
    type !== "CHECK_MAP_RELEASE" ||
    typeof version !== "string" ||
    !/^[a-f0-9]{24}$/.test(version) ||
    client?.type !== "window" ||
    !isDocument(new URL(client.url))
  )
    return;

  event.waitUntil(
    (async () => {
      await activationPromise;
      const state = await getState();
      if (state.active !== cacheName) return;
      const reported = `${cachePrefix}${version}`;
      if (reported === cacheName) {
        if (state.pins.delete(client.id)) await saveState(state);
        return;
      }
      const knownOlder = state.retired.has(reported);
      // A network shell can be newer than the active worker while installation
      // is in progress. Once settled, use the verified release for unknown shells.
      if (
        !knownOlder &&
        (self.registration.installing || self.registration.waiting)
      )
        return;
      if (
        knownOlder &&
        state.pins.get(client.id) !== reported &&
        (await caches.has(reported))
      ) {
        state.pins.set(client.id, reported);
        await saveState(state);
      }
      client.postMessage({
        type: "MAP_RELEASE_READY",
        version: offlineRelease.version,
      });
    })(),
  );
});
