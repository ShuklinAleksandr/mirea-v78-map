import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { build } from "vite";
import { offlineMapPlugin } from "../scripts/lib/offline-map.mjs";

const workerTemplate = await readFile(
  new URL("../public/sw.js", import.meta.url),
);

const scope = "https://example.test/mirea-v78-map/";
const cachePrefix = `mirea-v78-map:${scope}:`;
const revision = (file, version) => `${scope}${file}?revision=${version}`;
const routeData = "data/routing.json";
const index = "index.html";
const body = (value) => new Response(value);
const unrelated = [
  "unrelated-site",
  "mirea-v78-map:https://example.test/other-map/:previous",
  "mirea-v78-map-v1",
];

function release(version) {
  const entry = `assets/index-${version}.js`;
  const worker = `assets/route-worker-${version}.js`;
  return {
    version,
    entry,
    worker,
    assets: [index, routeData, entry, worker],
    integrity: {
      [index]: "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      [routeData]: "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    },
  };
}

function workerEnvironment() {
  const entries = new Map(unrelated.map((name) => [name, new Map()]));
  const clients = new Map();
  const calls = [];
  const registration = { scope };
  let activeVersion;
  const state = {
    downloads: [],
    async fetch() {
      throw new Error("offline");
    },
  };
  const urlOf = (request) => request.url || request;
  const requestOf = (request) =>
    request instanceof Request ? request : new Request(urlOf(request));
  const cacheKey = (stored, request, options) => {
    const url = urlOf(request);
    if (!options?.ignoreSearch) return url;
    const canonical = (value) => value.split("?")[0];
    return [...stored.keys()].find(
      (storedUrl) => canonical(storedUrl) === canonical(url),
    );
  };
  function cache(stored) {
    return {
      async addAll(requests) {
        const pending = new Map();
        for (const input of requests) {
          const request = requestOf(input);
          state.downloads.push(request);
          const response = await state.fetch(request);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          pending.set(request.url, response.clone());
        }
        for (const [url, response] of pending) stored.set(url, response);
      },
      async match(request, options) {
        return stored.get(cacheKey(stored, request, options))?.clone();
      },
      async put(request, response) {
        stored.set(urlOf(request), response.clone());
      },
      async keys() {
        return [...stored.keys()].map((url) => new Request(url));
      },
      async delete(request, options) {
        return stored.delete(cacheKey(stored, request, options));
      },
    };
  }
  const caches = {
    keys: async () => [...entries.keys()],
    has: async (name) => entries.has(name),
    delete: async (name) => entries.delete(name),
    async open(name) {
      if (!entries.has(name)) entries.set(name, new Map());
      return cache(entries.get(name));
    },
    async match(request, { cacheName, ...options } = {}) {
      if (cacheName && !entries.has(cacheName)) return undefined;
      const stores = cacheName ? [entries.get(cacheName)] : entries.values();
      for (const store of stores) {
        const response = await cache(store).match(request, options);
        if (response) return response;
      }
    },
  };

  function boot(revisionMetadata) {
    const events = new Map();
    vm.runInNewContext(
      `const offlineRelease = ${JSON.stringify(revisionMetadata)};\n${workerTemplate}`,
      {
        URL,
        Request,
        Response,
        caches,
        fetch: (request) => state.fetch(request),
        self: {
          registration,
          clients: {
            async claim() {
              calls.push("claim");
              for (const client of clients.values())
                if (client.url.startsWith(scope))
                  client.controller = revisionMetadata.version;
            },
            async matchAll({
              type = "window",
              includeUncontrolled = false,
            } = {}) {
              return [...clients.values()].filter(
                (client) =>
                  (type === "all" || type === client.type) &&
                  (includeUncontrolled ||
                    client.controller === revisionMetadata.version),
              );
            },
            get: async (id) => clients.get(id),
          },
          skipWaiting: async () => calls.push("skipWaiting"),
          addEventListener: (name, handler) => events.set(name, handler),
        },
      },
    );

    function dispatch(name, args) {
      const lifetime = [];
      let response;
      events.get(name)({
        ...args,
        waitUntil: (promise) => lifetime.push(promise),
        respondWith(promise) {
          response = promise;
          lifetime.push(promise);
        },
      });
      return { response, done: Promise.all(lifetime) };
    }

    return {
      lifecycle(name, args) {
        if (name === "activate") {
          // skipWaiting moves controlled clients to the new registration's
          // active worker before its activate event. Claim handles the rest.
          for (const client of clients.values())
            if (client.controller) client.controller = revisionMetadata.version;
          activeVersion = revisionMetadata.version;
        }
        return dispatch(name, args).done;
      },
      fetch(file, options = {}) {
        const {
          mode = "cors",
          method = "GET",
          destination = "",
          clientId = "",
          resultingClientId = "",
        } = options;
        const { response, done } = dispatch("fetch", {
          request: {
            url: new URL(file, scope).href,
            method,
            mode,
            destination,
          },
          clientId,
          resultingClientId,
        });
        if (!response) return undefined;
        return done.then(async () => {
          const value = await response;
          if (value.type === "error")
            throw new TypeError("service worker returned an error response");
          return value.text();
        });
      },
    };
  }

  async function seed(metadata, { canonical = false } = {}) {
    if (!activeVersion) {
      activeVersion = metadata.version;
      for (const client of clients.values())
        if (client.url.startsWith(scope)) client.controller = activeVersion;
    }
    const target = await caches.open(cachePrefix + metadata.version);
    for (const file of metadata.assets) {
      const url =
        canonical || !metadata.integrity[file]
          ? new URL(file, scope).href
          : revision(file, metadata.version);
      await target.put(url, body(`${metadata.version} ${file}`));
    }
  }

  function addClient(
    id,
    { file = "", type = "window", controlled = true } = {},
  ) {
    const messages = [];
    const url = new URL(file, scope).href;
    const client = {
      id,
      type,
      url,
      controller:
        controlled && url.startsWith(scope) ? activeVersion : undefined,
      messages,
      postMessage: (message) => messages.push(structuredClone(message)),
    };
    clients.set(id, client);
    return client;
  }

  return {
    state,
    boot,
    entries,
    calls,
    registration,
    clients,
    seed,
    addClient,
  };
}

