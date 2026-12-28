import { publicStops, lowerHallStops } from "../../src/data/hall-stops.js";
import { presentPlaceIdentity } from "../../src/data/place-location.js";
import { vendingStops } from "../../src/data/vending.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { placeCategory } from "../../src/data/place-search.js";
import { checkControlLayout } from "./audit-control-layout.mjs";

const catalog = JSON.parse(
  readFileSync(
    new URL("../../public/data/search-index.json", import.meta.url),
    "utf8",
  ),
).map((room) => presentPlaceIdentity(room));
catalog.push(...publicStops);
const pinSizes = [
  [440, 763],
  [322, 308],
  [945, 396],
  [448, 921],
  [956, 440],
  [390, 844],
  [280, 653],
  [320, 480],
  [512, 300],
  [519, 360],
  [520, 320],
  [568, 320],
  [667, 375],
  [844, 390],
  [700, 730],
  [701, 640],
  [768, 1024],
  [1100, 520],
  [1101, 520],
  [1440, 900],
];
const routeSizes = [
  [390, 844],
  [1024, 768],
  [512, 300],
  [568, 320],
  [280, 653],
  [701, 640],
];

export async function revealMapControlsOnIdle(page) {
  // Screenshots and software WebGL can take longer than the six-second
  // timeout. Use the same accessible action as a keyboard user, then
  // still require the real control to be stable and hittable.
  await page.addLocatorHandler(
    page.locator("#map-hud-reveal:not([hidden])"),
    async (reveal) => {
      await reveal.press("Enter");
      await page.waitForFunction(
        () => document.body.dataset.mapHudHidden !== "true",
      );
    },
  );
}

async function visit(
  browser,
  url,
  hash,
  [width, height],
  axePath,
  test,
  motion = "reduce",
  touchscreen = width <= 700,
) {
  const touch = touchscreen && browser.browserType().name() !== "firefox";
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: motion,
    isMobile: touch,
    hasTouch: touch,
  });
  const errors = [];
  page.on("pageerror", (error) =>
    errors.push(
      [page.url(), error.message, error.stack].filter(Boolean).join("\n"),
    ),
  );
  page.setDefaultTimeout(15000);
  await page.addInitScript({ path: axePath });
  await revealMapControlsOnIdle(page);
  const press = (selector) =>
    touch
      ? page.locator(selector).first().tap()
      : page.locator(selector).first().click();
  try {
    await page.goto(url + "#" + hash);
    await page.waitForFunction(() => window.__atlas?.state?.floorData?.length);
    await test(page, press, touch);
    assert.deepEqual(errors, []);
  } catch (error) {
    error.message = `${hash} ${width}×${height} ${errors.join(", ")}\n${error.message}`;
    throw error;
  } finally {
    await page.close();
  }
}

// A collapsed group counts only if it represents every expected record once.
// A centre hidden behind a toolbar or a different pin cannot be tapped.
function readPins() {
  const bar = document.querySelector("#place-map-bar").getBoundingClientRect();
  const pins = [...document.querySelectorAll("#place-pins button")];
  const ids = pins.flatMap((el) => el.dataset.group.split("|")).sort();
  const collisions = [];
  for (const el of [
    ...pins,
    document.querySelector("#place-map-list"),
    document.querySelector("#place-map-clear"),
  ]) {
    const r = el.getBoundingClientRect();
    const at = document.elementFromPoint(
      r.left + r.width / 2,
      r.top + r.height / 2,
    );
    if (!el.contains(at))
      collisions.push([el.id || el.dataset.id, at?.id || at?.className]);
  }
  for (const el of document.querySelectorAll(
    ".sidebar,.map-top,.map-tools,#route-open,#next-floor-open,.focus-floor-status,.orientation,#settings-open",
  )) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden")
      continue;
    if (
      r.left < bar.right &&
      r.top < bar.bottom &&
      r.bottom > bar.top &&
      r.right > bar.left
    )
      collisions.push(["bar", el.id || el.className]);
  }
  return {
    ids,
    collisions,
    clip:
      bar.left < 0 ||
      bar.right > innerWidth ||
      bar.top < 0 ||
      bar.bottom > innerHeight,
  };
}

async function checkPins(page, records, stage) {
  const expected = {
    ids: records.map((r) => r.id).sort(),
    collisions: [],
    clip: false,
  };
  await page.waitForFunction(() =>
    document.querySelector("#place-pins button"),
  );
  // ResizeObserver, the GPU draw and the HTML overlay can land on separate frames.
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
      ),
  );
  let actual;
  for (let i = 0; i < 12; i++) {
    actual = await page.evaluate(readPins);
    if (
      !actual.clip &&
      !actual.collisions.length &&
      actual.ids.length === records.length
    )
      break;
    await page.waitForTimeout(100);
  }
  assert.deepEqual(actual, expected, stage);
}

export async function checkCategoryPins(page, campus, kind, stage) {
  const records = catalog.filter(
    (r) => r.campusId === campus && placeCategory(r) === kind,
  );
  assert.ok(records.length, "Empty reference set: " + kind);
  await checkPins(page, records, stage);
}

async function checkPlaceRows(page, stage) {
  // Offscreen rows must be able to scroll into view with their complete
  // floor and landmark. A grid can fit the buttons but squeeze out their text.
  const clipped = await page
    .locator("#place-map-items button")
    .evaluateAll((buttons) =>
      buttons
        .filter((button) => {
          const row = button.getBoundingClientRect();
          const label = button.querySelector("span").getBoundingClientRect();
          return (
            label.top < row.top + 4 ||
            label.bottom > row.bottom - 4 ||
            label.left < row.left ||
            label.right > row.right ||
            button.scrollWidth > button.clientWidth + 1
          );
        })
        .map((button) => button.innerText),
    );
  assert.deepEqual(clipped, [], stage + " has overflowing place labels");
}

