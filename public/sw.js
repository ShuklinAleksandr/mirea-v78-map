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
  // The fallback viewer links directly to the same SVG it shows inline.
  // Only release-listed floor plans may open as standalone documents.
  const opensPlan =
    releaseRequest && path.startsWith("data/plans/") && path.endsWith(".svg");
  if (
    request.mode === "navigate"
      ? !opensMap && !opensPlan
      : !releaseRequest && !legacyAsset
  )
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