test("the offline release includes Vite's hashed workers and current campus data", async (t) => {
  const root = await mkdtemp(
    path.join(await realpath(os.tmpdir()), "mirea-offline-test-"),
  );
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "public/data/photos"), { recursive: true });
  const put = (file, contents) => writeFile(path.join(root, file), contents);
  await put(
    "index.html",
    '<!doctype html><html><head><title>Map</title></head><body><script type="module" src="./entry.js"></script></body></html>',
  );
  await put(
    "entry.js",
    'window.route = new Worker(new URL("route-worker.js", import.meta.url), { type: "module" });',
  );
  await put("route-worker.js", 'self.postMessage("ready");');
  await put("public/sw.js", workerTemplate);
  await put("public/data/routing.json", '{"revision":1}');
  await put("public/data/photos/archive.jpg", "archive");
  const run = async () => {
    await build({
      root,
      configFile: false,
      base: "/mirea-v78-map/",
      logLevel: "silent",
      plugins: [offlineMapPlugin()],
    });
    const [source, shell] = await Promise.all(
      ["sw.js", index].map((file) =>
        readFile(path.join(root, "dist", file), "utf8"),
      ),
    );
    const release = JSON.parse(
      vm.runInNewContext(
        `${source.split("\n")[0]}\nJSON.stringify(offlineRelease)`,
      ),
    );
    return { release, shell };
  };
  const { release, shell } = await run();
  const { assets, version, integrity } = release;
  assert.match(version, /^[a-f0-9]{24}$/);
  assert.ok(assets.includes("data/routing.json"));
  assert.ok(assets.includes("index.html"));
  const marker = `  <meta name="map-release" content="${version}" />\n`;
  assert.ok(shell.includes(`${marker}</head>`));
  assert.equal(shell.match(/name="map-release"/g).length, 1);
  assert.equal(
    integrity[index],
    "sha256-" + createHash("sha256").update(shell).digest("base64"),
  );
  assert.match(integrity["data/routing.json"], /^sha256-/);
  assert.ok(assets.some((file) => /^assets\/route-worker-.*\.js$/.test(file)));
  assert.ok(assets.some((file) => /^assets\/index-.*\.js$/.test(file)));
  assert.ok(!assets.includes("data/photos/archive.jpg"));
  const revision = createHash("sha256").update(workerTemplate);
  for (const asset of assets) {
    const bytes =
      asset === index
        ? shell.replace(marker, "")
        : await readFile(path.join(root, "dist", asset));
    revision
      .update(`${asset}\0`)
      .update(createHash("sha256").update(bytes).digest());
  }
  assert.equal(version, revision.digest("hex").slice(0, 24));
  assert.deepEqual(await run(), { release, shell });

  await put("public/data/routing.json", '{"revision":2}');
  const updated = await run();
  assert.notEqual(
    updated.release.version,
    version,
    "data-only changes publish a new worker",
  );
  assert.deepEqual(updated.release.assets, assets);
  assert.ok(updated.shell.includes(`content="${updated.release.version}"`));
  assert.equal(
    updated.release.integrity[index],
    "sha256-" + createHash("sha256").update(updated.shell).digest("base64"),
  );
});

