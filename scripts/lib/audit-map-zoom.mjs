import assert from "node:assert/strict";

// Inspect the drawn frame, not just the state after the next RAF. Otherwise a
// one-frame gap during a change of map layers will pass every settled-view test.
function exerciseZoom({ x, z }) {
  const { scene, state, chooseFloor } = window.__atlas;
  const { renderer, controls } = scene;
  const draw = renderer.render;
  let painted;
  renderer.render = function (...args) {
    draw.apply(this, args);
    painted = { mode: scene.mode, version: scene.loadRevision };
  };
  let frames = 0,
    switches = 0,
    mode = scene.mode;
  const check = (ok, message) => {
    if (!ok)
      throw Error(
        `${state.floor?.id || state.campus.id} #${frames}: ${message}`,
      );
  };
  const paint = (time) => {
    scene.animate(time);
    frames++;
    check(
      painted?.mode === state.mode && painted.version === scene.loadRevision,
      "stale model",
    );
    check(
      document.querySelector("#entrance-view").hidden ===
        (scene.mode === "floor" || scene.plan),
      "wrong entrance control",
    );
    check(
      scene.camera.position.y > 0 && controls.target.y >= -1e-5,
      "zoom below ground",
    );
    check(
      renderer.info.render.triangles > 2 &&
        !renderer.getContext().isContextLost(),
      "empty view",
    );
    if (scene.mode !== mode) {
      mode = scene.mode;
      switches++;
    }
    if (scene.mode === "floor") {
      const rooms = scene.pickables.find((m) => m.userData.faceRooms?.length);
      check(rooms?.geometry.drawRange.count > 0, "missing rooms");
      if (!scene.plan)
        check(
          scene.navigationWalls.some(
            (m) => m.isInstancedMesh && m.visible && m.count > 0,
          ),
          "missing walls",
        );
    }
  };
  const centre = (x, z, distance) => {
    // Approximate bearing and pitch of the reported desktop frame.
    const target = controls.target.clone().set(x, 0, z);
    const offset = scene.plan
      ? scene.camera.position.clone().sub(controls.target)
      : target.clone().setFromSphericalCoords(distance, 0.821, 1.00134);
    scene.moveCamera(offset.add(target), target, false);
    if (scene.plan) scene.zoom(distance / scene.cameraViewDistance());
    paint(performance.now());
  };
  try {
    scene.setQuality(innerWidth < 800 ? "low" : "balanced");
    scene.manualCamera = false;
    const far = Math.min(
      innerWidth < innerHeight ? 460 : 300,
      controls.maxDistance,
    );
    centre(x, z, far);
    scene.beginMapInteraction();
    const zoomTo = (r) => {
      scene.zoom(r / scene.cameraViewDistance());
      paint(performance.now());
    };
    for (let i = 0; i < 3; i++) {
      zoomTo(far * 0.3);
      check(scene.mode === "floor", "failed to enter");
      zoomTo(far);
      check(scene.mode === "overview", "failed to return");
    }
    // The identical zoom must keep the actual exterior model while locked.
    const button = document.querySelector("#building-view-toggle");
    const eye = scene.camera.position.clone();
    const target = controls.target.clone();
    const revision = scene.loadRevision;
    button.click();
    paint(performance.now());
    check(
      button.hasAttribute("data-locked") &&
        eye.distanceTo(scene.camera.position) < 1e-5 &&
        target.distanceTo(controls.target) < 1e-5,
      "locking moved the camera",
    );
    for (const distance of [far * 0.3, 45, 28, 3, 90, far, 35, far]) {
      zoomTo(distance);
      check(
        state.exteriorLocked &&
          scene.mode === "overview" &&
          scene.loadRevision === revision,
        "locked zoom replaced the exterior",
      );
    }
    button.click();
    paint(performance.now());
    check(
      scene.mode === "floor" && !button.hasAttribute("data-locked"),
      "locked exterior did not open the floor on request",
    );
    button.click();
    scene.manualCamera = false;
    centre(x, z, far);
    scene.beginMapInteraction();
    zoomTo(far * 0.3);
    check(scene.mode === "floor", "automatic entry remained locked");
    zoomTo(far);
    check(scene.mode === "overview", "automatic exit remained locked");
    // Reverse the direction while the button tween is still playing.
    scene.reducedMotion = false;
    for (const factor of [0.4, 0.85, 1.25, 2.1]) {
      scene.zoom(factor);
      paint((scene.transition?.start ?? performance.now()) + 100);
    }
    paint(performance.now() + 1000);
    scene.reducedMotion = true;
    for (const floor of state.floorData) {
      chooseFloor(floor.id);
      paint(performance.now());
      const room = scene.roomLabels.find((l) => l.roomNumber);
      check(room, "missing floor numbers");
      for (const flat of [false, true]) {
        if (scene.plan !== flat) document.querySelector("#mode-toggle").click();
        const { x, z } = room.position;
        centre(x, z, 100);
        if (flat) {
          const { near, far, position } = scene.camera;
          check(
            near < position.y - 12 &&
              position.y + 12 < far &&
              (far - near) / 65535 < 0.03,
            "plan depth range must cover the floor and resolve 3 cm outlines",
          );
        }
        for (const distance of [
          35, 18, 42, 118, 180, 244, 300, 550, 1000, 244, 142, 100,
        ]) {
          zoomTo(distance);
          check(
            scene.mode === "floor" &&
              scene.floor.id === floor.id &&
              scene.plan === flat,
            "unexpected layer change",
          );
        }
      }
      document.querySelector("#mode-toggle").click();
    }
    return { frames, switches, floors: state.floorData.length };
  } finally {
    renderer.render = draw;
  }
}

