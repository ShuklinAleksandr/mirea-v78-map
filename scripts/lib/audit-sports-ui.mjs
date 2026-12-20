import assert from "node:assert/strict";
import { devices } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

// Check the bundled web app, including the actual WebGL passes and worker.
// Do not use the frame rate of a desktop browser as a phone measurement.
export async function checkSportsUI(browser, engine, url) {
  const profile = engine === "webkit" ? "iPhone 13" : "Pixel 7";
  const page = await browser.newPage({
    ...devices[profile],
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const errors = [];
  const output = process.env.UI_TEST_SCREENSHOTS;
  const screenshot = async (name) => {
    if (!output) return;
    await mkdir(output, { recursive: true });
    // Let the WebGL frame catch up with the dock text after a quick tap.
    await page.waitForFunction(() => !window.__atlas?.scene?.transition);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await page.screenshot({
      path: join(output, engine + "-sports-" + name + ".jpg"),
      quality: 94,
      scale: "css",
      animations: "disabled",
    });
  };
  page.on("pageerror", (error) => errors.push(String(error)));
  page.setDefaultTimeout(12500);
  try {
    await page.goto(
      url +
        "#campus=v-78&view=floor&projection=3d&floor=v-78-floor1&room=v-78--floor-1--6kk",
    );
    await page.waitForFunction(() => window.__atlas?.state?.floor);
    const performance = await page.evaluate(() => {
      const { scene: map } = window.__atlas;
      const equipment = map.model.getObjectByName("Большой зал · оборудование");
      const court = map.model.getObjectByName("Большой зал · игровые площадки");
      if (!equipment || !court)
        throw Error(
          "Missing hall after opening a place link: " + location.hash,
        );
      const canvas = court.material.map.image;
      const camera = map.camera.clone();
      camera.near = 0.1;
      camera.far = 1500;
      camera.updateProjectionMatrix();
      function budget(height) {
        camera.position.set(262, height, -82);
        camera.lookAt(262, 0, -95);
        camera.updateMatrixWorld();
        const render = (visible) => {
          equipment.visible = visible;
          map.renderer.render(map.scene, camera);
          const { calls, triangles } = map.renderer.info.render;
          return { calls, triangles };
        };
        const empty = render(false),
          drawn = render(true);
        return [drawn.calls - empty.calls, drawn.triangles - empty.triangles];
      }
      const result = {
        near: budget(80),
        far: budget(400),
        width: canvas.width,
        height: canvas.height,
        mipmaps: court.material.map.generateMipmaps,
      };
      map.renderer.render(map.scene, map.camera);
      map.invalidate();
      return result;
    });
    assert.equal(performance.near[0], 1);
    assert.ok(performance.near[1] > 0 && performance.near[1] <= 1800);
    assert.deepEqual(performance.far, [0, 0]);
    assert.deepEqual(
      [performance.width, performance.height, performance.mipmaps],
      [1024, 512, true],
    );
    const picker = page.locator("#next-floor-open");
    const wing = page.locator("#next-floor-wing");
    const choose = async (id) => {
      await picker.tap();
      assert.equal(await wing.inputValue(), "sports");
      await page
        .locator('#next-floor-list [data-next-floor="' + id + '"]')
        .tap();
      await page.waitForFunction(
        (id) => window.__atlas.state.floor.id === id,
        id,
      );
      assert.equal(await page.locator("#room-card").isVisible(), false);
    };
    assert.match(await picker.getAttribute("aria-label"), /Большой зал/);
    assert.equal(
      await page.locator("#room-card h2").textContent(),
      "Большой зал",
    );
    await screenshot("hall");
    await choose("v-78-floor0");
    assert.match(await picker.getAttribute("aria-label"), /Вход и раздевалки/);
    await choose("v-78-floor1");
    assert.equal(
      await page.evaluate(() => window.__atlas.state.floor.sportsUpper),
      true,
    );
    for (const [level, edge, title, file] of [
      [0, 20719, "В большой зал", "aisle"],
      [1, 20719, "К раздевалкам", "down"],
      [1, 20718, "К спорткомплексу", "passage"],
    ]) {
      await page.evaluate(
        async (id) => {
          const { state, navigateRoom } = window.__atlas;
          const room = state.search.find((p) => p.id === id);
          if (!room) throw Error("Stair missing from search: " + id);
          await navigateRoom(room);
        },
        "photo-stair:v78-source-floor" + level + "-schematic-" + edge,
      );
      const action = page
        .locator(".map-label.stair-action")
        .filter({ hasText: title });
      try {
        await action.waitFor({ state: "visible", timeout: 3500 });
      } catch (error) {
        await screenshot(file + "-failure");
        console.error(
          "Stair view",
          await page.evaluate(() => {
            const { state, scene } = window.__atlas;
            return {
              selected: state.selected?.id,
              plan: state.floor?.id,
              visibleSpan:
                scene.cameraViewDistance() * scene.cameraHalfFovTangent() * 2,
              close: scene.stairsClose,
              actions: scene.stairActionKey,
              view: [scene.host.clientWidth, scene.host.clientHeight],
              controls: Array.from(scene.labelObstacles ?? [])
                .filter((el) => el.offsetWidth && el.offsetHeight)
                .map((el) => {
                  const r = el.getBoundingClientRect();
                  return [
                    el.id || el.className,
                    r.left,
                    r.top,
                    r.width,
                    r.height,
                  ].join(" ");
                }),
              labels: scene.roomLabels
                .filter((l) => l.sportsTrigger || l.id === state.selected?.id)
                .map((l) => {
                  const point = l.position.clone().project(scene.camera);
                  return [
                    l.el.textContent,
                    l.boxWidth,
                    l.boxHeight,
                    l.offsetY,
                    ((1 + point.x) * scene.host.clientWidth) / 2,
                    ((1 - point.y) * scene.host.clientHeight) / 2,
                    point.z,
                    l.el.style.display,
                    l.el.style.transform,
                    scene.labelOrder.labels.includes(l),
                    scene.clipPlanes?.map((p) => p.distanceToPoint(l.position)),
                  ].join(" ");
                }),
              candidates: scene.stairCandidates
                .filter(({ marker }) =>
                  marker.geometrySource?.startsWith("sports"),
                )
                .map(({ marker }) => marker.id),
            };
          }),
        );
        throw error;
      }
      assert.equal(
        await page.locator(".map-label.stairs.selected:visible").count(),
        0,
      );
      if (file === "aisle") {
        assert.equal(
          await page
            .locator(".map-label:visible")
            .filter({ hasText: /^Спорткомплекс$/ })
            .count(),
          0,
          "Lobby label must not cover the landing while the stairs are selected",
        );
      }
      await screenshot(file);
      await action.tap();
      await page.waitForFunction(
        (id) => window.__atlas.state.floor?.id === id,
        "v-78-floor" + (1 - level),
      );
    }
    const levels = await page.evaluate(() => {
      const { chooseFloor, chooseBuilding, scene, state } = window.__atlas;
      chooseBuilding("Д");
      const views = [];
      for (const plan of [false, true]) {
        scene.setProjection(plan, { fit: false });
        for (const physical of [2, 3, 2]) {
          const floor = state.floorData.find(
            (f) => f.buildingLevels?.Д === physical,
          );
          chooseFloor(floor.id, { fit: false });
          const wing = scene.sportsCompanion?.floor;
          const stairs = scene.stairCandidates.filter(
            ({ marker }) => marker.geometrySource === "sports-hall-flight",
          );
          views.push([
            plan,
            physical,
            wing?.id,
            Boolean(
              scene.model.getObjectByName("Большой зал · игровые площадки"),
            ),
            Boolean(scene.model.getObjectByName("Большой зал · оборудование")),
            stairs.length,
            stairs[0]?.marker.sourcePlanId,
          ]);
        }
      }
      return views;
    });
    for (const [flat, floor, id, court, kit, count, source] of levels) {
      assert.deepEqual(
        [id, court, kit, count, source],
        floor === 2
          ? ["v-78-floor0", false, false, 1, "v-78-floor0"]
          : ["v-78-floor1", true, !flat, 1, "v-78-floor1"],
      );
    }
    // Load the same share URL someone would open on a second phone.
    const openRoute = async (target) => {
      await page.goto("about:blank");
      await page.goto(
        url +
          "#campus=v-78&view=floor&projection=3d&from=v-78--floor-2--9yb&to=" +
          target,
      );
      await page.waitForFunction((id) => {
        const route = window.__atlas?.routes?.getRoute();
        return route?.ok && route.end.roomId === id;
      }, target);
    };
    await openRoute("v-78--floor-1--6kk");
    const start = await page.evaluate(() => {
      const { routes } = window.__atlas;
      const r = routes.getRoute();
      return {
        steps: r.steps,
        segments: r.segments.map((s) => s.floorId),
        chips: [...document.querySelectorAll("#route-floor-chips button")].map(
          (b) => b.textContent,
        ),
      };
    });
    assert.deepEqual(start.segments, [
      "v-78-floor2",
      "v-78-floor1",
      "v-78-floor0",
      "v-78-floor1",
    ]);
    assert.ok(
      start.chips.includes("Большой зал") &&
        start.chips.includes("Спорткомплекс"),
    );
    const next = page.locator("#route-dock-next");
    const checkLobbyView = async () => {
      const span = await page.evaluate(() => {
        const { scene } = window.__atlas;
        return scene.cameraViewDistance() * scene.cameraHalfFovTangent() * 2;
      });
      assert.ok(
        span > 9 && span < 58,
        "Check the framing at the entrance. Visible span " + span,
      );
    };
    await next.tap();
    let stage = 0;
    for (const [i, step] of start.steps.entries()) {
      assert.match(
        await page.locator("#route-dock-meta").textContent(),
        new RegExp("шаг " + (i + 1) + " из " + start.steps.length, "i"),
      );
      const actual = await page.evaluate(() => {
        const { state, scene } = window.__atlas;
        return [
          state.floor.id,
          Boolean(state.floor.sportsUpper),
          scene.routeLayer.paths.map((p) => p.sourceSegmentIndex),
          Boolean(
            scene.model.getObjectByName("Большой зал · игровые площадки"),
          ),
          scene.routeLayer.labels.some((m) => m.type === "end"),
        ];
      });
      assert.deepEqual(
        actual,
        [
          start.segments[stage],
          stage === 3,
          [stage],
          stage === 0 || stage === 3,
          stage === 3,
        ],
        "Step " + i + " " + step.text,
      );
      if (step.targetFloorId && (stage === 1 || stage === 2))
        await screenshot(stage === 1 ? "descent" : "ascent");
      if (step.targetFloorId && stage === 2) {
        await checkLobbyView();
        const climb = page
          .locator(".map-label.stair-action")
          .filter({ hasText: "В большой зал" });
        await climb.waitFor({ state: "visible" });
        const clearTurn = await climb.evaluate((button) => {
          const { scene, routes } = window.__atlas;
          const step = routes
            .getRoute()
            .steps.find((s) =>
              s.text.includes("налево к лестнице в большой зал"),
            );
          const [x, z] = step.position;
          const p = scene.camera.position
            .clone()
            .set(x, 0.3, z)
            .project(scene.camera);
          const frame = scene.host.getBoundingClientRect();
          const bendY = frame.y + ((1 - p.y) * frame.height) / 2;
          const box = button.getBoundingClientRect();
          return bendY > box.bottom + 5 || bendY < box.top - 5;
        });
        assert.ok(
          clearTurn,
          "The stair button must not cover the bend in the approaching line",
        );
        assert.equal(
          await page
            .locator(".map-label:visible")
            .filter({ hasText: /В большой зал/i })
            .count(),
          1,
          "The same action must not appear twice on top of the stair",
        );
        assert.match(
          await page.locator("#route-dock-meta").textContent(),
          /Большой зал/,
        );
      }
      if (step.targetFloorId) stage++;
      await next.tap();
    }
    assert.equal(stage, 3);
    assert.equal(
      await page.evaluate(() => window.__atlas.routes.getRoute()),
      null,
    );
    await openRoute("v-78--floor-0--231");
    const lockerSteps = await page.evaluate(
      () => window.__atlas.routes.getRoute().steps,
    );
    const under = lockerSteps.findIndex((s) =>
      s.text.includes("под площадкой"),
    );
    assert.ok(
      under > 0,
      "missing directions for the path to the changing rooms",
    );
    await next.tap();
    for (let i = 0; i < lockerSteps.length; i++) {
      if (i === under) {
        assert.deepEqual(
          await page.evaluate(() => {
            const { state, scene } = window.__atlas;
            return [
              state.floor.id,
              Boolean(
                scene.model.getObjectByName("Большой зал · игровые площадки"),
              ),
              scene.routeLayer.paths.map((p) => p.sourceSegmentIndex),
            ];
          }),
          ["v-78-floor0", false, [2]],
        );
        assert.match(
          await page.locator("#route-dock-instruction").innerText(),
          /между маршами/,
        );
        await screenshot("underpass");
        await checkLobbyView();
      }
      await next.tap();
    }
    assert.equal(
      await page.evaluate(() => window.__atlas.routes.getRoute()),
      null,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS sports complex",
      engine,
      profile,
      JSON.stringify(performance),
      start.steps.length,
      "steps to hall,",
      lockerSteps.length,
      "steps to changing room",
    );
  } finally {
    await page.close();
  }
}
