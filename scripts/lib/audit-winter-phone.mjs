import assert from "node:assert/strict";
import { devices } from "playwright-core";

// A resting pile forms a continuous white edge, wider than a passing flake.
// Read the rendered canvas where both controls sit on the phone overview.
function panelSnow(expected) {
  const canvas = document.querySelector(".winter-snow");
  if (!canvas?.clientWidth) return false;
  const scale = canvas.width / canvas.clientWidth;
  const covered = [".sidebar", "#mode-toggle"].map((selector) => {
    const { left, right, top } = document
      .querySelector(selector)
      .getBoundingClientRect();
    const x = Math.max(0, Math.ceil(left * scale));
    const y = Math.max(0, Math.floor((top - 1) * scale));
    const width = Math.min(canvas.width, Math.floor(right * scale)) - x;
    if (width <= 0 || y >= canvas.height) return false;
    const { data } = canvas.getContext("2d").getImageData(x, y, width, 1);
    let run = 0;
    for (let alpha = 3; alpha < data.length; alpha += 4) {
      run = data[alpha] >= 160 ? run + 1 : 0;
      if (run >= 9 * scale) return true;
    }
    return false;
  });
  return covered.every((value) => value === expected);
}

export async function checkWinterPhone(browser, engine, url) {
  const phone = engine === "webkit" ? devices["iPhone 13"] : devices["Pixel 7"];
  const page = await browser.newPage({ ...phone, colorScheme: "dark" });
  try {
    await page.clock.setFixedTime(new Date("2026-12-01T12:00:00+03:00"));
    await page.addInitScript(() => {
      window.motionPrompts = 0;
      Object.defineProperty(window, "DeviceMotionEvent", {
        configurable: true,
        value: class extends Event {
          static async requestPermission() {
            return ++window.motionPrompts === 1 ? "denied" : "granted";
          }
        },
      });
    });
    await page.goto(url + "#campus=v-78&view=overview&projection=building");
    await page.waitForFunction(() => window.__atlas?.state.mode === "overview");
    const deadline = { timeout: 3500 };
    await page.waitForFunction(panelSnow, true, deadline);
    assert.equal(await page.evaluate(() => window.motionPrompts), 0);
    const shadowsFit = await page.locator(".map-tools").evaluate((toolbar) => {
      if (getComputedStyle(toolbar).overflowY === "visible") return true;
      const clip = toolbar.getBoundingClientRect();
      return [...toolbar.children].every((control) => {
        const rect = control.getBoundingClientRect();
        return (
          !rect.height || (rect.top > clip.top && rect.bottom < clip.bottom)
        );
      });
    });
    assert.ok(shadowsFit, "Панель обрезает тени по краям кнопок карты");

    await page.locator("#settings-open").tap();
    await page.evaluate(() => {
      const ctx = document.querySelector(".winter-snow").getContext("2d");
      const clear = ctx.clearRect.bind(ctx);
      window.snowPaints = 0;
      ctx.clearRect = (...args) => {
        window.snowPaints++;
        clear(...args);
      };
    });
    await page.locator("#winter-motion-enable").tap();
    assert.match(
      await page.locator("#winter-motion-status").innerText(),
      /не предоставлен/,
    );
    assert.deepEqual(
      await page.evaluate(() => [
        window.__atlas.scene.winterCoveredAt != null,
        window.snowPaints,
      ]),
      [true, 0],
      "Не перерисовывать снег за настройками",
    );
    await page.locator("#settings-close").tap();
    await page.waitForFunction(
      () =>
        window.__atlas.scene.winterCoveredAt == null && window.snowPaints > 0,
      null,
      deadline,
    );
    await page.waitForFunction(panelSnow, true, deadline);

    await page.locator("#settings-open").tap();
    await page.locator("#winter-motion-enable").tap();
    await page.locator("#settings-close").tap();
    await page.evaluate(async () => {
      for (const y of [0, 13, -8]) {
        const event = new Event("devicemotion");
        event.acceleration = { x: 0, y, z: 0 };
        event.accelerationIncludingGravity = { x: 0, y: 9.81 + y, z: 0 };
        window.dispatchEvent(event);
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    });
    await page.waitForFunction(panelSnow, false, deadline);
    await page.waitForFunction(panelSnow, true, deadline);
    await page.reload();
    await page.locator(".winter-snow").waitFor();
    await page.waitForFunction(panelSnow, true, deadline);
    await page.locator("#settings-open").tap();
    const animationSwitch = page.getByRole("switch", { name: "Анимации" });
    assert.equal(await animationSwitch.isChecked(), true);
    assert.equal(await page.locator("#winter-controls").isVisible(), true);
    await page.getByText("Анимации", { exact: true }).tap();
    await page.locator(".winter-snow").waitFor({ state: "detached" });
    assert.equal(await animationSwitch.isChecked(), false);
    assert.equal(await page.locator("#winter-controls").isVisible(), false);
    await page.getByText("Анимации", { exact: true }).tap();
    await page.locator("#settings-close").tap();
    await page.waitForFunction(panelSnow, true, deadline);
    console.log(
      "PASS",
      engine,
      "winter piles before motion permission, after reload and lift, touch animation switch",
    );
  } finally {
    await page.close();
  }
}
