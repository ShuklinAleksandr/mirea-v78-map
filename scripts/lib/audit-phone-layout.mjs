import assert from "node:assert/strict";
import { checkControlLayout } from "./audit-control-layout.mjs";

export async function checkHingedRouteDock(browser, url) {
  const width = 674;
  const height = 810;
  const hinge = { orientation: "vertical", offset: 327, maskLength: 20 };
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  try {
    const control = (id) => page.locator(`#${id}`);
    await page.goto(
      url + "#campus=v-78&from=v-78--floor-2--9yb&to=v-78--floor-1--69n",
    );
    await page.waitForFunction(() => window.__atlas?.routes.getRoute()?.ok);
    await control("route-dock-next").tap();
    await control("route-dock-next").tap();
    const step = await control("route-dock-meta").textContent();

    const cdp = await page.context().newCDPSession(page);
    const metrics = {
      width,
      height,
      screenWidth: width,
      screenHeight: height,
      mobile: true,
      deviceScaleFactor: 1,
    };
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      ...metrics,
      displayFeature: hinge,
      devicePosture: { type: "folded" },
    });
    await page.waitForFunction(
      () => matchMedia("(horizontal-viewport-segments: 2)").matches,
    );
    assert.equal(await control("route-dock-meta").textContent(), step);
    for (const id of [
      "route-guidance-dock",
      "route-dock-open",
      "route-dock-close",
      "route-dock-previous",
      "route-dock-next",
      "route-dock-details",
    ]) {
      const locator = control(id);
      const box = await locator.boundingBox();
      assert.ok(
        box && box.x >= 0 && box.x + box.width <= hinge.offset,
        `${id} overlaps the hinge`,
      );
      if (id !== "route-guidance-dock")
        await locator.tap({ trial: true, timeout: 5000 });
    }
    await control("route-dock-previous").tap();
    assert.notEqual(await control("route-dock-meta").textContent(), step);
    await control("route-dock-next").tap();
    assert.equal(await control("route-dock-meta").textContent(), step);

    await cdp.send("Emulation.setDeviceMetricsOverride", metrics);
    await page.waitForFunction(
      () => !matchMedia("(horizontal-viewport-segments: 2)").matches,
    );
    const unfolded = await control("route-guidance-dock").boundingBox();
    assert.ok(unfolded && unfolded.x + unfolded.width > hinge.offset);
    assert.equal(await control("route-dock-meta").textContent(), step);
    console.log(
      "PASS chromium",
      `${width}x${height}`,
      "active route on hinged display",
    );
  } finally {
    await page.close();
  }
}

// A short search must leave the campus visible. A tap outside dismisses
// the editor without following the tap into a room on the WebGL canvas.
export async function checkCompactSearch(page, { width, height }) {
  const sidebar = page.locator(".sidebar");
  const shade = page.locator("#editor-shade");
  const toggle = page.locator("#sheet-toggle");
  const search = page.locator("#search");
  const results = page.locator("#results");
  const previous = page.url();
  await toggle.tap();
  await shade.waitFor({ state: "visible" });
  const box = await sidebar.boundingBox();
  assert.ok(
    box.y + box.height < height - 44,
    "empty search leaves space for the map",
  );
  assert.ok(box.x >= 0 && box.x + box.width <= width + 1);
  assert.equal(
    await page.locator("#viewport > canvas").first().isVisible(),
    true,
  );
  const items = await page
    .locator("#place-categories button")
    .evaluateAll((buttons) =>
      buttons.map((button) => {
        const r = button.getBoundingClientRect();
        return {
          top: Math.round(r.top),
          fits: r.height >= 44 && button.scrollWidth <= button.clientWidth + 1,
          icon: !!button.querySelector('svg[aria-hidden="true"]'),
        };
      }),
    );
  assert.equal(items.length, 5);
  assert.ok(items.every((item) => item.fits && item.icon));
  assert.ok(
    new Set(items.map((item) => item.top)).size <= 2,
    "balanced category rows",
  );
  await search.fill("Г-209");
  await results.locator(".place-result").first().waitFor();
  const typed = await sidebar.boundingBox();
  assert.ok(
    typed.y + typed.height < height - 44,
    "one match keeps the campus in view",
  );
  await page.touchscreen.tap(Math.floor(width / 2), height - 30);
  await shade.waitFor({ state: "hidden" });
  assert.equal(await results.isVisible(), false);
  assert.equal(await search.inputValue(), "Г-209");
  assert.equal(await page.locator("#room-card").isVisible(), false);
  assert.equal(page.url(), previous);
  await toggle.tap();
  await search.fill("Г-");
  await page.waitForFunction(() => {
    const list = document.querySelector("#results");
    return list.clientHeight > 0 && list.scrollHeight > list.clientHeight;
  });
  const field = await search.boundingBox();
  await results.evaluate((list) => {
    list.scrollTop = list.scrollHeight;
  });
  assert.ok(
    await results.evaluate((list) => list.scrollTop > 0),
    "the long list scrolls",
  );
  assert.equal((await search.boundingBox()).y, field.y);
  await page.locator("#search-clear").tap();
  await toggle.tap();
  await shade.waitFor({ state: "hidden" });
}

