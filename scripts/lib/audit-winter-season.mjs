import assert from "node:assert/strict";

export async function checkWinterSeason(browser, url) {
  const page = await browser.newPage({
    colorScheme: "dark",
    timezoneId: "America/Los_Angeles",
    viewport: { width: 1024, height: 720 },
  });
  const id = (name) => page.locator("#" + name);
  async function appearance() {
    return page.evaluate(() => {
      const root = document.documentElement;
      const strand = getComputedStyle(document.querySelector(".sidebar"));
      return {
        theme: root.dataset.theme,
        snow: !!document.querySelector(".winter-snow"),
        lights: strand.backgroundImage.includes("radial-gradient"),
        animation: strand.animationName,
        courtyard: !!window.__atlas.scene.winterExterior,
        reducedMotion: window.__atlas.scene.reducedMotion,
      };
    });
  }
  async function checkGrounds(winter) {
    assert.ok(
      await page.evaluate((winter) => {
        const grounds = window.__atlas.scene.context.getObjectByName(
          "Территория кампуса В-78",
        );
        const fir =
          window.__atlas.scene.context.getObjectByName("Новогодняя ёлка");
        const bulbs = fir?.getObjectByName("Гирлянда на ёлке");
        const litFir =
          bulbs?.isInstancedMesh && bulbs.visible && bulbs.count > 0;
        const lawn = grounds.getObjectByName("Газоны").material;
        const tint = lawn.color.getHex();
        const summer = grounds.children.filter(
          (o) => o.userData.groundsSeason === "summer",
        );
        const firs = grounds.getObjectByName("Ели у входа и в сквере");
        const snow = grounds.getObjectByName("Снег на ветвях елей");
        return (
          (winter ? litFir : !fir) &&
          summer.length > 0 &&
          summer.every((o) => o.visible === !winter) &&
          firs?.visible &&
          firs.count > 0 &&
          snow?.visible === winter &&
          snow.count === firs.count &&
          snow.instanceMatrix.array.every(
            (v, i) => v === firs.instanceMatrix.array[i],
          ) &&
          (winter
            ? [lawn.userData.winterLight, lawn.userData.winterDark].includes(
                tint,
              )
            : tint === lawn.userData.darkColor)
        );
      }, winter),
      "seasonal lawn, deciduous foliage, evergreens and matching snow caps",
    );
  }
  try {
    // Run outside Moscow's time zone. Both season boundaries still belong to the campus.
    await page.clock.install({ time: new Date("2026-11-28T23:50:00+03:00") });
    await page.addInitScript(() => {
      localStorage.setItem(
        "atlas:next:atlas:settings",
        localStorage.getItem("atlas:next:atlas:settings") ??
          JSON.stringify({ theme: "winter", quality: "low" }),
      );
    });
    await page.goto(url + "#campus=v-78&view=overview&projection=building");
    await page.waitForFunction(() => window.__atlas?.state.mode === "overview");
    await id("settings-open").click();
    assert.deepEqual(
      await id("theme-setting").locator("option").allTextContents(),
      ["Системная", "Светлая", "Тёмная"],
    );
    assert.equal(await id("theme-setting").inputValue(), "system");
    assert.equal(await id("quality-setting").inputValue(), "low");
    const animationSwitch = id("motion-setting");
    assert.equal(await animationSwitch.isChecked(), true);
    assert.equal(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("atlas:next:atlas:settings")).theme,
      ),
      "system",
    );
    assert.equal((await appearance()).lights, false);
    await checkGrounds(false);
    await page.clock.fastForward(600_000);
    await page.waitForFunction(() => !!window.__atlas.scene.winterExterior);
    for (const [preference, theme] of [
      ["system", "dark"],
      ["light", "light"],
      ["dark", "dark"],
    ]) {
      await id("theme-setting").selectOption(preference);
      await checkGrounds(true);
      assert.deepEqual(await appearance(), {
        theme,
        snow: true,
        lights: true,
        animation: "none",
        courtyard: true,
        reducedMotion: false,
      });
    }
    await animationSwitch.focus();
    await animationSwitch.press("Space");
    await page.waitForFunction(() => !document.querySelector(".winter-snow"));
    assert.equal(await animationSwitch.isChecked(), false);
    const disabled = {
      theme: "dark",
      snow: false,
      lights: false,
      animation: "none",
      courtyard: true,
      reducedMotion: true,
    };
    assert.deepEqual(await appearance(), disabled);
    assert.deepEqual(
      await page.evaluate(() =>
        [
          ["#settings-dialog", null],
          ["#mode-toggle > span", null],
          [".toggle-row .switch", "::after"],
        ].map(([selector, pseudo]) => {
          const style = getComputedStyle(
            document.querySelector(selector),
            pseudo,
          );
          return [style.animationName, style.transitionDuration];
        }),
      ),
      [
        ["none", "0s"],
        ["none", "0s"],
        ["none", "0s"],
      ],
    );

    await page.reload();
    await page.waitForFunction(() => !!window.__atlas?.scene.winterExterior);
    await id("settings-open").click();
    assert.equal(await animationSwitch.isChecked(), false);
    assert.deepEqual(await appearance(), disabled);
    await animationSwitch.press("Space");
    await page.waitForFunction(() => !!document.querySelector(".winter-snow"));
    assert.equal(await animationSwitch.isChecked(), true);
    assert.equal((await appearance()).lights, true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => !document.querySelector(".winter-snow"));
    assert.equal(await animationSwitch.isChecked(), true);
    assert.equal((await appearance()).lights, true);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(() => !!document.querySelector(".winter-snow"));
    // Simulate returning to an existing tab late on the last evening.
    await page.clock.setSystemTime(new Date("2027-02-28T23:59:50+03:00"));
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    assert.equal((await appearance()).courtyard, true);
    await id("settings-close").click();
    await page.clock.fastForward(11_000);
    await checkGrounds(false);
    assert.deepEqual(await appearance(), {
      theme: "dark",
      snow: false,
      lights: false,
      animation: "none",
      courtyard: false,
      reducedMotion: false,
    });
    console.log(
      "PASS",
      browser.browserType().name(),
      "season boundaries, theme migration, animation switch and persistence, reduced motion",
    );
  } finally {
    await page.close();
  }
}
