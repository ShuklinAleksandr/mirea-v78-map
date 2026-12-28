import assert from "node:assert/strict";
import { checkControlLayout } from "./audit-control-layout.mjs";

// Verify what is rendered, including hit-testing outside the popup. A modal
// overlay can have the same list contents but would intercept map interactions.
export async function checkAnchoredCampusMenu(page) {
  const result = await page.evaluate(() => {
    const trigger = document
      .querySelector("#campus-directory-open")
      .getBoundingClientRect();
    const popup = document
      .querySelector("#campus-switcher-menu")
      .getBoundingClientRect();
    const horizontalOverlap =
      Math.min(trigger.right, popup.right) - Math.max(trigger.left, popup.left);
    return {
      modal: !!document.querySelector(":modal"),
      intersectsAnchorX: horizontalOverlap > 0,
      attached: [popup.top - trigger.bottom, trigger.top - popup.bottom].some(
        (gap) => gap >= -1 && gap <= 8,
      ),
      fits:
        popup.width > 0 &&
        popup.height > 0 &&
        popup.left >= -1 &&
        popup.top >= -1 &&
        popup.right <= innerWidth + 1 &&
        popup.bottom <= innerHeight + 1,
    };
  });
  assert.deepEqual(result, {
    modal: false,
    intersectsAnchorX: true,
    attached: true,
    fits: true,
  });
}

