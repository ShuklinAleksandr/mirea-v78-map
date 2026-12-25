import { createStudents } from "../src/map/v78-students.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { AtlasScene } from "../src/map/scene.js";

// Run the scene's real frame method and lifecycle wiring with a deterministic
// browser scheduler. GPU rendering is the boundary; camera interpolation is real.
function sceneHarness({ hidden = false, nativeActive = true } = {}) {
  const windowTarget = new EventTarget();
  const documentTarget = new EventTarget();
  documentTarget.hidden = hidden;
  documentTarget.documentElement = {
    dataset: { appActive: String(nativeActive) },
  };
  let nextFrame = 0;
  const pending = new Map();
  const counts = { controls: 0, renders: 0, resizes: 0, labels: 0, routes: 0 };
  windowTarget.requestAnimationFrame = (callback) => {
    const id = ++nextFrame;
    pending.set(id, callback);
    return id;
  };
  windowTarget.cancelAnimationFrame = (id) => pending.delete(id);
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    host: { dataset: {} },
    scene: {},
    camera: new THREE.PerspectiveCamera(),
    controls: {
      target: new THREE.Vector3(),
      update: () => counts.controls++,
    },
    renderer: {
      shadowMap: { needsUpdate: false },
      render: () => counts.renders++,
      info: { render: { calls: 1, triangles: 2 }, memory: { geometries: 3 } },
    },
    callbacks: {},
    mode: "overview",
    roomLabels: [],
    resize: () => counts.resizes++,
    updateLabels: () => counts.labels++,
    updateRoute: () => counts.routes++,
  });
  const options = { windowTarget, documentTarget };
  view.startRendering(options);
  return {
    view,
    counts,
    pending,
    options,
    frame(time = performance.now()) {
      assert.equal(pending.size, 1, "only one frame may be pending");
      const [id, callback] = pending.entries().next().value;
      pending.delete(id);
      callback(time);
    },
    app(isActive) {
      windowTarget.dispatchEvent(
        new CustomEvent("atlas:app-state", { detail: { isActive } }),
      );
    },
    visibility(isHidden) {
      documentTarget.hidden = isHidden;
      documentTarget.dispatchEvent(new Event("visibilitychange"));
    },
    page(name) {
      windowTarget.dispatchEvent(new Event(name));
    },
    dispose: () => view.renderLifecycle.dispose(),
  };
}

test("native background stops scene updates; foreground resizes and repaints once", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  h.frame();
  assert.deepEqual(h.counts, {
    controls: 1,
    renders: 1,
    resizes: 1,
    labels: 1,
    routes: 1,
  });
  h.view.mouseEvent = { clientX: 20 };
  h.app(false);
  h.app(false);
  assert.equal(h.pending.size, 0);
  assert.equal(h.view.mouseEvent, null);
  assert.equal(h.counts.controls, 1);
  assert.equal(h.counts.renders, 1);

  h.view.renderer.shadowMap.needsUpdate = false;
  h.app(true);
  h.app(true);
  h.page("pageshow");
  h.visibility(false);
  assert.equal(h.pending.size, 1);
  assert.equal(h.counts.resizes, 2);
  assert.equal(h.view.renderer.shadowMap.needsUpdate, true);
  h.frame();
  assert.equal(h.counts.renders, 2, "resume repaints even a clean scene");
  assert.equal(h.counts.controls, 2);
  assert.equal(h.pending.size, 0, "a static scene sleeps after repaint");
  h.view.invalidate();
  h.view.invalidate();
  h.frame(performance.now() + 20);
  assert.equal(h.counts.renders, 3, "changes coalesce into one repaint");
  assert.equal(h.pending.size, 0);
});

test("visibility and page lifecycle cannot override a still-inactive native app", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  h.frame();
  h.visibility(true);
  assert.equal(h.pending.size, 0);
  h.app(false);
  h.visibility(false);
  h.page("pageshow");
  assert.equal(h.pending.size, 0);
  h.app(true);
  assert.equal(h.pending.size, 1);

  h.page("pagehide");
  assert.equal(h.pending.size, 0);
  h.visibility(false);
  h.app(true);
  assert.equal(h.pending.size, 0, "pagehide requires a matching pageshow");
  h.page("pageshow");
  h.frame();
  assert.equal(h.counts.renders, 2);

  h.visibility(true);
  h.app(false);
  h.app(true);
  assert.equal(h.pending.size, 0, "foreground cannot render a hidden document");
  h.visibility(false);
  h.frame();
  assert.equal(h.counts.renders, 3);
});

