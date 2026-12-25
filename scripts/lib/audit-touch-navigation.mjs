import assert from "node:assert/strict";

// Feed Chromium its native touch stream. Other engines expose a single tap
// through Playwright, so exercise multiple contacts at the PointerEvent layer.
async function input(page, engine) {
  const cdp =
    engine === "chromium" && (await page.context().newCDPSession(page));
  return async (kind, points = []) => {
    if (cdp) {
      const type =
        "touch" +
        { down: "Start", move: "Move", up: "End", cancel: "Cancel" }[kind];
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          kind === "up" || kind === "cancel"
            ? []
            : points.map(([x, y], i) => ({
                x,
                y,
                id: i + 11,
                radiusX: 4,
                radiusY: 4,
              })),
      });
      return;
    }
    await page.evaluate(
      ([kind, points]) => {
        const surface = window.__atlas.scene.host;
        for (let i = 0; i < points.length; i++) {
          const [x, y] = points[i],
            end = kind === "up" || kind === "cancel";
          const el =
            kind === "down" ? document.elementFromPoint(x, y) : surface;
          if (!surface.contains(el))
            throw Error("Touch started over " + el?.id);
          el.dispatchEvent(
            new PointerEvent("pointer" + kind, {
              bubbles: true,
              cancelable: true,
              isPrimary: i === 0,
              buttons: end ? 0 : 1,
              button: kind === "move" ? -1 : 0,
              pointerId: i + 11,
              pointerType: "touch",
              clientX: x,
              clientY: y,
            }),
          );
        }
      },
      [kind, points],
    );
  };
}
const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      ),
  );
function pose() {
  const { scene: s, state } = window.__atlas;
  const offset = s.camera.position.clone().sub(s.controls.target);
  const dir = s.plan ? s.camera.up : offset;
  return {
    mode: s.mode,
    floor: s.floor?.id,
    plan: s.plan,
    room: state.selected?.id,
    target: s.controls.target.toArray(),
    pitch: s.controls.getPolarAngle(),
    bearing: Math.atan2(dir.x, dir.z),
    span: s.cameraViewDistance(),
    scale: visualViewport.scale,
    eye: s.camera.position.y,
    triangles: s.renderer.info.render.triangles,
    lost: s.renderer.getContext().isContextLost(),
    scroll: [scrollX, scrollY],
  };
}
const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const equal = (v, expected, note, tolerance = 0.001) =>
  assert.ok(
    Math.abs(v - expected) < tolerance,
    note + " (" + v + " vs " + expected + ")",
  );