export async function checkCampusSwitcher(browser, url) {
  const engine = browser.browserType().name();
  for (const [width, height, phone] of [
    [1280, 800, false],
    [390, 844, true],
    [280, 653, true],
    [568, 320, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: phone,
      ...(phone && engine !== "firefox" ? { isMobile: true } : {}),
      reducedMotion: "reduce",
    });
    const campus = page.locator("#campus-directory-open");
    const toggle = page.locator(phone ? "#sheet-toggle" : "#desktop-search");
    const search = page.locator("#search");
    const activate = (control) => (phone ? control.tap() : control.click());
    const stage = engine + " " + width + "×" + height;

    async function checkPanel(expanded) {
      const control = expanded ? search : toggle;
      const editing =
        (await page
          .locator(
            'body[data-input-editing="true"], body:has(.sidebar.expanded)',
          )
          .count()) > 0;
      const hiddenByEditor =
        phone && editing && !(await page.locator("#settings-open").isVisible());
      assert.equal(
        await campus.isVisible(),
        !hiddenByEditor,
        stage + ": campus visibility follows the map controls",
      );
      assert.ok(await control.isVisible());
      assert.ok(
        await control.evaluate((el) => {
          const switcher = document.getElementById("campus-directory-open");
          return Boolean(
            switcher.compareDocumentPosition(el) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          );
        }),
        stage + ": keyboard order follows the visual order",
      );
      const [a, b] = await Promise.all([
        campus.boundingBox(),
        control.boundingBox(),
      ]);
      const controls = [[control, b]];
      if (!hiddenByEditor) {
        const view = await page.locator(".map-view-controls").boundingBox();
        const settings = await page.locator("#settings-open").boundingBox();
        const middle = (box) => box.y + box.height * 0.5;
        assert.ok(
          a.y + a.height <= b.y + 1 &&
            a.x >= view.x + view.width &&
            a.x + a.width <= settings.x &&
            Math.abs(middle(a) - middle(settings)) <= 2 &&
            Math.abs(middle(a) - middle(view)) <= 2 &&
            a.width >= 44 &&
            a.height >= 44,
          stage +
            ": switcher fits between map modes and settings above search: " +
            JSON.stringify({ a, b, view, settings }),
        );
        assert.ok(
          await campus.evaluate(
            (el) => !el.closest(".sidebar") && el.closest(".topbar") !== null,
          ),
        );
        assert.ok(
          await campus.evaluate((el) => {
            const label = el.querySelector(".campus-choice");
            return (
              label.clientWidth > 0 &&
              label.scrollWidth <= label.clientWidth + 1
            );
          }),
          stage + ": campus label fits",
        );
        controls.push([campus, a]);
      }
      for (const [element, rect] of controls) {
        assert.ok(
          rect.x >= -1 &&
            rect.y >= -1 &&
            rect.x + rect.width <= width + 1 &&
            rect.y + rect.height <= height + 1,
          stage +
            ": " +
            (await element.getAttribute("id")) +
            " fits in viewport: " +
            JSON.stringify(rect),
        );
        assert.ok(
          await element.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            );
          }),
          stage + ": visible controls receive taps without scrolling",
        );
      }
      const lights = await page
        .locator(".sidebar")
        .evaluate((el) =>
          getComputedStyle(el).backgroundImage.includes("radial-gradient"),
        );
      assert.equal(
        lights,
        expanded,
        stage + ": garland follows the visible search panel",
      );
      await checkControlLayout(
        page,
        stage + (expanded ? " открытый поиск" : " свёрнутый поиск"),
      );
    }

    try {
      page.setDefaultTimeout(12000);
      await page.clock.setFixedTime(new Date("2026-12-04T12:00:00+03:00"));
      await page.goto(url);
      await page.waitForFunction(() => window.__atlas?.state.floorData.length);
      if (!phone) await activate(page.locator("#desktop-collapse"));
      await checkPanel(false);
      assert.match(
        await campus.getAttribute("aria-label"),
        /Вернадского,?\s+78/,
      );
      assert.match(await campus.innerText(), /Вернадского,?\s+78|В-78/);
      assert.equal(await campus.getAttribute("aria-expanded"), "false");

      const menu = page.getByRole("menu");
      const openMenu = async () => {
        await activate(campus);
        await menu.waitFor();
        await checkAnchoredCampusMenu(page);
        assert.equal(await campus.getAttribute("aria-expanded"), "true");
      };
      const closed = async () => {
        await menu.waitFor({ state: "hidden" });
        assert.equal(await campus.getAttribute("aria-expanded"), "false");
      };
      assert.equal(await campus.getAttribute("aria-haspopup"), "menu");
      await openMenu();
      const mapRows = menu.getByRole("menuitemradio");
      const infoRows = menu.getByRole("menuitem");
      const options = await menu
        .locator("[role^=menuitem]")
        .evaluateAll((rows) =>
          rows.map((row) => [
            row.dataset.switchCampus || row.dataset.directoryCampus,
            row.getAttribute("role"),
            row.querySelector(".campus-item-kind")?.textContent.trim(),
          ]),
        );
      assert.deepEqual(
        options.sort(),
        [
          ["v-78", "menuitemradio", "Карта"],
          ["v-86", "menuitemradio", "Карта"],
          ["s-20", "menuitemradio", "Карта"],
          ["mp-1", "menuitemradio", "Карта"],
          ["sg-22", "menuitem", "Схема"],
          ["sh-23", "menuitem", "Схема"],
          ["u-7", "menuitem", "Справка"],
          ["stavropol", "menuitem", "Справка"],
          ["fryazino", "menuitem", "Справка"],
        ].sort(),
        stage + ": all nine campuses are available in the first list",
      );
      assert.match(
        await menu.getByRole("menuitemradio", { checked: true }).innerText(),
        /Вернадского,?\s+78/,
      );
      if (!phone) {
        const before = page.url();
        await activate(menu.locator('[data-directory-campus="sh-23"]'));
        const guide = menu.locator("figure.directory-guide");
        assert.match(await guide.innerText(), /204 → 261А/);
        assert.match(
          await guide.getByRole("img").getAttribute("aria-label"),
          /мемориала/,
        );
        assert.equal(await menu.locator("[data-switch-campus]").count(), 0);
        await activate(menu.locator("#campus-menu-back"));
        assert.equal(page.url(), before);
      }
      if (phone && width > height) {
        const last = infoRows.last();
        assert.ok(
          await menu.evaluate((el) => el.scrollHeight > el.clientHeight),
          stage + ": menu scrolls",
        );
        await last.scrollIntoViewIfNeeded();
        assert.ok(await menu.evaluate((el) => el.scrollTop > 0));
        assert.ok(
          await last.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            );
          }),
          stage + ": last row is hit-testable",
        );
        const originalUrl = page.url();
        await activate(last);
        await activate(menu.locator("#campus-menu-back"));
        assert.equal(page.url(), originalUrl);
        assert.ok(await last.evaluate((el) => el === document.activeElement));
      }
      await page.keyboard.press("Escape");
      await closed();
      assert.ok(await campus.evaluate((el) => el === document.activeElement));

      // A tap on the exposed map closes the list on the first gesture.
      await openMenu();
      const mapPoint = await page.evaluate(() => {
        for (let y = 24; y < innerHeight; y += 25)
          for (let x = 24; x < innerWidth; x += 25)
            if (document.elementFromPoint(x, y)?.closest("#viewport"))
              return { x, y };
        return null;
      });
      assert.ok(mapPoint, stage + ": map remains interactive outside the list");
      if (phone) await page.touchscreen.tap(mapPoint.x, mapPoint.y);
      else await page.mouse.click(mapPoint.x, mapPoint.y);
      await closed();
      if (await page.locator("#map-hud-reveal").isVisible())
        await activate(page.locator("#map-hud-reveal"));
      if (phone) {
        await openMenu();
        const handled = await page.evaluate(
          () =>
            !window.dispatchEvent(
              new Event("atlas:back", { cancelable: true }),
            ),
        );
        assert.ok(handled, stage + ": native Back was handled by the menu");
        await closed();
      }
      const currentView = new URL(page.url()).hash;
      await openMenu();
      await activate(
        menu.getByRole("menuitemradio", { name: /Вернадского,?\s+78/ }),
      );
      await closed();
      assert.equal(
        new URL(page.url()).hash,
        currentView,
        stage + ": current campus preserves the view",
      );
      assert.equal(
        await page.evaluate(() => window.__atlas.state.campus.id),
        "v-78",
      );
      if (!phone) {
        await campus.focus();
        await campus.press("Enter");
        await menu.waitFor();
        await page.keyboard.press("ArrowDown");
        assert.ok(
          await menu
            .getByRole("menuitemradio", { name: /Вернадского,?\s+86/ })
            .evaluate((el) => el === document.activeElement),
        );
        await page.keyboard.press("End");
        const last = infoRows.last();
        assert.ok(await last.evaluate((el) => el === document.activeElement));
        await page.keyboard.press("Enter");
        await menu.locator("#campus-menu-back").waitFor();
        await page.keyboard.press("ArrowLeft");
        assert.ok(await last.evaluate((el) => el === document.activeElement));
        await page.keyboard.press("Home");
        assert.ok(
          await mapRows.first().evaluate((el) => el === document.activeElement),
        );
        await page.keyboard.press("Tab");
        await closed();
      }
      await checkPanel(false);

      await activate(toggle);
      await checkPanel(true);
      assert.equal(await search.inputValue(), "");
      await activate(phone ? toggle : page.locator("#desktop-collapse"));
      await checkPanel(false);
      if (phone && width > height) {
        await activate(campus);
        await activate(
          menu.getByRole("menuitemradio", { name: /Малая Пироговская/iu }),
        );
        await page.waitForFunction(
          () => window.__atlas?.state.campus?.id === "mp-1",
        );
        await page.addStyleTag({
          content:
            ":root { -webkit-text-size-adjust: 200% !important; text-size-adjust: 200% !important }",
        });
        assert.match(await campus.getAttribute("aria-label"), /стр\.\s*5/u);
        assert.match(await campus.innerText(), /Пироговская|МП-1/u);
        await checkPanel(false);
        await openMenu();
        assert.match(
          await menu.getByRole("menuitemradio", { checked: true }).innerText(),
          /Пироговская/iu,
        );
        await page.keyboard.press("Escape");
        await closed();
        await activate(toggle);
        assert.ok(
          await search.evaluate((el) => el === document.activeElement),
          stage + ": long address leaves search operable with 200% text",
        );
      }
      console.log(
        "PASS",
        stage,
        "anchored campus menu, selection, dismissal and winter search collapse/reopen",
      );
    } finally {
      await page.close();
    }
  }
}
