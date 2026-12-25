import test, { afterEach, beforeEach, mock } from "node:test";

beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
afterEach(() => mock.timers.reset());
import assert from "node:assert/strict";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { AtlasScene } from "../src/map/scene.js";
import {
  configureMapTouchControls,
  bindMapTouchRotation,
} from "../src/map/gestures.js";
import { bindMapTapActions } from "../src/map/pointer-actions.js";

// Match the browser's capture-before-target order. stopPropagation at the map
// leaves other capture listeners (tap protection) active, but excludes the
// stock OrbitControls target listener from the custom touch stream.
function pointerElement() {
  const listeners = new Map();
  const captureOf = (options) =>
    typeof options === "boolean" ? options : Boolean(options?.capture);
  return {
    addEventListener(type, callback, options) {
      const entries = listeners.get(type) || [];
      const capture = captureOf(options);
      if (
        !entries.some(
          (entry) => entry.callback === callback && entry.capture === capture,
        )
      )
        entries.push({ callback, capture });
      listeners.set(type, entries);
    },
    removeEventListener(type, callback, options) {
      const capture = captureOf(options);
      listeners.set(
        type,
        (listeners.get(type) || []).filter(
          (entry) => entry.callback !== callback || entry.capture !== capture,
        ),
      );
    },
    dispatchEvent(event) {
      let stopped = false,
        immediate = false;
      const stop = event.stopPropagation.bind(event);
      const stopImmediate = event.stopImmediatePropagation.bind(event);
      event.stopPropagation = () => {
        stopped = true;
        stop();
      };
      event.stopImmediatePropagation = () => {
        immediate = stopped = true;
        stopImmediate();
      };
      const entries = [...(listeners.get(event.type) || [])];
      for (const capture of [true, false]) {
        for (const entry of entries) {
          if (immediate) break;
          if (
            entry.capture === capture &&
            listeners.get(event.type)?.includes(entry)
          )
            entry.callback.call(this, event);
        }
        if (stopped) break;
      }
      return !event.defaultPrevented;
    },
  };
}

function harness(
  plan = false,
  {
    binding = true,
    damping = false,
    quickZoom = false,
    width = 390,
    height = 844,
    left = 15,
    top = 42,
  } = {},
) {
  const frames = new Map(),
    captures = new Set();
  let nextFrame = 0,
    timestamp = 0,
    picks = 0;
  const document = Object.assign(new EventTarget(), {
    defaultView: new EventTarget(),
  });
  const element = Object.assign(pointerElement(), {
    style: {},
    clientWidth: width,
    clientHeight: height,
    ownerDocument: document,
    setPointerCapture: (id) => captures.add(id),
    releasePointerCapture: (id) => captures.delete(id),
    hasPointerCapture: (id) => captures.has(id),
    getRootNode: () => document,
    getBoundingClientRect: () => ({ left, top, width, height }),
    contains: (target) => target === label || target === element,
  });
  const label = {
    closest: () => label,
    isConnected: true,
    click: () => picks++,
  };
  const perspectiveCamera = new THREE.PerspectiveCamera(
    38,
    width / height,
    0.5,
    5000,
  );
  perspectiveCamera.position.set(110, 90, 130);
  const planCamera = new THREE.OrthographicCamera(
    -100,
    100,
    100,
    -100,
    0.5,
    5000,
  );
  planCamera.up.set(0, 0, -1);
  const controls = new OrbitControls(perspectiveCamera, element);
  controls.target.set(12, 7, -4);
  controls.screenSpacePanning = true;
  controls.enableDamping = damping;
  controls.enableTouchRotate = true;
  configureMapTouchControls(controls, false);
  const touch = binding
    ? bindMapTouchRotation(controls, {
        requestFrame(callback) {
          const id = ++nextFrame;
          frames.set(id, callback);
          return id;
        },
        cancelFrame(id) {
          frames.delete(id);
        },
      })
    : null;
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    perspectiveCamera,
    planCamera,
    camera: perspectiveCamera,
    controls,
    plan: false,
    invalidate() {},
    applyProjectionStyle() {},
  });
  if (plan) view.setProjection(true);
  controls.update();
  const taps = bindMapTapActions(
    element,
    (_event, target) => (target ? target.click() : picks++),
    {
      dragZoomEnabled: () => quickZoom,
      canZoomAt: (e) => e.clientX < 270,
      startQuickZoom: (e, drag) => touch.startQuickZoom(e, drag),
      zoomTap: (e) => touch.zoomTap(e),
    },
  );
  element.addEventListener("click", (event) => {
    if (event.target === label) label.click();
  });
  function pointer(type, id, x, y, extra = {}) {
    const { target = element, ...properties } = extra;
    const event = Object.assign(new Event(type, { cancelable: true }), {
      pointerId: id,
      pointerType: "touch",
      clientX: x,
      clientY: y,
      pageX: x,
      pageY: y,
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
      ...properties,
    });
    Object.defineProperty(event, "target", { value: target });
    element.dispatchEvent(event);
    return event;
  }
  return {
    controls,
    element,
    label,
    pointer,
    touch,
    view,
    captures,
    window: document.defaultView,
    get camera() {
      return controls.object;
    },
    get picks() {
      return picks;
    },
    get pendingFrames() {
      return frames.size;
    },
    frame() {
      const pending = [...frames.values()];
      frames.clear();
      timestamp += 16;
      for (const callback of pending) callback(timestamp);
      controls.update();
    },
    dispose() {
      taps.dispose();
      touch?.dispose();
      controls.dispose();
    },
  };
}

const close = (a, b, message, epsilon = 1e-6) =>
  assert.ok(Math.abs(a - b) < epsilon, `${message}: ${a} vs ${b}`);

