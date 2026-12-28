import assert from "node:assert/strict";
import { prepareDeniedLocation } from "./audit-guidance-flow.mjs";

export async function checkWebWayfinding(browser, engine, url) {
  const page = await browser.newPage({
    viewport: { width: 393, height: 768 },
    hasTouch: true,
    ...(engine !== "firefox" ? { isMobile: true } : {}),
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(15500);
  const el = (id) => page.locator("#" + id);
  const tap = (id) => el(id).tap();
  const go = async (extra = "") => {
    await page.goto("about:blank");
    await page.goto(
      url + "#campus=v-78&view=floor&projection=3d&floor=v-78-floor2" + extra,
    );
    await page.waitForFunction(
      () => window.__atlas?.state.floor && !window.__atlas.scene.transition,
    );
  };
  const frame = async (x, z) => {
    await page.evaluate(
      ([x, z]) => {
        const s = window.__atlas.scene,
          t = s.controls.target.clone().set(x, 0, z);
        s.beginMapInteraction();
        s.moveCamera(t.clone().add(t.clone().set(-19, 54, 7)), t, false);
        s.invalidate();
        s.animate(performance.now());
      },
      [x, z],
    );
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
  };
  const choose = async (wing, level, physical) => {
    await tap("next-floor-open");
    await el("next-floor-wing").selectOption(wing);
    await page.locator('[data-next-floor="v-78-floor' + level + '"]').tap();
    await page.waitForFunction(() => !window.__atlas.scene.transition);
    assert.equal(
      await el("next-floor-open").innerText(),
      wing + " · " + physical,
    );
    assert.equal(
      await page.evaluate(() => window.__atlas.state.floor.id),
      "v-78-floor" + level,
    );
    assert.equal(
      await page.evaluate(() => window.__atlas.scene.neighborsOn),
      true,
    );
  };
  const camera = () =>
    page.evaluate(() => {
      const { scene } = window.__atlas;
      return [
        ...scene.camera.position.toArray(),
        ...scene.controls.target.toArray(),
      ];
    });
  const point = () => page.locator("[data-map-destination]");
  try {
    await prepareDeniedLocation(page);
    await go();
    // Both stacked and full-size WC signs keep the gender in their name.
    const signs = await page
      .locator(".map-label.service-sign.wc")
      .evaluateAll((nodes) =>
        nodes.map((el) => [el.textContent, el.getAttribute("aria-label")]),
      );
    assert.ok(signs.some(([text]) => /^WC (?:· )?М\/Ж$/u.test(text)));
    for (const [text, name] of signs) {
      assert.ok(name?.startsWith(text), `Visible ${text}, accessible ${name}`);
      assert.match(name, /Туалет/u);
    }
    assert.deepEqual(
      await page.evaluate(() => [...window.__atlas.scene.mapViews.keys()]),
      ["floor"],
      "an indoor launch built the exterior",
    );
    await choose("Г", 2, 3);
    const before = await camera();
    await choose("Г", 1, 2);
    assert.ok(
      (await camera()).every((v, i) => Math.abs(v - before[i]) < 0.001),
      "floor switch moved the camera",
    );
    await choose("Д", 2, 3);
    await choose("А", 2, 2);
    await frame(-34, 6.8);
    await tap("route-open");
    if (!(await el("route-use-entrance").isVisible()))
      await el("route-to").blur();
    await tap("route-use-entrance");
    await tap("route-to");
    await point().waitFor();
    assert.ok((await page.locator("#route-results button").count()) > 2);
    assert.equal(
      await page
        .locator("#route-results button")
        .first()
        .getAttribute("data-map-destination"),
      "",
    );
    assert.equal(
      await page.locator("#route-results [data-current-origin]").count(),
      0,
    );
    await point().tap();
    await frame(-34, 6.8);
    await page.waitForFunction(
      () => !document.querySelector("#location-pick-confirm").disabled,
    );
    await frame(-31.8, 12.3);
    await page.waitForFunction(
      () =>
        document.querySelector("#location-pick-banner-text").innerText ===
        "Внутри лектория А-6",
    );
    assert.ok(await el("location-pick-confirm").isDisabled());
    await tap("location-pick-cancel");
    assert.equal(await el("route-from").inputValue(), "Главный вход");
    assert.equal(await el("route-to").inputValue(), "");
    await point().tap();
    await frame(-34, 6.8);
    await page.waitForFunction(
      () => !document.querySelector("#location-pick-confirm").disabled,
    );
    await tap("location-pick-confirm");
    await el("route-build").waitFor();
    assert.equal(await el("route-to").inputValue(), "У лектория А-6");
    assert.equal(await el("route-from").inputValue(), "Главный вход");
    assert.ok(await el("map-destination-pin").isVisible());
    assert.equal(
      await page.evaluate(() =>
        Boolean(
          window.__atlas.routes.getRoute() || window.__atlas.state.userLocation,
        ),
      ),
      false,
    );
    await tap("route-swap");
    assert.match(await el("route-from-caption").innerText(), /А, 2 этаж/);
    await tap("route-swap");
    await tap("route-build");
    await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
    assert.equal(await page.evaluate(() => window.locationRequests.gps), 0);
    const [target, chosen] = await page.evaluate(() => {
      const r = window.__atlas.routes;
      return [r.getRoute().end.point, r.getEndpoints().to.location.point];
    });
    assert.deepEqual(target, chosen);
    assert.equal(new URL(page.url()).hash.includes("to="), false);
    await go("&from=v-78--floor-1--6fo&to=v-78--floor-1--6ds");
    // Д3 and А2 are on one physical level. Keep the two instructions at
    // the bridge before grouping the first two straight corridor checks.
    for (let i = 0; i < 6; i++) await tap("route-dock-next");
    assert.match(
      await el("route-dock-instruction").innerText(),
      /2-й этаж корпуса А/,
    );
    await tap("route-dock-next");
    assert.equal(
      await el("route-dock-instruction").innerText(),
      "Поверните направо",
    );
    await tap("route-dock-next");
    assert.equal(
      await el("route-dock-instruction").innerText(),
      "По коридору около 60 м",
    );
    assert.equal(await el("route-dock-distance").innerText(), "До А-209");
    await tap("route-dock-next");
    assert.match(await el("route-dock-meta").innerText(), /шаг 10 из 20/);
    assert.match(await el("route-dock-instruction").innerText(), /дверь А-210/);
    await tap("route-dock-previous");
    assert.equal(
      await el("route-dock-instruction").innerText(),
      "По коридору около 60 м",
    );
    await tap("route-dock-details");
    assert.equal(await page.locator("#route-steps button").count(), 20);
    assert.match(await el("route-steps").innerText(), /3-й этаж корпуса Г/);
    // Д-203 → А-228 still includes the longer group with a lecture hall.
    await go("&from=v-78--floor-1--6fo&to=v-78--floor-2--9yk");
    for (let i = 0; i < 15; i++) await tap("route-dock-next");
    assert.equal(
      await el("route-dock-instruction").innerText(),
      "По коридору около 90 м",
    );
    assert.equal(
      await el("route-dock-distance").innerText(),
      "До А-235, мимо лектория А-6",
    );
    await tap("route-dock-next");
    assert.match(await el("route-dock-meta").innerText(), /шаг 19 из 19/);
    await go("&room=v-78--floor-2--9yw");
    await tap("room-from");
    const notice = await el("map-notice").boundingBox();
    assert.ok(
      notice &&
        notice.y + notice.height <= (await el("sheet-toggle").boundingBox()).y,
    );
    await tap("notice-close");
    assert.ok(await el("map-notice").isHidden());
    await tap("settings-open");
    for (const id of ["left-controls-setting", "quick-zoom-setting"]) {
      assert.equal(await el(id).isChecked(), false);
      await tap(id);
    }
    await tap("settings-close");
    await page.goto("about:blank");
    await page.goto(
      url + "#campus=v-78&view=floor&projection=2d&floor=v-78-floor2",
    );
    await page.waitForFunction(
      () => window.__atlas?.scene.plan && !window.__atlas.scene.transition,
    );
    assert.deepEqual(
      await page.evaluate(() => [...window.__atlas.scene.mapViews.keys()]),
      ["plan"],
      "a 2D launch built a hidden 3D view",
    );
    await tap("mode-toggle");
    await page.waitForFunction(
      () => !window.__atlas.scene.plan && !window.__atlas.scene.transition,
    );
    assert.ok(
      await page.evaluate(
        () => window.__atlas.scene.controls.getPolarAngle() > 0.1,
      ),
      "3D toggle is stuck vertically above the floor",
    );
    await go();
    assert.equal(
      await page.evaluate(() => document.body.dataset.leftControls),
      "true",
    );
    assert.ok((await el("route-open").boundingBox()).x < 40);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(
      () =>
        document.querySelector(".map-tools").getBoundingClientRect().left < 55,
    );
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForFunction(
      () =>
        document.querySelector(".map-tools").getBoundingClientRect().left >
        1000,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "wing/floor switch, route pin, blocked room, grouped directions, notices and phone preferences",
    );
  } finally {
    await page.close();
  }
}

// The route demo and the first active row used to look like one large button.
// Measure their painted containers, not just the two text hit areas.
export async function checkRoutePanelSpacing(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 1728, height: 980 },
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  const demo = page.locator("#route-demo summary");
  const steps = page.locator("#route-steps .route-step");
  async function checkGaps() {
    const boxes = await page.evaluate(() => {
      const rect = (selector) =>
        document.querySelector(selector).getBoundingClientRect();
      const progress = rect("#route-progress");
      const first = rect("#route-steps .route-step");
      const summary = rect("#route-demo summary");
      return {
        gap: first.top - progress.bottom,
        above: progress.top - rect("#route-floor-chips").bottom,
        height: summary.height,
        overflow: progress.width - rect(".sidebar").width,
        stepOverflow: [...document.querySelectorAll(".route-step")].some(
          (el) => el.scrollWidth > el.clientWidth + 1,
        ),
      };
    });
    assert.ok(boxes.gap >= 10 && boxes.above >= 8, JSON.stringify(boxes));
    assert.ok(boxes.height >= 44 && boxes.overflow <= 0);
    assert.equal(boxes.stepOverflow, false);
  }
  try {
    await prepareDeniedLocation(page);
    await page.goto(
      url +
        "#campus=v-78&view=floor&projection=3d&floor=v-78-floor2&from=v-78--floor-2--9yb&to=v-78--floor-1--6c2",
    );
    await page.locator("#route-dock-next").click();
    const details = page.locator("#route-dock-details");
    if (await details.isVisible()) await details.click();
    await demo.waitFor();
    assert.match(await page.locator("#route-summary").innerText(), /Б-209-1/);
    await checkGaps();
    await demo.click();
    await page.locator("#route-progress-position").waitFor();
    await checkGaps();
    await page.setViewportSize({ width: 768, height: 800 });
    await checkGaps();
    await demo.click();
    await checkGaps();
    assert.equal(await steps.first().getAttribute("aria-current"), "step");
    await steps.nth(1).click();
    assert.equal(await steps.nth(1).getAttribute("aria-current"), "step");
    console.log(
      "PASS",
      browser.browserType().name(),
      "Б-209-1 route demo and active step spacing",
    );
  } finally {
    await page.close();
  }
}
