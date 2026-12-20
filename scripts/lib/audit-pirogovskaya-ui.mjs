import assert from "node:assert/strict";
import { checkControlLayout } from "./audit-control-layout.mjs";
import { prepareDeniedLocation } from "./audit-guidance-flow.mjs";

const main = "mp-1-main-entrance";
const room = "mp-1-floor4--room--9437c6ef5daab74a";
const sign = "mp-1-floor3--room--51586d28d197311c";
const partial = "mp-1-floor3--room--58145dc2cf6b2bfe";

export async function checkPirogovskaya(browser, url) {
  const engine = browser.browserType().name();
  const page = await browser.newPage({
    viewport: { width: 440, height: 956 },
    hasTouch: true,
    ...(engine === "firefox" ? {} : { isMobile: true }),
    reducedMotion: "reduce",
    locale: "ru-RU",
  });
  const errors = [];
  let phase = "loading";
  page.on("pageerror", (error) =>
    errors.push({
      phase,
      url: page.url(),
      viewport: page.viewportSize(),
      message: error.message,
    }),
  );
  const id = (name) => page.locator("#" + name);
  const tap = (name) => id(name).tap();
  const check = (stage) => {
    phase = stage;
    return checkControlLayout(page, engine + " MP-1 " + stage);
  };
  async function load(floor, projection, from, to) {
    const params = new URLSearchParams({
      campus: "mp-1",
      view: "floor",
      floor: "mp-1-floor" + floor,
      projection,
    });
    if (from && to) {
      params.set("from", from);
      params.set("to", to);
    }
    phase = "loading level " + floor;
    await page.goto("about:blank");
    await page.goto(url + "#" + params);
    await page.waitForFunction(
      () =>
        window.__atlas?.state?.campus?.id === "mp-1" &&
        window.__atlas.state.floorData?.length === 6,
    );
    if (from)
      await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
  }
  try {
    await prepareDeniedLocation(page);
    for (const reverse of [false, true]) {
      await load(
        reverse ? 4 : 1,
        reverse ? "2d" : "3d",
        reverse ? room : main,
        reverse ? main : room,
      );
      await check("preview");
      const steps = await page.evaluate(
        () => window.__atlas.routes.getRoute().steps,
      );
      assert.ok(
        steps.some((s) => s.kind === "passage" && s.floorId === "mp-1-floor0"),
      );
      assert.match(await id("route-guidance-dock").innerText(), /открыт/iu);
      assert.doesNotMatch(
        await id("route-guidance-dock").innerText(),
        /\d\s*(мин|м\b)/u,
      );
      for (const [i, s] of steps.entries()) {
        phase = "advancing to step " + (i + 1);
        await tap("route-dock-next");
        if (i === 0) {
          const selection = (element) => getComputedStyle(element).userSelect;
          assert.equal(await id("route-dock-next").evaluate(selection), "none");
          assert.notEqual(
            await id("route-dock-instruction").evaluate(selection),
            "none",
          );
        }
        await page.waitForFunction(
          (floor) => window.__atlas.state.floor.id === floor,
          s.floorId,
        );
        assert.match(
          await id("route-dock-meta").innerText(),
          new RegExp("шаг " + (i + 1) + " из " + steps.length, "i"),
        );
        const progress = id("route-dock-progress-bar");
        assert.equal(
          await progress.getAttribute("aria-valuetext"),
          `Шаг ${i + 1} из ${steps.length}`,
        );
        assert.equal(
          await progress.evaluate((bar) => bar.value),
          Math.round((100 * i) / (steps.length - 1)),
        );
        if (s.kind === "passage") {
          assert.match(
            await id("route-dock-instruction").innerText(),
            reverse ? /корпус А/u : /корпус Б/u,
          );
          await tap("route-dock-previous");
          await tap("route-dock-next");
          await page.setViewportSize({ width: 956, height: 440 });
          await check("passage landscape");
          phase = "passage portrait";
          await page.setViewportSize({ width: 440, height: 956 });
        }
        await check("step " + (i + 1));
      }
      await tap("route-dock-next");
      await page.waitForFunction(() => !window.__atlas.routes.getRoute());
      assert.deepEqual(await page.evaluate(() => window.locationRequests), {
        gps: 0,
        compass: 0,
      });
    }
    await load(3, "2d", sign, partial);
    assert.match(await id("route-guidance-dock").innerText(), /А-327/);
    assert.equal(await id("route-dock-next").innerText(), "Понятно");
    await tap("route-dock-next");
    await page.waitForFunction(() => !window.__atlas.routes.getRoute());
    await load(0, "2d");
    phase = "start manual selection";
    await tap("locate-open");
    await tap("location-map");
    await id("location-crosshair").waitFor();
    // Place the physical crosshair over the middle of the added basement
    // link, then use the same location and routing actions as a visitor.
    await page.evaluate(() => {
      const { scene } = window.__atlas;
      const x = -19.11,
        z = 8.83;
      scene.fit(
        [x - 6, z - 6, x + 6, z + 6],
        false,
        scene.callbacks.getViewportPadding(),
      );
      scene.updateLocationPickPreview({ force: true });
    });
    await check("manual selection");
    const tapPoint = await page.evaluate(() => {
      const { scene } = window.__atlas;
      const r = scene.renderer.domElement.getBoundingClientRect();
      const loc = scene.controls.target
        .clone()
        .set(-19.11, 0.16, 8.83)
        .project(scene.camera);
      return [
        r.left + (1 + loc.x) * r.width * 0.5,
        r.top + (1 - loc.y) * r.height * 0.5,
      ];
    });
    await page.touchscreen.tap(...tapPoint);
    await page.waitForFunction(
      () => !!window.__atlas.scene.getCenterLocationPick(),
      {},
      { timeout: 4000 },
    );
    assert.match(await id("location-pick-validity").innerText(), /цоколь/iu);
    assert.equal(
      await page.evaluate(() => window.__atlas.state.userLocation),
      null,
    );
    phase = "confirm manual selection";
    await tap("location-pick-confirm");
    const location = await page.evaluate(
      () => window.__atlas.state.userLocation,
    );
    assert.equal(location.source, "manual");
    assert.equal(location.floorId, "mp-1-floor0");
    assert.ok(
      Math.hypot(location.point[0] + 19.11, location.point[1] - 8.83) < 1,
    );
    phase = "destination search";
    await tap("sheet-toggle");
    await id("search").fill("Б-410");
    await page
      .locator("#results .place-result")
      .filter({ hasText: "Б-410" })
      .first()
      .tap();
    phase = "route from manual location";
    await tap("room-to");
    await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
    const endpoint = await page.evaluate(() => {
      const r = window.__atlas.routes.getRoute();
      return [r.start.floorId, r.end.label, r.passage?.floorId, r.schematic];
    });
    assert.deepEqual(endpoint, ["mp-1-floor0", "Б-410", "mp-1-floor0", true]);
    await check("manual origin");
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "MP-1 basement link, both directions, common landmark and manual pin",
    );
  } finally {
    await page.close();
  }
}