function networkFor(metadata) {
  return async (request) => {
    const file = new URL(request.url || request).pathname.slice(
      new URL(scope).pathname.length,
    );
    assert.ok(metadata.assets.includes(file), `unknown asset ${file}`);
    return body(`${metadata.version} ${file}`);
  };
}

test("installation completes the versioned download before asking to activate", async () => {
  const previous = release("a".repeat(24));
  const candidate = release("b".repeat(24));
  const env = workerEnvironment();
  await env.seed(previous);
  env.addClient("old-tab");
  const started = Promise.withResolvers();
  const finished = Promise.withResolvers();
  const provide = networkFor(candidate);
  env.state.fetch = async (request) => {
    if (request.url === new URL(candidate.worker, scope).href) {
      started.resolve();
      await finished.promise;
    }
    return provide(request);
  };
  const worker = env.boot(candidate);
  const installing = worker.lifecycle("install");
  await started.promise;
  assert.deepEqual(env.calls, []);
  assert.equal(env.entries.get(cachePrefix + candidate.version).size, 0);
  assert.ok(env.entries.has(cachePrefix + previous.version));
  finished.resolve();
  await installing;
  assert.deepEqual(env.calls, ["skipWaiting"]);
  assert.equal(
    env.entries.get(cachePrefix + candidate.version).size,
    candidate.assets.length,
  );
  assert.deepEqual(
    env.state.downloads.map(({ url, cache, integrity }) => [
      url,
      cache,
      integrity,
    ]),
    candidate.assets.map((file) => [
      candidate.integrity[file]
        ? revision(file, candidate.version)
        : new URL(file, scope).href,
      "reload",
      candidate.integrity[file] || "",
    ]),
  );

  await worker.lifecycle("activate");
  assert.deepEqual(env.calls, ["skipWaiting", "claim"]);
  assert.ok(
    env.entries.has(cachePrefix + previous.version),
    "an open old tab keeps its complete release",
  );
});

test("a failed asset download leaves the existing release serving and never requests activation", async () => {
  const previous = release("c".repeat(24));
  const candidate = release("d".repeat(24));
  const env = workerEnvironment();
  await env.seed(previous);
  env.addClient("old-tab");
  const active = env.boot(previous);
  const rejected = env.boot(candidate);
  const provide = networkFor(candidate);
  env.state.fetch = (request) => {
    if (request.url === revision(routeData, candidate.version))
      throw new Error("asset integrity mismatch");
    return provide(request);
  };
  await assert.rejects(rejected.lifecycle("install"), /integrity mismatch/);
  assert.deepEqual(env.calls, []);
  assert.deepEqual(
    [...env.entries.keys()],
    [...unrelated, cachePrefix + previous.version],
  );
  assert.equal(
    await active.fetch(routeData, { clientId: "old-tab" }),
    `${previous.version} ${routeData}`,
  );
});