test("mouse pan and rotation retain their roles after switching 2D and 3D", () => {
  const h = harness();
  try {
    h.view.setProjection(true);
    h.view.setProjection(false);
    const target = h.controls.target.clone();
    const offset = h.camera.position.clone().sub(target);
    const mouse = { pointerType: "mouse" };
    h.pointer("pointerdown", 1, 120, 400, mouse);
    h.pointer("pointermove", 1, 170, 420, mouse);
    h.pointer("pointerup", 1, 170, 420, mouse);
    assert.ok(h.controls.target.distanceTo(target) > 1);
    close(h.controls.target.y, target.y, "drag keeps zoom on the floor");
    assert.ok(
      h.camera.position.clone().sub(h.controls.target).distanceTo(offset) <
        1e-6,
    );
    const panned = h.controls.target.clone();
    const right = { pointerType: "mouse", button: 2, buttons: 2 };
    h.pointer("pointerdown", 2, 120, 400, right);
    h.pointer("pointermove", 2, 170, 420, right);
    h.pointer("pointerup", 2, 170, 420, { ...right, buttons: 0 });
    assert.ok(h.controls.target.distanceTo(panned) < 1e-6);
    assert.ok(h.camera.position.clone().sub(panned).distanceTo(offset) > 1);
    assert.equal(h.picks, 0);
  } finally {
    h.dispose();
  }
});
test("repeated desktop drags and zooms cannot move the eye below the map", () => {
  const h = harness();
  try {
    h.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    h.controls.minDistance = 3;
    h.view.reducedMotion = true;
    const height = h.controls.target.y;
    const mouse = { pointerType: "mouse" };
    for (let i = 0; i < 6; i++) {
      h.pointer("pointerdown", 1, 213, 660, mouse);
      h.pointer("pointermove", 1, 213, 170, mouse);
      h.pointer("pointerup", 1, 213, 170, mouse);
      h.view.zoom(0.42);
      h.frame();
      close(h.controls.target.y, height, "drag height");
      assert.ok(h.camera.position.y > height);
    }
    close(h.view.cameraViewDistance(), 3, "reached closest scale");
  } finally {
    h.dispose();
  }
});
const offset = (h) => h.camera.position.clone().sub(h.controls.target);
const pair = (x, y, radius = 50, angle = 0) => {
  const a = (angle * Math.PI) / 180;
  return [
    [x - radius * Math.cos(a), y - radius * Math.sin(a)],
    [x + radius * Math.cos(a), y + radius * Math.sin(a)],
  ];
};
function startPair(h, points, target) {
  h.pointer("pointerdown", 1, ...points[0], target ? { target } : {});
  h.pointer("pointerdown", 2, ...points[1]);
}
function movePair(h, points, { frame = true, order = [1, 2] } = {}) {
  for (const id of order) h.pointer("pointermove", id, ...points[id - 1]);
  if (frame) h.frame();
}
function endPair(h, points, order = [2, 1]) {
  for (const id of order) h.pointer("pointerup", id, ...points[id - 1]);
}
function observeInteraction(h) {
  const events = [];
  h.controls.addEventListener("start", () => events.push("start"));
  h.controls.addEventListener("end", () => events.push("end"));
  return events;
}

test("a map tap reveals controls without interrupting following or a recenter animation", () => {
  for (const plan of [false, true]) {
    const h = harness(plan);
    try {
      let following = true;
      const transition = { recenter: true };
      h.view.transition = transition;
      h.view.userLocationFollowPath = true;
      h.view.callbacks = {
        onMapInteraction: () => (following = false),
      };
      h.controls.addEventListener("start", () => h.view.beginMapInteraction());
      const events = observeInteraction(h);
      const before = snapshot(h);
      h.pointer("pointerdown", 1, 170, 450);
      h.pointer("pointermove", 1, 172, 451);
      h.frame();
      h.pointer("pointerup", 1, 172, 451);
      mock.timers.tick(350);
      assert.equal(h.picks, 1, "ordinary map tap still reaches the UI");
      assert.equal(following, true);
      assert.equal(h.view.transition, transition);
      assert.equal(h.view.userLocationFollowPath, true);
      assert.deepEqual(events, []);
      assertStill(h, before);

      h.pointer("pointerdown", 2, 170, 450);
      h.pointer("pointermove", 2, 195, 460);
      h.frame();
      assert.equal(following, false, "a real drag pauses camera following");
      assert.equal(h.view.transition, null);
      assert.equal(h.view.userLocationFollowPath, false);
      assert.deepEqual(events, ["start"]);
      h.pointer("pointerup", 2, 195, 460);
      assert.deepEqual(events, ["start", "end"]);
    } finally {
      h.dispose();
    }
  }
});

test("stationary and undecided two-finger gestures never pause navigation", () => {
  for (const order of [
    [1, 2],
    [2, 1],
  ]) {
    const h = harness();
    try {
      const events = observeInteraction(h);
      const before = snapshot(h);
      startPair(h, pair(170, 450, 65));
      movePair(h, pair(172, 453, 66, 1));
      endPair(h, pair(172, 453, 66, 1), order);
      assert.deepEqual(events, []);
      assertStill(h, before);
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  }
});

test("recognized pan, pinch, rotation and tilt each start once before changing the camera", () => {
  for (const [name, plan, moved] of [
    ["3D pair pan", false, pair(195, 450, 65)],
    ["2D pair pan", true, pair(170, 480, 65)],
    ["3D pinch", false, pair(170, 450, 90)],
    ["2D pinch", true, pair(170, 450, 90)],
    ["3D rotation", false, pair(170, 450, 65, 20)],
    ["2D rotation", true, pair(170, 450, 65, 20)],
    ["3D tilt", false, pair(170, 500, 65)],
  ]) {
    const h = harness(plan);
    try {
      const before = snapshot(h);
      const events = observeInteraction(h);
      h.controls.addEventListener("start", () => assertStill(h, before));
      startPair(h, pair(170, 450, 65));
      assert.deepEqual(events, [], `${name}: touch-down is not an action`);
      movePair(h, moved);
      assert.deepEqual(events, ["start"], name);
      movePair(h, moved);
      endPair(h, moved);
      assert.deepEqual(events, ["start", "end"], name);
    } finally {
      h.dispose();
    }
  }
});

test("disabled movements leave navigation running and do not emit unmatched end events", () => {
  const h = harness();
  try {
    const events = observeInteraction(h);
    const before = snapshot(h);
    h.controls.enablePan = false;
    h.controls.enableZoom = false;
    h.controls.enableTouchRotate = false;
    h.pointer("pointerdown", 1, 170, 450);
    h.pointer("pointermove", 1, 200, 475);
    h.frame();
    h.pointer("pointerup", 1, 200, 475);
    startPair(h, pair(170, 450));
    movePair(h, pair(195, 480, 90, 30));
    endPair(h, pair(195, 480, 90, 30));
    assert.deepEqual(events, []);
    assertStill(h, before);
  } finally {
    h.dispose();
  }
});

test("one interaction spans 1→2→1 contacts and ends only when the last finger is released", () => {
  const h = harness();
  try {
    const events = observeInteraction(h);
    h.pointer("pointerdown", 1, 120, 450);
    h.pointer("pointermove", 1, 140, 450);
    h.frame();
    h.pointer("pointerdown", 2, 240, 450);
    movePair(h, [
      [130, 450],
      [270, 450],
    ]);
    h.pointer("pointerup", 2, 270, 450);
    h.pointer("pointermove", 1, 150, 470);
    h.frame();
    assert.deepEqual(events, ["start"]);
    h.pointer("pointerup", 1, 150, 470);
    assert.deepEqual(events, ["start", "end"]);
    assert.equal(h.picks, 0);
    h.pointer("pointerdown", 3, 150, 470);
    h.pointer("pointerup", 3, 150, 470);
    assert.deepEqual(events, ["start", "end"]);
    mock.timers.tick(350);
    assert.equal(h.picks, 1);
  } finally {
    h.dispose();
  }
});

test("final pointerup movement starts and ends the interaction even before a queued frame", () => {
  const h = harness();
  try {
    const events = observeInteraction(h);
    startPair(h, pair(170, 450));
    movePair(h, pair(170, 450, 90), { frame: false });
    assert.deepEqual(events, []);
    endPair(h, pair(170, 450, 90));
    assert.deepEqual(events, ["start", "end"]);
    assert.equal(h.pendingFrames, 0);
  } finally {
    h.dispose();
  }
});

test("cancel, lost capture, blur and disposal balance only interactions that actually started", () => {
  for (const begun of [false, true]) {
    for (const ending of [
      "pointercancel",
      "lostpointercapture",
      "blur",
      "dispose",
    ]) {
      const h = harness();
      try {
        const events = observeInteraction(h);
        startPair(h, pair(170, 450));
        movePair(h, pair(195, 470, 90, 20), { frame: begun });
        if (ending === "blur") h.window.dispatchEvent(new Event("blur"));
        else if (ending === "dispose") h.touch.dispose();
        else {
          h.pointer(ending, 2, 270, 470);
          h.pointer(ending, 1, 120, 450);
        }
        h.frame();
        assert.deepEqual(events, begun ? ["start", "end"] : [], ending);
        assert.equal(h.pendingFrames, 0);
      } finally {
        h.dispose();
      }
    }
  }
});
function worldAt(h, x, y) {
  const rect = h.element.getBoundingClientRect();
  h.camera.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  ray.setFromCamera(
    new THREE.Vector2(
      ((x - rect.left) / rect.width) * 2 - 1,
      1 - ((y - rect.top) / rect.height) * 2,
    ),
    h.camera,
  );
  const point = ray.ray.intersectPlane(
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -h.controls.target.y),
    new THREE.Vector3(),
  );
  assert.ok(point, "test point must intersect the gesture plane");
  return point;
}
function assertAnchor(h, world, x, y) {
  h.camera.updateMatrixWorld();
  const rect = h.element.getBoundingClientRect(),
    p = world.clone().project(h.camera);
  close(rect.left + ((p.x + 1) * rect.width) / 2, x, "anchor screen x", 1e-4);
  close(rect.top + ((1 - p.y) * rect.height) / 2, y, "anchor screen y", 1e-4);
}
function snapshot(h) {
  return {
    position: h.camera.position.toArray(),
    target: h.controls.target.toArray(),
    up: h.camera.up.toArray(),
    zoom: h.camera.zoom,
  };
}
function assertStill(h, before) {
  const after = snapshot(h);
  for (const key of ["position", "target", "up"])
    after[key].forEach((value, i) => close(value, before[key][i], key));
  close(after.zoom, before.zoom, "zoom");
}