async function checkCategories(browser, url, axePath, accessibility, extended) {
  let layouts = 0;
  const cases = [
    ["v-78", "toilet", "3d"],
    ["v-86", "cafeteria", "3d"],
    ["v-78", "cafeteria", "3d"],
    ["s-20", "cafeteria", "2d"],
    ["mp-1", "toilet", "2d"],
    ["v-86", "toilet", "2d"],
    ["v-86", "medical", "3d"],
  ];
  for (const [campus, kind, view] of cases) {
    const records = catalog.filter(
      (r) => r.campusId === campus && placeCategory(r) === kind,
    );
    const hash = `campus=${campus}&view=floor&floor=${campus}-floor1&projection=${view}`;
    await visit(
      browser,
      url,
      hash,
      pinSizes[0],
      axePath,
      async (page, press) => {
        if (extended && campus === "v-78" && kind === "toilet") {
          await page.waitForFunction(
            () => document.body.dataset.mapHudHidden === "true",
          );
          assert.equal(await page.locator("#sheet-toggle").isVisible(), false);
        }
        await press("#sheet-toggle");
        assert.equal(await page.locator("#search").isVisible(), true);
        if (campus === "mp-1") {
          await page.fill("#search", "столовая");
          await page.waitForSelector(".search-empty");
          assert.match(
            await page.innerText(".search-empty"),
            /пока не отмечена/,
          );
          await press("#search-clear");
        }
        if (campus === "v-86" && kind === "toilet") {
          await page.fill("#search", "туалет");
          await page.locator("#results .nearby-map").waitFor();
          await page.locator("#search").press("Enter");
        } else await press(`[data-category="${kind}"]`);
        await page.waitForSelector("#place-map-bar");
        const sizes = extended ? pinSizes : pinSizes.slice(0, 1);
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height });
          await checkPins(page, records, `${kind} ${width}×${height}`);
          layouts++;
        }
        await page.setViewportSize({ width: 390, height: 844 });
        await checkPins(page, records, "portrait after rotate");
        assert.equal(
          await page.evaluate(() => window.__atlas.scene.plan),
          view === "2d",
        );
        await press("#place-map-list");
        assert.equal(
          await page.locator("#place-map-items button").count(),
          records.length,
        );
        await checkPlaceRows(page, campus + " " + kind);
        if (kind === "toilet" && campus === "v-86") {
          assert.match(await page.innerText("#place-map-items"), /Л-001/);
          const first = page.locator("#place-map-items button").first();
          for (const [width, height] of [
            [844, 265],
            [568, 320],
            [390, 844],
          ]) {
            await page.setViewportSize({ width, height });
            await first.waitFor();
            await checkPlaceRows(page, `toilets ${width}×${height}`);
            const visible = await first.evaluate((item) => {
              const { left, top, width, height } = item.getBoundingClientRect();
              const hit = document.elementFromPoint(
                left + width / 2,
                top + height / 2,
              );
              const apply = document
                .querySelector("#place-map-apply")
                .getBoundingClientRect();
              const dialog = item.closest("dialog");
              return (
                item.contains(hit) &&
                apply.bottom <= dialog.getBoundingClientRect().bottom &&
                dialog.scrollWidth <= dialog.clientWidth + 1
              );
            });
            assert.ok(
              visible,
              `First result and filters must fit at ${width}×${height}`,
            );
          }
          await page
            .locator("#place-map-items button")
            .last()
            .scrollIntoViewIfNeeded();
          await page.selectOption("#place-map-type", "М");
          assert.equal(
            await page
              .locator("#place-map-items")
              .evaluate((list) => list.scrollTop),
            0,
          );
          assert.match(await first.innerText(), /К-119/);
          await press("#place-map-apply");
          await checkPins(
            page,
            records.filter((r) => r.label.endsWith("Туалет М")),
            "V-86 men's WC",
          );
          await press("#place-map-list");
        }
        if (kind === "toilet" && campus === "v-78") {
          await accessibility(page, "all WC");
          await page.selectOption("#place-map-type", "Ж");
          const selected = records.filter((r) => r.label.endsWith("Туалет Ж"));
          assert.ok(selected.length > 0 && selected.length < records.length);
          await press("#place-map-apply");
          await checkPins(page, selected, "filtered WC");
          await press("#place-map-list");
          assert.equal(
            await page.locator("#place-map-items button").count(),
            selected.length,
          );
        }
        await page.keyboard.press("Escape");
        await page.waitForSelector("#place-map-dialog", { state: "hidden" });
        assert.ok(await page.locator("#place-map-bar").isVisible());
        if (campus === "v-86" && kind === "cafeteria") {
          await press(`#place-pins button[data-id="${records[0].id}"]`);
          await page.waitForFunction(
            (id) => window.__atlas.state.selected?.id === id,
            records[0].id,
          );
        } else await press("#place-map-clear");
        assert.equal(await page.locator("#place-pins button").count(), 0);
      },
    );
  }
  console.log(
    `PASS ${browser.browserType().name()} ${layouts} category layouts, four campuses, filters, keyboard and pin selection`,
  );
}

// Project one surveyed room centre for the current camera. Only actual pointer
// input chooses the start. The test never assigns state or calls a map action.
function entranceTap() {
  const { scene, state } = window.__atlas;
  const [x, z] = state.floor.polygons.find((p) => p.label === "К-123").center;
  const v = scene.controls.target.clone().set(x, 0.16, z).project(scene.camera);
  const event = {
    clientX: ((v.x + 1) * innerWidth) / 2,
    clientY: ((1 - v.y) * innerHeight) / 2,
  };
  return [event.clientX, event.clientY, scene.pickUserLocation(event)?.roomId];
}

