import { checkPirogovskaya } from "./lib/audit-pirogovskaya-ui.mjs";
import {
  checkNativeFallbackLink,
  checkNativeLinks,
} from "./lib/audit-native-links.mjs";
import { checkDeviceProfiles } from "./lib/audit-device-profiles.mjs";
import { checkProjectPage } from "./lib/audit-project-page.mjs";
import { checkCampusFeedback } from "./lib/audit-campus-feedback.mjs";
import { checkCampusSwitcher } from "./lib/audit-campus-switcher.mjs";
import { checkControlLayout } from "./lib/audit-control-layout.mjs";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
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
import { checkCampusExteriorSeasons } from "./lib/audit-campus-exteriors.mjs";
import { checkWinterSeason } from "./lib/audit-winter-season.mjs";
import { checkWinterPhone } from "./lib/audit-winter-phone.mjs";
import { checkSportsUI } from "./lib/audit-sports-ui.mjs";
import { checkMapZoom, checkRestoredViewport } from "./lib/audit-map-zoom.mjs";
import { checkClassroomsUI } from "./lib/audit-classrooms-ui.mjs";
import {
  checkRoutePanelSpacing,
  checkWebWayfinding,
} from "./lib/audit-web-wayfinding.mjs";
import { checkTouchNavigation } from "./lib/audit-touch-navigation.mjs";
import {
  checkGuidanceFlow,
  prepareDeniedLocation,
} from "./lib/audit-guidance-flow.mjs";

import {
  checkCampusNavigation,
  checkClearFields,
} from "./lib/audit-campus-navigation.mjs";

const engines = { chromium, firefox, webkit };
const extended = process.argv.includes("--product");
const mobileProfiles = process.argv.includes("--devices");
const projectPage = process.argv.includes("--project");
const campusOnly = process.argv.includes("--campus");
const sportsOnly = process.argv.includes("--sports");
const zoomOnly = process.argv.includes("--zoom");
const touchOnly = process.argv.includes("--touch");
const classroomsOnly = process.argv.includes("--classrooms");
const requested = process.argv
  .slice(2)
  .filter(
    (name) =>
      ![
        "--product",
        "--devices",
        "--project",
        "--sports",
        "--zoom",
        "--touch",
        "--campus",
        "--classrooms",
      ].includes(name),
  );
const selected = requested.length
  ? requested
  : mobileProfiles
    ? ["chromium", "webkit"]
    : ["chromium"];
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const phones = [
  [280, 653],
  [320, 480],
  [320, 568],
  [360, 640],
  [375, 812],
  [412, 915],
  [440, 956],
  [915, 412],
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
      targets: nodes.map((node) => ({
        target: node.target,
        html: node.html.slice(0, 180),
      })),
    }));
  });
  assert.deepEqual(violations, [], stage + ": " + JSON.stringify(violations));
}

