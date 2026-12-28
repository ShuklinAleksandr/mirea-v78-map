// Test the real floor adapters and the renderer, not just individual files.
import { createServer } from "vite";
import { chromium } from "playwright-core";
import { join } from "node:path";
import assert from "node:assert/strict";
import { root, cache, campuses } from "./maps.mjs";
import index from "../../src/data/selection-openings.json" with { type: "json" };
const server = await createServer({
  root,
  cacheDir: join(cache, "vite-openings"),
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    args:
      process.platform === "darwin" && process.env.UI_TEST_METAL === "1"
        ? ["--enable-gpu", "--use-angle=metal"]
        : ["--enable-unsafe-swiftshader"],
  });
  const errors = [];
  for (const campus of campuses) {
    const page = await browser.newPage({
      viewport: { width: 980, height: 780 },
      locale: "ru-RU",
      reducedMotion: "reduce",
    });
    page.on("pageerror", (e) => errors.push(String(e)));
    const expected = Object.fromEntries(
      Object.entries(index).filter(([id]) => id.startsWith(campus + "-")),
    );
    try {
      await page.goto(
        server.resolvedUrls.local[0] +
          "#campus=" +
          campus +
          "&floor=" +
          campus +
          "-floor1",
      );
      await page.waitForFunction(
        (c) =>
          window.__atlas?.state.campus?.id === c &&
          window.__atlas.state.floorData?.length,
        campus,
      );
      const results = await page.evaluate((expected) => {
        const { state, scene, chooseFloor, routes } = window.__atlas;
        const ids = new Set(Object.keys(expected));
        const failed = [];
        let checks = 0,
          spans = 0;
        for (const f of state.floorData) {
          chooseFloor(f.id, { fit: false });
          const places = state.search.filter(
            (r) => r.floorId === f.id && expected[r.id],
          );
          for (const plan of [true, false]) {
            scene.setProjection(plan, { fit: false });
            for (const r of places) {
              ids.delete(r.id);
              scene.selectRoom(r, { focus: false });
              checks++;
              const wanted = expected[r.id].slice(1);
              const got = scene.selectedOpenings.map((d) => d.id);
              spans += got.length;
              const obj = scene.selection.getObjectByName("selection-openings");
              if (
                wanted.join(",") !== got.join(",") ||
                obj?.geometry.attributes.position.count !== wanted.length * 18
              )
                failed.push({ room: r.id, plan, wanted, got });
            }
            scene.selectRoom(null);
            if (
              scene.selection.children.length ||
              scene.selectedOpenings.length ||
              routes.getRoute()?.ok
            )
              throw Error("Selection not cleared on " + f.id);
          }
        }
        return { checks, spans, missing: [...ids], failed };
      }, expected);
      console.log(
        campus,
        results.checks,
        "selections",
        results.spans,
        "marks",
        results.missing.length,
        "missing",
        results.failed.length,
        "mismatches",
      );
      errors.push(...results.failed, ...results.missing);
      if (results.checks !== Object.keys(expected).length * 2)
        errors.push(campus + " record count");
    } finally {
      await page.close();
    }
  }
  console.log("Total discrepancies", errors.length);
  assert.deepEqual(errors.slice(0, 20), []);
} finally {
  await browser?.close();
  await server.close();
}