// A reachable route endpoint can be several metres away from the cabinets.
// Check the projected front panels too, including the corners nearest the UI.
async function checkVendingView(page, id) {
  const stop = vendingStops.find((v) => v.id === id);
  await page.waitForFunction((id) => {
    const scene = window.__atlas.scene;
    return scene.selectedId === id && !scene.transition;
  }, id);
  const result = await page.evaluate(({ machine, machineAngle, center }) => {
    const { scene } = window.__atlas;
    const { camera } = scene;
    const canvas = scene.renderer.domElement;
    const r = canvas.getBoundingClientRect();
    const s = Math.sin(machineAngle),
      c = Math.cos(machineAngle);
    const dx = camera.position.x - machine[0],
      dz = camera.position.z - machine[1];
    const points = [[center[0], 0.26, center[1]]];
    for (const u of [-0.91, 0.91])
      for (const y of [0.2, 1.86])
        points.push([
          machine[0] + u * c + 0.37 * s,
          y,
          machine[1] - u * s + 0.37 * c,
        ]);
    const hidden = points.filter(([x, y, z]) => {
      const p = scene.controls.target.clone().set(x, y, z).project(camera);
      return (
        document.elementFromPoint(
          r.left + ((p.x + 1) * r.width) / 2,
          r.top + ((1 - p.y) * r.height) / 2,
        ) !== canvas
      );
    });
    return { hidden, facing: (dx * s + dz * c) / Math.hypot(dx, dz) };
  }, stop);
  assert.ok(result.facing > 0.6, id + " must show the front of the machines");
  assert.deepEqual(result.hidden, [], id + " and its walking point must fit");
}

async function checkFood(browser, url, axePath, accessibility) {
  const campusView = (id) =>
    `campus=${id}&view=floor&floor=${id}-floor1&projection=3d`;
  await visit(
    browser,
    url,
    campusView("v-86"),
    [440, 956],
    axePath,
    async (page, press) => {
      await press("#sheet-toggle");
      await press('[data-category="cafeteria"]');
      await press("#place-map-list");
      await page.selectOption("#place-map-type", "vending");
      assert.equal(await page.locator("#place-map-items button").count(), 2);
      await accessibility(page, "food and vending");
      await press("#place-map-apply");
      await checkPins(
        page,
        vendingStops.filter((v) => v.campusId === "v-86"),
        "filtered food",
      );
      await press('#place-pins [data-id="v-86-vending-k"]');
      await page.waitForSelector("#room-favorite");
      await checkVendingView(page, "v-86-vending-k");
      assert.match(await page.innerText(".sidebar"), /примерно/);
      await press("#room-favorite");
      assert.match(await page.innerText("#room-favorite"), /В избранном/);
      await press("#room-to");
      if (await page.locator("#route-use-entrance").isVisible())
        await press("#route-use-entrance");
      if (
        !(await page.evaluate(() => window.__atlas.routes.getRoute()?.ok)) &&
        (await page.locator("#route-build").isEnabled())
      )
        await press("#route-build");
      await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
      assert.equal(
        await page.evaluate(() => window.__atlas.routes.getRoute().end.roomId),
        "v-86-vending-k",
      );
      await page.setViewportSize({ width: 956, height: 362 });
      await press("#route-dock-next");
      await page.waitForFunction(
        () =>
          window.__atlas.scene.navigationMode &&
          !window.__atlas.scene.transition,
      );
      assert.equal(
        await page.locator(".map-label.stair-action:visible").count(),
        0,
        "stay on the same floor to reach the vending machines",
      );
      assert.ok(
        await page.locator("#route-dock-progress").isHidden(),
        "without location data there are no empty distance labels",
      );
    },
  );
  await visit(
    browser,
    url,
    campusView("v-86") + "&room=v-86-vending-l",
    [393, 852],
    axePath,
    async (page) => {
      await page.waitForSelector("#room-to");
      await checkVendingView(page, "v-86-vending-l");
    },
  );
  await checkCyberVending(browser, url, axePath, accessibility);
  await checkMedicalRoute(browser, url, axePath, accessibility);
  await checkLowerHall(browser, url, axePath, accessibility);
  // The confirmed cafe now has a route endpoint. Its precise alias should
  // open the card, while a wider area query still offers the hall preview.
  await visit(
    browser,
    url,
    campusView("v-78"),
    [412, 915],
    axePath,
    async (page, press) => {
      await press("#sheet-toggle");
      await page.fill("#search", "кафе у Киберзоны");
      const option = '#results [role="option"][data-id="v-78-unifood-i"]';
      await page.waitForSelector(option);
      assert.equal(await page.locator('#results [role="option"]').count(), 1);
      await press(option);
      await page.waitForSelector("#room-to");
      assert.deepEqual(
        await page.evaluate(() => [
          window.__atlas.state.floor.level,
          window.__atlas.state.selected?.id,
        ]),
        [1, "v-78-unifood-i"],
      );
      assert.equal(
        await page.innerText("#room-card h2"),
        "Unifood в корпусе И",
      );
      await press("#room-to");
      await page.waitForSelector("#route-from");
      assert.equal(await page.inputValue("#route-to"), "Unifood в корпусе И");
    },
  );
  for (const [campus, query, level, total = 1, selected = 1] of [
    ["mp-1", "столовая", 2, 2, 2],
    ["v-78", "юнифуд", 1, 3],
    ["v-78", "Unifood", 2, 3, 2],
    ["v-78", "унифуд", 1, 3, 3],
    ["v-86", "банкомат", 1],
    ["s-20", "зона отдыха", 4],
    ["s-20", "Студсоюз", 4],
    ["s-20", "Профсоюз", 4],
    ["v-86", "Студсоюз", 1],
    ["v-78", "кафе рядом с Киберзоной", 1],
    ["v-78", "настольный теннис", 1],
    ["v-78", "бильярд", 2],
    ["v-78", "библиотека", 1, 2],
    ["v-78", "читальный зал", 2],
    ["mp-1", "гардероб", 1],
  ]) {
    await visit(
      browser,
      url,
      campusView(campus),
      [412, 915],
      axePath,
      async (page, press) => {
        await press("#sheet-toggle");
        await page.fill("#search", query);
        await page.waitForSelector(".guide-area");
        assert.equal(await page.locator(".guide-area").count(), total);
        if (["юнифуд", "унифуд", "Unifood"].includes(query)) {
          const precise = page.locator('#results [role="option"]');
          assert.deepEqual(
            (
              await precise.evaluateAll((nodes) =>
                nodes.map((node) => node.dataset.id),
              )
            ).sort(),
            ["v-78--floor-1--6ap", "v-78--floor-2--9y7", "v-78-unifood-i"],
          );
          assert.match(
            await page
              .locator('#results [data-id="v-78--floor-2--9y7"]')
              .innerText(),
            /Столовая/,
          );
        }
        await press(".guide-area:nth-of-type(" + selected + ")");
        await page.waitForFunction(
          (l) => window.__atlas.state.floor?.level === l,
          level,
        );
        assert.equal(await page.locator("#place-pins button").count(), 0);
        assert.equal(
          await page.evaluate(() => Boolean(window.__atlas.state.selected)),
          false,
        );
      },
    );
  }
}

