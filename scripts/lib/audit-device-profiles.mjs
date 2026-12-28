import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { devices } from "playwright-core";
import { assertV78Approach } from "./audit-entry-view.mjs";
import { checkControlLayout } from "./audit-control-layout.mjs";
import {
  checkCategoryPins,
  revealMapControlsOnIdle,
} from "./audit-campus-feedback.mjs";

// Use Playwright's browser viewport, DPR, touch emulation and UA for each
// variant. Keep covers and inner screens as separate profiles.
const families = {
  chromium: /^Galaxy (S[289]|Z|A|Tab S9)|^Pixel [456789]|^Pixel 10/,
  webkit: /^iPhone (1[1-7]|X|SE \(3|Air)|^iPad (Pro|Mini|\(gen 11)/,
};
const actions = [
  "mode-toggle",
  "building-view-toggle",
  "campus-directory-open",
  "settings-open",
  "next-floor-open",
  "entrance-view",
  "locate-open",
  "fit",
  "zoom-in",
  "zoom-out",
  "route-open",
];

async function ready(page) {
  await page.waitForFunction(
    () =>
      window.__atlas?.state?.floorData?.length > 0 &&
      !window.__atlas.scene.transition,
  );
  await page.evaluate(() => document.fonts.ready);
}
async function inspect(page, stage) {
  await ready(page);
  await checkControlLayout(page, stage);
  const issues = await page.evaluate(
    ({ actions, stage }) => {
      const errors = [];
      for (const id of actions) {
        const el = document.getElementById(id);
        if (
          !el?.getClientRects().length ||
          getComputedStyle(el).visibility !== "visible"
        )
          continue;
        const { x, y, width: w, height: h } = el.getBoundingClientRect();
        const hit = document.elementFromPoint(x + w / 2, y + h / 2);
        if (!el.contains(hit))
          errors.push(
            id + " behind " + (hit?.id || hit?.className || hit?.tagName),
          );
        if (
          x < -0.5 ||
          y < -0.5 ||
          x + w > innerWidth + 0.5 ||
          y + h > innerHeight + 0.5
        )
          errors.push(id + " outside");
        if (w < 43.99 || h < 43.99) errors.push(id + " smaller than 44px");
        if (id === "campus-directory-open") {
          const label = el.querySelector(".campus-choice");
          if (
            !label?.innerText.trim() ||
            label.scrollWidth > label.clientWidth + 1
          )
            errors.push("campus address clipped");
        }
        if (id === "entrance-view" && innerWidth >= 360) {
          const text = el.querySelector("span");
          if (text && text.getBoundingClientRect().height > 22)
            errors.push("entrance wraps despite available space");
        }
        if (
          ["zoom-in", "zoom-out", "locate-open", "fit"].includes(id) &&
          innerWidth >= 360 &&
          x + w / 2 < innerWidth * 0.5
        )
          errors.push(id + " left of centre");
      }
      if (document.documentElement.scrollWidth > innerWidth + 1)
        errors.push("horizontal scroll");
      if (stage === "route") {
        const { scene } = window.__atlas;
        const rect = scene.renderer.domElement.getBoundingClientRect();
        const endpoints = scene.routeLayer.labels;
        if (endpoints.length !== 2) errors.push("missing route endpoints");
        for (const {
          point: [x, z],
          text,
        } of endpoints) {
          const point = scene.camera.position
            .clone()
            .set(x, 0.55, z)
            .project(scene.camera);
          const hit = document.elementFromPoint(
            ((point.x + 1) * rect.width) / 2 + rect.x,
            ((1 - point.y) * rect.height) / 2 + rect.y,
          );
          if (
            !hit ||
            Math.abs(point.z) >= 1 ||
            hit.closest("button,.sidebar,.route-guidance-dock,.map-tools")
          )
            errors.push("route endpoint obscured: " + text);
        }
        const dock = document.getElementById("route-guidance-dock");
        if (dock.scrollWidth > dock.clientWidth + 1)
          errors.push("route dock scrolls horizontally");
        if (innerWidth < 520 || innerWidth <= innerHeight) {
          const bounds = dock.getBoundingClientRect();
          for (const id of [
            "route-dock-next",
            "route-dock-details",
            "route-dock-close",
          ]) {
            const button = document.getElementById(id);
            const r = button.getBoundingClientRect();
            if (
              r.height < 43.99 ||
              r.width < 43.99 ||
              r.bottom > bounds.bottom + 0.5 ||
              r.top < bounds.top - 0.5 ||
              !button.contains(
                document.elementFromPoint(
                  r.x + r.width / 2,
                  r.y + r.height / 2,
                ),
              )
            )
              errors.push(id + " clipped in route preview");
          }
        }
      }
      if (
        stage === "walk" &&
        window.__atlas.scene.roomLabels.some(
          ({ kind, el }) =>
            kind === "stair-action" && el.getClientRects().length,
        )
      )
        errors.push("unrelated stair actions on a same-floor walk");
      if (stage === "campus overview") {
        const { scene } = window.__atlas;
        const badges = document.querySelectorAll(".map-label.building");
        const buildings = Object.keys(scene.buildingCenters);
        if (!buildings.length || badges.length !== buildings.length)
          errors.push("incomplete campus overview");
        for (const badge of badges) {
          const { x, y, width, height } = badge.getBoundingClientRect();
          const name = "Корпус " + badge.dataset.id;
          if ((badge.getAttribute("aria-label") || badge.textContent) !== name)
            errors.push(name + " lost its accessible name");
          const hit = document.elementFromPoint(x + width / 2, y + height / 2);
          // Chromium can project 32 CSS pixels as 31.999992 on a foldable.
          if (
            !badge.contains(hit) ||
            badge.offsetWidth < 32 ||
            badge.offsetHeight < 32 ||
            Math.min(width, height) < 31.99
          )
            errors.push(name + " hidden or blocked");
        }
        const { left, top, right, bottom } = scene.lastFitPadding;
        const point = scene.camera.position.clone();
        const pts = scene.lastFitOptions?.fitPoints || [];
        if (!pts.length) errors.push("missing campus silhouette");
        for (const p of pts) {
          point.set(...p).project(scene.camera);
          const x = ((1 + point.x) * innerWidth) / 2,
            y = ((1 - point.y) * innerHeight) / 2;
          if (
            Math.abs(point.z) >= 1 ||
            x < left - 1 ||
            x > innerWidth - right + 1 ||
            y < top - 1 ||
            y > innerHeight - bottom + 1
          ) {
            errors.push("campus clipped by map controls");
            break;
          }
        }
      }
      if (stage === "floor") {
        const { scene } = window.__atlas;
        const viewport = scene.renderer.domElement.getBoundingClientRect();
        const { left, right, top, bottom } = scene.lastFitPadding;
        const hull = scene.model.children.find((m) => m.userData.floorHull)
          ?.userData.floorHull;
        if (!hull?.length) errors.push("missing floor outline");
        const point = scene.camera.position.clone();
        let coverage = 0;
        for (const [x, z] of hull || []) {
          point.set(x, 0, z).project(scene.camera);
          const px = ((point.x + 1) * viewport.width) / 2,
            py = ((1 - point.y) * viewport.height) / 2;
          const ratioX = (px - left) / (viewport.width - left - right),
            ratioY = (py - top) / (viewport.height - top - bottom);
          if (
            !(
              ratioX >= -0.01 &&
              ratioX <= 1.01 &&
              ratioY >= -0.01 &&
              ratioY <= 1.01 &&
              Math.abs(point.z) < 1
            )
          ) {
            errors.push("a wing falls outside the visible map");
            break;
          }
          coverage = Math.max(
            coverage,
            Math.abs(2 * ratioX - 1),
            Math.abs(2 * ratioY - 1),
          );
        }
        if (coverage < 0.76) errors.push("whole floor is too small");
        const marks = [...document.querySelectorAll(".map-label.wing-number")];
        const letters = marks
          .map((mark) => mark.textContent)
          .sort()
          .join("");
        if (letters !== "АБВГДЕИ") errors.push("unexpected wings " + letters);
        const minBadge =
          innerWidth < 380 && innerHeight < 340
            ? 32
            : innerHeight < 330 || (innerWidth < 356 && innerHeight < 510)
              ? 38
              : 44;
        for (const mark of marks) {
          if (!mark.getClientRects().length) {
            errors.push("hidden wing " + mark.textContent);
            continue;
          }
          const r = mark.getBoundingClientRect();
          if (
            // A fractional transform can turn 44px into 43.9999847px.
            mark.offsetWidth < minBadge ||
            mark.offsetHeight < minBadge ||
            r.width < minBadge - 0.01 ||
            r.height < minBadge - 0.01 ||
            !mark.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          )
            errors.push(
              `wing label ${mark.textContent} cannot be tapped (${r.width} × ${r.height})`,
            );
        }
      }
      if (stage === "room" || stage === "rotated" || stage === "restored") {
        const { state, scene } = window.__atlas;
        const room = state.selected;
        const rect = scene.renderer.domElement.getBoundingClientRect();
        const loc = scene.camera.position
          .clone()
          .set(room.center[0], 0.25, room.center[1])
          .project(scene.camera);
        const hit = document.elementFromPoint(
          ((loc.x + 1) * rect.width) / 2 + rect.x,
          ((1 - loc.y) * rect.height) / 2 + rect.y,
        );
        if (
          !hit ||
          Math.abs(loc.z) >= 1 ||
          hit.closest(
            ".sidebar,.map-top,.map-tools,#next-floor-open,#route-open,.floor-rail,.orientation,#place-map-bar,.topbar>button",
          )
        )
          errors.push("selection obscured: " + room.label);
      }
      return errors;
    },
    { actions, stage },
  );
  assert.deepEqual(issues, [], stage + " " + issues.join(", "));
}
async function throughProfile(page, url, name, theme, check) {
  await revealMapControlsOnIdle(page);
  const open = async (hash) => {
    // Opening the next deep link changes the hash first. The app reloads
    // the document, so readiness belongs to that new document only.
    await Promise.all([
      page.waitForEvent("domcontentloaded"),
      page.goto(url + "#" + hash),
    ]);
    await ready(page);
  };
  const tap = (selector) => page.locator(selector).first().tap();
  await page.addInitScript((theme) => {
    if (!location.protocol.startsWith("http")) return;
    localStorage.setItem(
      "atlas:next:atlas:settings",
      JSON.stringify({ theme, animations: false, quality: "balanced" }),
    );
  }, theme);
  await page.clock.setFixedTime(new Date("2026-12-19T13:00:00+03:00"));
  await open("campus=s-20&projection=building&view=overview");
  await page.waitForFunction(
    () =>
      window.__atlas.state.mode === "overview" &&
      window.__atlas.state.campus.id === "s-20",
  );
  await check("building");
  const rotate = [
    "Pixel 10 Pro XL",
    "Galaxy S24",
    "Galaxy Z Fold 7 Cover",
    "Galaxy Z Flip 6 Cover",
    "iPhone 17 Pro Max",
    "iPhone Air",
    "iPad Pro 11",
  ].includes(name);
  if (rotate) {
    await tap("#zoom-in");
    await tap("#zoom-out");
    await ready(page);
    assert.equal(
      await page.evaluate(() => window.__atlas.scene.manualCamera),
      false,
      "opposite taps must restore automatic framing",
    );
    await page.setViewportSize(devices[name + " landscape"].viewport);
    await page.waitForFunction(
      () => window.__atlas.scene.viewportWidth === innerWidth,
    );
    await check("rotated building");
    const distance = () =>
      page.evaluate(() => window.__atlas.scene.cameraViewDistance());
    const automatic = await distance();
    await tap("#fit");
    await ready(page);
    assert.ok(
      Math.abs(automatic / (await distance()) - 1) < 0.02,
      "rotation should fit the same building as the full view button",
    );
    await page.setViewportSize(devices[name].viewport);
    await page.waitForFunction(
      () => window.__atlas.scene.viewportWidth === innerWidth,
    );
  }
  for (const campus of ["mp-1", "v-86", "v-78"]) {
    await open("campus=" + campus + "&projection=building&view=overview");
    await check("campus overview", campus);
  }
  await tap("#entrance-view");
  await check("main entrance");
  await assertV78Approach(page, name);
  if (rotate) {
    for (const key of [name + " landscape", name]) {
      await page.setViewportSize(devices[key].viewport);
      await page.waitForFunction(
        () => window.__atlas.scene.viewportWidth === innerWidth,
      );
      await assertV78Approach(page, key);
    }
  }
  await tap("#entrance-view");
  await page.waitForFunction(
    () => window.__atlas.state.floor?.id === "v-78-floor2",
  );
  await ready(page);
  assert.equal(await page.evaluate(() => window.__atlas.scene.plan), false);
  await check("lobby");
  await tap("#fit");
  await check("floor");
  await open(
    "campus=v-78&view=floor&floor=v-78-floor2&projection=3d&room=v-78--floor-2--9yb",
  );
  await page.waitForFunction(
    () => window.__atlas.state.selected?.id === "v-78--floor-2--9yb",
  );
  await check("room");
  if (rotate) {
    for (const [stage, key] of [
      ["rotated", name + " landscape"],
      ["restored", name],
    ]) {
      await page.setViewportSize(devices[key].viewport);
      await page.waitForFunction(
        () =>
          window.__atlas.scene.viewportWidth === innerWidth &&
          window.__atlas.scene.viewportHeight === innerHeight,
      );
      await check(stage);
    }
  }
  await open("campus=v-78&view=floor&floor=v-78-floor2&projection=2d");
  await page.waitForFunction(
    () => window.__atlas.scene.plan && !window.__atlas.state.selected,
  );
  if (
    (await page.locator("#sheet-toggle").isVisible()) &&
    !(await page.locator("#search").isVisible())
  )
    await tap("#sheet-toggle");
  await tap("#search");
  await page.fill("#search", "еда");
  await page.waitForSelector("#results .nearby-map");
  await check("search");
  await tap("#results .nearby-map");
  await page.waitForSelector("#place-map-bar");
  await check("pins");
  await checkCategoryPins(page, "v-78", "cafeteria", name + " food");
  await tap("#place-map-clear");
  await tap("#route-open");
  await tap("#route-pick-origin");
  await page.waitForSelector("#location-pick-banner");
  await check("pick");

  // The final tap changes the tool column from one button to four. Check
  // the first layout after arrival, not a delayed screenshot once it settles.
  await open(
    "campus=v-86&projection=3d&view=floor&floor=v-86-floor1&from=v-86--floor-3--2ni&to=v-86-vending-k",
  );
  await page.waitForFunction(() => window.__atlas.routes.getRoute()?.ok);
  const steps = await page.evaluate(
    () => window.__atlas.routes.getRoute().steps,
  );
  assert.ok(steps.length && steps.every(({ kind }) => kind !== "stairs"));
  await page.waitForSelector("#route-dock-next");
  await check("route");
  await tap("#route-dock-next");
  await page.waitForFunction(
    () => document.body.dataset.routeNavigation === "true",
  );
  await check("walk");
  for (const index of steps.keys()) {
    if (index) await checkControlLayout(page, "step " + (index + 1));
    assert.match(
      await page.textContent("#route-dock-meta"),
      new RegExp("шаг " + (index + 1) + " из " + steps.length, "i"),
    );
    await tap("#route-dock-next");
  }
  await page.waitForFunction(() => !window.__atlas.routes.getRoute());
  await check("arrived");
}

export async function checkDeviceProfiles(browser, engine, url) {
  const profiles = Object.entries(devices).filter(
    ([name, d]) =>
      d.defaultBrowserType === engine && families[engine]?.test(name),
  );
  assert.ok(profiles.length > 0, "No mobile profiles available for " + engine);
  const theme =
    process.env.UI_TEST_SCHEME || (engine === "chromium" ? "dark" : "light");
  assert.ok(
    ["light", "dark"].includes(theme),
    "UI_TEST_SCHEME must be light or dark",
  );
  const output = process.env.UI_TEST_SCREENSHOTS;
  if (output) {
    await mkdir(join(output, theme), { recursive: true });
    const sizes = profiles.map(([name, p], index) => ({
      name,
      index,
      engine,
      dpr: p.deviceScaleFactor,
      ...p.viewport,
    }));
    await writeFile(
      join(output, engine + ".json"),
      JSON.stringify(sizes, null, 2),
    );
  }
  let count = 0;
  const failures = [];
  for (const [index, [name, profile]] of profiles.entries()) {
    const page = await browser.newPage({
      ...profile,
      reducedMotion: "reduce",
      colorScheme: theme,
    });
    const jsErrors = [];
    let stage = "initial";
    page.on("pageerror", (err) =>
      jsErrors.push(
        [page.url(), err.message, err.stack].filter(Boolean).join("\n"),
      ),
    );
    page.setDefaultTimeout(15000);
    try {
      await throughProfile(
        page,
        url,
        name,
        theme,
        async (label, key = label) => {
          stage = label;
          await inspect(page, label);
          if (
            output &&
            !["rotated building", "rotated", "restored", "arrived"].includes(
              label,
            )
          ) {
            const file =
              engine + "-" + index + "-" + key.replaceAll(" ", "-") + ".jpg";
            await page.screenshot({
              path: join(output, theme, file),
              scale: "css",
              quality: 83,
              animations: "disabled",
            });
          }
          count++;
        },
      );
      assert.deepEqual(jsErrors, [], "Script errors: " + jsErrors.join(", "));
      console.log("PASS", name, profile.viewport);
    } catch (error) {
      console.error("FAIL", name, stage, error.message);
      failures.push(name + " " + stage);
    } finally {
      await page.close();
    }
  }
  console.log(
    engine,
    profiles.length,
    "profile/orientation pairs,",
    count,
    "checks,",
    failures.length,
    "failures",
  );
  assert.deepEqual(failures, []);
}
