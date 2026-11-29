import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, firefox, webkit } from "playwright-core";
import { build, preview } from "vite";
import {
  checkChromiumZoomBreakpoints,
  checkDesktopLayout,
} from "./lib/audit-desktop-layout.mjs";
import {
  checkHingedRouteDock,
  checkPhoneLayout,
} from "./lib/audit-phone-layout.mjs";
import { checkTypedRoute } from "./lib/audit-typed-route.mjs";
import { checkLandmarkPreviews } from "./lib/audit-route-landmarks.mjs";
import { checkWinterSeason } from "./lib/audit-winter-season.mjs";
import { checkWinterPhone } from "./lib/audit-winter-phone.mjs";
import {
  checkGuidanceFlow,
  prepareDeniedLocation,
} from "./lib/audit-guidance-flow.mjs";

const engines = { chromium, firefox, webkit };
const selected = process.argv.length > 2 ? process.argv.slice(2) : ["chromium"];
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const phones = [
  [280, 653],
  [320, 480],
  [320, 568],
  [360, 640],
  [375, 812],
  [512, 300],
  [568, 320],
  [667, 375],
  [740, 360],
];
const largeScreens = [
  [768, 1024],
  [820, 1180],
  [1024, 768],
  [1024, 600],
  [1280, 720],
  [1920, 1080],
  [2560, 1080],
];
const errors = [];

async function checkAccessibility(page, stage) {
  const violations = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: [
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ],
      },
      resultTypes: ["violations"],
    });
    return violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    }));
  });
  assert.deepEqual(violations, [], stage + ": " + JSON.stringify(violations));
}

async function checkGlass(page) {
  const theme = page.locator("#theme-setting");
  const quality = page.locator("#quality-setting");
  const originalQuality = await quality.inputValue();
  await quality.selectOption("balanced");
  const read = () =>
    page.evaluate(() => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      return [
        ".sidebar",
        "#settings-dialog",
        "#settings-open",
        "#mode-toggle",
        "#building-view-toggle",
      ].map((selector) => {
        const style = getComputedStyle(document.querySelector(selector));
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = style.backgroundColor;
        context.fillRect(0, 0, 1, 1);
        return {
          selector,
          alpha: context.getImageData(0, 0, 1, 1).data[3] / 255,
          blur:
            style.backdropFilter ||
            style.getPropertyValue("-webkit-backdrop-filter"),
        };
      });
    });
  for (const [value, panelAlpha, controlAlpha] of [
    ["light", 0.7, 0.65],
    ["dark", 0.76, 0.72],
  ]) {
    await theme.selectOption(value);
    for (const { selector, alpha, blur } of await read()) {
      const panel = selector === ".sidebar" || selector === "#settings-dialog";
      assert.ok(
        Math.abs(alpha - (panel ? panelAlpha : controlAlpha)) <= 1 / 255,
        `${selector} in ${value} theme has background opacity ${alpha}`,
      );
      assert.match(blur, /blur\(/u, selector);
    }
  }
  await quality.selectOption("low");
  for (const { selector, alpha, blur } of await read()) {
    assert.equal(alpha, 1, selector);
    assert.equal(blur, "none", selector);
  }
  await quality.selectOption(originalQuality);
}

function showsExteriorModel() {
  const atlas = window.__atlas;
  if (
    atlas?.state.mode !== "overview" ||
    atlas.scene.plan ||
    atlas.scene.buildingOverview ||
    atlas.scene.routeOverview
  )
    return false;
  let hasRoof = false;
  atlas.scene.model.traverse((mesh) => {
    if (mesh.userData.role === "roof" && !mesh.material?.transparent)
      hasRoof = true;
  });
  return hasRoof;
}