// Reproduce a diagonal view of V-78, drag towards В-320 and zoom the
// desktop map using real browser wheel events. readPixels ignores the HTML
// room badges: a bare slab with intact labels must still fail this check.
async function checkWheel(page) {
  const waitForPaint = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  await page.evaluate(() => {
    const { scene: s, chooseFloor } = window.__atlas;
    chooseFloor("v-78-floor2", { fit: false });
    s.setTheme("light", { winter: true });
    s.beginMapInteraction();
    const target = s.controls.target.clone().set(48.21, 0, -67.67);
    s.moveCamera(
      target.clone().setFromSphericalCoords(195, 0.821, 1.00134).add(target),
      target,
      false,
    );
  });
  await waitForPaint();
  await page.mouse.move(790, 480);
  await page.mouse.down();
  await page.mouse.move(790, 190, { steps: 10 });
  await page.mouse.up();
  await waitForPaint();
  async function frame() {
    return page.evaluate(() => {
      const s = window.__atlas.scene;
      return {
        distance: s.cameraViewDistance(),
        eye: s.camera.position.y,
        centre: s.controls.target.toArray(),
        triangles: s.renderer.info.render.triangles,
      };
    });
  }
  const start = await frame();
  assert.ok(
    Math.abs(start.centre[1]) < 1e-4 && start.centre[2] > -59,
    "drag should pan along the floor",
  );
  for (const direction of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      await page.mouse.wheel(0, direction * 510);
      await waitForPaint();
      const f = await frame();
      assert.ok(
        f.eye > 0 && Math.abs(f.centre[1]) < 1e-4 && f.triangles > 2,
        "map vanished during wheel zoom",
      );
    }
    const f = await frame();
    if (direction < 0)
      assert.ok(f.distance < start.distance * 0.3, "wheel failed to zoom in");
    else
      assert.ok(
        Math.abs(f.distance / start.distance - 1) < 0.05,
        "wheel failed to return",
      );
  }
  const contrast = await page.evaluate(() => {
    const s = window.__atlas.scene;
    const t = s.controls.target.clone().set(66.14, 0, 11.61);
    s.moveCamera(
      t.clone().setFromSphericalCoords(300, 0.821, 1.00134).add(t),
      t,
      false,
    );
    s.animate(performance.now());
    const gl = s.renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let dark = 0,
      warm = 0;
    for (let i = 0; i < pixels.length; i += 16) {
      const r = pixels[i],
        g = pixels[i + 1],
        b = pixels[i + 2];
      if (Math.max(r, g, b) < 176) dark++;
      if (r > b + 35 && r > g + 15 && g > b) warm++;
    }
    return {
      contrast: (4 * dark) / (w * h),
      desks: (4 * warm) / (w * h),
      error: gl.getError(),
    };
  });
  assert.equal(contrast.error, 0);
  assert.ok(
    contrast.contrast > 0.01 && contrast.desks > 0.001,
    `missing campus details: ${JSON.stringify(contrast)}`,
  );
}

export async function checkRestoredViewport(page) {
  const before = await page.evaluate(() => {
    const { scene } = window.__atlas;
    const gl = scene.renderer.getContext();
    const viewport = Array.from(gl.getParameter(gl.VIEWPORT));
    const extension = gl.getExtension("WEBGL_lose_context");
    scene.renderer.domElement.addEventListener(
      "webglcontextlost",
      () => {
        setTimeout(() => extension.restoreContext(), 150);
      },
      { once: true },
    );
    extension.loseContext();
    return { frames: scene.renderedFrames, viewport };
  });
  await page.waitForFunction((frames) => {
    const { scene } = window.__atlas;
    return (
      !scene.renderer.getContext().isContextLost() &&
      scene.renderedFrames > frames &&
      scene.renderer.info.memory.geometries > 0
    );
  }, before.frames);
  const after = await page.evaluate(() => {
    const gl = window.__atlas.scene.renderer.getContext();
    return Array.from(gl.getParameter(gl.VIEWPORT));
  });
  assert.deepEqual(
    after,
    before.viewport,
    "restoring WebGL must preserve the viewport",
  );
}

