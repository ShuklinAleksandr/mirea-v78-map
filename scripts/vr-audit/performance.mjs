// Compare the actual production renderers on the same host. See verification.md.
// A mobile viewport on the desktop GPU never predicts a physical handset's FPS.
import { build, preview } from "vite";
import { chromium } from "playwright-core";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { cache, root, read } from "./maps.mjs";

const sites = read("public/data/manifest.json").campuses;
const before = process.argv.includes("--before");
const directory = before ? join(cache, "base") : root;
const name = before ? "before" : "after";
const viewport = { width: 390, height: 844 };
const output = await mkdtemp(join(tmpdir(), "mirea-vr-perf-"));
const settings = {
  root: directory,
  configFile: join(directory, "vite.config.js"),
  base: "/",
  build: { outDir: output, emptyOutDir: true },
  logLevel: "error",
};
const report = {
  method: "RAF intervals for changes in renderedFrames during a lateral pan",
  viewport,
  dpr: 2,
  reducedMotion: true,
  framesPerView: 60,
  views: [],
  launches: [],
};
let server, browser;
try {
  await build(settings);
  server = await preview({
    ...settings,
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({
    args:
      process.platform === "darwin"
        ? ["--enable-gpu", "--use-angle=metal"]
        : [],
  });
  report.engine = "Chromium " + browser.version();
  for (const { id, floors } of sites) {
    const page = await browser.newPage({
      viewport,
      locale: "ru-RU",
      deviceScaleFactor: report.dpr,
      reducedMotion: "reduce",
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error.stack || error)));
    try {
      const first = floors.find((f) => f.level === (id === "v-78" ? 2 : 1)).id;
      const start = performance.now();
      await page.goto(
        url + "#campus=" + id + "&view=floor&projection=3d&floor=" + first,
      );
      await page.waitForFunction(
        (f) =>
          window.__atlas?.state?.floor?.id === f &&
          window.__atlas.getStats().renderedFrames > 0,
        first,
      );
      const loadMs = Math.round(performance.now() - start);
      const gpu = await page.evaluate(() => {
        const gl = window.__atlas.scene.renderer.getContext();
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
      });
      report.launches.push({ id, loadMs, gpu });
      console.log(name, id, loadMs, gpu);
      for (const f of floors)
        for (const plan of [false, true]) {
          const row = await page.evaluate(
            async ({ floor, plan, count }) => {
              const { scene, chooseFloor, getStats } = window.__atlas;
              const frame = () =>
                new Promise((resolve) => requestAnimationFrame(resolve));
              const start = performance.now();
              if (!plan) chooseFloor(floor, { showNeighbors: true });
              scene.setProjection(plan, { fit: true });
              const buildMs = performance.now() - start;
              await document.fonts.ready;
              for (let n = 0; n < 75; n++) {
                await frame();
                if (n >= 4 && !scene.transition) break;
              }
              if (scene.transition || scene.gpuContextLost)
                throw Error("Camera or GL not ready on " + floor);
              scene.beginMapInteraction();
              const target = scene.controls.target.clone(),
                eye = scene.camera.position.clone();
              const delta = eye
                .clone()
                .sub(target)
                .cross(scene.camera.up)
                .normalize();
              const span = plan
                ? (scene.camera.top - scene.camera.bottom) / scene.camera.zoom
                : eye.distanceTo(target) * 2 * scene.cameraHalfFovTangent();
              if (!(span > 0 && Number.isFinite(span)))
                throw Error("Invalid span");
              const timestamps = [];
              let i = 0,
                previous = getStats().renderedFrames;
              const warmup = 10;
              while (timestamps.length < count + 1) {
                if (performance.now() - start > 30000)
                  throw Error("Stalled during pan");
                const offset =
                  span * 0.06 * Math.sin(((i - warmup) * 2 * Math.PI) / count);
                scene.controls.target
                  .copy(target)
                  .addScaledVector(delta, offset);
                scene.camera.position.copy(eye).addScaledVector(delta, offset);
                scene.controls.update();
                scene.invalidate();
                const t = await frame();
                const current = scene.renderedFrames;
                if (current !== previous) {
                  previous = current;
                  if (i++ >= warmup) timestamps.push(t);
                }
              }
              const stats = getStats();
              const intervals = timestamps
                .slice(1)
                .map((t, i) => t - timestamps[i])
                .sort((a, b) => a - b);
              const quantile = (q) =>
                +intervals[Math.ceil(intervals.length * q) - 1].toFixed(2);
              const fps = (1000 * count) / (timestamps.at(-1) - timestamps[0]);
              return {
                floor,
                projection: stats.projection,
                buildMs: +buildMs.toFixed(2),
                drawCalls: stats.drawCalls,
                triangles: stats.triangles,
                labels: stats.labels,
                pixelRatio: stats.pixelRatio,
                frameRateLimit: stats.frameRateLimit,
                observedFloor: stats.floor,
                medianMs: quantile(0.5),
                p95Ms: quantile(0.95),
                fps: +fps.toFixed(1),
                over50ms: intervals.filter((t) => t > 50).length,
              };
            },
            { floor: f.id, plan, count: report.framesPerView },
          );
          assert.equal(row.observedFloor, f.id);
          assert.equal(row.projection, plan ? "2d" : "3d");
          assert.ok(row.fps > 0 && row.drawCalls > 0 && row.triangles > 0);
          console.log(
            row.floor,
            row.projection,
            row.buildMs,
            row.fps,
            row.p95Ms,
            row.drawCalls,
            row.triangles,
          );
          report.views.push(row);
        }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  assert.equal(
    report.views.length,
    sites.reduce((n, c) => n + c.floors.length * 2, 0),
  );
  await writeFile(
    join(cache, "perf-" + name + ".json"),
    JSON.stringify(report, null, 2) + "\n",
  );
} finally {
  await browser?.close();
  await server?.close();
  await rm(output, { recursive: true, force: true });
}