async function checkChangingWindow(page, url) {
  const button = (id) => page.locator("#" + id);
  const resize = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const host = document.querySelector("#viewport"),
        canvas = host?.querySelector("canvas");
      return (
        canvas &&
        Math.abs(
          window.__atlas.scene.perspectiveCamera.aspect -
            host.clientWidth / host.clientHeight,
        ) < 1e-4 &&
        Math.abs(canvas.getBoundingClientRect().width - host.clientWidth) < 2 &&
        Math.abs(canvas.getBoundingClientRect().height - host.clientHeight) < 2
      );
    });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  };
  await resize(720, 720);
  await checkAccessibility(page, "map");
  const viewTrigger = button("mode-toggle");
  const viewMenu = button("map-view-options");
  const viewOption = (name) => viewMenu.getByRole("menuitemradio", { name });
  const building = page.getByRole("button", { name: "Трёхмерное здание" });
  assert.equal(await viewTrigger.innerText(), "2D/3D");
  assert.equal(await building.innerText(), "");
  assert.equal(await building.locator("svg").count(), 1);
  assert.equal(await building.getAttribute("aria-pressed"), "false");
  await viewTrigger.focus();
  await page.keyboard.press("ArrowDown");
  await viewMenu.waitFor();
  await checkAccessibility(page, "map view options");
  assert.deepEqual(
    await viewMenu.getByRole("menuitemradio").allTextContents(),
    ["2D", "3D"],
  );
  assert.equal(await viewOption("3D").getAttribute("aria-checked"), "true");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "2d");
  const floorBeforeExterior = await page.evaluate(
    () => window.__atlas.state.floor.id,
  );
  const triggerBox = await viewTrigger.boundingBox();
  const x = triggerBox.x + triggerBox.width / 2;
  const y = triggerBox.y + triggerBox.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 10);
  await viewMenu.waitFor();
  const projectionBox = await viewOption("3D").boundingBox();
  await page.mouse.move(
    projectionBox.x + projectionBox.width / 2,
    projectionBox.y + projectionBox.height / 2,
  );
  await page.mouse.up();
  assert.equal(await viewMenu.isVisible(), false);
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "3d");
  await viewTrigger.click();
  await viewOption("2D").click();
  await building.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(showsExteriorModel);
  assert.equal(await viewMenu.isVisible(), false);
  assert.equal(await building.getAttribute("aria-pressed"), "true");
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "2d");
  await page.reload();
  await page.waitForFunction(showsExteriorModel);
  assert.equal(await building.getAttribute("aria-pressed"), "true");
  await building.click();
  await page.waitForFunction(
    () => window.__atlas.state.mode === "floor" && window.__atlas.scene.plan,
  );
  assert.equal(await building.getAttribute("aria-pressed"), "false");
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "2d");
  assert.equal(
    await page.evaluate(() => window.__atlas.state.floor.id),
    floorBeforeExterior,
  );
  await building.click();
  await page.waitForFunction(showsExteriorModel);
  if (page.context().browser().browserType().name() === "chromium") {
    const frames = await page.evaluate(() => {
      const { scene } = window.__atlas;
      const gl = scene.renderer.getContext();
      const extension = gl.getExtension("WEBGL_lose_context");
      scene.renderer.domElement.addEventListener(
        "webglcontextlost",
        () => {
          setTimeout(() => extension.restoreContext(), 150);
        },
        { once: true },
      );
      extension.loseContext();
      return scene.renderedFrames;
    });
    await page.waitForFunction((before) => {
      const { scene } = window.__atlas;
      return (
        !scene.renderer.getContext().isContextLost() &&
        scene.renderedFrames > before &&
        scene.renderer.info.memory.geometries > 0
      );
    }, frames);
  }
  await button("settings-open").click();
  await button("theme-setting").selectOption("light");
  await page.waitForFunction(() => {
    const scene = window.__atlas?.scene;
    const winter = scene?.winterExterior?.group;
    return (
      scene?.reducedMotion &&
      winter?.getObjectByName("Сугробы по краям прохода")?.geometry?.attributes
        .position.count > 0 &&
      winter.children.filter(({ name }) => name.startsWith("Студент"))
        .length === 4 &&
      scene.context.getObjectByName("Аллея между проходной и входом") &&
      !document.querySelector(".winter-snow")
    );
  });
  await button("theme-setting").selectOption("system");
  assert.equal(
    await page.evaluate(() => Boolean(window.__atlas.scene.winterExterior)),
    true,
  );
  await button("settings-close").click();
  await viewTrigger.click();
  await viewOption("3D").click();
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "3d");
  assert.equal(await building.getAttribute("aria-pressed"), "false");
  assert.equal(
    await page.evaluate(() => window.__atlas.state.floor.id),
    floorBeforeExterior,
  );
  await viewTrigger.click();
  assert.equal(
    await page.evaluate(() =>
      window.dispatchEvent(new Event("atlas:back", { cancelable: true })),
    ),
    false,
  );
  assert.equal(await viewMenu.isVisible(), false);
  await button("desktop-help-open").click();
  await checkAccessibility(page, "map controls help");
  await button("desktop-help-close").click();
  await button("settings-open").click();
  await page.getByRole("dialog", { name: "Настройки" }).waitFor();
  await resize(600, 345);
  await checkAccessibility(page, "settings in landscape");
  await checkGlass(page);
  await button("location-options").click();
  await page.getByRole("dialog", { name: "Местоположение" }).waitFor();
  await checkAccessibility(page, "location in dark theme");
  await page.keyboard.press("Escape");
  await resize(520, 520);
  await button("next-floor-open").click();
  await checkAccessibility(page, "floor picker");
  await button("next-floor-rooms").click();
  await checkAccessibility(page, "building rooms");
  await button("building-rooms-close").click();
  await page.keyboard.press("/");
  await button("search").fill("туалеты");
  await page.locator(".nearby-more").waitFor();
  await checkAccessibility(page, "category search");
  await button("search").press("ArrowDown");
  assert.equal(
    await page.evaluate(() => document.activeElement.getAttribute("role")),
    "option",
  );
  await page.keyboard.press("Enter");
  await button("room-card").waitFor({ state: "visible" });
  await resize(390, 844);
  await checkAccessibility(page, "place card");
  const selectedPlace = await page.evaluate(
    () => window.__atlas.state.selected.id,
  );
  await button("room-favorite").focus();
  await page.keyboard.press("Enter");
  assert.match(await button("room-favorite").innerText(), /В избранном/);
  await page.reload();
  await button("room-favorite").waitFor();
  assert.match(await button("room-favorite").innerText(), /В избранном/);
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await resize(844, 390);
  assert.equal(
    await page.evaluate(() => window.__atlas.state.selected.id),
    selectedPlace,
  );
  await page.locator(".card-close").focus();
  await page.keyboard.press("Enter");
  const previousView = new URL(page.url()).hash;
  const params = new URLSearchParams({
    campus: "v-78",
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-1--6dn",
  });
  await page.goto(url + "#" + params);
  await page.waitForFunction(
    () => window.__atlas?.routes.getRoute()?.end.label === "Г-209",
  );
  await page.goBack({ waitUntil: "commit" });
  await page.waitForFunction(
    (hash) =>
      location.hash === hash &&
      window.__atlas?.state.floor &&
      !window.__atlas.routes.getRoute(),
    previousView,
  );
  await page.goForward({ waitUntil: "commit" });
  await page.waitForFunction(
    () => window.__atlas?.routes.getRoute()?.end.label === "Г-209",
  );
  await resize(701, 521);
  await checkAccessibility(page, "route across layout breakpoint");
  const before = await button("route-dock-meta").innerText();
  await resize(700, 520);
  assert.equal(await button("route-dock-meta").innerText(), before);
  await button("route-dock-close").click();
  assert.equal(
    await page.evaluate(() => window.__atlas.routes.getRoute()),
    null,
  );

  const optionsParams = new URLSearchParams({
    campus: "v-78",
    from: "v-78--floor-2--9yb",
    to: "v-78--floor-2--a7o",
    routeOption: "unavailable",
  });
  await page.goto(url + "#" + optionsParams);
  const optionDialog = button("route-choice-dialog");
  await optionDialog.waitFor();
  await checkAccessibility(page, "route choice");
  await optionDialog.getByRole("button", { name: /по улице/i }).click();
  const streetIsSelected = () =>
    window.__atlas?.routes.getRoute()?.routeOptionId === "street";
  await page.waitForFunction(streetIsSelected);
  assert.equal(
    new URLSearchParams(new URL(page.url()).hash.slice(1)).get("routeOption"),
    "street",
  );
  await page.reload();
  await page.waitForFunction(streetIsSelected);
  assert.equal(await optionDialog.isVisible(), false);
  await button("route-dock-close").click();
  assert.equal(new URL(page.url()).hash.includes("routeOption="), false);
}