for (const canonical of [false, true]) {
  test(`updating a ${canonical ? "canonical" : "versioned"} legacy cache keeps open tabs coherent and serves new navigations the new release`, async () => {
    const previous = release("e".repeat(24));
    const candidate = release("f".repeat(24));
    const env = workerEnvironment();
    const oldTab = env.addClient("old-tab", { file: "?open=old" });
    const runningWorker = env.addClient("running-worker", {
      file: previous.worker,
      type: "worker",
    });
    env.addClient("other-path", {
      file: "https://example.test/other-map/",
    });
    await env.seed(previous, { canonical });
    const uncontrolled = env.addClient("uncontrolled", { controlled: false });
    env.state.fetch = networkFor(candidate);
    const initial = env.boot(candidate);
    await initial.lifecycle("install");
    await initial.lifecycle("activate");
    env.state.fetch = () => {
      throw new Error("offline");
    };

    const shell = await initial.fetch("?open=new", {
      mode: "navigate",
      resultingClientId: "new-tab",
    });
    assert.equal(shell, `${candidate.version} ${index}`);
    const newTab = env.addClient("new-tab", { file: "index.html?open=new" });
    assert.equal(
      await initial.fetch(newTab.url, {
        mode: "navigate",
        clientId: oldTab.id,
        resultingClientId: newTab.id,
      }),
      `${candidate.version} ${index}`,
    );
    assert.equal(
      await initial.fetch(previous.worker, {
        clientId: oldTab.id,
        resultingClientId: "old-worker",
        destination: "worker",
      }),
      `${previous.version} ${previous.worker}`,
    );
    env.addClient("old-worker", { file: previous.worker, type: "worker" });

    // A browser can stop an idle service worker between these fetches.
    const resumed = env.boot(candidate);
    assert.equal(
      await resumed.fetch(routeData, { clientId: oldTab.id }),
      `${previous.version} ${routeData}`,
    );
    assert.equal(
      await resumed.fetch(routeData, { clientId: runningWorker.id }),
      `${previous.version} ${routeData}`,
    );
    assert.equal(
      await resumed.fetch(routeData, { clientId: "old-worker" }),
      `${previous.version} ${routeData}`,
    );
    assert.equal(
      await resumed.fetch(routeData, { clientId: newTab.id }),
      `${candidate.version} ${routeData}`,
    );
    assert.equal(
      await resumed.fetch(routeData, { clientId: uncontrolled.id }),
      `${candidate.version} ${routeData}`,
    );
    await assert.rejects(
      resumed.fetch(candidate.worker, { clientId: oldTab.id }),
      /error response/,
    );
    assert.equal(
      await resumed.fetch(candidate.worker, {
        clientId: newTab.id,
        destination: "worker",
      }),
      `${candidate.version} ${candidate.worker}`,
    );
    assert.equal(
      resumed.fetch(routeData, { clientId: newTab.id, method: "POST" }),
      undefined,
    );
    assert.equal(resumed.fetch("unrelated", { mode: "navigate" }), undefined);
    assert.equal(
      resumed.fetch("https://elsewhere.test/mirea-v78-map/", {
        mode: "navigate",
      }),
      undefined,
    );
  });
}

test("only listed floor SVGs can open as offline documents alongside the app shell", async () => {
  const file = "data/plans/mp-1/mp-1-floor5.svg";
  const metadata = release("8".repeat(24));
  metadata.assets.push(file);
  metadata.integrity[file] = metadata.integrity[routeData];
  const env = workerEnvironment();
  await env.seed(metadata);
  const worker = env.boot(metadata);
  const options = { mode: "navigate", destination: "document" };
  assert.equal(await worker.fetch(file), `${metadata.version} ${file}`);
  assert.equal(
    await worker.fetch(file, options),
    `${metadata.version} ${file}`,
  );
  for (const other of [
    "data/plans/mp-1/not-released.svg",
    file + "?unlisted",
    routeData,
    metadata.entry,
    "project/index.html",
  ])
    assert.equal(worker.fetch(other, options), undefined, other);
});