async function checkOrigin(browser, url, axePath, accessibility, extended) {
  const cases = extended ? routeSizes : routeSizes.slice(0, 1);
  for (const size of cases) {
    await visit(
      browser,
      url,
      "campus=v-86&projection=building&view=overview",
      size,
      axePath,
      async (page, press, touch) => {
        await press("#entrance-view");
        await page.waitForFunction(() => window.__atlas.scene.streetApproach);
        if (size[0] === 390) {
          // Wait past the idle cutoff without the automatic reveal handler
          // doing an extra tap. The entrance is a two-step action.
          await page.waitForTimeout(6500);
          assert.ok(await page.locator("#entrance-view").isVisible());
          assert.equal(
            await page.locator("#entrance-view").getAttribute("aria-label"),
            "Войти в холл",
          );
        }
        await press("#entrance-view");
        await page.waitForFunction(
          () => window.__atlas.state.floor?.level === 1,
        );
        assert.equal(
          await page.locator("#entrance-view[data-enter]").count(),
          0,
        );
        await press("#route-open");
        if (size[0] === 390) {
          await press("#route-pick-origin");
          await press("#location-pick-cancel");
          assert.ok(
            !(await page.evaluate(
              () => window.__atlas.routes.getEndpoints().from,
            )),
          );
        }
        await press("#route-pick-origin");
        await page.waitForSelector("#location-pick-confirm");
        await accessibility(page, "route start picker");
        const [x, y, id] = await page.evaluate(entranceTap);
        assert.equal(id, "v-86--floor-3--2nj");
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
        await page.waitForFunction(() =>
          document
            .querySelector("#location-pick-validity")
            .textContent.includes("К-123"),
        );
        await press("#location-pick-confirm");
        await page.waitForFunction(
          () => window.__atlas.routes.getEndpoints().from,
        );
        assert.equal(await page.inputValue("#route-from"), "К-123");
        assert.ok(
          !(await page.evaluate(() => window.__atlas.state.userLocation)),
        );
        await page.fill("#route-to", "Л-117");
        await press("#route-results [role=option]");
        if (
          !(await page.evaluate(() => window.__atlas.routes.getRoute()?.ok)) &&
          (await page.locator("#route-build").isVisible())
        )
          await press("#route-build");
        await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
        assert.equal(
          await page.evaluate(
            () => window.__atlas.routes.getEndpoints().to.label,
          ),
          "Л-117",
        );
        if (size[0] === 390)
          await accessibility(page, "route from selected room");
      },
    );
  }
  console.log(
    `PASS ${browser.browserType().name()} ${cases.length} exterior, entrance, map tap and route journeys`,
  );
}

export async function checkCampusFeedback(
  browser,
  url,
  axePath,
  accessibility,
  extended,
) {
  await checkCategories(browser, url, axePath, accessibility, extended);
  await checkOrigin(browser, url, axePath, accessibility, extended);
  await checkFloorAndRecovery(browser, url, axePath, accessibility);
  await checkTabletRouteStart(browser, url, axePath);
  if (extended) {
    await checkFood(browser, url, axePath, accessibility);
    await checkLongSearch(browser, url, axePath, accessibility);
    await checkZoom(browser, url, axePath);
    await checkPlanWing(browser, url, axePath);
  }
}

// On an iPad the desktop sidebar is visible, but focusing a text box can
// open the system keyboard and replace the quick origin buttons with a list.
export async function checkTabletRouteStart(browser, url, axePath) {
  const hash =
    "campus=v-78&view=floor&projection=3d&floor=v-78-floor1&room=v-78-vending-i";
  const onTouch = browser.browserType().name() !== "firefox";
  for (const touchscreen of onTouch ? [true, false] : [false]) {
    await visit(
      browser,
      url,
      hash,
      [1032, 1244],
      axePath,
      async (page, press) => {
        await page.waitForSelector("#room-to");
        await press("#room-to");
        await page.waitForSelector("#route-use-entrance");
        assert.equal(
          await page.evaluate(
            () => document.activeElement?.id === "route-from",
          ),
          !touchscreen,
          "touch must leave quick actions available, mouse should focus the origin",
        );
        if (touchscreen) {
          await press("#route-use-entrance");
          await page.waitForSelector("#route-choice-dialog[open]");
          assert.equal(
            await page.locator("#route-choice-list button").count(),
            2,
          );
          await page.goto(
            url + "#campus=v-86&projection=building&view=overview",
          );
          await page.waitForFunction(
            () => window.__atlas?.state?.campus?.id === "v-86",
          );
          await press("#route-open");
          await page.waitForSelector("#route-to");
          assert.equal(
            await page.evaluate(
              () => document.activeElement?.tagName === "INPUT",
            ),
            false,
          );
          await press("#route-to");
          assert.equal(
            await page.evaluate(() => document.activeElement?.id),
            "route-to",
          );
        }
      },
      "reduce",
      touchscreen,
    );
  }
}

