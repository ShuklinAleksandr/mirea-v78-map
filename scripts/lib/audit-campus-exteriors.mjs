import assert from "node:assert/strict";

const seasons = {
  winter: "2026-12-04T12:00:00+03:00",
  summer: "2027-06-04T12:00:00+03:00",
};

async function seasonalView(page) {
  return page.evaluate(() => {
    const { scene } = window.__atlas;
    let snow;
    scene.model.traverse((o) => {
      if (o.userData.exteriorRole === "snow") snow = o;
    });
    const grounds = scene.context.getObjectByName(
      "Территория кампуса · OpenStreetMap",
    );
    return {
      gridVisible:
        scene.ground.visible &&
        scene.ground.material.uniforms.gridOpacity.value > 0,
      gridInk: scene.ground.material.uniforms.gridInk.value,
      roofSnow: snow.visible,
      snowColor: snow.material.color.getHex(),
      expectedColor:
        snow.material.userData[
          scene.theme === "dark" ? "winterDark" : "winterLight"
        ],
      groundSnow: grounds?.getObjectByName("Снег вдоль расчищенных дорожек")
        ?.visible,
      reduced: scene.reducedMotion,
      snowfall: Boolean(document.querySelector(".winter-snow")),
      position: snow.matrixWorld.toArray(),
      geometry: snow.geometry.attributes.position.version,
      camera: scene.camera.matrixWorld.toArray(),
      theme: scene.theme,
    };
  });
}

// OrbitControls can renormalize a stationary camera by a few floating-point ulps.
function assertSameCamera(actual, expected) {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of actual.entries()) {
    assert.ok(
      Math.abs(value - expected[index]) <= 1e-9,
      `camera matrix[${index}] moved from ${expected[index]} to ${value}`,
    );
  }
}

export async function checkCampusExteriorSeasons(browser, url) {
  for (const [theme, width, height, quality] of [
    ["light", 1024, 700, "balanced"],
    ["dark", 390, 844, "low"],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
      hasTouch: width < 480,
    });
    try {
      await page.addInitScript(
        ({ theme, quality }) => {
          localStorage.setItem(
            "atlas:next:atlas:settings",
            JSON.stringify({ theme, quality, animations: true }),
          );
        },
        { theme, quality },
      );
      for (const id of ["v-86", "s-20", "mp-1"]) {
        await page.clock.setFixedTime(new Date(seasons.winter));
        await page.goto("about:blank");
        await page.goto(
          url + "#campus=" + id + "&view=overview&projection=building",
        );
        await page.waitForFunction((id) => {
          const s = window.__atlas?.scene;
          return (
            s?.mode === "overview" &&
            s.winterTheme &&
            !s.dirty &&
            !s.transition &&
            s.model.children.some((g) => g.userData.campusId === id)
          );
        }, id);
        const { camera, ...snowy } = await seasonalView(page);
        assert.equal(snowy.theme, theme);
        assert.equal(snowy.gridVisible, true);
        assert.equal(snowy.gridInk, theme === "dark" ? 1 : 0);
        assert.equal(snowy.roofSnow, true);
        assert.equal(snowy.snowColor, snowy.expectedColor);
        if (quality === "balanced") assert.equal(snowy.groundSnow, true);
        assert.equal(snowy.reduced, true);
        assert.equal(snowy.snowfall, false);
        // Comparing the rendered scene across frame ticks also checks reduced motion.
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        const { camera: nextCamera, ...nextSnow } = await seasonalView(page);
        assertSameCamera(nextCamera, camera);
        assert.deepEqual(nextSnow, snowy);
        await page.clock.setFixedTime(new Date(seasons.summer));
        await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
        await page.waitForFunction(() => !window.__atlas.scene.winterTheme);
        const dry = await seasonalView(page);
        assert.equal(dry.roofSnow, false);
        assert.ok(!dry.groundSnow && !dry.snowfall);
        assertSameCamera(dry.camera, camera);
      }
    } finally {
      await page.close();
    }
  }
  console.log(
    "PASS",
    browser.browserType().name(),
    "three campus exteriors in summer and winter on desktop and mobile, static reduced motion",
  );
}