test("a scene created in background waits for all visibility conditions", (t) => {
  const h = sceneHarness({ hidden: true, nativeActive: false });
  t.after(h.dispose);
  assert.equal(h.pending.size, 0);
  assert.equal(h.counts.resizes, 0);
  h.visibility(false);
  assert.equal(h.pending.size, 0);
  h.app(true);
  h.frame();
  assert.equal(h.counts.resizes, 1);
  assert.equal(h.counts.renders, 1);
});

test("a dialog stops winter frames, allows explicit updates and shares pauses with background", (t) => {
  let now = 100;
  t.mock.method(performance, "now", () => now);
  const h = sceneHarness();
  t.after(h.dispose);
  const frames = [];
  h.view.winterExterior = {
    bounds: new THREE.Box3(
      new THREE.Vector3(-1, -1, -10),
      new THREE.Vector3(1, 1, -8),
    ),
    update(time, still) {
      frames.push({ time, still });
      return true;
    },
  };
  h.frame();
  assert.equal(h.pending.size, 1);
  now = 120;
  h.view.setWinterCovered(true);
  h.frame();
  assert.equal(h.pending.size, 0);
  now = 200;
  h.view.invalidate();
  h.frame();
  assert.equal(h.counts.renders, 2);
  assert.equal(h.pending.size, 0);
  now = 300;
  h.app(false);
  now = 1400;
  h.app(true);
  h.view.setWinterCovered(true);
  h.frame();
  assert.equal(h.pending.size, 0);
  assert.equal(frames.length, 1);
  now = 1550;
  h.view.setWinterCovered(false);
  h.frame();
  assert.deepEqual(frames, [
    { time: 100, still: false },
    { time: 120, still: false },
  ]);
  assert.equal(h.pending.size, 1);
});

test("cancelled callbacks arriving after resume cannot duplicate the frame loop", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  const stale = [...h.pending.values()][0];
  h.app(false);
  h.app(true);
  stale(performance.now());
  assert.equal(h.counts.controls, 0);
  assert.equal(h.pending.size, 1);
  h.frame();
  assert.equal(h.counts.controls, 1);
  assert.equal(h.pending.size, 0);

  h.view.startRendering(h.options);
  assert.equal(h.pending.size, 1, "replacing lifecycle cancels the old loop");
  h.frame();
  assert.equal(h.counts.controls, 2);
  h.dispose();
  h.dispose();
  h.app(false);
  h.app(true);
  h.visibility(false);
  h.page("pageshow");
  assert.equal(
    h.pending.size,
    0,
    "disposed listeners must not restart rendering",
  );
});

test("camera transitions keep their progress instead of jumping over background time", (t) => {
  let now = 100;
  t.mock.method(performance, "now", () => now);
  const h = sceneHarness();
  t.after(h.dispose);
  h.view.transition = {
    start: 0,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(10, 20, 30),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(1, 2, 3),
  };
  h.frame();
  const before = h.view.camera.position.clone();
  h.app(false);
  now = 5100;
  h.app(true);
  h.frame();
  assert.ok(h.view.camera.position.distanceTo(before) < 1e-10);
  assert.ok(h.view.transition, "animation must retain its remaining time");
  now += 550;
  h.frame();
  assert.equal(h.view.transition, null);
  assert.deepEqual(h.view.camera.position.toArray(), [10, 20, 30]);
});

test("a camera transition created while hidden starts on the first visible frame", (t) => {
  let now = 100;
  t.mock.method(performance, "now", () => now);
  const h = sceneHarness({ hidden: true });
  t.after(h.dispose);
  now = 200;
  h.view.transition = {
    start: now,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(10, 20, 30),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(1, 2, 3),
  };
  now = 5100;
  h.visibility(false);
  h.frame();
  assert.deepEqual(h.view.camera.position.toArray(), [0, 0, 0]);
  assert.equal(h.view.transition.start, 5100);
});

test("frame rate settings limit draw and control updates on a 120 Hz display", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  h.view.setFrameRate(30);
  for (let i = 0; i < 120; i++) {
    h.view.invalidate();
    h.frame((i * 1000) / 120);
  }
  assert.equal(h.counts.renders, 30);
  assert.equal(h.counts.controls, 30);
  assert.equal(JSON.parse(h.view.host.dataset.stats).frameRateLimit, 30);

  h.view.plan = true;
  h.view.setFrameRate(60);
  for (let i = 120; i < 240; i++) {
    h.view.invalidate();
    h.frame((i * 1000) / 120);
  }
  assert.equal(h.counts.renders, 90);
  assert.equal(h.counts.controls, 90);
  assert.equal(JSON.parse(h.view.host.dataset.stats).frameRateLimit, 60);
  assert.equal(h.pending.size, 1, "a capped but unpainted change stays queued");
  h.frame(2000);
  assert.equal(h.pending.size, 0, "the queued change paints and then sleeps");
});