async function checkFloorAndRecovery(browser, url, axePath, accessibility) {
  await visit(
    browser,
    url,
    "campus=v-78&view=floor&floor=v-78-floor2&building=А",
    [701, 640],
    axePath,
    async (page, press) => {
      await press("#next-floor-open");
      await page.selectOption("#next-floor-wing", "А");
      const entrance = page.locator('[data-next-floor="v-78-floor2"]');
      assert.equal((await entrance.innerText()).trim(), "2");
      assert.match(
        await entrance.getAttribute("aria-label"),
        /2 этаж\s+Главный вход/,
      );
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator("#floor-entry-tip").waitFor();
      await accessibility(page, "compact entrance floor");
      await page.setViewportSize({ width: 520, height: 520 });
      await accessibility(page, "square entrance floor");
      await page.setViewportSize({ width: 701, height: 640 });
      await accessibility(page, "entrance floor");
      await page.selectOption("#next-floor-wing", "");
      await accessibility(page, "all wings");
      await press('[data-next-floor="v-78-floor4"]');
      await page.waitForFunction(
        () => window.__atlas.state.floor?.id === "v-78-floor4",
      );
      const wings = await page.evaluate(() => {
        const rooms = window.__atlas.scene.pickables.flatMap(
          (mesh) => mesh.userData?.faceRooms || [],
        );
        return [
          ...new Set(
            rooms
              .filter((room) => room.sourcePlanId === "v-78-floor3")
              .map((room) => room.sourceWing),
          ),
        ].sort();
      });
      assert.deepEqual(wings, ["Б", "В", "Г", "Д"]);
      await press("#next-floor-open");
      await page.selectOption("#next-floor-wing", "Д");
      await press('[data-next-floor="v-78-floor3"]');
      await page.waitForFunction(
        () =>
          window.__atlas.state.building === "Д" &&
          window.__atlas.state.floor?.id === "v-78-floor3",
      );
    },
  );
  const target = "v-86--floor-3--2r3";
  await visit(
    browser,
    url,
    "campus=v-86&from=v-86--floor-3--2ni&to=" + target,
    [390, 844],
    axePath,
    async (page, press) => {
      await page.waitForSelector("#route-show-place");
      assert.match(
        await page.innerText("#route-status"),
        /нет непрерывного пути/,
      );
      await accessibility(page, "unconnected door");
      await press("#route-show-place");
      await page.waitForFunction(
        (id) => window.__atlas.state.selected?.id === id,
        target,
      );
      const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
      assert.equal(params.get("room"), target);
      assert.ok(!params.has("from") && !params.has("to"));
      await page.reload();
      await page.waitForFunction(
        (id) => window.__atlas?.state.selected?.id === id,
        target,
      );
      assert.equal(await page.locator("#route-show-place").isVisible(), false);
      await page.locator("#room-card").waitFor();
      await press("#sheet-toggle");
      await page.waitForSelector(".sidebar.minimized");
      await press("#sheet-toggle");
      await page.locator("#search").waitFor();
      await page.fill("#search", "К-119");
      await press("#results [role=option]");
      await page.waitForSelector("#room-card");
      assert.match(await page.innerText("#room-card"), /К-119.*Туалет М/);
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector(".sidebar").getBoundingClientRect().height <=
            innerHeight * 0.7,
        ),
      );
      await press("#room-to");
      if (await page.locator("#route-use-entrance").isVisible())
        await press("#route-use-entrance");
      await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
      assert.match(
        await page.evaluate(() => window.__atlas.routes.getRoute().end.label),
        /^К-119/,
      );
      await accessibility(page, "destination with photographed number");
      // Before departure the entire 37 m route should be in frame even
      // when narrow labels and the bottom sheet reduce the available area.
      for (const [width, height] of [
        [412, 815],
        [320, 568],
        [844, 390],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(
          () => {
            const labels = [...document.querySelectorAll(".map-label.route")];
            const panel = document
              .querySelector(".sidebar")
              .getBoundingClientRect();
            return (
              !window.__atlas.scene.transition &&
              labels.length >= 2 &&
              labels.some((node) => node.textContent.includes("К-119")) &&
              labels.every((node) => {
                const box = node.getBoundingClientRect();
                return (
                  box.width > 0 &&
                  box.left >= 0 &&
                  box.top >= 0 &&
                  box.bottom <= innerHeight &&
                  box.right <= innerWidth &&
                  (box.bottom <= panel.top ||
                    box.left >= panel.right ||
                    box.right <= panel.left)
                );
              })
            );
          },
          undefined,
          { timeout: 5000 },
        );
      }
    },
  );
  console.log(
    `PASS ${browser.browserType().name()} wing selector, physical fourth floor and disconnected cafeteria fallback after reload`,
  );
}

async function checkZoom(browser, url, axePath) {
  for (const campus of ["v-86", "s-20", "mp-1", "v-78"]) {
    for (const motion of ["reduce", "no-preference"]) {
      // On an unfolded phone the entire MP-1 exterior fits below the
      // original fixed zoom-out threshold, even at the camera's limit.
      const size =
        campus === "mp-1" && motion === "reduce"
          ? [984, 1016]
          : campus === "v-86"
            ? [390, 844]
            : [440, 956];
      await visit(
        browser,
        url,
        "campus=" +
          campus +
          "&projection=building&view=overview&floor=" +
          campus +
          "-floor1",
        size,
        axePath,
        async (page, press) => {
          const settle = () =>
            page.waitForFunction(() => {
              const { scene, state } = window.__atlas;
              const span =
                scene.cameraViewDistance() * scene.cameraHalfFovTangent() * 2;
              return (
                !scene.transition && Math.abs(state.zoomSpan - span) < 1e-4
              );
            });
          await settle();
          const original = await page.evaluate(
            () => window.__atlas.state.zoomSpan,
          );
          let steps = 0;
          for (const [direction, mode] of [
            ["in", "floor"],
            ["out", "overview"],
          ]) {
            for (let i = 0; i < (direction === "in" ? 9 : steps); i++) {
              await press("#zoom-" + direction);
              await settle();
              if (direction === "out") continue;
              steps++;
              if (
                (await page.evaluate(() => window.__atlas.state.mode)) === mode
              )
                break;
            }
            assert.equal(
              await page.evaluate(() => window.__atlas.state.mode),
              mode,
              campus + " " + motion + " " + direction,
            );
            assert.equal(
              await page.evaluate(() => window.__atlas.scene.plan),
              false,
            );
            if (mode === "floor") {
              await page.waitForFunction(
                () => {
                  const toast = document.querySelector("#toast");
                  const sheet = document.querySelector(".sidebar");
                  const hint = toast.getBoundingClientRect();
                  const panel = sheet.getBoundingClientRect();
                  // Phones dock search at the bottom. Foldables can use the
                  // desktop sidebar with the hint to its right or below it.
                  return (
                    toast.hidden ||
                    hint.bottom <= panel.top ||
                    hint.left >= panel.right ||
                    hint.right <= panel.left ||
                    hint.top >= panel.bottom
                  );
                },
                undefined,
                { timeout: 1500 },
              );
              if (campus === "s-20") {
                assert.ok(
                  await page.evaluate(() => {
                    const { ground, context } = window.__atlas.scene;
                    const garden = context.children.find(
                      (n) => n.userData.cutawayCourt,
                    );
                    return (
                      garden &&
                      ground.renderOrder <
                        garden.getObjectByName("Двор").renderOrder &&
                      !ground.material.depthWrite
                    );
                  }),
                  "courtyard paving is painted above the grid",
                );
              }
            } else {
              assert.ok(
                await page.locator("#toast").isHidden(),
                "the floor hint must disappear with the floor",
              );
            }
          }
          const restored = await page.evaluate(() => {
            const { scene, state } = window.__atlas;
            return {
              span: state.zoomSpan,
              automatic: !scene.manualCamera && !!scene.lastBounds,
            };
          });
          assert.ok(
            Math.abs(restored.span / original - 1) < 0.001,
            "return to fitted zoom",
          );
          assert.ok(
            restored.automatic,
            "reverse button taps must restore automatic framing",
          );
          await page.setViewportSize({ width: size[1], height: size[0] });
          await page.waitForFunction(
            () => window.__atlas.scene.viewportWidth === innerWidth,
          );
          await settle();
          const rotated = await page.evaluate(
            () => window.__atlas.state.zoomSpan,
          );
          await press("#fit");
          await settle();
          assert.ok(
            Math.abs(
              (await page.evaluate(() => window.__atlas.state.zoomSpan)) /
                rotated -
                1,
            ) < 0.001,
            "a rotated overview should already fit without a manual reset",
          );
        },
        motion,
      );
    }
  }
  console.log(
    `PASS ${browser.browserType().name()} four-campus exterior cutaway and zoom out, ordinary and reduced motion`,
  );
}