async function checkGlass(page) {
  const theme = page.locator("#theme-setting");
  const quality = page.locator("#quality-setting");
  const originalQuality = await quality.inputValue();
  await quality.selectOption("balanced");
  const read = (surfacePage = page) =>
    surfacePage.evaluate(() => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      return Object.entries({
        ".sidebar": "panel",
        "#route-guidance-dock": "panel",
        "#settings-dialog": "dialog",
        "#settings-open": "control",
        "#mode-toggle": "view",
        "#building-view-toggle": "view",
      }).map(([selector, surface]) => {
        const style = getComputedStyle(document.querySelector(selector));
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = style.backgroundColor;
        context.fillRect(0, 0, 1, 1);
        return {
          selector,
          surface,
          alpha: context.getImageData(0, 0, 1, 1).data[3] / 255,
          layers: style.backgroundImage,
          blur:
            style.backdropFilter ||
            style.getPropertyValue("-webkit-backdrop-filter"),
        };
      });
    });
  const originalTheme = await theme.inputValue();
  for (const value of ["light", "dark"]) {
    await theme.selectOption(value);
    for (const { selector, surface, alpha, blur, layers } of await read()) {
      if (surface === "dialog") {
        assert.equal(alpha, 1, "Map labels must not show through modal text");
        assert.match(layers, /linear-gradient/, "The glass rim is visible");
        continue;
      }
      assert.ok(
        alpha >= 0.3 && alpha <= 0.7,
        `${selector} in ${value} theme has background opacity ${alpha}`,
      );
      assert.ok(
        Number(blur.match(/blur\(([\d.]+)px\)/)?.[1]) >= 4,
        `${selector} in ${value} theme: ${blur}`,
      );
    }
    if (value === "light") {
      const tint = await page.locator(".sidebar").evaluate((element) => {
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.fillStyle = getComputedStyle(element).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data];
      });
      assert.ok(
        tint[2] - tint[0] >= 12,
        "light glass keeps its cool tint over a white map",
      );
    }
  }
  async function checkOpaque(surfacePage) {
    for (const { selector, alpha, blur } of await read(surfacePage)) {
      assert.equal(alpha, 1, selector);
      assert.equal(blur, "none", selector);
    }
  }
  // Start the document with the preference set so Firefox applies the CSS.
  const contrastPage = await page.context().browser().newPage({
    contrast: "more",
    reducedMotion: "reduce",
    viewport: page.viewportSize(),
  });
  try {
    await contrastPage.goto(page.url());
    await contrastPage.waitForFunction(
      () => window.__atlas?.state.floorData.length,
    );
    await contrastPage.locator("#settings-open").click();
    await checkOpaque(contrastPage);
  } finally {
    await contrastPage.close();
  }
  await quality.selectOption("low");
  await checkOpaque(page);
  await quality.selectOption(originalQuality);
  await theme.selectOption(originalTheme);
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
  await checkClearFields(page);
  await checkAccessibility(page, "map");
  const viewTrigger = page.getByRole("switch", {
    name: "Трёхмерный вид этажа",
  });
  const building = page.getByRole("button", { name: "Трёхмерное здание" });
  assert.equal(await viewTrigger.getAttribute("aria-haspopup"), null);
  assert.equal(await button("map-view-options").count(), 0);
  assert.equal(await building.innerText(), "");
  const lock = building.locator(".building-lock");
  assert.equal(await building.locator(":scope > svg").count(), 1);
  assert.ok(await lock.isHidden());
  assert.equal(await building.getAttribute("aria-pressed"), "false");
  async function assertProjection(view) {
    assert.equal((await viewTrigger.innerText()).trim(), view.toUpperCase());
    assert.equal(
      await viewTrigger.getAttribute("data-map-view-selected"),
      view,
    );
    assert.equal(
      await viewTrigger.getAttribute("aria-checked"),
      String(view === "3d"),
    );
    assert.equal(
      await page.evaluate(() => window.__atlas.scene.plan),
      view === "2d",
    );
  }
  await assertProjection("3d");
  await viewTrigger.press("Space");
  await assertProjection("2d");
  await viewTrigger.press("Enter");
  await assertProjection("3d");
  await viewTrigger.click();
  await assertProjection("2d");
  assert.equal(
    await viewTrigger
      .locator("span")
      .evaluate((label) => getComputedStyle(label).animationName),
    "none",
  );
  const floorBeforeExterior = await page.evaluate(
    () => window.__atlas.state.floor.id,
  );
  await building.press("Enter");
  await page.waitForFunction(showsExteriorModel);
  assert.equal(await building.getAttribute("aria-pressed"), "true");
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "2d");
  await page.reload();
  await page.waitForFunction(showsExteriorModel);
  assert.equal(await building.getAttribute("aria-pressed"), "true");
  assert.ok(await lock.isHidden());
  await building.press("Space");
  assert.ok(await lock.isVisible());
  assert.match(await building.getAttribute("aria-description"), /закреплён/u);
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "2d");
  await checkAccessibility(page, "locked exterior");
  await building.click();
  await page.waitForFunction(
    () => window.__atlas.state.mode === "floor" && window.__atlas.scene.plan,
  );
  assert.equal(await building.getAttribute("aria-pressed"), "false");
  assert.ok(await lock.isHidden());
  assert.equal(await viewTrigger.getAttribute("data-map-view-selected"), "2d");
  assert.equal(
    await page.evaluate(() => window.__atlas.state.floor.id),
    floorBeforeExterior,
  );
  await building.click();
  await page.waitForFunction(showsExteriorModel);
  if (page.context().browser().browserType().name() === "chromium")
    await checkRestoredViewport(page);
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
  await assertProjection("3d");
  assert.equal(await building.getAttribute("aria-pressed"), "false");
  assert.equal(
    await page.evaluate(() => window.__atlas.state.floor.id),
    floorBeforeExterior,
  );
  await button("desktop-help-open").click();
  await checkAccessibility(page, "map controls help");
  await button("desktop-help-close").click();
  await button("settings-open").click();
  await page.getByRole("dialog", { name: "Настройки" }).waitFor();
  await resize(600, 345);
  await checkAccessibility(page, "settings in landscape");
  await checkGlass(page);
  await button("theme-setting").selectOption("dark");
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
        "campus-directory-open",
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
        const building = page.locator("#building-view-toggle");
        const center = ({ x, y, width, height }) => ({
          x: x + width / 2,
          y: y + height / 2,
        });
        const start = center(await trigger.boundingBox());
        const next = center(await building.boundingBox());
        assert.ok(next.x > start.x);
        assert.ok(Math.abs(next.y - start.y) < 1);
        assert.equal(await trigger.innerText(), "3D");
        assert.ok((await trigger.boundingBox()).width <= 48);
        assert.equal(await page.locator(".topbar #campus-overview").count(), 0);
        await trigger.evaluate((button) => {
          button.addEventListener("animationstart", (event) => {
            button.dataset.auditAnimation = event.animationName;
          });
        });
        assert.equal(await trigger.getAttribute("aria-checked"), "true");
        await trigger.tap();
        await page.waitForFunction(
          () =>
            document.querySelector("#mode-toggle").dataset.auditAnimation ===
            "mode-label-down",
        );
        assert.equal(await trigger.innerText(), "2D");
        assert.equal(await trigger.getAttribute("aria-checked"), "false");
        assert.equal(
          await trigger.getAttribute("data-map-view-selected"),
          "2d",
        );
        await page.locator("#settings-open").tap();
        await page.getByText("Анимации", { exact: true }).tap();
        await page.locator("#settings-close").tap();
        await trigger.tap();
        assert.equal(await trigger.getAttribute("aria-checked"), "true");
        assert.equal(await trigger.innerText(), "3D");
        assert.equal(
          await trigger
            .locator("span")
            .evaluate((label) => getComputedStyle(label).animationName),
          "none",
        );
        assert.equal(
          await trigger.getAttribute("data-map-view-selected"),
          "3d",
        );
        await building.tap();
        await page.waitForFunction(showsExteriorModel);
        assert.equal(await building.getAttribute("aria-pressed"), "true");
        await building.tap();
        assert.ok(await building.locator(".building-lock").isVisible());
        assert.equal(
          await page.evaluate(() => window.__atlas.routes.getRoute()?.ok),
          true,
        );
        await page.locator("#route-dock-next").tap();
        await page.waitForFunction(() => window.__atlas.state.mode === "floor");
        assert.equal(await building.getAttribute("aria-pressed"), "false");
        assert.ok(await building.locator(".building-lock").isHidden());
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