test("cache cleanup retains all live releases and leaves other scopes alone", async () => {
  const first = release("1".repeat(24));
  const second = release("2".repeat(24));
  const third = release("3".repeat(24));
  const fourth = release("4".repeat(24));
  const staged = release("9".repeat(24));
  const env = workerEnvironment();
  const firstTab = env.addClient("first-tab");
  await env.seed(first);
  await env.seed(staged);
  async function activate(metadata) {
    env.state.fetch = networkFor(metadata);
    const worker = env.boot(metadata);
    await worker.lifecycle("install");
    await worker.lifecycle("activate");
    return worker;
  }
  const next = await activate(second);
  await next.fetch(index, {
    mode: "navigate",
    resultingClientId: "second-tab",
  });
  const secondTab = env.addClient("second-tab", { file: index });
  const newer = await activate(third);
  assert.equal(
    await newer.fetch(routeData, { clientId: firstTab.id }),
    `${first.version} ${routeData}`,
  );
  assert.equal(
    await newer.fetch(routeData, { clientId: secondTab.id }),
    `${second.version} ${routeData}`,
  );
  env.clients.delete(firstTab.id);
  await activate(fourth);
  assert.equal(env.entries.has(cachePrefix + first.version), false);
  assert.ok(env.entries.has(cachePrefix + second.version));
  assert.ok(env.entries.has(cachePrefix + fourth.version));
  assert.ok(env.entries.has(cachePrefix + staged.version));
  for (const cache of unrelated) assert.ok(env.entries.has(cache), cache);
});

test("the worker alerts only valid app windows about an available release", async () => {
  const previous = release("5".repeat(24));
  const candidate = release("6".repeat(24));
  const unknown = "7".repeat(24);
  const notice = { type: "MAP_RELEASE_READY", version: candidate.version };
  const env = workerEnvironment();
  const pinned = env.addClient("old-tab");
  await env.seed(previous);
  env.state.fetch = networkFor(candidate);
  const worker = env.boot(candidate);
  await worker.lifecycle("install");
  await worker.lifecycle("activate");
  assert.deepEqual(pinned.messages, [notice]);
  pinned.messages.length = 0;
  await worker.fetch(index, {
    mode: "navigate",
    resultingClientId: "new-tab",
  });
  const current = env.addClient("new-tab");
  const outside = env.addClient("other-page", {
    file: "https://example.test/other-map/",
  });
  const check = (source, version, type = "CHECK_MAP_RELEASE") =>
    worker.lifecycle("message", {
      source,
      data: { type, version },
    });
  await check(pinned, previous.version);
  assert.deepEqual(pinned.messages, [notice]);
  await check(current, candidate.version);
  await check(current, "not-a-version");
  await check(current, previous.version, "UNKNOWN_MESSAGE");
  assert.deepEqual(current.messages, []);
  await check(outside, previous.version);
  assert.deepEqual(outside.messages, []);
  for (const phase of ["installing", "waiting"]) {
    env.registration[phase] = {};
    await check(current, unknown);
    assert.deepEqual(current.messages, []);
    delete env.registration[phase];
  }
  await check(current, unknown);
  assert.deepEqual(current.messages, [notice]);
  current.messages.length = 0;
  await check(current, previous.version);
  assert.deepEqual(current.messages, [notice]);
  assert.equal(
    await worker.fetch(routeData, { clientId: current.id }),
    `${previous.version} ${routeData}`,
  );
  await check(current, candidate.version);
  assert.equal(
    await worker.fetch(routeData, { clientId: current.id }),
    `${candidate.version} ${routeData}`,
  );
  assert.deepEqual(current.messages, [notice]);
});