for (const plan of [false, true]) {
  const projection = plan ? "2D" : "3D";
  const span = (h) =>
    plan ? 1 / h.camera.zoom : h.camera.position.distanceTo(h.controls.target);
  const touch = (h, id, x = 130, y = 420, options = {}) => {
    h.pointer("pointerdown", id, x, y, options);
    h.pointer("pointerup", id, x, y);
  };
  test(
    projection +
      ": double tap and optional vertical drag keep the initial point under the finger",
    () => {
      const h = harness(plan, { quickZoom: true, damping: true });
      try {
        const start = span(h),
          anchor = worldAt(h, 130, 420);
        touch(h, 1);
        touch(h, 2);
        h.frame();
        close(span(h), 0.75 * start, "one step");
        assertAnchor(h, anchor, 130, 420);
        touch(h, 3);
        h.pointer("click", 3, 130, 420, { detail: 3 });
        h.pointer("pointerdown", 4, 130, 420);
        h.pointer("pointermove", 4, 134, 510);
        h.frame();
        assert.ok(span(h) < 0.65 * start);
        assertAnchor(h, anchor, 130, 420);
        h.pointer("pointermove", 4, 131, 375);
        h.frame();
        assert.ok(span(h) > start);
        assertAnchor(h, anchor, 130, 420);
        const last = snapshot(h);
        h.pointer("pointerup", 4, 131, 375);
        h.frame();
        mock.timers.tick(450);
        assertStill(h, last);
        assert.equal(h.picks, 0);
      } finally {
        h.dispose();
      }
    },
  );
  test(
    projection +
      ": Safari click pair and a full double tap each zoom only once",
    () => {
      const h = harness(plan);
      try {
        const start = span(h),
          anchor = worldAt(h, 130, 420);
        touch(h, 1);
        h.pointer("dblclick", 1, 130, 420, { detail: 2 });
        h.frame();
        close(span(h), 0.75 * start, "missing second pointer");
        assertAnchor(h, anchor, 130, 420);
        touch(h, 2);
        touch(h, 3);
        h.pointer("dblclick", 3, 130, 420, { detail: 2 });
        h.frame();
        close(span(h), 0.75 * 0.75 * start, "no extra step");
        assertAnchor(h, anchor, 130, 420);
        mock.timers.tick(400);
        assert.equal(h.picks, 0);
      } finally {
        h.dispose();
      }
    },
  );
  for (const quickZoom of [false, true]) {
    test(
      projection +
        ": double tap works across labels with drag zoom " +
        quickZoom,
      () => {
        const h = harness(plan, { quickZoom });
        try {
          for (const [first, second] of [
            [true, true],
            [true, false],
            [false, true],
            [false, false],
          ]) {
            const before = span(h);
            touch(h, 1, 130, 420, first ? { target: h.label } : {});
            h.pointer("lostpointercapture", 1, 130, 420);
            mock.timers.tick(165);
            h.pointer(
              "pointerdown",
              2,
              136,
              418,
              second ? { target: h.label } : {},
            );
            h.pointer("pointerup", 2, 138, 424);
            h.frame();
            mock.timers.tick(400);
            close(span(h), before * 0.75, "step");
            assert.equal(h.picks, 0);
          }
        } finally {
          h.dispose();
        }
      },
    );
    test(
      projection +
        ": long press then drag pans even on a room, drag zoom " +
        quickZoom,
      () => {
        const h = harness(plan, { quickZoom });
        try {
          const start = span(h);
          for (const followTap of [false, true]) {
            const before = h.controls.target.toArray();
            if (followTap) {
              touch(h, 1);
              if (quickZoom) mock.timers.tick(400);
            }
            h.pointer("pointerdown", 2, 130, 420, { target: h.label });
            mock.timers.tick(700);
            h.pointer("pointermove", 2, 126, 495);
            h.frame();
            h.pointer("pointerup", 2, 126, 495);
            mock.timers.tick(400);
            close(span(h), start, "no zoom");
            assert.notDeepEqual(h.controls.target.toArray(), before);
            assert.equal(h.picks, followTap && quickZoom ? 1 : 0);
          }
        } finally {
          h.dispose();
        }
      },
    );
  }
  test(
    projection +
      ": touch zoom respects explicit actions, horizontal panning, cancellation and a second finger",
    () => {
      const h = harness(plan, { quickZoom: true });
      try {
        const start = span(h),
          before = snapshot(h);
        touch(h, 1, 130, 420, { target: h.label });
        assert.equal(h.picks, 0);
        mock.timers.tick(350);
        assert.equal(h.picks, 1);
        touch(h, 2, 275);
        assert.equal(h.picks, 2);
        touch(h, 3);
        touch(h, 4, 275, 420, { target: h.label });
        assert.equal(h.picks, 3);
        touch(h, 5);
        h.pointer("pointerdown", 6, 130, 420);
        h.pointer("pointercancel", 6, 130, 420);
        assertStill(h, before);
        touch(h, 7);
        h.pointer("pointerdown", 8, 130, 420);
        h.pointer("pointerdown", 9, 230, 420);
        h.pointer("pointerup", 9, 230, 420);
        h.pointer("pointerup", 8, 130, 420);
        h.frame();
        assertStill(h, before);
        touch(h, 10);
        h.pointer("pointerdown", 11, 130, 420);
        h.pointer("pointermove", 11, 190, 424);
        h.frame();
        h.pointer("pointerup", 11, 190, 424);
        close(span(h), start, "pan on the second contact");
        assert.notDeepEqual(h.controls.target.toArray(), before.target);
        mock.timers.tick(450);
        assert.equal(h.picks, 3);
      } finally {
        h.dispose();
      }
    },
  );
}

