// End-to-end test of the app, its actual routing worker and hash restoration.
// Optional output path for screenshots, outside the tracked plan data.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { root, cache } from "./maps.mjs";

const output = process.argv[2];
if (output) await fs.mkdir(output, { recursive: true });
const server = await createServer({
  root,
  cacheDir: path.join(cache, "vite-sections"),
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false },
});
await server.listen();
let browser;
const entry = "v-86--floor-3--2ni";
const sEntry = "s-20--floor-0--11j";
const cases = [
  ["s191", 360, 800, sEntry, "s-20--floor-0--13q", ["hall"]],
  ["s3", 1280, 800, "s-20--floor-0--12x", sEntry, ["hall"]],
  ["n1", 390, 844, entry, "v-86--floor-3--2py", ["hall"]],
  ["n1-local", 360, 740, "v-86--floor-3--2pw", entry, ["hall"]],
  ["l0", 384, 800, entry, "v-86--floor-0--go", ["landing", "hall"]],
  ["l0-reverse", 1280, 800, "v-86--floor-0--h4", entry, ["hall", "landing"]],
  ["o6", 390, 844, entry, "v-86--floor-8--6uo", ["landing", "hall"]],
  ["t3", 1280, 800, "v-86--floor-5--5bi", entry, ["hall", "landing"]],
  ["o6-part", 360, 740, entry, "v-86--floor-8--6ut", ["landing", "hall"]],
  ["o6-landing", 384, 800, entry, "v-86--floor-8--6um", ["landing"]],
  ["t3-part", 812, 375, "v-86--floor-5--5bw", entry, ["hall", "landing"]],
];
async function run([name, width, height, from, to, ids]) {
  const page = await browser.newPage({
    viewport: { width, height },
    locale: "ru-RU",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") failures.push(msg.text());
  });
  const campus = from.split("--")[0];
  const hash = new URLSearchParams({
    campus,
    floor: campus + "-floor1",
    from,
    to,
  });
  const screenshot = async (suffix) => {
    await page.evaluate(() => document.fonts.ready);
    if (suffix !== "error") {
      await page.waitForFunction(
        () => window.__atlas?.scene && !window.__atlas.scene.transition,
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
    }
    if (output)
      await page.screenshot({
        path: path.join(output, name + "-" + suffix + ".png"),
        animations: "disabled",
      });
  };
  try {
    page.setDefaultTimeout(13000);
    await page.goto(server.resolvedUrls.local[0] + "#" + hash.toString());
    await page.locator("#route-sections").waitFor();
    assert.match(
      await page.locator("#route-status").innerText(),
      /^[ot]/.test(name)
        ? /не отмечен выход с лестницы/
        : /нет непрерывного пути/,
    );
    assert.equal(
      await page.locator("#route-sections button:visible").count(),
      ids.length,
    );
    await screenshot("missing");
    const check = async (id) => {
      await page.waitForFunction(
        (id) => window.__atlas?.routes.getRoute()?.routeSection?.id === id,
        id,
      );
      const url = new URLSearchParams(new URL(page.url()).hash.slice(1));
      assert.equal(url.get("to"), to);
      assert.equal(url.get("from"), from);
      assert.equal(url.get("routeOption"), id);
      assert.equal(
        await page.locator("#route-panel").getAttribute("data-guiding"),
        "false",
      );
      assert.match(
        await page.locator("#route-dock-note").textContent(),
        /не подтверждён/,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
    };
    for (const [index, id] of ids.entries()) {
      const button = page.locator(
        index ? "#route-section-second" : "#route-section-first",
      );
      if (index && !(await button.isVisible()))
        await page.locator("#route-dock-details").click();
      await button.click();
      await check(id);
      await screenshot(id);
    }
    await page.reload();
    await check(ids.at(-1));
    assert.deepEqual(failures, []);
    console.log(name, ids.join(" -> "), "OK");
  } catch (error) {
    await screenshot("error");
    console.error(
      page.url(),
      failures,
      (await page.locator("body").innerText()).slice(0, 800),
    );
    throw error;
  } finally {
    await page.close();
  }
}
try {
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  for (const row of cases) await run(row);
} finally {
  await browser?.close();
  await server.close();
}