async function checkPlanWing(browser, url, axePath) {
  // The third physical floor of Б is on the second plan. A tap must not
  // select the default floor of Б, even after the orientation changes.
  await visit(
    browser,
    url,
    "campus=v-78&view=floor&floor=v-78-floor2&projection=3d",
    [430, 932],
    axePath,
    async (page, press) => {
      const selector = '.wing-number[aria-label="Корпус Б, 3 этаж"]';
      await page.waitForSelector(selector);
      for (const [width, height] of [
        [430, 932],
        [932, 430],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(
          ([w, h]) => {
            const s = window.__atlas.scene;
            return (
              s.viewportWidth === w && s.viewportHeight === h && !s.transition
            );
          },
          [width, height],
        );
        // A resize updates the canvas before projected labels. Validate the
        // centre hit and both CSS and transformed sizes once the label settles.
        await page.waitForFunction((selector) => {
          const el = document.querySelector(selector);
          const r = el?.getBoundingClientRect();
          return (
            r &&
            el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          );
        }, selector);
        const size = await page.locator(selector).evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return [el.offsetWidth, el.offsetHeight, rect.width, rect.height];
        });
        // Same 0.01 CSS px transform tolerance as the device sweep.
        assert.ok(
          size[0] >= 44 &&
            size[1] >= 44 &&
            size[2] >= 43.99 &&
            size[3] >= 43.99,
          width + "×" + height + " wing Б: " + size.join(", "),
        );
      }
      await press(selector);
      await page.waitForFunction(() => window.__atlas.state.building === "Б");
      assert.deepEqual(
        await page.evaluate(() => [
          window.__atlas.state.floor.id,
          window.__atlas.state.floor.buildingLevels.Б,
        ]),
        ["v-78-floor2", 3],
      );
    },
  );
  console.log(
    "PASS " +
      browser.browserType().name() +
      " wing labels preserve physical floors after rotation",
  );
}

export async function checkMedicalRoute(browser, url, axePath, accessibility) {
  // The second room is omitted from the result list, but old bookmarks
  // keep it as their destination. Do not send visitors to room 101, 103.
  const annex = "s-20--floor-0--11l";
  await visit(
    browser,
    url,
    "campus=s-20&view=floor&projection=3d&from=s-20--floor-0--11j&to=" + annex,
    [412, 915],
    axePath,
    async (page) => {
      const endpoints = await page.evaluate(() => {
        const r = window.__atlas.routes.getRoute();
        return [r?.requestedDestination?.roomId, r?.end?.roomId, r?.partial];
      });
      assert.deepEqual(endpoints, [annex, "s-20--floor-0--14q", true]);
      assert.match(
        await page.innerText("#route-guidance-dock"),
        /между комнатами/,
      );
      await checkControlLayout(page, "Stromynka clinic door");
    },
  );
  const target = "v-86--floor-0--hz";
  const hash = "campus=v-86&projection=3d&from=v-86--floor-3--2ni&to=" + target;
  await visit(browser, url, hash, [440, 956], axePath, async (page, press) => {
    await page.waitForFunction(() => window.__atlas?.routes.getRoute()?.ok);
    const meta = await page.evaluate(() => {
      const r = window.__atlas.routes.getRoute();
      return [
        r.partial,
        r.requestedDestination.roomId,
        r.end.endpointKind,
        r.steps.length,
      ];
    });
    assert.deepEqual(meta.slice(0, 3), [true, target, "stairs"]);
    for (const [width, height] of [
      [440, 956],
      [932, 430],
      [320, 568],
      [1280, 800],
      [412, 915],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        ([expectedWidth, expectedHeight]) => {
          const { routes, scene } = window.__atlas;
          const box = scene.host.getBoundingClientRect();
          if (
            scene.transition ||
            Math.abs(innerWidth - expectedWidth) > 1 ||
            Math.abs(innerHeight - expectedHeight) > 1
          )
            return false;
          const dock = document
            .querySelector("#route-guidance-dock")
            .getBoundingClientRect();
          const labels = [
            ...document.querySelectorAll(".map-label.route"),
          ].filter((el) => el.getClientRects().length);
          if (labels.length < 2) return false;
          const visible = (x, y) =>
            x >= 0 &&
            y >= 0 &&
            x <= innerWidth &&
            y <= innerHeight &&
            (x < dock.left ||
              x > dock.right ||
              y < dock.top ||
              y > dock.bottom);
          return routes.getRoute().segments[0].points.every(([x, z]) => {
            const p = scene.camera.position
              .clone()
              .set(x, 0.3, z)
              .project(scene.camera);
            return visible(
              box.left + ((p.x + 1) * box.width) / 2,
              box.top + ((1 - p.y) * box.height) / 2,
            );
          });
        },
        [width, height],
        { timeout: 5500 },
      );
    }
    for (let i = 0; i < meta[3]; i++) await press("#route-dock-next");
    await page.waitForSelector(".map-label.route-room:visible");
    assert.equal(await page.innerText(".map-label.route-room"), "Л-036");
    assert.match(await page.innerText("#route-dock-instruction"), /справа/);
    assert.match(await page.innerText("#route-dock-note"), /не отмечен/);
    assert.doesNotMatch(
      await page.innerText("#route-guidance-dock"),
      /Вы пришли|\.\.|до Лестница|0 этаж/,
    );
    await accessibility(page, "lower landing before the health centre");
    await press("#route-dock-previous");
    await page.waitForFunction(
      () => window.__atlas.state.floor.id === "v-86-floor1",
    );
    assert.equal(
      await page.locator(".map-label.route-room:visible").count(),
      0,
    );
  });
}