test("two fingers tilt 3D around a fixed map pivot without changing bearing or distance", () => {
  const h = harness(false, { damping: true });
  try {
    const start = pair(180, 440, 65);
    const anchor = worldAt(h, 180, 440);
    const initialPolar = h.controls.getPolarAngle();
    const bearing = h.controls.getAzimuthalAngle();
    const distance = offset(h).length();
    startPair(h, start);
    movePair(h, pair(180, 390, 65));
    assert.ok(h.controls.getPolarAngle() < initialPolar - 0.15);
    close(h.controls.getAzimuthalAngle(), bearing, "tilt preserves bearing");
    close(offset(h).length(), distance, "tilt preserves distance");
    assertAnchor(h, anchor, 180, 440);
    movePair(h, pair(180, 490, 65));
    assert.ok(h.controls.getPolarAngle() > initialPolar);
    assertAnchor(h, anchor, 180, 440);
    endPair(h, pair(180, 490, 65));
    const final = snapshot(h);
    for (let i = 0; i < 30; i++) h.controls.update();
    assertStill(h, final);
    assert.equal(h.picks, 0);
  } finally {
    h.dispose();
  }
});

test("tilt stays bounded and locked until a fresh contact pair starts pinch and rotation", () => {
  const h = harness();
  try {
    startPair(h, pair(180, 440, 65));
    movePair(h, pair(180, 1240, 65));
    close(h.controls.getPolarAngle(), (70 * Math.PI) / 180, "side tilt limit");
    movePair(h, pair(180, -360, 65));
    close(h.controls.getPolarAngle(), (5 * Math.PI) / 180, "top tilt limit");
    const distance = offset(h).length();
    const polar = h.controls.getPolarAngle();
    const bearing = h.controls.getAzimuthalAngle();
    movePair(h, pair(180, -360, 100, 35));
    close(offset(h).length(), distance, "locked tilt ignores span drift");
    close(h.controls.getAzimuthalAngle(), bearing, "locked tilt ignores twist");
    close(h.controls.getPolarAngle(), polar, "stationary centroid keeps tilt");
    endPair(h, pair(180, -360, 100, 35));
    startPair(h, pair(180, 440, 65));
    movePair(h, pair(180, 440, 100, 35));
    close(offset(h).length(), (distance * 65) / 100, "fresh gesture pinches");
    assert.ok(Math.abs(h.controls.getAzimuthalAngle() - bearing) > 0.4);
    close(h.controls.getPolarAngle(), polar, "new pinch preserves tilt");
    endPair(h, pair(180, 440, 100, 35));
  } finally {
    h.dispose();
  }
});

test("the same parallel vertical gesture pans 2D and keeps the plan flat", () => {
  const h = harness(true);
  try {
    const anchor = worldAt(h, 180, 440);
    const bearing = h.camera.up.clone();
    const distance = offset(h).length();
    startPair(h, pair(180, 440, 65));
    movePair(h, pair(180, 500, 65));
    assertAnchor(h, anchor, 180, 500);
    assert.ok(h.camera.up.distanceTo(bearing) < 1e-6);
    close(offset(h).length(), distance, "2D distance");
    close(h.camera.zoom, 1, "2D scale");
    endPair(h, pair(180, 500, 65));
  } finally {
    h.dispose();
  }
});

