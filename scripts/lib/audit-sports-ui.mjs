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
  // The graph uses the same source plan for the big hall and Д2.
  // Check real rooms in the rendered geometry, not just state.floor.id.
  const checkPair = async (physical) => {
    const actual = await page.evaluate(() => {
      const { state, scene } = window.__atlas;
      const ids = new Set(
        scene.pickables
          .flatMap((m) => m.userData.faceRooms || [])
          .filter(Boolean)
          .map((r) => r.id),
      );
      return {
        d: state.floorData
          .filter((f) =>
            f.polygons.some(
              (p) =>
                p.building === "Д" && /^Д-\d/u.test(p.label) && ids.has(p.id),
            ),
          )
          .map((f) => f.buildingLevels.Д),
        hall: ids.has("v-78--floor-1--6kk"),
        lower: ids.has("v-78--floor-0--24v"),
        hint: Boolean(scene.model.getObjectByName("Переход этажом ниже")),
        stairs: scene.stairCandidates.filter(
          ({ marker }) => marker.geometrySource === "sports-hall-flight",
        ).length,
      };
    });
    assert.deepEqual(actual, {
      d: [physical],
      hall: physical === 3,
      lower: physical === 2,
      hint: physical === 3,
      stairs: 1,
    });
  };
  const tapHallStair = async (physical) => {
    const label = physical === 2 ? "К раздевалкам" : "В большой зал";
    const action = page
      .locator(".map-label.stair-action")
      .filter({ hasText: label });
    await action.waitFor({ state: "visible" });
    const camera = () =>
      page.evaluate(() => {
        const { scene } = window.__atlas;
        return [
          ...scene.camera.position.toArray(),
          ...scene.controls.target.toArray(),
        ];
      });
    const before = await camera();
    await action.tap();
    // Both the first tap from А2 and a tap from the upper sports plan
    // must switch to the lower sports visit, with Д2 still in view.
    await page.waitForFunction(
      (id) => window.__atlas.state.floor.id === id,
      "v-78-floor" + (physical - 2),
    );
    await checkPair(physical);
    assert.match(
      await page.locator("#next-floor-open").getAttribute("aria-label"),
      physical === 2 ? /Вход и раздевалки/ : /Большой зал/,
    );
    assert.equal(
      new URLSearchParams(new URL(page.url()).hash.slice(1)).get("floor"),
      "v-78-floor" + (physical - 1),
    );
    const after = await camera();
    assert.ok(
      after.every((n, i) => Math.abs(n - before[i]) < 0.001),
      "stair moved the camera",
    );
    assert.equal(await page.locator("#room-card").isVisible(), false);
  };
  const checkNearbyRoom = async (label, level) => {
    await page.evaluate((name) => {
      const { scene, state } = window.__atlas;
      const {
        center: [x, z],
      } = state.floorData
        .flatMap((f) => f.polygons)
        .find((p) => p.label === name);
      scene.fit(
        [x - 6, z - 6, x + 6, z + 6],
        false,
        scene.callbacks.getResizePadding(),
      );
      scene.beginMapInteraction();
      scene.invalidate();
    }, label);
    await page
      .locator(".map-label")
      .filter({ hasText: new RegExp("^" + label + "$") })
      .first()
      .waitFor({ state: "visible" });
    await page.waitForFunction(
      (n) =>
        document
          .getElementById("next-floor-open")
          .getAttribute("aria-label")
          .includes("Корпус Д · " + n + " этаж"),
      level,
    );
    await screenshot("d" + level);
  };
  // Follow the wing picked from a camera move. This takes the floor-rail
  // path, unlike changing the wing explicitly in the dialog.
  const changeDLevel = async (number) => {
    const id = "v-78-floor" + (number - 1);
    await page.locator("#next-floor-open").tap();
    assert.equal(await page.locator("#next-floor-wing").inputValue(), "Д");
    await page.locator('[data-next-floor="' + id + '"]').tap();
    await page.waitForFunction(
      (id) => window.__atlas.state.floor?.id === id,
      id,
    );
    const result = await page.evaluate(() => {
      const { state, scene } = window.__atlas;
      const displayed = [
        ...new Set(scene.pickables.flatMap((m) => m.userData.faceRooms || [])),
      ].filter(Boolean);
      const visible = new Set(displayed.map((p) => p.id));
      const rooms = state.floor.polygons.filter(
        (p) => p.label && p.building && p.kind === "room",
      );
      const wings = (ids) => [...new Set(ids.map((p) => p.building))].sort();
      const foreign = displayed.filter(
        (p) =>
          p.kind === "stairs" &&
          p.sourcePlanId &&
          p.sourcePlanId !== state.floor.id &&
          !p.geometrySource?.startsWith("sports-"),
      );
      return {
        expected: wings(rooms),
        actual: wings(rooms.filter((p) => visible.has(p.id))),
        floating: foreign.map((l) => l.id),
        clipped: !!scene.clipPlanes?.length,
      };
    });
    await screenshot("all-d" + number);
    assert.deepEqual(
      result.actual,
      result.expected,
      "Wings after switching to Д" + number + " " + JSON.stringify(result),
    );
    assert.equal(result.clipped, false);
    assert.deepEqual(result.floating, []);
    if (number === 2 || number === 3) await checkPair(number);
  };
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.__atlas?.state?.floor);
    await checkPair(3);
    await screenshot("start");
    await checkNearbyRoom("Д-302", 3);
    for (const n of [2, 1, 2, 3, 4, 3]) await changeDLevel(n);
    // Start the stair test with a clean URL and no explicit wing selection.
    await page.goto("about:blank");
    await page.goto(url);
    await page.waitForFunction(() => window.__atlas?.state?.floor);
    await checkPair(3);
    const showLink = () =>
      page.evaluate(() =>
        window.__atlas.scene.fit(
          [228, -120, 300, -6],
          false,
          { top: 80, bottom: 95, left: 8, right: 8 },
          { direction: [0.18, 1.58, 1] },
        ),
      );
    await showLink();
    const hint = page.locator('[data-id="sports-passage-below"]');
    await hint.waitFor({ state: "visible" });
    assert.equal(
      await hint.evaluate((el) => getComputedStyle(el).pointerEvents),
      "none",
    );
    // Approach the stair on the initial map, without going through search.
    await page.evaluate(() =>
      window.__atlas.scene.fit(
        [260, -77, 273, -58],
        false,
        { top: 65, bottom: 95, left: 24, right: 54 },
        { direction: [0.18, 1.58, 1] },
      ),
    );
    await tapHallStair(2);
    await tapHallStair(3);
    await showLink();
    await hint.waitFor({ state: "visible" });
    await screenshot("passage-below");
    await page.locator("#mode-toggle").tap();
    await page.waitForFunction(() => window.__atlas.scene.plan);
    await showLink();
    await checkPair(3);
    await hint.waitFor({ state: "visible" });
    await screenshot("passage-plan");
    await checkNearbyRoom("Д-302", 3);
    await page.reload();
    await page.waitForFunction(() => window.__atlas?.state?.floor);
    await checkPair(3);
    await page.goto("about:blank");
    await page.goto(
      url +
        "#campus=v-78&view=floor&projection=3d&floor=v-78-floor1&room=v-78--floor-1--6kk",
    );
    await page.waitForFunction(() => window.__atlas?.state?.floor);
    await checkPair(3);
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
      await checkPair(id === "v-78-floor0" ? 2 : 3);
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
      await checkPair(level === 0 ? 3 : 2);
      if (file === "down") await checkNearbyRoom("Д-201", 2);
      if (file === "aisle") {
        await tapHallStair(2);
        await tapHallStair(3);
      }
    }
    for (const [id, level] of [
      ["v-78--floor-0--231", 2],
      ["v-78--floor-1--6kk", 3],
    ]) {
      await page.evaluate(async (id) => {
        const { state, navigateRoom } = window.__atlas;
        const room = state.search.find((p) => p.id === id);
        if (!room) throw Error("Sports place missing from search: " + id);
        await navigateRoom(room);
      }, id);
      await checkPair(level);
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
      if (step.targetFloorId || i === start.steps.length - 1)
        await checkPair(stage === 0 || stage === 3 ? 3 : 2);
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
        await checkPair(2);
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