export async function checkCyberVending(browser, url, axePath, accessibility) {
  const id = "v-78-vending-i";
  for (const [choice, viewport] of [
    ["library", [440, 956]],
    ["street", [915, 412]],
  ]) {
    await visit(
      browser,
      url,
      "campus=v-78&view=floor&floor=v-78-floor1&projection=3d",
      viewport,
      axePath,
      async (page, press) => {
        if (await page.locator(".sidebar.minimized").isVisible())
          await press("#sheet-toggle");
        await page.fill("#search", "автоматы");
        await page.waitForSelector(
          '#results [role=option][data-id="' + id + '"]',
        );
        assert.equal(await page.locator("#results [role=option]").count(), 1);
        await press("#results .nearby-map");
        await page.waitForSelector("#place-map-bar");
        await checkPins(
          page,
          vendingStops.filter((v) => v.campusId === "v-78"),
          "automata in И",
        );
        await press('#place-pins [data-id="' + id + '"]');
        await page.waitForSelector("#room-to");
        await checkVendingView(page, id);
        assert.match(await page.innerText("#room-card"), /Автоматы в холле И/);
        assert.match(await page.innerText("#room-card"), /примерно/);
        await press("#room-to");
        if (await page.locator("#route-use-entrance").isVisible())
          await press("#route-use-entrance");
        await page.waitForSelector("#route-choice-dialog[open]");
        assert.equal(
          await page.locator("#route-choice-list button").count(),
          2,
        );
        if (choice === "library")
          await accessibility(
            page,
            "alternative routes to the vending machines",
          );
        const index = choice === "library" ? 0 : 1;
        await press('[data-route-choice="' + index + '"]');
        await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
        const info = await page.evaluate(() => {
          const route = window.__atlas.routes.getRoute();
          return [
            route.end.roomId,
            route.end.endpointKind,
            route.routeOptionId,
            !!route.partial,
          ];
        });
        assert.deepEqual(info, [id, "vending", choice, false]);
      },
    );
  }
}
export async function checkLongSearch(browser, url, axePath, accessibility) {
  const size = [430, 932];
  await visit(
    browser,
    url,
    "campus=v-78&view=floor&floor=v-78-floor2&projection=2d",
    size,
    axePath,
    async (page, press, touch) => {
      await press("#route-open");
      await press("#route-to");
      await page.fill("#route-to", "туалеты");
      const options = page.locator("#route-results button[data-id]");
      await options.first().waitFor();
      assert.equal(await options.count(), 94);
      const option = options.last();
      const id = await option.getAttribute("data-id");
      if (touch) await option.tap();
      else await option.click();
      assert.equal(
        await page.evaluate(() => window.__atlas.routes.getEndpoints().to?.id),
        id,
      );
    },
  );
  for (const [campus, count] of [
    ["v-86", 62],
    ["s-20", 21],
    ["mp-1", 43],
    ["v-78", 39],
  ]) {
    await visit(
      browser,
      url,
      `campus=${campus}&view=floor&floor=${campus}-floor1&projection=2d`,
      size,
      axePath,
      async (page, press, touch) => {
        await press("#sheet-toggle");
        await page.fill("#search", "лестницы");
        const options = page.locator("#results [role=option]");
        await options.first().waitFor();
        assert.equal(await options.count(), count, campus);
        const connected =
          campus === "v-86" || campus === "s-20" || campus === "mp-1";
        if (connected)
          assert.match(
            await options.last().innerText(),
            /(?:этаж|Уровень 0) →/,
          );
        const descriptions = await options.allInnerTexts();
        if (campus === "s-20" || campus === "v-86") {
          assert.ok(
            descriptions.every((s) => s.includes(" →")),
            campus,
          );
        }
        if (campus === "v-78") {
          assert.equal(
            descriptions.filter(
              (s) => s.includes("проход не проверен") && s.includes("Корпус Д"),
            ).length,
            7,
          );
        }
        if (campus === "mp-1") {
          const fixed = descriptions.filter((s) => !s.includes(" →"));
          assert.equal(fixed.length, 4);
          assert.equal(
            fixed.filter((s) => s.includes("только ориентир")).length,
            3,
          );
          assert.ok(
            fixed.some((s) => s.includes("Б-504") && s.includes("заперт")),
          );
          for (const label of [
            "Цоколь",
            "1 этаж",
            "2 этаж",
            "3 этаж",
            "4 этаж",
            "5 этаж",
          ]) {
            assert.ok(
              descriptions.some((item) => item.includes(label + " →")),
              label + " has an onward connection",
            );
          }
        }
        const records = await options.evaluateAll((rows) =>
          rows.map((b) => ({ id: b.dataset.id })),
        );
        await press("#results .nearby-map");
        await page.waitForSelector("#place-map-bar");
        assert.equal(new Set(records.map((r) => r.id)).size, count);
        await checkPins(page, records, `${campus} stair landings`);
        await press("#place-map-list");
        const rows = page.locator("#place-map-items button");
        assert.equal(await rows.count(), count);
        await checkPlaceRows(page, campus + " stairs");
        if (campus === "v-86") await accessibility(page, "stair map");
        await rows.last().scrollIntoViewIfNeeded();
        await page.selectOption("#place-map-level", `${campus}-floor1`);
        assert.equal(
          await page
            .locator("#place-map-items")
            .evaluate((list) => list.scrollTop),
          0,
        );
        assert.ok((await rows.count()) > 0 && (await rows.count()) < count);
        await press("#place-map-apply");
        await press("#place-map-list");
        const row = rows.last();
        if (touch) await row.tap();
        else await row.click();
        await page.waitForFunction(
          () => window.__atlas.state.selected?.kind === "stairs",
        );
        assert.equal(
          await page.evaluate(() => window.__atlas.state.floor.id),
          `${campus}-floor1`,
        );
        if (campus === "mp-1")
          assert.ok(
            (await page.locator("#room-card [data-target]").count()) > 0,
          );
        if (connected) {
          const target = await page.evaluate(
            () => window.__atlas.state.selected.targets[0].floorId,
          );
          await press("#room-card [data-target]");
          await page.waitForFunction(
            (expected) => window.__atlas.state.floor?.id === expected,
            target,
          );
        }
      },
    );
  }
  console.log(
    "PASS",
    browser.browserType().name(),
    "long result lists, stair landings and floor links",
  );
}