test("a requested heading eases to the bearing and then lets the scene sleep", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  h.view.mode = "floor";
  h.view.camera.position.set(0, 5, 10);
  h.view.headingFollowEnabled = true;
  h.view.navigationBearing = Math.PI / 2;
  h.view.userHeading = { timestamp: Date.now() };
  h.view.callbacks.shouldFollowHeading = () => true;
  for (let frame = 0; frame < 120 && h.pending.size; frame++)
    h.frame((frame * 1000) / 60);

  assert.ok(h.counts.renders > 10, "the turn eases over multiple frames");
  assert.ok(
    Math.abs(
      Math.PI / 2 -
        Math.atan2(h.view.camera.position.x, h.view.camera.position.z),
    ) <
      Math.PI / 90,
  );
  assert.equal(h.pending.size, 0);
});

for (const [limit, refresh] of [
  [120, 60],
  [120, 120],
  [120, 240],
  [144, 240],
]) {
  test(`a ${limit} fps cap follows a ${refresh} Hz display and sleeps when idle`, (t) => {
    const h = sceneHarness();
    t.after(h.dispose);
    h.view.setFrameRate(limit);
    for (let frame = 0; frame < refresh; frame++) {
      h.view.invalidate();
      h.frame((frame * 1000) / refresh);
    }
    assert.equal(h.counts.renders, Math.min(limit, refresh));
    assert.equal(JSON.parse(h.view.host.dataset.stats).frameRateLimit, limit);
    // The final input can fall between two permitted draw times.
    if (h.pending.size) h.frame(1000);
    assert.equal(h.pending.size, 0);
  });
}

test("smoke stays continuous when zoom and rotation move the winter crew offscreen", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  const view = h.view;
  const smoke = (view.gateSmoke = createStudents({ add() {} }).getObjectByName(
    "Дым у проходной",
  ));
  view.camera.position.set(55, 4, 118);
  view.camera.lookAt(55, 1.55, 109);
  view.camera.updateMatrixWorld();
  view.winterPausedMs = 2000;
  const time = () => smoke.material.uniforms.seconds.value;
  view.winterExterior = { lastActiveAt: 8200 };
  view.winterPlayhead = 175;
  assert.ok(view.updateGateSmoke(10200));
  const first = time();
  view.winterExterior.lastActiveAt = null;
  assert.ok(view.updateGateSmoke(10250));
  const second = time();
  view.winterExterior.lastActiveAt = 8300;
  assert.ok(view.updateGateSmoke(10300));
  for (const delta of [second - first, time() - second])
    assert.ok(delta > 0 && delta < 0.06, String(delta));
});

test("smoke shares the map scheduler, leaves labels asleep and stops off screen, in a dialog or with reduced motion", (t) => {
  const h = sceneHarness();
  t.after(h.dispose);
  const view = h.view;
  const smoke = (view.gateSmoke = createStudents({ add() {} }).getObjectByName(
    "Дым у проходной",
  ));
  const camera = view.camera;
  camera.position.set(55, 4, 118);
  camera.lookAt(55, 1.55, 109);
  h.frame(100);
  assert.equal(h.pending.size, 1);
  const start = smoke.material.uniforms.seconds.value;
  h.frame(106);
  assert.equal(h.counts.renders, 1);
  h.frame(167);
  assert.ok(smoke.material.uniforms.seconds.value > start);
  assert.equal(h.counts.labels, 1);
  assert.equal(h.counts.routes, 1);
  view.setWinterCovered(true);
  h.frame(191);
  assert.equal(h.pending.size, 0);
  view.setWinterCovered(false);
  h.frame(210);
  assert.equal(h.pending.size, 1);
  camera.lookAt(55, 2, 160);
  view.invalidate();
  h.frame(260);
  assert.equal(h.pending.size, 0);
  camera.position.set(55, 3, 200);
  camera.lookAt(55, 2, 109);
  view.invalidate();
  h.frame(350);
  assert.equal(h.pending.size, 0);
  assert.equal(smoke.visible, false);
  camera.position.z = 118;
  camera.lookAt(55, 2, 109);
  view.reducedMotion = true;
  view.invalidate();
  h.frame(460);
  assert.equal(smoke.visible, true);
  assert.equal(h.pending.size, 0);
});