// The tracker waits for a second fix to confirm a position along a route.
// Feed it the same synthetic hall location twice, without using device GPS.
async function checkRouteZoom(page, url) {
  await page.addInitScript(() => {
    let timer;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition(onFix) {
          const send = () =>
            onFix({
              coords: {
                latitude: 55.6698812844,
                longitude: 37.480291536,
                accuracy: 4,
              },
              timestamp: Date.now(),
            });
          return setTimeout(() => {
            send();
            timer = setTimeout(send, 100);
          }, 40);
        },
        clearWatch(id) {
          clearTimeout(id);
          clearTimeout(timer);
        },
      },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const projection of ["3d", "2d"]) {
    await page.goto("about:blank");
    await page.goto(
      url +
        `#campus=v-78&view=floor&projection=${projection}&floor=v-78-floor2&from=v-78--floor-2--9yb&to=v-78--floor-2--9y7`,
    );
    await page.waitForFunction(() => window.__atlas?.routes.getRoute()?.ok);
    await page.evaluate(() => window.__atlas.routes.startGuidance());
    await page.waitForFunction(() => {
      const { scene } = window.__atlas;
      return (
        scene.routeLocationBearing() != null &&
        scene.userLocationLayer?.visible &&
        !scene.dirty
      );
    });
    const zoom = await page.evaluate(() => {
      const { scene } = window.__atlas;
      scene.zoom(0.001);
      return scene.cameraViewDistance();
    });
    for (let i = 0; i < 2; i++) {
      await page.locator("#locate-open").click();
      await page.waitForFunction(() => !window.__atlas.scene.dirty);
      const result = await page.evaluate(() => {
        const { scene } = window.__atlas;
        const marker = scene.userLocationLayer;
        const point = marker.position.clone().project(scene.camera);
        const { width, height } =
          scene.renderer.domElement.getBoundingClientRect();
        const x = (width * (1 + point.x)) / 2,
          y = (height * (1 - point.y)) / 2;
        const pad = scene.callbacks.getViewportPadding();
        return {
          plan: scene.plan,
          above: scene.camera.position.y > marker.position.y,
          zoom: scene.cameraViewDistance(),
          visible:
            marker.visible &&
            Math.abs(point.z) < 1 &&
            x > pad.left &&
            x < width - pad.right &&
            y > pad.top &&
            y < height - pad.bottom,
        };
      });
      assert.equal(result.plan, projection === "2d");
      assert.ok(
        result.above && result.visible,
        "lost route marker over the card",
      );
      assert.ok(
        Math.abs(result.zoom - zoom) < 1e-6,
        "recentring changed the zoom",
      );
    }
  }
}

export async function checkMapZoom(browser, engine, url) {
  const page = await browser.newPage({
    viewport: { width: 1540, height: 859 },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Browsers without Array.prototype.toReversed used to stop between creating the
  // slab with HTML labels and attaching the pickable rooms and walls.
  await page.addInitScript(() => {
    delete Array.prototype.toReversed;
  });
  try {
    for (const [site, level, x, z] of [
      ["v-78", 2, 66.14, 11.61],
      ["v-86", 1, -3, 55],
      ["s-20", 1, -48, 8],
      ["mp-1", 1, 0, -12],
    ]) {
      for (const [width, height] of [
        [1540, 859],
        [393, 852],
      ]) {
        await page.goto("about:blank");
        await page.setViewportSize({ width, height });
        await page.goto(
          url +
            `#campus=${site}&view=overview&projection=building&floor=${site}-floor${level}`,
        );
        await page.waitForFunction(
          () =>
            window.__atlas?.scene.mode === "overview" &&
            !window.__atlas.scene.transition,
        );
        const result = await page.evaluate(exerciseZoom, { x, z });
        if (site === "v-78" && width === 1540) await checkWheel(page);
        if (site === "v-78" && width === 393) await checkRestoredViewport(page);
        assert.deepEqual(errors, []);
        console.log("PASS zoom", engine, site, width, result);
      }
    }
    await checkRouteZoom(page, url);
    assert.deepEqual(errors, []);
    console.log("PASS route zoom", engine, "2D and 3D");
  } finally {
    await page.close();
  }
}