async function checkStaticPlans(url) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ["--disable-webgl"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 280, height: 480 },
      hasTouch: true,
      isMobile: true,
    });
    await page.goto(url + "#campus=s-20&floor=s-20-floor2");
    await page.waitForFunction(
      () => document.querySelector("#fallback-plan")?.naturalWidth > 0,
    );
    assert.equal(await page.locator("#fallback-campus").inputValue(), "s-20");
    assert.equal(
      await page.locator("#fallback-floor").inputValue(),
      "s-20-floor2",
    );
    await checkControlLayout(page, "резервный просмотр схем");
    await page.waitForFunction(
      () => !!navigator.serviceWorker?.controller,
      null,
      { timeout: 60000 },
    );
    await page.context().setOffline(true);
    await page.locator("#fallback-campus").selectOption("mp-1");
    await page.locator("#fallback-floor").selectOption("mp-1-floor5");
    await page.reload();
    await page.waitForFunction(
      () => document.querySelector("#fallback-plan")?.naturalWidth > 0,
    );
    assert.equal(
      await page.locator("#fallback-floor").inputValue(),
      "mp-1-floor5",
    );
    await page.locator("#fallback-plan-link").click();
    await page.waitForFunction(() => document.contentType === "image/svg+xml");
    assert.ok(page.url().endsWith("/mp-1-floor5.svg"));
    await checkNativeFallbackLink(browser, url);
    console.log("PASS chromium floor plans without WebGL, 280x480 offline");
  } finally {
    await browser.close();
  }
}

