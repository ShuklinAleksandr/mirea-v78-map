import assert from "node:assert/strict";
import { PUBLIC_APK_VERSION } from "../../src/version.js";

const screens = [
  [440, 956],
  [956, 440],
  [412, 915],
  [393, 852],
  [402, 874],
  [430, 932],
  [448, 996],
  [992, 440],
  [1024, 1366],
  [834, 1194],
  [820, 1180],
  [768, 1024],
  [701, 620],
  [700, 570],
  [801, 890],
  [921, 560],
  [720, 600],
  [360, 780],
  [320, 568],
  [280, 653],
  [1440, 930],
  [1920, 1080],
];

async function checkScreenshots(page, dark) {
  // Trigger real lazy loads, including the last card below the fold.
  const cards = page.locator(".campuses img");
  assert.equal(await cards.count(), 4);
  for (const card of await cards.all()) await card.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    (dark) =>
      [...document.querySelectorAll(".campuses img")].every(
        (img) =>
          img.complete &&
          img.naturalWidth > 0 &&
          img.currentSrc.includes("-night") === dark,
      ),
    dark,
  );
  const clipped = await page.evaluate(() => {
    const targets = document.querySelectorAll(
      "body, a, h1, h2, h3, p, label, summary, header, footer, select",
    );
    return [...targets]
      .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
      .map((n) => n.outerHTML.slice(0, 130));
  });
  assert.deepEqual(clipped, []);
}

async function checkMapLinks(page, entry) {
  const links = page.locator('a[href*="#campus="]');
  assert.equal(await links.count(), 8);
  for (const id of ["v-78", "v-86", "s-20", "mp-1"]) {
    await page.goto(entry);
    await page.locator('.campuses a[href*="#campus=' + id + '&"]').click();
    await page.waitForFunction(
      (id) =>
        window.__atlas?.state.campus?.id === id &&
        window.__atlas.scene?.mode === "overview" &&
        window.__atlas.state.floorData?.length,
      id,
    );
  }
  const journeys = [
    ["v-78", "Д-203", "Г-213", "exact"],
    ["mp-1", "Главный вход", "Б-410", "schematic"],
    ["v-86", "Главный вход", "Буфет у гардероба", "hall-landmark"],
    ["s-20", "Гардеробная", "Медпункт 103", "exact"],
  ];
  for (const [campus, start, end, kind] of journeys) {
    await page.goto(entry);
    await page.locator('.feature a[href*="#campus=' + campus + '&"]').click();
    await page.waitForFunction(() => window.__atlas?.routes?.getRoute()?.ok);
    const actual = await page.evaluate(() => {
      const route = window.__atlas.routes.getRoute();
      return [
        window.__atlas.state.campus.id,
        route.start.label,
        route.end.label,
        route.schematic ? "schematic" : (route.lastLeg?.kind ?? "exact"),
      ];
    });
    assert.deepEqual(actual, [campus, start, end, kind]);
  }
}

export async function checkProjectPage(
  browser,
  url,
  axePath,
  checkAccessibility,
) {
  const entry = new URL("project/", url).href;
  const engine = browser.browserType().name();
  for (const [width, height] of screens) {
    const context = await browser.newContext({
      viewport: { width, height },
      colorScheme: "light",
      reducedMotion: "reduce",
      isMobile: engine !== "firefox" && width < 1000,
      hasTouch: width < 1100,
    });
    try {
      const page = await context.newPage();
      const errors = [];
      const full = width === 440 || width === 1440;
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      await page.goto(entry);
      const apk = await page.locator('a[href$=".apk"]').getAttribute("href");
      assert.ok(
        apk.includes(
          "/releases/download/v" + PUBLIC_APK_VERSION + "/MIREA-V78.apk",
        ),
      );
      const release = page.locator('.guide-links a[href*="/releases/tag/"]');
      assert.ok(
        (await release.getAttribute("href")).endsWith(
          "/v" + PUBLIC_APK_VERSION,
        ),
      );
      const theme = page.locator("#theme");
      for (const mode of ["light", "dark"]) {
        await theme.selectOption(mode);
        if (mode === "dark") await page.reload();
        assert.equal(await theme.inputValue(), mode);
        if (!(await page.locator("details[open]").count()))
          await page.click("summary");
        const sizes = await page
          .locator("details a")
          .evaluateAll((as) => as.map((a) => a.offsetHeight));
        assert.ok(sizes.length === 5 && sizes.every((h) => h >= 44));
        const routeLinks = await page
          .locator("#features a")
          .evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height));
        assert.equal(routeLinks.length, 6);
        assert.ok(routeLinks.every((height) => height >= 44));
        await checkScreenshots(page, mode === "dark");
        if (full) {
          await page.addScriptTag({ path: axePath });
          await checkAccessibility(page, "project " + width + " " + mode);
        }
      }
      await theme.selectOption("system");
      await checkScreenshots(page, false);
      await page.emulateMedia({ colorScheme: "dark" });
      await checkScreenshots(page, true);
      if (full) await checkMapLinks(page, entry);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
  console.log(
    "PASS",
    engine,
    screens.length,
    "project layouts, themes, campus and route links",
  );
}