export async function checkLowerHall(browser, url, axePath, accessibility) {
  const campus = "campus=v-86&projection=3d&view=floor&floor=v-86-floor1";
  for (const [index, stop] of lowerHallStops.entries()) {
    await visit(
      browser,
      url,
      campus,
      [
        [440, 956],
        [412, 915],
        [393, 852],
      ][index],
      axePath,
      async (page, press) => {
        await press("#sheet-toggle");
        if (stop.kind === "cafeteria") {
          await press('[data-category="cafeteria"]');
          const food = catalog.filter(
            (r) => r.campusId === "v-86" && placeCategory(r) === "cafeteria",
          );
          await checkPins(page, food, "lower hall and first floor");
          await press("#place-map-list");
          await page.selectOption("#place-map-type", "dining");
          assert.equal(
            await page.locator("#place-map-items button").count(),
            2,
          );
          await page.selectOption("#place-map-level", stop.floorId);
          assert.equal(
            await page.locator("#place-map-items button").count(),
            1,
          );
          await press("#place-map-apply");
          await checkPins(page, [stop], "buffet on lower floor only");
          await press('#place-pins [data-id="' + stop.id + '"]');
        } else {
          await page.fill(
            "#search",
            stop.kind === "cloakroom" ? "гардероб" : "настольный теннис",
          );
          await press('#results [role="option"][data-id="' + stop.id + '"]');
        }
        await page.waitForSelector("#room-to");
        await page.waitForFunction((id) => {
          const { state, scene } = window.__atlas;
          return (
            state.selected?.id === id &&
            scene.selectedId === id &&
            !scene.transition &&
            state.floor.level === 0
          );
        }, stop.id);
        assert.match(
          await page.innerText(".sidebar"),
          /Нижний холл · уровень 0/,
        );
        assert.match(await page.innerText(".sidebar"), /примерно/);
        const badge = page.locator(
          '.map-label[data-id="' + stop.id + '"]:visible',
        );
        assert.equal(await badge.getAttribute("aria-label"), stop.label);
        if (!index) await accessibility(page, "В-86 buffet in the lower hall");
        await press("#room-to");
        if (await page.locator("#route-use-entrance").isVisible())
          await press("#route-use-entrance");
        if (
          !(await page.evaluate(() => window.__atlas.routes.getRoute()?.ok)) &&
          (await page.locator("#route-build").isEnabled())
        )
          await press("#route-build");
        await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
        const steps = await page.evaluate(() => {
          const r = window.__atlas.routes.getRoute();
          return [r.partial, r.end.roomId, r.lastLeg?.kind, r.steps.length];
        });
        assert.deepEqual(steps.slice(0, 3), [true, stop.id, "hall-landmark"]);
        if (index === 1)
          await page.setViewportSize({ width: 915, height: 412 });
        for (let i = 0; i < steps[3]; i++) await press("#route-dock-next");
        await page.waitForFunction(
          () => window.__atlas.state.floor.level === 0,
        );
        assert.equal(
          await page.innerText("#route-dock-instruction"),
          stop.directions,
        );
        const dock = await page.innerText("#route-guidance-dock");
        assert.doesNotMatch(dock, /Вы пришли|0 этаж|до Нижний холл|до двери/);
        assert.match(dock, /уточните по ориентирам/);
        // Check the projected sign, coat rail and piano, not just the marker.
        // The user needs to recognise the object at the end of the walk.
        const cue = [
          [-7.524, 1.49, 58.04],
          [8.4, 1.655, 53.75],
          [19.445, 0.94, 62.314],
        ][index];
        const cueInView = (position) => {
          const { scene } = window.__atlas;
          if (scene.transition || !scene.lastBounds) return false;
          const [left, , right] = scene.lastBounds;
          const p = scene.controls.target
            .clone()
            .set(...position)
            .project(scene.camera);
          const canvas = scene.renderer.domElement;
          const r = canvas.getBoundingClientRect();
          return (
            right - left < 15 &&
            Math.abs(p.z) < 1 &&
            document.elementFromPoint(
              r.left + ((p.x + 1) * r.width) / 2,
              r.top + ((1 - p.y) * r.height) / 2,
            ) === canvas
          );
        };
        await page.waitForFunction(cueInView, cue);
        await press("#route-dock-previous");
        await page.waitForFunction(() => {
          const { scene } = window.__atlas;
          return (
            !scene.transition && scene.lastBounds[2] - scene.lastBounds[0] > 25
          );
        });
        await press("#route-dock-next");
        await page.waitForFunction(cueInView, cue);
      },
    );
  }
}
