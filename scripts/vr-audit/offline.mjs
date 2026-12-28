// Run after "npm run build". Persist no browser data or local server.
// Only the initial page can access the preview. Shut down the server and
// require fresh documents, workers and route data from the installed cache.
import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./maps.mjs";

const cases = [
  [
    "v-78",
    "v-78--floor-1--6fo",
    "v-78--floor-1--6ds",
    ["v-78:edge:20724", "v-78:edge:20721"],
  ],
  [
    "v-78",
    "v-78--floor-2--9yb",
    "v-78--floor-0--231",
    ["v-78:edge:20724", "v-78:edge:20718"],
  ],
  [
    "v-78",
    "v-78--floor-2--9yb",
    "v-78--floor-1--6kk",
    ["v-78:edge:20724", "v-78:edge:20718", "v-78:edge:20719"],
  ],
  [
    "v-86",
    "v-86--floor-3--2ni",
    "v-86--floor-4--4ka",
    ["v-86:edge:5789", "v-86:edge:5786", "v-86:edge:5795"],
  ],
  [
    "s-20",
    "s-20--floor-0--11j",
    "s-20--floor-1--1zi",
    ["s-20:stairs:main:1-2"],
  ],
  [
    "mp-1",
    "mp-1-main-entrance",
    "mp-1-floor5--room--c7759e640be75ffc",
    [
      "mp-1:e439",
      "mp-1:e440",
      "mp-1:e448",
      "mp-1:e456",
      "mp-1:e463",
      "mp-1:e467",
    ],
  ],
];

const worker = await readFile(join(root, "dist/sw.js"), "utf8");
const { version, assets } = JSON.parse(
  worker.match(/^const offlineRelease = (.*);/)[1],
);
assert.ok(
  assets.includes("index.html") &&
    !assets.some((s) => /vr-audit|panoramas|\/photos\//i.test(s)),
);
let server, browser;
try {
  server = await preview({
    base: "/",
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({
    args:
      process.platform === "darwin"
        ? ["--enable-gpu", "--use-angle=metal"]
        : [],
  });
  const context = await browser.newContext({
    locale: "ru-RU",
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  const errors = [];
  context.on("weberror", (e) => errors.push(String(e.error())));
  const initial = await context.newPage();
  await initial.goto(url);
  await initial.waitForFunction(
    () =>
      navigator.serviceWorker.controller &&
      document
        .querySelector("#offline-status")
        ?.textContent.includes("сохранены"),
  );
  const stored = await initial.evaluate(async () => {
    const names = await caches.keys();
    const urls = [];
    for (const n of names)
      for (const req of await (await caches.open(n)).keys())
        urls.push(new URL(req.url).pathname.slice(1));
    return urls;
  });
  for (const a of assets) assert.ok(stored.includes(a), a);
  await initial.close();
  await context.setOffline(true);
  await server.close();
  server = null;
  console.log("Cached", version, assets.length, "assets. Preview closed.");
  for (const [campus, a, b, via] of cases) {
    for (const reversed of [false, true]) {
      const from = reversed ? b : a,
        to = reversed ? a : b;
      const page = await context.newPage();
      try {
        const response = await page.goto(
          url +
            "#" +
            new URLSearchParams({
              campus,
              from,
              to,
              projection: reversed ? "2d" : "3d",
            }),
        );
        assert.ok(response.fromServiceWorker());
        await page.waitForFunction(() => window.__atlas?.routes.getRoute()?.ok);
        const data = await page.evaluate(() => {
          const { routes, getStats } = window.__atlas,
            route = routes.getRoute();
          return {
            online: navigator.onLine,
            version: document.querySelector('meta[name="map-release"]').content,
            campus: getStats().campus,
            origin: route.start.roomId,
            goal: route.end.roomId,
            via: route.transitions.map((t) => t.sourceEdgeId),
            steps: route.steps.length,
            projection: getStats().projection,
          };
        });
        console.log("Offline", from, to, JSON.stringify(data));
        assert.equal(data.online, false);
        assert.equal(data.version, version);
        assert.equal(data.campus, campus);
        assert.equal(data.origin, from);
        assert.equal(data.goal, to);
        assert.ok(data.steps > 0);
        assert.deepEqual(data.via, reversed ? via.toReversed() : via);
        assert.equal(data.projection, reversed ? "2d" : "3d");
      } finally {
        await page.close();
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    cases.length * 2,
    "fresh offline documents, route endpoints and level changes",
  );
} finally {
  await browser?.close();
  await server?.close();
}