async function checkCutouts(browser, url) {
  const cases = [
    [390, 844, { top: 42, bottom: 26 }],
    [844, 390, { left: 42, bottom: 18 }],
    [844, 390, { right: 42, bottom: 18 }],
    [280, 653, { top: 24, bottom: 16 }],
  ];
  for (const [width, height, insets] of cases) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      reducedMotion: width === 390 ? "no-preference" : "reduce",
    });
    try {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
      await page.goto(
        url + "#campus=v-78&from=v-78--floor-2--9yb&to=v-78--floor-1--6dn",
      );
      await page.waitForFunction(() => window.__atlas?.routes.getRoute()?.ok);
      for (const id of [
        "mode-toggle",
        "building-view-toggle",
        "settings-open",
        "next-floor-open",
        "fit",
        "locate-open",
        "zoom-in",
        "zoom-out",
        "route-dock-close",
      ]) {
        const button = page.locator("#" + id);
        const box = await button.boundingBox();
        assert.ok(
          box &&
            box.x >= (insets.left || 0) &&
            box.y >= (insets.top || 0) &&
            box.x + box.width <= width - (insets.right || 0) + 1 &&
            box.y + box.height <= height - (insets.bottom || 0) + 1,
          id + " intersects screen cutout",
        );
        await button.tap({ trial: true, timeout: 5000 });
      }
      if (width === 390) {
        const trigger = page.locator("#mode-toggle");
        const menu = page.locator("#map-view-options");
        const building = page.locator("#building-view-toggle");
        const center = ({ x, y, width, height }) => ({
          x: x + width / 2,
          y: y + height / 2,
        });
        const start = center(await trigger.boundingBox());
        const next = center(await building.boundingBox());
        assert.ok(next.x > start.x);
        assert.ok(Math.abs(next.y - start.y) < 1);
        const touch = (type, point) =>
          cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: point ? [point] : [],
          });
        await touch("touchStart", start);
        await touch("touchMove", { x: start.x, y: start.y + 12 });
        await menu.waitFor();
        const initialHighlight = await menu.evaluate((element) =>
          element.style.getPropertyValue("--map-view-highlight-y"),
        );
        const target = center(
          await menu.getByRole("menuitemradio", { name: "2D" }).boundingBox(),
        );
        const middle = center(
          await menu.locator('[data-map-view="3d"]').boundingBox(),
        );
        await touch("touchMove", { x: middle.x - 20, y: middle.y - 7 });
        await page.waitForFunction(
          () =>
            document.querySelector("#map-view-switch").dataset.dragging ===
            "true",
        );
        const lensY = await menu.evaluate((element) =>
          element.style.getPropertyValue("--map-view-lens-y"),
        );
        await touch("touchMove", { x: middle.x + 20, y: middle.y + 7 });
        await page.waitForFunction(
          (previous) =>
            document
              .querySelector("#map-view-options")
              .style.getPropertyValue("--map-view-lens-y") !== previous,
          lensY,
        );
        await touch("touchMove", target);
        await page.waitForFunction(
          (initial) =>
            document
              .querySelector("#map-view-options")
              .style.getPropertyValue("--map-view-highlight-y") !== initial,
          initialHighlight,
        );
        await touch("touchEnd");
        assert.equal(
          await trigger.getAttribute("data-map-view-selected"),
          "2d",
        );
        assert.equal(await menu.isVisible(), false);
        await trigger.tap();
        await menu.getByRole("menuitemradio", { name: "3D" }).tap();
        await building.tap();
        await page.waitForFunction(showsExteriorModel);
        assert.equal(await menu.isVisible(), false);
        assert.equal(await building.getAttribute("aria-pressed"), "true");
        assert.equal(
          await page.evaluate(() => window.__atlas.routes.getRoute()?.ok),
          true,
        );
        await page.locator("#route-dock-next").tap();
        await page.waitForFunction(() => window.__atlas.state.mode === "floor");
        assert.equal(await building.getAttribute("aria-pressed"), "false");
        assert.equal(
          await trigger.getAttribute("data-map-view-selected"),
          "3d",
        );
        assert.equal(
          await page.evaluate(() => window.__atlas.routes.getRoute()?.ok),
          true,
        );
      }
      console.log("PASS chromium", width + "x" + height, "cutout", insets);
    } finally {
      await page.close();
    }
  }
}

