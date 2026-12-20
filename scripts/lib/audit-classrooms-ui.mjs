import assert from "node:assert/strict";
import { devices } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  classroomKind,
  classroomPlan,
  classroomObstacles,
} from "../../src/map/classroom-layout.js";

// Exercise the real floor renderer. Optional review pictures are taken
// directly from its WebGL canvas, with no edits to the model or the UI.
export async function checkClassroomsUI(browser, engine, url) {
  const profile = engine === "webkit" ? "iPhone 13" : "Pixel 7";
  const page = await browser.newPage({
    ...devices[profile],
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  const output = process.env.UI_TEST_SCREENSHOTS;
  if (output) await mkdir(output, { recursive: true });
  page.setDefaultTimeout(20000);
  const open = async (level, expected) => {
    await page.goto("about:blank");
    await page.goto(
      url + "#campus=v-78&view=floor&projection=3d&floor=v-78-floor" + level,
    );
    await page.waitForFunction(
      () => window.__atlas?.state?.floor && !window.__atlas?.scene?.transition,
    );
    const report = await page.evaluate(() => {
      const { scene } = window.__atlas;
      const extras = scene.hallDetails?.children.find(
        (g) => g.userData.lectureIds,
      );
      return {
        id: scene.floor?.id,
        lectures: extras?.userData.lectureIds.length,
        rooms: extras?.userData.roomIds.length,
        detail: scene.hallDetails?.visible,
      };
    });
    console.log(engine, profile, report);
    assert.equal(report.id, "v-78-floor" + level);
    assert.equal(report.lectures, expected);
    assert.ok(report.rooms > 150);
    return report;
  };
  const show = async (label, name, u, v, h, distance, focus = 0) => {
    const floor = await page.evaluate(() => window.__atlas.scene.floor);
    const p = floor.polygons.find((p) => p.label === label);
    assert.ok(p, label);
    const {
      frame: { x, z, angle },
    } = classroomPlan(
      p,
      p,
      classroomObstacles(floor)(p.points),
      classroomKind(p, floor),
    );
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const dir = [u * c + v * s, h, v * c - u * s];
    const target = [x + s * focus, 0.65, z + c * focus];
    const position = target.map(
      (q, i) => q + (dir[i] * distance) / Math.hypot(...dir),
    );
    await page.evaluate(
      ({ position, target }) => {
        const { scene } = window.__atlas;
        scene.beginMapInteraction();
        scene.moveCamera(
          scene.camera.position.clone().fromArray(position),
          scene.controls.target.clone().fromArray(target),
          false,
        );
        scene.invalidate();
      },
      { position, target },
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    if (!output) return;
    const frame = await page.evaluate(() => {
      const { scene } = window.__atlas;
      scene.renderer.render(scene.scene, scene.camera);
      return scene.renderer.domElement.toDataURL("image/png").split(",")[1];
    });
    await writeFile(
      join(output, engine + "-" + name + ".png"),
      Buffer.from(frame, "base64"),
    );
  };
  try {
    const report = await open(2, 8);
    if (!report.detail)
      await page.evaluate(() => window.__atlas.scene.setQuality("balanced"));
    const g309 = await page.evaluate(() => {
      const { state, scene } = window.__atlas;
      return [state.search, scene.floor.polygons].map((items) =>
        items.filter((p) => p.label === "Г-309").map((p) => p.id),
      );
    });
    assert.deepEqual(g309, [["v-78--floor-2--a3d"], ["v-78--floor-2--a3d"]]);
    await show("А-6", "a6-phone", 0.17, 1, 1.35, 34);
    if (output)
      await page.screenshot({
        path: join(output, engine + "-a6-ui.png"),
        scale: "css",
      });
    await page.locator("#mode-toggle").tap();
    await page.waitForFunction(
      () => window.__atlas.scene.plan && !window.__atlas.scene.hallDetails,
    );
    await page.locator("#mode-toggle").tap();
    await page.waitForFunction(
      () =>
        !window.__atlas.scene.plan &&
        window.__atlas.scene.hallDetails?.children.some(
          (g) => g.userData.lectureIds?.length === 8,
        ),
    );
    if (output) {
      await page.setViewportSize({ width: 768, height: 486 });
      await page.evaluate(() => window.__atlas.scene.setQuality("high"));
      await show("А-6", "a6-aisle", 1, 0.26, 1.35, 18.5);
      await show("А-6", "a6-front", 0.64, 1, 0.73, 19.3, -0.35);
      await show("А-5", "a5", 1, 0.37, 1.2, 17.9);
      await show("Г-302-1", "g302-1", 0.48, 1, 1.5, 15);
      await show("Г-317", "g317", 0.48, 1, 1.45, 10.1);
      await show("Г-309", "g309", 0.67, 1, 1.25, 16.8);
      await show("Г-309", "g309-entry", 1, 0.15, 2.45, 15.9);
      await show("Г-305", "g305", 0.45, 1, 1.45, 10.4);
      await show("А-216", "a216", 0.3, 1, 1.08, 11.3);
      await show("А-216", "a216-entry", 1, 0.4, 1.45, 12.2);
    }
    await open(3, 10);
    if (output) {
      await page.evaluate(() => window.__atlas.scene.setQuality("high"));
      await show("А-13", "a13", 1, 0.33, 1.15, 25.9);
      await show("А-311", "a311", -0.34, 1, 1.18, 11.6);
    }
    // A link saved before the partitions were removed opens the same card.
    await page.goto("about:blank");
    await page.goto(
      url +
        "#campus=v-78&view=floor&projection=3d&building=%D0%93&floor=v-78-floor2&room=v-78--floor-2--a40",
    );
    const card = page.locator("#room-card");
    await card.getByRole("heading", { name: "Г-309", exact: true }).waitFor();
    assert.equal(
      await card.locator(".room-note").first().textContent(),
      "Вход из коридора со стороны Г-326",
    );
    assert.doesNotMatch(await card.textContent(), /из 3 на плане/);
    assert.deepEqual(errors, []);
    console.log("PASS", engine, "V-78 3D lecture rooms, projection roundtrip");
  } finally {
    await page.close();
  }
}
