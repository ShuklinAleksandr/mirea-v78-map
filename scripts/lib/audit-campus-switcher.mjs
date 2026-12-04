import assert from "node:assert/strict";
import { checkControlLayout } from "./audit-control-layout.mjs";

export async function checkCampusSwitcher(browser, url) {
  const engine = browser.browserType().name();
  for (const [width, height, phone] of [
    [1280, 800, false],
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
      assert.ok(
        await campus.isVisible(),
        stage + ": campus switcher is visible",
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
      assert.ok(
        a.y + a.height <= b.y + 1,
        stage + ": campus switcher must be above search",
      );
      for (const [element, rect] of [
        [campus, a],
        [control, b],
      ]) {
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
      assert.match(await campus.innerText(), /Вернадского,?\s+78/);
      assert.equal(await campus.getAttribute("aria-expanded"), "false");

      // The directory is reachable from the compact map in a single action.
      if (phone) await activate(campus);
      else {
        await campus.focus();
        await campus.press("Enter");
      }
      await page.locator("#campus-directory-dialog[open]").waitFor();
      assert.equal(await campus.getAttribute("aria-expanded"), "true");
      assert.ok(await page.locator('[data-open-campus="v-86"]').isVisible());
      if (phone) await activate(page.locator("#campus-directory-close"));
      else {
        await page.keyboard.press("Escape");
        assert.ok(await campus.evaluate((el) => el === document.activeElement));
      }
      await page.waitForFunction(
        () =>
          document
            .querySelector("#campus-directory-open")
            .getAttribute("aria-expanded") === "false",
      );
      await checkPanel(false);

      await activate(toggle);
      await checkPanel(true);
      assert.equal(await search.inputValue(), "");
      await activate(phone ? toggle : page.locator("#desktop-collapse"));
      await checkPanel(false);
      if (phone && width > height) {
        await activate(campus);
        await activate(page.locator('[data-open-campus="mp-1"]'));
        await page.waitForFunction(
          () => window.__atlas?.state.campus?.id === "mp-1",
        );
        await page.addStyleTag({
          content:
            ":root { -webkit-text-size-adjust: 200% !important; text-size-adjust: 200% !important }",
        });
        assert.match(await campus.innerText(), /стр\.\s*5/u);
        await checkPanel(false);
        await activate(toggle);
        assert.ok(
          await search.evaluate((el) => el === document.activeElement),
          stage + ": long address leaves search operable with 200% text",
        );
      }
      console.log(
        "PASS",
        stage,
        "campus switcher placement and winter search collapse/reopen",
      );
    } finally {
      await page.close();
    }
  }
}