test("two-finger microjitter does not move the map or choose a gesture", () => {
  for (const plan of [false, true]) {
    const h = harness(plan);
    try {
      const before = snapshot(h);
      startPair(h, pair(180, 440, 65));
      for (const points of [
        [
          [116, 441],
          [244, 439],
        ],
        [
          [114, 439],
          [247, 442],
        ],
        [
          [116, 442],
          [246, 441],
        ],
      ]) {
        movePair(h, points);
        assertStill(h, before);
      }
      endPair(h, pair(180, 440, 65));
      assertStill(h, before);
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  }
});

test("uneven parallel swipes and finger drift keep only tilt around the original pivot", () => {
  const h = harness();
  try {
    const anchor = worldAt(h, 180, 440);
    const bearing = h.controls.getAzimuthalAngle();
    const distance = offset(h).length();
    const polar = h.controls.getPolarAngle();
    startPair(h, pair(180, 440, 65));
    movePair(h, [
      [116, 400],
      [243, 404],
    ]);
    assert.ok(h.controls.getPolarAngle() < polar - 0.1);
    close(h.controls.getAzimuthalAngle(), bearing, "uneven swipe bearing");
    close(offset(h).length(), distance, "uneven swipe scale");
    assertAnchor(h, anchor, 180, 440);
    // Drift large enough to trigger the previous tilt-to-transform switch.
    movePair(h, pair(186, 370, 82, 15));
    close(h.controls.getAzimuthalAngle(), bearing, "long swipe bearing");
    close(offset(h).length(), distance, "long swipe scale");
    assertAnchor(h, anchor, 180, 440);
    endPair(h, pair(186, 370, 82, 15));
    assert.equal(h.picks, 0);
  } finally {
    h.dispose();
  }
});

test("close or slanted fingers: 7–8px vertical lag and minor spread do not hijack a tilt", () => {
  for (const [span, degrees, steps, sign, lag, spread] of [
    [72, 5, 5, 1, 7, 3],
    [82, 0, 5, 1, 0, 3],
    [76, 15, 4, 1, 8, 0],
    [77, 26, 6, -1, 7, -3],
  ]) {
    const h = harness();
    try {
      const { controls } = h;
      h.camera.position
        .copy(controls.target)
        .add(new THREE.Vector3(35, 90, 48));
      controls.update();
      const pivot = worldAt(h, 180, 440);
      const distance = offset(h).length();
      const pitch = controls.getPolarAngle();
      const bearing = controls.getAzimuthalAngle();
      const origin = pair(180, 440, span / 2, degrees);
      startPair(h, origin);
      let end;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        end = origin.map(([x, y], j) => [
          x + (j ? 1 : -1) * spread * Math.min(1, t * 3),
          y + sign * Math.max(0, t * 65 - (j === (sign > 0 ? 1 : 0) ? lag : 0)),
        ]);
        movePair(h, end, { order: i % 2 ? [1, 2] : [2, 1] });
        close(controls.getAzimuthalAngle(), bearing, "no accidental twist");
        close(offset(h).length(), distance, "no accidental zoom");
      }
      endPair(h, end);
      assert.ok(
        (controls.getPolarAngle() - pitch) * sign > 0.16,
        "tilt was lost",
      );
      assertAnchor(h, pivot, 180, 440);
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  }
});

test("a deliberate spread with two downward-moving fingers still zooms", () => {
  const h = harness();
  try {
    const pitch = h.controls.getPolarAngle();
    const distance = offset(h).length();
    startPair(h, pair(180, 440, 40));
    const end = pair(180, 480, 56);
    movePair(h, end);
    endPair(h, end);
    close(h.controls.getPolarAngle(), pitch, "scale keeps tilt");
    close(offset(h).length(), (distance * 40) / 56, "deliberate spread");
  } finally {
    h.dispose();
  }
});

test("one-frame-separated finger updates become a tilt without an initial rotation or zoom", () => {
  const h = harness();
  try {
    const before = snapshot(h);
    const polar = h.controls.getPolarAngle();
    const bearing = h.controls.getAzimuthalAngle();
    const distance = offset(h).length();
    startPair(h, pair(180, 440, 65));
    h.pointer("pointermove", 1, 115, 460);
    h.frame();
    assertStill(h, before);
    h.pointer("pointermove", 2, 245, 460);
    h.frame();
    assert.ok(h.controls.getPolarAngle() > polar + 0.04);
    close(h.controls.getAzimuthalAngle(), bearing, "asynchronous tilt bearing");
    close(offset(h).length(), distance, "asynchronous tilt scale");
    endPair(h, pair(180, 460, 65));
  } finally {
    h.dispose();
  }
});

test("a stationary finger and a vertically moving finger rotate without being mistaken for tilt", () => {
  const h = harness();
  try {
    const polar = h.controls.getPolarAngle();
    const bearing = h.controls.getAzimuthalAngle();
    startPair(h, pair(180, 440, 65));
    h.pointer("pointermove", 2, 245, 480);
    h.frame();
    h.frame(); // The stationary finger cannot provide a second move event.
    close(h.controls.getPolarAngle(), polar, "one moving finger never tilts");
    assert.ok(Math.abs(h.controls.getAzimuthalAngle() - bearing) > 0.15);
    h.pointer("pointermove", 2, 245, 520);
    h.frame();
    close(h.controls.getPolarAngle(), polar, "continued twist keeps pitch");
    endPair(h, [
      [115, 440],
      [245, 520],
    ]);
  } finally {
    h.dispose();
  }
});

test("tilt sensitivity is consistent in portrait and landscape with a slanted finger pair", () => {
  const changes = [];
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    const h = harness(false, viewport);
    try {
      const distance = offset(h).length();
      h.camera.position
        .copy(h.controls.target)
        .add(
          new THREE.Vector3().setFromSphericalCoords(
            distance,
            Math.PI / 4,
            0.5,
          ),
        );
      h.controls.update();
      const polar = h.controls.getPolarAngle();
      const x = viewport.width / 2,
        y = viewport.height / 2;
      startPair(h, pair(x, y, 65, 35));
      movePair(h, pair(x, y + 50, 65, 35));
      const change = h.controls.getPolarAngle() - polar;
      assert.ok(
        change > 0.1 && change < 0.22,
        "50 CSS pixels gives a moderate tilt",
      );
      changes.push(change);
      endPair(h, pair(x, y + 50, 65, 35));
    } finally {
      h.dispose();
    }
  }
  close(changes[0], changes[1], "orientation-independent tilt sensitivity");
});

test("replacing one contact releases the tilt lock without moving the camera on touch-down", () => {
  const h = harness();
  try {
    startPair(h, pair(180, 440, 65));
    movePair(h, pair(180, 400, 65));
    h.pointer("pointerup", 2, 245, 400);
    const tilted = snapshot(h);
    h.pointer("pointerdown", 3, 245, 400);
    h.frame();
    assertStill(h, tilted);
    const distance = offset(h).length();
    const polar = h.controls.getPolarAngle();
    h.pointer("pointermove", 1, 90, 400);
    h.pointer("pointermove", 3, 270, 400);
    h.frame();
    assert.ok(offset(h).length() < distance * 0.8);
    close(
      h.controls.getPolarAngle(),
      polar,
      "replacement pair pinches without pitch",
    );
    h.pointer("pointerup", 3, 270, 400);
    h.pointer("pointerup", 1, 90, 400);
    assert.equal(h.picks, 0);
  } finally {
    h.dispose();
  }
});