async function run(engine, url) {
  const browser = await engines[engine].launch({
    ...(engine === "chromium"
      ? {
          executablePath: process.env.CHROMIUM_EXECUTABLE,
          args: ["--enable-unsafe-swiftshader"],
        }
      : {}),
  });
  try {
    await checkTypedRoute(browser, url);
    await checkLandmarkPreviews(browser, url);
    await checkWinterSeason(browser, url);
    if (engine !== "firefox") await checkWinterPhone(browser, engine, url);
    if (engine === "chromium") {
      await checkCutouts(browser, url);
      await checkHingedRouteDock(browser, url);
    }
    const cases = [
      {
        name: "manual guidance after location denial",
        size: [402, 675],
        touch: true,
        check: checkGuidanceFlow,
        setup: prepareDeniedLocation,
      },
      {
        name: "resize, keyboard, links and accessibility",
        size: [720, 720],
        check: (page) => checkChangingWindow(page, url),
      },
    ];
    for (const size of engine === "chromium"
      ? phones
      : [
          [320, 480],
          [667, 375],
        ])
      cases.push({ name: "phone", size, check: checkPhoneLayout, touch: true });
    for (const size of engine === "chromium"
      ? largeScreens
      : [
          [768, 1024],
          [1280, 720],
        ])
      cases.push({
        name: "large screen",
        size,
        check: checkDesktopLayout,
        touch: size[0] <= 1024 && engine !== "firefox",
      });
    for (const {
      name,
      size: [width, height],
      check,
      touch = false,
      setup,
    } of cases) {
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: touch,
        ...((name === "phone" || setup) && engine !== "firefox"
          ? { isMobile: true }
          : {}),
        reducedMotion: "reduce",
        ...(setup ? { colorScheme: "dark" } : {}),
      });
      const uncaught = [];
      context.on("page", (p) =>
        p.on("pageerror", (e) => uncaught.push(e.stack || e.message)),
      );
      const page = await context.newPage();
      try {
        page.setDefaultTimeout(12000);
        if (setup) await setup(page);
        if (name === "resize, keyboard, links and accessibility")
          await page.clock.setFixedTime(new Date("2026-12-01T12:00:00+03:00"));
        if (
          !setup &&
          check !== checkPhoneLayout &&
          check !== checkDesktopLayout
        )
          await page.addInitScript({ path: axePath });
        await page.goto(setup ? url + "#projection=2d" : url);
        await page.waitForFunction(
          () => window.__atlas?.state.floorData.length,
        );
        await check(page, { width, height });
        assert.deepEqual(uncaught, []);
        console.log(
          "PASS",
          engine,
          browser.version(),
          width + "x" + height,
          name,
        );
      } catch (error) {
        errors.push({ engine, width, height, name, error: error.message });
        console.error(
          "FAIL",
          engine,
          width + "x" + height,
          name,
          error.message,
        );
        console.error(
          await page
            .evaluate(() => ({
              viewport: [innerWidth, innerHeight],
              activeElement: document.activeElement?.id,
              sidebar: document.querySelector(".sidebar")?.className,
              dialogs: [...document.querySelectorAll("dialog[open]")].map(
                (dialog) => dialog.id,
              ),
              hash: location.hash,
            }))
            .catch(() => "Page closed"),
        );
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

for (const name of selected)
  assert.ok(Object.hasOwn(engines, name), "Unknown browser " + name);
let server, directory;
try {
  let url = process.env.UI_TEST_URL;
  if (!url) {
    directory = await mkdtemp(path.join(tmpdir(), "mirea-ui-"));
    await build({ base: "/", build: { outDir: directory, emptyOutDir: true } });
    server = await preview({
      base: "/",
      build: { outDir: directory },
      preview: { host: "127.0.0.1", port: 0, open: false },
    });
    url = server.resolvedUrls.local[0];
  }
  for (const name of selected) {
    await run(name, url);
    if (name === "chromium") {
      await checkChromiumZoomBreakpoints(
        chromium,
        url,
        process.env.CHROMIUM_EXECUTABLE,
      );
      console.log("PASS chromium native tab zoom, 10 boundary sizes");
    }
  }
  if (errors.length) process.exitCode = 1;
} finally {
  if (server) await server.close();
  if (directory) await rm(directory, { recursive: true, force: true });
}
