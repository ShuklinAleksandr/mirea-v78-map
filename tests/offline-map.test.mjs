import assert from "node:assert/strict";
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

function workerHarness(source, scope, { installError } = {}) {
  const events = new Map();
  const unrelatedCache = "unrelated-site";
  const otherMapCache =
    "mirea-v78-map:https://example.test/other-map/:previous";
  const previousCache = `mirea-v78-map:${scope}:previous`;
  const entries = new Map([
    [unrelatedCache, new Set()],
    [otherMapCache, new Set()],
    [previousCache, new Set()],
  ]);
  const claims = [];
  const caches = {
    keys: async () => [...entries.keys()],
    delete: async (name) => entries.delete(name),
    open: async (name) => {
      const stored = new Set();
      entries.set(name, stored);
      return {
        async addAll(requests) {
          if (installError) throw installError;
          for (const request of requests) {
            assert.equal(request.cache, "reload");
            stored.add(request.url);
          }
        },
      };
    },
    match: async (url, { cacheName }) =>
      entries.get(cacheName)?.has(url) ? { cached: url } : undefined,
  };
  vm.runInNewContext(source, {
    URL,
    Request,
    caches,
    fetch: async ({ url }) => ({ network: url }),
    self: {
      registration: { scope },
      clients: { claim: async () => claims.push("claimed") },
      addEventListener: (name, handler) => events.set(name, handler),
    },
  });
  const dispatch = (name, args) => {
    let promise;
    const accept = (result) => (promise = result);
    events.get(name)({ ...args, waitUntil: accept, respondWith: accept });
    return promise;
  };
  return {
    dispatch,
    entries,
    unrelatedCache,
    otherMapCache,
    previousCache,
    claims,
  };
}

test("the offline release includes Vite's hashed workers and current campus data", async (t) => {
  const root = await mkdtemp(
    path.join(await realpath(os.tmpdir()), "mirea-offline-test-"),
  );
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "public/data/photos"), { recursive: true });
  const put = (file, contents) => writeFile(path.join(root, file), contents);
  await put("index.html", '<script type="module" src="./entry.js"></script>');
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
    const source = await readFile(path.join(root, "dist/sw.js"), "utf8");
    return {
      source,
      release: vm.runInNewContext(
        `${source.split("\n")[0]}\nJSON.stringify(offlineRelease)`,
      ),
    };
  };
  const { source, release } = await run();
  const { assets, version } = JSON.parse(release);
  assert.ok(assets.includes("data/routing.json"));
  assert.ok(assets.includes("index.html"));
  const { integrity } = JSON.parse(release);
  assert.match(integrity["index.html"], /^sha256-[A-Za-z0-9+/]{43}=$/);
  assert.match(integrity["data/routing.json"], /^sha256-/);
  assert.ok(assets.some((file) => /^assets\/route-worker-.*\.js$/.test(file)));
  assert.ok(assets.some((file) => /^assets\/index-.*\.js$/.test(file)));
  assert.ok(!assets.includes("data/photos/archive.jpg"));
  for (const asset of assets) await readFile(path.join(root, "dist", asset));

  const scope = "https://example.test/mirea-v78-map/";
  const {
    dispatch,
    entries,
    unrelatedCache,
    otherMapCache,
    previousCache,
    claims,
  } = workerHarness(source, scope);
  await dispatch("install");
  assert.ok(
    entries.has(previousCache),
    "installation leaves the active release in place",
  );
  await dispatch("activate");
  assert.deepEqual(
    [...entries.keys()],
    [unrelatedCache, otherMapCache, `mirea-v78-map:${scope}:${version}`],
  );
  assert.deepEqual(claims, ["claimed"]);
  const request = (url, mode = "cors", method = "GET") =>
    dispatch("fetch", { request: { url, mode, method } });
  assert.deepEqual(await request(`${scope}?launch=1`, "navigate"), {
    cached: `${scope}index.html?revision=${version}`,
  });
  assert.deepEqual(await request(`${scope}data/routing.json`), {
    cached: `${scope}data/routing.json?revision=${version}`,
  });
  assert.equal(request(`${scope}data/routing.json`, "cors", "POST"), undefined);
  assert.equal(request(`${scope}unrelated`, "navigate"), undefined);
  assert.equal(
    request("https://other.test/mirea-v78-map/", "navigate"),
    undefined,
  );

  const failed = workerHarness(source, scope, {
    installError: new Error("offline"),
  });
  await assert.rejects(failed.dispatch("install"), /offline/);
  assert.deepEqual(
    [...failed.entries.keys()],
    [unrelatedCache, otherMapCache, previousCache],
  );

  await put("public/data/routing.json", '{"revision":2}');
  assert.notEqual(
    (await run()).release,
    release,
    "data-only changes publish a new worker",
  );
});