for (const plan of [false, true]) {
  const mode = plan ? "2D" : "3D";
  test(`${mode}: pinch ignores rotation jitter but admits a later deliberate twist without tilt`, () => {
    const h = harness(plan);
    try {
      const direction = offset(h).normalize(),
        up = h.camera.up.clone();
      const polar = h.controls.getPolarAngle();
      const distance = offset(h).length();
      startPair(h, pair(180, 440, 65));
      movePair(h, pair(180, 460, 95, 2));
      assert.ok(
        (plan ? h.camera.up : offset(h).normalize()).distanceTo(
          plan ? up : direction,
        ) < 1e-5,
      );
      if (plan) assert.ok(h.camera.zoom > 1.3);
      else assert.ok(offset(h).length() < distance * 0.8);
      movePair(h, pair(180, 490, 96, 20));
      assert.ok(
        (plan ? h.camera.up : offset(h).normalize()).distanceTo(
          plan ? up : direction,
        ) > 0.15,
      );
      close(h.controls.getPolarAngle(), polar, "pinch and twist keep pitch");
      endPair(h, pair(180, 490, 96, 20));
    } finally {
      h.dispose();
    }
  });

  test(`${mode}: twist ignores span jitter but admits a later deliberate pinch`, () => {
    const h = harness(plan);
    try {
      const distance = offset(h).length();
      const zoom = h.camera.zoom;
      const polar = h.controls.getPolarAngle();
      startPair(h, pair(180, 440, 65));
      movePair(h, pair(190, 460, 66, 20));
      close(offset(h).length(), distance, "rotation span jitter distance");
      close(h.camera.zoom, zoom, "rotation span jitter scale");
      movePair(h, pair(190, 490, 90, 35));
      if (plan) assert.ok(h.camera.zoom > zoom * 1.2);
      else assert.ok(offset(h).length() < distance * 0.8);
      close(
        h.controls.getPolarAngle(),
        polar,
        "combined transform keeps pitch",
      );
      endPair(h, pair(190, 490, 90, 35));
    } finally {
      h.dispose();
    }
  });
  test(`${mode}: one finger pans on the map plane and retains orientation and scale`, () => {
    const h = harness(plan);
    try {
      const anchor = worldAt(h, 160, 450),
        initialOffset = offset(h),
        zoom = h.camera.zoom;
      h.pointer("pointerdown", 1, 160, 450);
      h.pointer("pointermove", 1, 205, 485);
      h.frame();
      assertAnchor(h, anchor, 205, 485);
      assert.ok(offset(h).distanceTo(initialOffset) < 1e-6);
      close(h.camera.zoom, zoom, "one finger scale");
      h.pointer("pointerup", 1, 205, 485);
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  });

  test(`${mode}: sequential two-finger translation is coalesced into a pan without zoom or twist`, () => {
    const h = harness(plan);
    try {
      const initial = snapshot(h),
        anchor = worldAt(h, 170, 450),
        initialOffset = offset(h);
      startPair(h, pair(170, 450));
      h.pointer("pointermove", 1, 145, 470);
      assertStill(h, initial);
      h.pointer("pointermove", 2, 245, 470);
      assert.equal(h.pendingFrames, 1);
      h.frame();
      assertAnchor(h, anchor, 195, 470);
      assert.ok(offset(h).distanceTo(initialOffset) < 1e-6);
      close(h.camera.zoom, initial.zoom, "parallel pan scale");
      endPair(h, pair(195, 470));
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    test(`${mode} ${viewport.width}×${viewport.height}: combined pinch, twist and pan preserve the ground pivot without locking gesture intent`, () => {
      const h = harness(plan, { ...viewport, damping: true });
      try {
        const x = viewport.width * 0.48,
          y = viewport.height * 0.62;
        const anchor = worldAt(h, x, y),
          initialOffset = offset(h),
          initialUp = h.camera.up.clone();
        startPair(h, pair(x, y, 50, 10));
        let last;
        for (const [dx, dy, radius, angle] of [
          [20, 10, 70, 35],
          [-15, 5, 60, -10],
          [10, -8, 80, 20],
        ]) {
          last = pair(x + dx, y + dy, radius, angle);
          movePair(h, last, { order: angle < 0 ? [2, 1] : [1, 2] });
          assertAnchor(h, anchor, x + dx, y + dy);
          const turn = ((angle - 10) * Math.PI) / 180;
          if (plan) {
            close(h.camera.zoom, radius / 50, "combined scale");
            assert.ok(
              h.camera.up.distanceTo(
                initialUp
                  .clone()
                  .applyAxisAngle(new THREE.Vector3(0, 1, 0), turn),
              ) < 1e-5,
            );
            assert.ok(
              Math.hypot(offset(h).x, offset(h).z) / offset(h).length() < 1e-5,
              "plan remains vertical",
            );
          } else {
            close(
              offset(h).length(),
              (initialOffset.length() * 50) / radius,
              "combined perspective distance",
            );
            assert.ok(
              offset(h)
                .clone()
                .normalize()
                .distanceTo(
                  initialOffset
                    .clone()
                    .normalize()
                    .applyAxisAngle(new THREE.Vector3(0, 1, 0), turn),
                ) < 1e-5,
            );
          }
        }
        endPair(h, last);
        const final = snapshot(h);
        for (let i = 0; i < 60; i++) h.controls.update();
        assertStill(h, final);
        assert.equal(h.picks, 0);
      } finally {
        h.dispose();
      }
    });
  }

  test(`${mode}: an activated twist crosses either ±180° boundary without a full-turn jump`, () => {
    for (const [from, to] of [
      [179, 181],
      [-179, -181],
    ]) {
      const h = harness(plan);
      try {
        const anchor = worldAt(h, 180, 450),
          initialOffset = offset(h),
          up = h.camera.up.clone(),
          zoom = h.camera.zoom;
        startPair(h, pair(180, 450, 70, from));
        // Establish intentional rotation before crossing the wrap boundary.
        movePair(h, pair(180, 450, 70, from > 0 ? 169 : -169));
        movePair(h, pair(180, 450, 70, to));
        const expected = (
          plan ? up : initialOffset.clone().normalize()
        ).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          ((to - from) * Math.PI) / 180,
        );
        assert.ok(
          (plan ? h.camera.up : offset(h).normalize()).distanceTo(expected) <
            1e-5,
        );
        assertAnchor(h, anchor, 180, 450);
        close(h.camera.zoom, zoom, "twist zoom");
        close(offset(h).length(), initialOffset.length(), "twist distance");
      } finally {
        h.dispose();
      }
    }
  });

  test(`${mode}: a stationary first finger and final pointerup retain both pinch and midpoint movement`, () => {
    const h = harness(plan);
    try {
      const anchor = worldAt(h, 150, 450),
        distance = offset(h).length();
      startPair(h, [
        [100, 450],
        [200, 450],
      ]);
      h.pointer("pointermove", 2, 240, 450);
      h.pointer("pointerup", 2, 240, 450); // flush the queued final sample, without an animation frame
      assertAnchor(h, anchor, 170, 450);
      if (plan) close(h.camera.zoom, 1.4, "one fixed finger zoom");
      else
        close(offset(h).length(), distance / 1.4, "one fixed finger distance");
      h.pointer("pointerup", 1, 100, 450);
      assert.equal(h.pendingFrames, 0);
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  });

  test(`${mode}: zoom limits and disabled zoom do not disable independent translation`, () => {
    for (const enabled of [true, false]) {
      const h = harness(plan);
      try {
        const anchor = worldAt(h, 170, 450),
          distance = offset(h).length();
        h.controls.enableZoom = enabled;
        h.controls.minDistance = distance * 0.9;
        h.controls.maxZoom = 1.1;
        startPair(h, pair(170, 450));
        movePair(h, pair(195, 470, 100));
        assertAnchor(h, anchor, 195, 470);
        if (plan) close(h.camera.zoom, enabled ? 1.1 : 1, "bounded plan zoom");
        else
          close(
            offset(h).length(),
            distance * (enabled ? 0.9 : 1),
            "bounded perspective distance",
          );
      } finally {
        h.dispose();
      }
    }
  });

  test(`${mode}: disabling touch rotation preserves pinch and pan; disabling pan leaves the target fixed`, () => {
    const h = harness(plan);
    try {
      h.controls.enableTouchRotate = false;
      const direction = offset(h).normalize(),
        up = h.camera.up.clone(),
        anchor = worldAt(h, 170, 450);
      startPair(h, pair(170, 450));
      movePair(h, pair(185, 460, 70, 30));
      assertAnchor(h, anchor, 185, 460);
      assert.ok(offset(h).normalize().distanceTo(direction) < 1e-5);
      assert.ok(h.camera.up.distanceTo(up) < 1e-5);
      endPair(h, pair(185, 460, 70, 30));
      h.controls.enablePan = false;
      h.controls.enableZoom = false;
      const before = snapshot(h);
      startPair(h, pair(170, 450));
      movePair(h, pair(200, 470));
      assertStill(h, before);
    } finally {
      h.dispose();
    }
  });
}

test("1→2→1 contacts rebase continuously, and a later independent tap still selects", () => {
  const h = harness();
  try {
    h.pointer("pointerdown", 1, 100, 450);
    h.pointer("pointermove", 1, 120, 460);
    h.frame();
    const beforePair = snapshot(h);
    h.pointer("pointerdown", 2, 220, 460);
    h.frame();
    assertStill(h, beforePair);
    movePair(h, [
      [110, 450],
      [250, 470],
    ]);
    h.pointer("pointerup", 2, 250, 470);
    const beforeSingle = snapshot(h),
      anchor = worldAt(h, 110, 450);
    h.frame();
    assertStill(h, beforeSingle);
    h.pointer("pointermove", 1, 130, 465);
    h.frame();
    assertAnchor(h, anchor, 130, 465);
    h.pointer("pointerup", 1, 130, 465);
    assert.equal(h.picks, 0);
    h.pointer("pointerdown", 3, 130, 465);
    h.pointer("pointerup", 3, 130, 465);
    mock.timers.tick(350);
    assert.equal(h.picks, 1);
  } finally {
    h.dispose();
  }
});

test("a third touch interrupts transformation without allowing a room tap or stale-pair jump", () => {
  const h = harness();
  try {
    startPair(h, pair(160, 450));
    movePair(h, pair(170, 460, 65, 15));
    h.pointer("pointerdown", 3, 310, 500);
    const frozen = snapshot(h);
    movePair(h, pair(190, 480, 85, 30));
    assertStill(h, frozen);
    h.pointer("pointerup", 3, 310, 500);
    h.frame();
    assertStill(h, frozen);
    // Whatever two-contact recovery policy is selected, releasing all contacts
    // must leave a clean baseline for the next deliberate pair.
    endPair(h, pair(190, 480, 85, 30));
    const anchor = worldAt(h, 160, 450);
    startPair(h, pair(160, 450));
    movePair(h, pair(180, 460, 60, 5));
    assertAnchor(h, anchor, 180, 460);
    assert.equal(h.picks, 0);
  } finally {
    h.dispose();
  }
});

test("tiny/coincident spans never create non-finite zoom or bearing, and recover after separation", () => {
  for (const plan of [false, true]) {
    const h = harness(plan);
    try {
      startPair(h, pair(170, 450, 0));
      movePair(h, pair(180, 455, 2, 100));
      movePair(h, pair(190, 460, 30, 100));
      movePair(h, pair(195, 460, 40, 110));
      for (const value of [
        ...h.camera.position.toArray(),
        ...h.controls.target.toArray(),
        ...h.camera.up.toArray(),
        h.camera.zoom,
      ])
        assert.ok(Number.isFinite(value));
      assert.ok(h.camera.zoom > 0 && offset(h).length() > 0);
    } finally {
      h.dispose();
    }
  }
});

test("cancel, lost capture, blur and disposal discard queued motion and release custom touch state", () => {
  for (const ending of [
    "pointercancel",
    "lostpointercapture",
    "blur",
    "dispose",
  ]) {
    const h = harness(false, { damping: true });
    try {
      const initial = snapshot(h);
      startPair(h, pair(170, 450));
      movePair(h, pair(190, 460, 80, 30), { frame: false });
      assert.equal(h.pendingFrames, 1);
      if (ending === "blur") h.window.dispatchEvent(new Event("blur"));
      else if (ending === "dispose") h.touch.dispose();
      else h.pointer(ending, 2, 250, 450);
      h.frame();
      assert.equal(h.pendingFrames, 0);
      assertStill(h, initial);
      assert.equal(h.controls.enabled, true);
      assert.equal(h.controls.rotateSpeed, 1);
      assert.equal(h.controls.zoomSpeed, 1);
      assert.equal(h.controls.panSpeed, 1);
      assert.equal(h.picks, 0);
    } finally {
      h.dispose();
    }
  }
});

test("changing projection during a contact pair discards queued old-camera motion", () => {
  const h = harness();
  try {
    startPair(h, pair(170, 450));
    movePair(h, pair(200, 470, 90, 30), { frame: false });
    h.view.setProjection(true);
    const projected = snapshot(h);
    h.frame();
    assertStill(h, projected);
    endPair(h, pair(200, 470, 90, 30));
    const anchor = worldAt(h, 170, 450);
    startPair(h, pair(170, 450));
    movePair(h, pair(190, 460, 70, 20));
    assertAnchor(h, anchor, 190, 460);
    assert.ok(Math.hypot(offset(h).x, offset(h).z) / offset(h).length() < 1e-5);
  } finally {
    h.dispose();
  }
});

test("disabled controls and location-picking rotation gates cannot be bypassed by touch", () => {
  const h = harness();
  try {
    h.controls.enabled = false;
    const before = snapshot(h);
    startPair(h, pair(170, 450));
    movePair(h, pair(200, 470, 90, 45));
    endPair(h, pair(200, 470, 90, 45));
    assertStill(h, before);
    h.controls.enabled = true;
    h.controls.enableTouchRotate = false;
    const direction = offset(h).normalize();
    startPair(h, pair(170, 450));
    movePair(h, pair(170, 450, 50, 45));
    assert.ok(offset(h).normalize().distanceTo(direction) < 1e-5);
  } finally {
    h.dispose();
  }
});

test("desktop left/right drags retain stock behavior in both projections", () => {
  for (const [plan, button] of [
    [false, 0],
    [false, 2],
    [true, 0],
  ]) {
    const baseline = harness(plan, { binding: false }),
      h = harness(plan);
    try {
      for (const view of [baseline, h]) {
        const mouse = { pointerType: "mouse", button };
        view.pointer("pointerdown", 5, 120, 400, mouse);
        view.pointer("pointermove", 5, 160, 430, mouse);
        view.pointer("pointerup", 5, 160, 430, mouse);
      }
      assertStill(h, snapshot(baseline));
      assert.equal(h.picks, 0);
    } finally {
      baseline.dispose();
      h.dispose();
    }
  }
});

test("disposal is idempotent and restores ordinary OrbitControls two-touch handling", () => {
  const baseline = harness(false, { binding: false }),
    h = harness();
  try {
    h.touch.dispose();
    h.touch.dispose();
    for (const view of [baseline, h]) {
      startPair(view, pair(170, 450));
      movePair(view, pair(195, 470, 70));
      endPair(view, pair(195, 470, 70));
    }
    assertStill(h, snapshot(baseline));
  } finally {
    baseline.dispose();
    h.dispose();
  }
});

test("combined label/canvas touch stream never selects; later tap and keyboard activation each select once", () => {
  for (const release of [
    [1, 2],
    [2, 1],
  ]) {
    const h = harness();
    try {
      startPair(h, pair(170, 450), h.label);
      movePair(h, pair(195, 470, 75, 25));
      endPair(h, pair(195, 470, 75, 25), release);
      h.pointer("click", 1, 100, 400, { target: h.label, detail: 1 });
      assert.equal(h.picks, 0);
      h.pointer("pointerdown", 3, 100, 450, { target: h.label });
      h.pointer("pointerup", 3, 100, 450);
      mock.timers.tick(350);
      assert.equal(h.picks, 1);
      h.pointer("click", 3, 100, 450, { target: h.label, detail: 1 });
      mock.timers.tick(350);
      assert.equal(h.picks, 1);
      h.pointer("click", 3, 100, 450, { target: h.label, detail: 0 });
      assert.equal(h.picks, 2, "keyboard activation remains a native click");
    } finally {
      h.dispose();
    }
  }
});

test("single taps work, but a returning drag, canceled touch or secondary mouse click never selects", () => {
  const h = harness();
  try {
    h.pointer("pointerdown", 1, 170, 450);
    h.pointer("pointerup", 1, 172, 451);
    mock.timers.tick(350);
    assert.equal(h.picks, 1);
    h.pointer("pointerdown", 2, 170, 450);
    h.pointer("pointermove", 2, 210, 450);
    h.frame();
    h.pointer("pointermove", 2, 170, 450);
    h.frame();
    h.pointer("pointerup", 2, 170, 450);
    h.pointer("pointerdown", 3, 170, 450);
    h.pointer("pointercancel", 3, 170, 450);
    h.pointer("pointerup", 3, 170, 450);
    const mouse = { pointerType: "mouse", button: 2 };
    h.pointer("pointerdown", 4, 170, 450, mouse);
    h.pointer("pointerup", 4, 170, 450, mouse);
    mock.timers.tick(350);
    assert.equal(h.picks, 1);
  } finally {
    h.dispose();
  }
});

test("a stationary two-finger touch never selects in either release order", () => {
  for (const order of [
    [1, 2],
    [2, 1],
  ]) {
    const h = harness();
    try {
      const before = snapshot(h);
      startPair(h, pair(170, 450), h.label);
      endPair(h, pair(170, 450), order);
      assertStill(h, before);
      assert.equal(h.picks, 0);
      h.pointer("pointerdown", 3, 120, 450, { target: h.label });
      h.pointer("pointerup", 3, 120, 450);
      mock.timers.tick(350);
      assert.equal(h.picks, 1);
    } finally {
      h.dispose();
    }
  }
});

test("label microjitter does not move the map, but accumulated slow movement still becomes a drag", () => {
  const h = harness();
  try {
    const before = snapshot(h);
    h.pointer("pointerdown", 1, 170, 450, { target: h.label });
    h.pointer("pointermove", 1, 172, 451);
    h.frame();
    h.pointer("pointerup", 1, 172, 451);
    assertStill(h, before);
    mock.timers.tick(350);
    assert.equal(h.picks, 1);
    const anchor = worldAt(h, 170, 450);
    h.pointer("pointerdown", 2, 170, 450, { target: h.label });
    for (let dx = 1; dx <= 6; dx++) {
      h.pointer("pointermove", 2, 170 + dx, 450);
      h.frame();
    }
    assertAnchor(h, anchor, 176, 450);
    h.pointer("pointerup", 2, 176, 450);
    mock.timers.tick(350);
    assert.equal(h.picks, 1);
  } finally {
    h.dispose();
  }
});

test("touch drains old mouse damping without changing the current view or letting inertia fight the fingers", () => {
  const h = harness(false, { damping: true });
  try {
    const mouse = { pointerType: "mouse" };
    h.pointer("pointerdown", 4, 120, 400, mouse);
    h.pointer("pointermove", 4, 165, 430, mouse);
    h.pointer("pointerup", 4, 165, 430, mouse);
    const beforeTouch = snapshot(h);
    h.pointer("pointerdown", 1, 170, 450);
    assertStill(h, beforeTouch);
    for (let i = 0; i < 60; i++) h.controls.update();
    assertStill(h, beforeTouch);
    const anchor = worldAt(h, 170, 450);
    h.pointer("pointermove", 1, 195, 460);
    h.frame();
    assertAnchor(h, anchor, 195, 460);
  } finally {
    h.dispose();
  }
});

test("the first touch stream owns the gesture and later mouse input cannot alter or pollute it", () => {
  const baseline = harness(),
    h = harness();
  const mouse = { pointerType: "mouse" };
  try {
    for (const view of [baseline, h]) {
      startPair(view, pair(170, 450));
      movePair(view, pair(190, 460, 80, 25), { frame: false });
    }
    h.pointer("pointerdown", 5, 120, 400, mouse);
    h.pointer("pointermove", 5, 160, 430, mouse);
    for (const view of [baseline, h]) view.frame();
    assertStill(h, snapshot(baseline));
    for (const view of [baseline, h]) endPair(view, pair(190, 460, 80, 25));
    const afterTouch = snapshot(h);
    h.pointer("pointermove", 5, 180, 440, mouse);
    h.pointer("pointerup", 5, 180, 440, mouse);
    h.frame();
    assertStill(h, afterTouch);
    for (const view of [baseline, h]) {
      view.pointer("pointerdown", 6, 120, 400, mouse);
      view.pointer("pointermove", 6, 160, 430, mouse);
      view.pointer("pointerup", 6, 160, 430, mouse);
      view.frame();
    }
    assertStill(h, snapshot(baseline));
    assert.equal(h.pendingFrames, 0);
    assert.equal(h.picks, 0);
  } finally {
    baseline.dispose();
    h.dispose();
  }
});

test("the first mouse stream retains stock behavior while later touches remain ignored until release", () => {
  const baseline = harness(false, { binding: false }),
    h = harness();
  const mouse = { pointerType: "mouse" };
  try {
    for (const view of [baseline, h])
      view.pointer("pointerdown", 5, 120, 400, mouse);
    startPair(h, pair(170, 450));
    movePair(h, pair(190, 460, 80, 25));
    for (const view of [baseline, h]) {
      view.pointer("pointermove", 5, 160, 430, mouse);
      view.pointer("pointerup", 5, 160, 430, mouse);
      view.frame();
    }
    assertStill(h, snapshot(baseline));
    const afterMouse = snapshot(h);
    movePair(h, pair(210, 470, 90, 45));
    endPair(h, pair(210, 470, 90, 45));
    assertStill(h, afterMouse);
    assert.equal(h.picks, 0);
    const anchor = worldAt(h, 170, 450);
    h.pointer("pointerdown", 7, 170, 450);
    h.pointer("pointermove", 7, 195, 460);
    h.frame();
    assertAnchor(h, anchor, 195, 460);
  } finally {
    baseline.dispose();
    h.dispose();
  }
});

test("viewport changes invalidate an old screen-space baseline instead of jumping to stale finger coordinates", () => {
  const h = harness();
  try {
    startPair(h, pair(170, 450));
    movePair(h, pair(195, 470, 70, 25), { frame: false });
    const before = snapshot(h);
    h.element.getBoundingClientRect = () => ({
      left: 15,
      top: 42,
      width: 844,
      height: 390,
    });
    h.frame();
    assertStill(h, before);
    const anchor = worldAt(h, 195, 470);
    movePair(h, pair(205, 475, 80, 30));
    assertAnchor(h, anchor, 205, 475);
  } finally {
    h.dispose();
  }
});