async function run(engine, url) {
  const browser = await engines[engine].launch({
    ...(engine === "chromium"
      ? {
          executablePath: process.env.CHROMIUM_EXECUTABLE,
          args:
            process.platform === "darwin" && process.env.UI_TEST_METAL === "1"
              ? ["--enable-gpu", "--use-angle=metal"]
              : ["--enable-unsafe-swiftshader"],
        }
      : {}),
    // Hosted Linux runners provide Mesa software rendering under Xvfb.
    // Firefox may otherwise disable WebGL during its GPU capability probe.
    ...(engine === "firefox" && process.platform === "linux"
      ? { firefoxUserPrefs: { "webgl.force-enabled": true } }
      : {}),
  });
  try {
    if (campusOnly) {
      await checkCampusSwitcher(browser, url);
      return;
    }
    if (sportsOnly) {
      await checkSportsUI(browser, engine, url);
      return;
    }
    if (zoomOnly) {
      await checkMapZoom(browser, engine, url);
      return;
    }
    if (touchOnly) {
      await checkTouchNavigation(browser, engine, url);
      return;
    }
    if (classroomsOnly) {
      await checkClassroomsUI(browser, engine, url);
      return;
    }
    if (projectPage) {
      await checkProjectPage(browser, url, axePath, checkAccessibility);
      return;
    }
    if (mobileProfiles) {
      await checkDeviceProfiles(browser, engine, url);
      return;
    }
    await checkCampusFeedback(
      browser,
      url,
      axePath,
      checkAccessibility,
      extended,
    );
    if (extended) return;
    await checkNativeLinks(browser, url);
    await checkCampusSwitcher(browser, url);
    await checkCampusNavigation(browser, url);
    await checkPirogovskaya(browser, url);
    await checkTypedRoute(browser, url);
    await checkWebWayfinding(browser, engine, url);
    await checkRoutePanelSpacing(browser, url);
    await checkLandmarkPreviews(browser, url);
    await checkWinterSeason(browser, url);
    await checkCampusExteriorSeasons(browser, url);
    if (engine !== "firefox") await checkWinterPhone(browser, engine, url);
    if (engine !== "firefox") await checkSportsUI(browser, engine, url);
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
          [440, 956],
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
    const artifact = process.env.UI_TEST_DIR;
    let base = projectPage ? "/mirea-v78-map/" : "/";
    if (artifact) {
      // CI tests the exact archive that Pages will deploy. Never rebuild it.
      const info = JSON.parse(
        await readFile(path.join(artifact, "build-info.json"), "utf8"),
      );
      if (process.env.GITHUB_SHA)
        assert.equal(info.sourceCommit, process.env.GITHUB_SHA);
      base = info.base;
    } else {
      directory = await mkdtemp(path.join(tmpdir(), "mirea-ui-"));
      await build({ base, build: { outDir: directory, emptyOutDir: true } });
    }
    server = await preview({
      base,
      build: { outDir: artifact || directory },
      preview: { host: "127.0.0.1", port: 0, open: false },
    });
    url = server.resolvedUrls.local[0];
  }
  for (const name of selected) {
    await run(name, url);
    if (
      !extended &&
      !mobileProfiles &&
      !projectPage &&
      !campusOnly &&
      !sportsOnly &&
      !zoomOnly &&
      !touchOnly &&
      !classroomsOnly &&
      name === "chromium"
    ) {
      await checkStaticPlans(url);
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