// A real phone keyboard with adjustResize reduces the CSS viewport. Use the
// same geometry without depending on a particular keyboard being installed.
export async function checkPhoneLayout(page, { width, height }) {
  const field = (id) => page.locator(`#${id}`);
  const tap = (id) => field(id).tap();
  const assertFitsWidth = async (id) => {
    const dimensions = await field(id).evaluate((element) => ({
      content: element.scrollWidth,
      box: element.clientWidth,
      overflowing: [...element.querySelectorAll("*")]
        .filter(
          (child) =>
            child.clientWidth > 0 && child.scrollWidth > child.clientWidth + 1,
        )
        .slice(0, 8)
        .map((child) => child.id || child.className || child.tagName),
    }));
    assert.ok(
      dimensions.content <= dimensions.box + 1,
      `${id} needs ${dimensions.content}px inside ${dimensions.box}px (${dimensions.overflowing.join(", ")})`,
    );
  };
  const setKeyboard = async (open) => {
    const visibleHeight =
      width > height
        ? Math.min(150, height - 160)
        : Math.min(height - 180, 360);
    await page.setViewportSize({
      width,
      height: open ? visibleHeight : height,
    });
    if (open) {
      await page.waitForFunction(
        () =>
          document.querySelector(".sidebar").dataset.keyboardOpen === "true",
      );
    }
  };

  await checkCompactSearch(page, { width, height });
  await page.addStyleTag({
    content:
      ":root { -webkit-text-size-adjust: 200% !important; text-size-adjust: 200% !important }",
  });
  await checkControlLayout(page, "карта");
  await tap("settings-open");
  await checkControlLayout(page, "настройки");
  await assertFitsWidth("settings-dialog");
  const scroll = await field("settings-dialog").evaluate((dialog) => {
    const content = dialog.querySelector(".settings-content");
    const close = dialog.querySelector("#settings-close");
    const top = close.getBoundingClientRect().top;
    content.scrollTop = content.scrollHeight;
    const result = {
      scrollable: content.scrollHeight > content.clientHeight,
      scrolled: content.scrollTop > 0,
      outer: dialog.scrollTop,
      outerOverflow: dialog.scrollHeight - dialog.clientHeight,
      headingShift: close.getBoundingClientRect().top - top,
      overflowX: content.scrollWidth - content.clientWidth,
    };
    content.scrollTop = 0;
    return result;
  });
  assert.ok(
    !scroll.scrollable || scroll.scrolled,
    "settings scroll inside the panel",
  );
  assert.equal(scroll.outer, 0);
  assert.ok(scroll.outerOverflow <= 1, "the dialog frame does not scroll");
  assert.ok(Math.abs(scroll.headingShift) <= 1, "settings close stays in view");
  assert.ok(scroll.overflowX <= 1, "settings rows fit the scroll area");
  await tap("location-options");
  await checkControlLayout(page, "местоположение");
  await tap("location-map");
  assert.equal(await field("location-crosshair").isVisible(), true);

  await checkControlLayout(page, "выбор позиции");
  await tap("sheet-toggle");
  await field("search").fill("Г-213");
  await setKeyboard(true);
  await checkControlLayout(page, "поиск с клавиатурой");
  await assertFitsWidth("sheet-toggle");
  await page.locator("#results .place-result").first().tap();
  await setKeyboard(false);
  await field("room-card").waitFor({ state: "visible" });
  assert.equal(await page.locator("#room-card h2").innerText(), "Г-213");
  assert.equal(await field("location-crosshair").isVisible(), false);
  assert.equal(await field("location-pick-banner").isVisible(), false);
  assert.equal(
    await page.evaluate(() => window.__atlas.scene.locationPicking),
    false,
  );
  await checkControlLayout(page, "карточка помещения");
  await assertFitsWidth("sheet-content");
  await tap("room-favorite");
  await page.locator(".card-close").tap();

  await tap("next-floor-open");
  await checkControlLayout(page, "выбор этажа");
  await tap("next-floor-rooms");
  await field("building-rooms-list").waitFor({ state: "visible" });
  await checkControlLayout(page, "аудитории корпуса");
  await tap("building-rooms-close");

  await tap("route-open");
  for (const [id, query] of [
    ["route-from", "Главный вход"],
    ["route-to", "И-205-а"],
  ]) {
    await field(id).fill(query);
    await setKeyboard(true);
    await checkControlLayout(page, id + " с клавиатурой");
    await page.locator("#route-results [data-id]").first().tap();
    await setKeyboard(false);
  }
  if (width === 568 && height === 320) {
    // Longer than the map controls' six-second idle timeout.
    await page.waitForTimeout(6500);
    assert.notEqual(
      await page.locator("body").getAttribute("data-map-hud-hidden"),
      "true",
    );
  }
  await tap("route-build");
  await page.locator("#route-choice-dialog[open]").waitFor();
  await checkControlLayout(page, "варианты маршрута");
  await assertFitsWidth("route-choice-dialog");
  assert.equal(await page.locator(".route-choice").count(), 2);
  await page.locator(".route-choice").last().tap();
  await field("route-guidance-dock").waitFor({ state: "visible" });
  if (width < 520 || width <= height) {
    assert.ok(
      await field("route-dock-next").evaluate((button) => {
        const rect = button.getBoundingClientRect();
        return button.contains(
          document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          ),
        );
      }),
      "В путь must be visible before scrolling the route preview",
    );
  }
  // The location tool starts tracking. Only browsers reporting a location
  // error open its dialog. The asynchronous answer can arrive between taps.
  await page.addLocatorHandler(page.locator("#location-dialog[open]"), () =>
    tap("location-close"),
  );
  // All three groups must remain reachable together while the dock is open.
  await tap("settings-open");
  await tap("settings-close");
  await tap("mode-toggle");
  assert.equal(
    await field("mode-toggle").getAttribute("data-map-view-selected"),
    "2d",
  );
  await tap("mode-toggle");
  assert.equal(
    await field("mode-toggle").getAttribute("data-map-view-selected"),
    "3d",
  );
  await tap("building-view-toggle");
  assert.equal(
    await field("building-view-toggle").getAttribute("aria-pressed"),
    "true",
  );
  const lock = field("building-view-toggle").locator(".building-lock");
  assert.ok(await lock.isHidden());
  await tap("building-view-toggle");
  assert.ok(await lock.isVisible());
  assert.equal(
    await page.evaluate(() => window.__atlas.state.mode),
    "overview",
  );
  await tap("building-view-toggle");
  assert.ok(await lock.isHidden());
  assert.equal(
    await field("building-view-toggle").getAttribute("aria-pressed"),
    "false",
  );
  await tap("locate-open");
  await tap("fit");
  await tap("zoom-in");
  await tap("zoom-out");
  await tap("route-dock-next");
  await checkControlLayout(page, "ведение");
  await assertFitsWidth("route-guidance-dock");
  if (width < 520 || width <= height) {
    const actions = await field("route-guidance-dock").evaluate((dock) =>
      [
        ...dock.querySelectorAll(
          ".route-dock-controls button, .route-dock-secondary button",
        ),
      ]
        .filter((button) => !button.hidden)
        .map((button) => {
          const { width, height, top, left, right } =
            button.getBoundingClientRect();
          return {
            id: button.id,
            width,
            height,
            left,
            right,
            middle: top + height / 2,
          };
        }),
    );
    assert.ok(actions.some(({ id }) => id === "route-dock-next"));
    assert.ok(actions.some(({ id }) => id === "route-dock-details"));
    for (const [index, action] of actions.entries()) {
      assert.ok(action.width >= 44 && action.height >= 44, action.id);
      assert.ok(Math.abs(action.middle - actions[0].middle) < 1, action.id);
      if (index > 0)
        assert.ok(action.left >= actions[index - 1].right, action.id);
    }
  }
  await tap("route-dock-next");
  await tap("route-dock-previous");
  const details = field("route-dock-details");
  const openSteps = async () => {
    await details.tap();
    await field("route-steps").waitFor({ state: "visible" });
    assert.equal(await field("route-guidance-dock").isVisible(), false);
    assert.equal(
      await field("sheet-toggle").getAttribute("aria-label"),
      "К навигации",
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "sheet-toggle",
    );
  };
  const stepBefore = await field("route-dock-meta").textContent();
  await openSteps();
  await tap("sheet-toggle");
  assert.equal(await field("route-dock-meta").textContent(), stepBefore);
  await openSteps();
  assert.equal(
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent("atlas:back", { cancelable: true })),
    ),
    false,
  );
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "route-dock-details",
  );
  await openSteps();
  await page.keyboard.press("Escape");
  await openSteps();
  await field("route-steps").locator("button").nth(1).tap();
  await details.waitFor({ state: "visible" });
  assert.equal(await field("route-steps").isVisible(), false);
  assert.notEqual(await field("route-dock-meta").textContent(), stepBefore);
  await openSteps();
  await tap("route-fit");
  await tap("route-dock-close");
  assert.equal(
    await page.evaluate(() => window.__atlas.routes.getRoute()),
    null,
  );
}
