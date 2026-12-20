import assert from "node:assert/strict";

export async function checkTypedRoute(browser, url) {
  const phone = browser.browserType().name() === "webkit";
  const page = await browser.newPage({
    viewport: phone
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 },
    hasTouch: phone,
    reducedMotion: "reduce",
  });
  const choose = (locator) => (phone ? locator.tap() : locator.click());
  const input = (key) => page.locator("#route-" + key);
  const finish = async () => {
    if (phone) await choose(page.locator("#sheet-toggle"));
  };
  async function expectRoute(from, to) {
    await page.waitForFunction(
      ([a, b]) => {
        const r = window.__atlas?.routes?.getRoute();
        return (
          r?.ok && !r.partial && r.start.roomId === a && r.end.roomId === b
        );
      },
      [from, to],
    );
    await page.waitForFunction(() => {
      const layer = window.__atlas.scene.routeLayer;
      return (
        layer?.group.getObjectByName("Route path")?.visible &&
        layer.arrows.length > 0
      );
    });
    assert.ok(await page.locator("#route-guidance-dock").isVisible());
    const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
    assert.equal(params.get("from"), from);
    assert.equal(params.get("to"), to);
  }
  const d203 = "v-78--floor-1--6fo",
    g213 = "v-78--floor-1--6ds";
  const hasLights = (selector) =>
    page
      .locator(selector)
      .evaluate((el) =>
        getComputedStyle(el).backgroundImage.includes("radial-gradient"),
      );
  try {
    await page.clock.setFixedTime(new Date("2027-02-28T18:00:00+03:00"));
    await page.goto(url);
    await page.waitForFunction(
      () => window.__atlas?.state.floorData.length === 5,
    );
    assert.equal(await hasLights(".sidebar"), !phone);
    await choose(page.locator("#settings-open"));
    await page.locator("#frame-rate-setting").selectOption("120");
    assert.equal(
      await page.evaluate(() => window.__atlas.scene.frameRateLimit),
      120,
    );
    await choose(page.locator("#settings-close"));
    await choose(page.locator("#route-open"));
    await input("from").fill("д203");
    await finish();
    // Г-208 comprises two polygons sharing a single door. Building from
    // typed input must go to the door-bearing part without a second choice.
    await input("to").fill("г208");
    const only = page
      .locator("#route-results [data-id]")
      .filter({ has: page.getByText("Г-208", { exact: true }) });
    assert.equal(await only.count(), 1);
    assert.equal(await only.getAttribute("data-id"), "v-78--floor-1--6e7");
    await finish();
    await choose(page.locator("#route-build"));
    await expectRoute(d203, "v-78--floor-1--6e7");
    await choose(page.locator("#route-dock-close"));
    await choose(page.locator("#route-open"));
    await input("from").fill("д203");
    await finish();
    // Two Д-201 destinations each have their own doors. A typed number
    // alone must not silently choose one.
    await input("to").fill("д201");
    await finish();
    await choose(page.locator("#route-build"));
    const duplicates = page
      .locator("#route-results [data-id]")
      .filter({ has: page.getByText("Д-201", { exact: true }) });
    assert.equal(await duplicates.count(), 2);
    assert.ok(await duplicates.first().isVisible());
    const descriptions = await duplicates.allTextContents();
    assert.ok(descriptions.some((s) => s.includes("около 9 м от Д-203")));
    assert.ok(descriptions.some((s) => s.includes("около 5 м от Д-203")));
    assert.equal(
      await page.evaluate(() => window.__atlas.routes.getRoute()),
      null,
    );
    await input("to").fill("г213");
    await finish();
    await choose(page.locator("#route-build"));
    await expectRoute(d203, g213);
    await page.reload();
    await expectRoute(d203, g213);
    assert.equal(await page.locator("#frame-rate-setting").inputValue(), "120");
    assert.equal(
      await page.evaluate(() => window.__atlas.scene.frameRateLimit),
      120,
    );
    assert.equal(await hasLights("#route-guidance-dock"), true);
    assert.equal(await hasLights(".sidebar"), false);
    await choose(page.locator("#route-dock-next"));
    await page.waitForFunction(
      () => document.body.dataset.routeNavigation === "true",
    );
    assert.equal(await hasLights("#route-guidance-dock"), true);

    await choose(page.locator("#route-dock-close"));
    await choose(page.locator("#route-open"));
    for (const [key, query, room] of [
      ["from", "г213", "Г-213"],
      ["to", "д203", "Д-203"],
    ]) {
      await input(key).fill(query);
      await choose(
        page
          .locator("#route-results [data-id]")
          .filter({ has: page.getByText(room, { exact: true }) }),
      );
    }
    await choose(page.locator("#route-build"));
    await expectRoute(g213, d203);
    await page.reload();
    await expectRoute(g213, d203);
    console.log(
      "PASS",
      browser.browserType().name(),
      "Д-203 ↔ Г-213: typed names, explicit choices, duplicate names and restored links",
    );
  } finally {
    await page.close();
  }
}