function stable(p, plan) {
  assert.equal(p.mode, "floor");
  assert.equal(p.floor, "v-78-floor2");
  assert.equal(p.plan, plan);
  assert.equal(p.room, undefined, "gesture opened a room");
  assert.deepEqual(p.scroll, [0, 0], "the document scrolled");
  equal(p.scale, 1, "browser zoom");
  assert.ok(p.span > 0 && p.eye > 0 && p.triangles > 2 && !p.lost);
  assert.ok([...p.target, p.pitch, p.bearing, p.span].every(Number.isFinite));
}
async function checkOrientation(page, engine, width, height) {
  const emit = await input(page, engine);
  const x = width / 2,
    y = height / 2;
  const pair = (span, degree = 0, dy = 0) =>
    [-1, 1].map((side) => [
      x + ((side * span) / 2) * Math.cos((degree * Math.PI) / 180),
      y + dy + ((side * span) / 2) * Math.sin((degree * Math.PI) / 180),
    ]);
  async function gesture(positions, steps = 6, cancel = false, hold = 0) {
    await emit("down", positions(0));
    if (hold) await page.waitForTimeout(hold);
    for (let i = 1; i <= steps; i++) {
      await emit("move", positions(i / steps));
      if (engine !== "chromium")
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => r())),
        );
    }
    await emit(cancel ? "cancel" : "up", positions(1));
    await settle(page);
    return page.evaluate(pose);
  }
  async function home(lecture = false) {
    await page.evaluate((lecture) => {
      const { scene: s } = window.__atlas;
      const t = s.controls.target.clone();
      if (lecture) t.set(-26.4, 0, 9.3);
      else t.set(-34, 0, 6.8);
      s.beginMapInteraction();
      const p = s.plan
        ? s.camera.position.clone().sub(s.controls.target)
        : t.clone().set(-17, 62, 6.2);
      s.moveCamera(t.clone().add(p), t, false);
      s.invalidate();
      s.animate(performance.now());
    }, lecture);
    await settle(page);
    return page.evaluate(pose);
  }
  const tap = (id) => page.locator("#" + id).tap();
  const post = async () => {
    await page.waitForTimeout(360);
    await settle(page);
    return page.evaluate(pose);
  };
  if (width < height) {
    await home(true);
    const label = page
      .locator(".lecture-number")
      .filter({ hasText: "А-6" })
      .first();
    const r = await label.boundingBox();
    assert.ok(r, "А-6 missing");
    const a = await gesture((t) => [
      [r.x + r.width / 2 - 72 * t, r.y + r.height / 2 - 25 * t],
    ]);
    stable(a, false);
    stable(await post(), false);
    const corner = await home(true);
    const box = await label.boundingBox();
    const tapLabel = () =>
      page.touchscreen.tap(
        Math.round(box.x + box.width / 2),
        Math.round(box.y + box.height / 2),
      );
    await tapLabel();
    await tapLabel();
    const zoomed = await post();
    stable(zoomed, false);
    equal(zoomed.span / corner.span, 0.75, "double tap on А-6");
  }
  // Two short taps always zoom. The optional switch affects only dragging.
  const at = [Math.round(x), Math.round(y)];
  const tapFree = () => page.touchscreen.tap(...at);
  const before = await home();
  const free = await page.evaluate(([clientX, clientY]) => {
    const { scene: s } = window.__atlas;
    const label = document
      .elementFromPoint(clientX, clientY)
      ?.closest(".map-label");
    const hit = s.hit({ clientX, clientY });
    return !label && !hit?.room?.label && !hit?.building;
  }, at);
  assert.ok(free, "quick zoom test needs empty space");
  await tapFree();
  await tapFree();
  const def = await post();
  stable(def, false);
  equal(def.span / before.span, 0.75, "double tap by default");
  await tapFree();
  const pan = await gesture((t) => [[x + 2 * t, y + 70 * t]]);
  stable(pan, false);
  equal(pan.span, def.span, "drag zoom disabled");
  assert.ok(Math.hypot(...pan.target.map((v, i) => v - def.target[i])) > 0.5);
  await tap("settings-open");
  await tap("quick-zoom-setting");
  await tap("settings-close");
  await settle(page);
  for (const plan of [false, true]) {
    if (plan) {
      await tap("mode-toggle");
      await page.waitForFunction(
        () => window.__atlas.scene.plan && !window.__atlas.scene.transition,
      );
      await settle(page);
    }
    let initial = await home();
    stable(initial, plan);
    // Holding the very first touch and then moving is an ordinary pan,
    // even after enabling double-tap-and-drag in the settings.
    const held = await gesture((t) => [[x + 2 * t, y + 64 * t]], 6, false, 450);
    stable(held, plan);
    equal(held.span, initial.span, "holding one finger changed zoom");
    assert.ok(
      Math.hypot(...held.target.map((v, i) => v - initial.target[i])) > 0.5,
      "holding one finger blocked panning",
    );
    initial = await home();
    await tapFree();
    await tapFree();
    const double = await post();
    stable(double, plan);
    equal(double.span / initial.span, 0.75, "double tap");
    await tapFree();
    const down = await gesture((t) => [[x + 2 * t, y + 70 * t]]);
    equal(down.span / double.span, Math.exp(-70 / 150), "drag down", 0.01);
    await tapFree();
    const up = await gesture((t) => [[x - 2 * t, y - 70 * t]]);
    equal(up.span / double.span, 1, "drag up", 0.01);
    await tapFree();
    const lateral = await gesture((t) => [[x + 68 * t, y + 3 * t]]);
    equal(lateral.span / up.span, 1, "horizontal drag");
    assert.ok(
      Math.hypot(...lateral.target.map((v, i) => v - up.target[i])) > 0.5,
    );
    initial = await home();
    await emit("down", pair(90));
    await emit("cancel", pair(90));
    const spread = await gesture((t) => pair(96 + 80 * t));
    stable(spread, plan);
    assert.ok(spread.span / initial.span < 0.66, "pinch after cancellation");
    equal(spread.pitch, initial.pitch, "pitch after pinch");
    equal(angle(spread.bearing, initial.bearing), 0, "rotation after pinch");
    const shrink = await gesture((t) => pair(176 - 80 * t));
    equal(shrink.span / initial.span, 1, "round trip", 0.025);
    const twist = await gesture((t) => pair(102, 34 * t));
    stable(twist, plan);
    equal(
      angle(twist.bearing, shrink.bearing),
      (34 * Math.PI) / 180,
      "turn",
      0.04,
    );
    equal(twist.pitch, shrink.pitch, "tilted while rotating");
    equal(twist.span / shrink.span, 1, "zoomed during turn", 0.025);
    const vertical = await gesture((t) => pair(106, 14, 60 * t));
    stable(vertical, plan);
    equal(
      vertical.pitch - twist.pitch,
      plan ? 0 : Math.PI / 15,
      "parallel swipe",
      0.009,
    );
    equal(
      angle(vertical.bearing, twist.bearing),
      0,
      "parallel swipe twisted",
      0.015,
    );
    equal(vertical.span / twist.span, 1, "parallel swipe zoomed", 0.01);
    if (!plan) {
      initial = await home();
      const uneven = await gesture((t) => {
        const fingers = pair(76, 15);
        fingers[0][1] += 80 * t;
        fingers[1][1] += Math.max(0, 76 * t - 8);
        return fingers;
      }, 4);
      equal(
        uneven.pitch - initial.pitch,
        (74 * Math.PI) / 900,
        "staggered tilt",
        0.012,
      );
      equal(angle(uneven.bearing, initial.bearing), 0, "false twist", 0.01);
      equal(uneven.span / initial.span, 1, "false pinch", 0.01);
    }
    const finish = await post();
    stable(finish, plan);
  }
}
export async function checkTouchNavigation(browser, engine, url) {
  for (const [width, height] of [
    [393, 768],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      ...(engine === "firefox" ? {} : { isMobile: true }),
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
      colorScheme: "light",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(
        url + "#campus=v-78&view=floor&projection=3d&floor=v-78-floor2",
      );
      await page.waitForFunction(
        () => window.__atlas?.state.floor && !window.__atlas.scene.transition,
      );
      await checkOrientation(page, engine, width, height);
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        engine,
        width + "x" + height,
        "touch: 2D and 3D, label drag, long press and pan, zoom options, cancel, rotation, tilt, page scale",
      );
    } finally {
      await page.close();
    }
  }
}
