import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { AtlasScene } from "../src/map/scene.js";
import { getHallAdjacencyView } from "../src/map/hall-adjacency.js";
import { passageAreas } from "../scripts/classify-passages.mjs";
import passages from "../src/data/passage-areas.json" with { type: "json" };
import { isV78Lecture } from "../src/data/wayfinding-labels.js";
import {
  detailLabelVisibleAtScale,
  isDisplayPassage,
  serviceSign,
  serviceSignSize,
  pairToiletSigns,
  fitRoomBadge,
  roomFocusBounds,
} from "../src/map/room-labels.js";
import { createStaircase, getMapStairMarkers } from "../src/map/stairs.js";

test("a neighboring building keeps its room labels while another building is selected", () => {
  const floor = JSON.parse(
    readFileSync(
      new URL("../public/data/campuses/v-78/v-78-floor2.json", import.meta.url),
    ),
  );
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    plan: true,
    neighborsOn: true,
    floorHeight: 3.6,
    wallHeight: 2.7,
    model: new THREE.Group(),
    context: new THREE.Group(),
    selection: new THREE.Group(),
    hover: new THREE.Group(),
    labelLayer: { replaceChildren() {} },
    addLabel(text, point, height, kind, onClick, id, roomRadius) {
      this.roomLabels.push({ text, point, kind, id, roomRadius });
      return {};
    },
    invalidate() {},
  });
  try {
    view.setFloor(floor, "А", { fit: false });
    const hall = getHallAdjacencyView(floor).polygons.filter(
      (p) => p.sourcePolygonId === "v-78-floor2-area-6",
    );
    assert.ok(hall.length > 1);
    assert.equal(
      view.roomLabels.filter((p) => p.text === "Главный холл").length,
      1,
    );
    const faces = view.pickables
      .flatMap((o) => o.userData.faceRooms || [])
      .filter((p) => p.sourcePolygonId === hall[0].id);
    assert.ok(faces.length >= hall.length);
    assert.ok(faces.every((p) => p.id === hall[0].id));
    view.selectRoom(hall.at(-1), { focus: false });
    assert.equal(view.selectedId, hall[0].id);
    assert.equal(
      view.selection.children.filter((o) => o.isLine).length,
      hall.length,
    );
    for (const text of ["А-203", "Г-310"]) {
      const label = view.roomLabels.find((item) => item.text === text);
      assert.ok(label?.roomRadius, `${text} has a fitted indoor badge`);
      assert.equal(label.kind, "room");
    }
  } finally {
    view.clear();
  }
});

test("room badges keep the same size at both zooms and skip overlapping neighbors", () => {
  for (const plan of [true, false]) {
    const width = 390,
      height = 844;
    const aspect = width / height;
    const camera = plan
      ? new THREE.OrthographicCamera(
          -55 * aspect,
          55 * aspect,
          55,
          -55,
          0.1,
          1000,
        )
      : new THREE.PerspectiveCamera(38, aspect, 0.1, 1000);
    if (plan) camera.up.set(0, 0, -1);
    const labels = Array.from({ length: 32 }, (_, index) => ({
      kind: "room",
      id: `room-${index}`,
      roomRadius: 1.8,
      position: new THREE.Vector3(
        ((index % 8) - 3.5) * 3.5,
        0.13,
        (Math.floor(index / 8) - 1.5) * 5,
      ),
      el: { textContent: "А-111", style: {}, classList: { toggle() {} } },
    }));
    const view = Object.assign(Object.create(AtlasScene.prototype), {
      mode: "floor",
      plan,
      labelsOn: true,
      camera,
      host: {
        clientWidth: width,
        clientHeight: height,
        getBoundingClientRect: () => ({ x: 0, y: 0 }),
      },
      labelObstacles: [],
      roomLabels: labels,
      updateUserLocationOverlay: () => null,
    });
    camera.position.set(0, 90, plan ? 0 : 30);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    view.updateLabels();
    const visible = () =>
      labels.filter((label) => label.el.style.display === "block");
    const closerCount = visible().length;
    assert.ok(closerCount > 0);
    for (const { el } of visible())
      assert.doesNotMatch(el.style.transform, /scale/);

    if (plan) {
      camera.zoom = 0.4;
      camera.updateProjectionMatrix();
    } else {
      camera.position.multiplyScalar(3);
      camera.updateMatrixWorld();
    }
    view.updateLabels();
    assert.ok(visible().length > 0 && visible().length < closerCount);
    for (const { el } of visible())
      assert.doesNotMatch(el.style.transform, /scale/);

    if (plan) {
      camera.zoom = 0.1;
      camera.updateProjectionMatrix();
    } else {
      camera.position.multiplyScalar(4);
      camera.updateMatrixWorld();
    }
    view.updateLabels();
    assert.equal(
      visible().length,
      0,
      "very distant rooms no longer leave floating badges",
    );

    view.labelsOn = false;
    view.updateLabels();
    assert.ok(labels.every((label) => label.el.style.display === "none"));
  }
});

test("bathroom signs appear without a search, respect the map settings and shrink at medium zoom", () => {
  for (const plan of [true, false]) {
    const camera = plan
      ? new THREE.OrthographicCamera(-30, 30, 30, -30, 0.1, 1000)
      : new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
    camera.up.set(0, 0, -1);
    camera.position.set(0, 60, plan ? 0 : 8);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const labels = ["room", "toilet", "toilet"].map((category, i) => ({
      id: String(i),
      kind: "room",
      category,
      sign: category === "toilet" ? "wc" : null,
      roomRadius: 2,
      position: new THREE.Vector3((i - 1) * 12, 0.13, 0),
      el: {
        textContent: category === "toilet" ? "Туалет" : "Г-209",
        style: {},
        classList: { toggle() {} },
      },
    }));
    const view = Object.assign(Object.create(AtlasScene.prototype), {
      mode: "floor",
      plan,
      camera,
      labelsOn: true,
      roomLabels: labels,
      host: {
        clientWidth: 480,
        clientHeight: 480,
        getBoundingClientRect: () => ({ x: 0, y: 0 }),
      },
      labelObstacles: [],
      updateUserLocationOverlay: () => null,
      invalidate() {},
    });
    const visible = () => {
      view.updateLabels();
      return labels
        .filter((label) => label.el.style.display === "block")
        .map(({ id }) => id);
    };
    assert.deepEqual(visible(), ["0", "1", "2"]);
    assert.equal(labels[1].signSize, plan ? "small" : "full");
    view.setPlaceLabelCategory("toilet");
    assert.deepEqual(visible(), ["0", "1", "2"]);
    view.setPlaceLabelCategory(null);
    view.selectedId = "1";
    assert.deepEqual(visible(), ["0", "1", "2"]);
    assert.equal(labels[1].signSize, "full");
    if (plan) camera.zoom = 0.43;
    else camera.position.set(0, 200, 25);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    assert.deepEqual(
      visible(),
      ["1"],
      "a selected WC remains visible even when the nearby labels no longer fit",
    );
    view.labelsOn = false;
    assert.deepEqual(visible(), []);
  }
});

test("amenities identify only documented types and stay stable near both zoom thresholds", () => {
  for (const [name, caption] of [
    ["Ж", " · Ж"],
    ["М", " · М"],
    ["МЖ", " · М/Ж"],
    ["", ""],
    ["инвалидный", ""],
  ]) {
    assert.deepEqual(
      serviceSign({ kind: "toilet", label: ("Туалет " + name).trim() }),
      { type: "wc", caption },
    );
  }
  assert.deepEqual(serviceSign({ kind: "cafeteria", label: "Буфет" }), {
    type: "food",
    caption: "Буфет",
  });
  assert.equal(serviceSign({ kind: "vending", label: "Кофе" }), null);
  assert.equal(serviceSignSize(null, 0.08), "full");
  assert.equal(serviceSignSize("full", 0.096), "full");
  assert.equal(serviceSignSize("small", 0.096), "small");
  assert.equal(serviceSignSize("small", 0.22), "small");
  assert.equal(serviceSignSize("hidden", 0.22), "hidden");
  assert.equal(serviceSignSize("full", 0.55), "hidden");
});

test("only known lecture rooms and supported public passage polygons are styled", () => {
  assert.deepEqual(
    passages,
    passageAreas(),
    "Regenerate with node scripts/classify-passages.mjs",
  );
  const floor = JSON.parse(
    readFileSync(
      new URL("../public/data/campuses/v-78/v-78-floor2.json", import.meta.url),
    ),
  );
  const by = (id) =>
    floor.polygons.find((p) => p.id === "v-78-floor2-area-" + id);
  assert.equal(isDisplayPassage(by(56)), true);
  assert.equal(isDisplayPassage(by(6)), false);
  assert.equal(isDisplayPassage({ ...by(56), kind: "toilet" }), false);
  const hall = floor.polygons.find((p) => p.label === "А-6");
  assert.ok(isV78Lecture(hall));
  assert.equal(isV78Lecture({ ...hall, label: "А-215" }), false);
  assert.equal(isV78Lecture({ ...hall, label: "А-19" }), false);
  assert.equal(
    isV78Lecture({ ...hall, id: "mp-1--floor-2--6", roomId: null }),
    false,
  );
});

test("label measurements follow the actual font and selection without remeasuring camera movement", () => {
  let reads = 0,
    width = 40,
    selectedStyle = false;
  const label = {
    id: "room",
    el: {
      isConnected: true,
      style: {},
      classList: {
        toggle(_name, value) {
          selectedStyle = value;
        },
      },
      get offsetWidth() {
        reads++;
        return width + (selectedStyle ? 10 : 0);
      },
      offsetHeight: 24,
    },
  };
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    labelMetricVersion: 0,
    labelOrder: {},
    roomLabels: [label],
  });
  view.measureLabelBoxes();
  assert.equal(label.boxWidth, 40);
  view.measureLabelBoxes();
  assert.equal(reads, 1);
  width = 80;
  view.labelMetricVersion++;
  view.measureLabelBoxes();
  assert.equal(label.boxWidth, 80);
  view.selectedId = "room";
  view.labelOrder = {};
  view.measureLabelBoxes();
  assert.equal(label.boxWidth, 90);
});
test("detail scale hysteresis keeps room and stair names stable around zoom thresholds", () => {
  let visible;
  for (const [scale, expected] of [
    [0.31, true],
    [0.36, true],
    [0.39, true],
    [0.41, false],
    [0.39, false],
    [0.33, false],
    [0.31, true],
  ]) {
    visible = detailLabelVisibleAtScale(visible, scale);
    assert.equal(visible, expected, `room scale ${scale}`);
  }
  assert.equal(detailLabelVisibleAtScale(false, 0.265, "room-number"), true);
  assert.equal(detailLabelVisibleAtScale(false, 0.296, "room-number"), false);
  assert.equal(detailLabelVisibleAtScale(true, 0.296, "room-number"), true);
  assert.equal(detailLabelVisibleAtScale(true, 0.31, "room-number"), false);
  assert.equal(detailLabelVisibleAtScale(false, 0.04, "detail-number"), true);
  assert.equal(detailLabelVisibleAtScale(true, 0.05, "detail-number"), true);
  assert.equal(detailLabelVisibleAtScale(false, 0.1, "detail-number"), true);
  assert.equal(detailLabelVisibleAtScale(true, 0.12, "detail-number"), true);
  assert.equal(detailLabelVisibleAtScale(false, 0.12, "detail-number"), false);
  assert.equal(detailLabelVisibleAtScale(true, 0.13, "detail-number"), false);
  assert.equal(detailLabelVisibleAtScale(undefined, 0.14, "stairs"), true);
  assert.equal(detailLabelVisibleAtScale(true, 0.17, "stairs"), true);
  assert.equal(detailLabelVisibleAtScale(true, 0.18, "stairs"), false);
  assert.equal(detailLabelVisibleAtScale(false, 0.17, "stairs"), false);
  assert.equal(detailLabelVisibleAtScale(false, 0.13, "stairs"), true);
});

test("only adjacent, individually marked WC doors on the same level form a visual pair", () => {
  const wc = (gender, x, floorId = 2) => ({
    gender,
    position: new THREE.Vector3(x, 0, 0),
    floorId,
  });
  const [m, f, ...others] = [
    wc("М", 0),
    wc("Ж", 5.2),
    wc("М/Ж", 2),
    wc("", 3),
    wc("Ж", 0.1, 1),
    wc("М", 18),
    wc("М", -1),
  ];
  pairToiletSigns([m, f, ...others]);
  assert.equal(m.neighbor, f);
  assert.equal(f.neighbor, m);
  for (const sign of others) assert.ok(!sign.neighbor);
});

test("move a crowded room number inside the room, never through a wall", () => {
  const fit = (radius, pitch = 1) =>
    fitRoomBadge(
      154,
      200,
      40,
      24,
      radius,
      pitch,
      390,
      844,
      [],
      [{ x: 118, y: 200, w: 40, h: 24 }],
      3,
      (x, y) => Math.abs(x - 118) < 43 && Math.abs(y - 200) < 27,
    );
  assert.deepEqual(fit(20), [162, 200]);
  assert.equal(fit(7), null);
});

test("offset a label into a free corner between two diagonal neighbours", () => {
  const neighbours = [
    { x: 253, y: 174, w: 67, h: 24 },
    { x: 142, y: 217, w: 69, h: 24 },
  ];
  const blocked = (x, y) =>
    neighbours.some(
      (r) => Math.abs(x - r.x) < (69 + r.w) / 2 + 4 && Math.abs(y - r.y) < 28,
    );
  const result = fitRoomBadge(
    200,
    200,
    69,
    24,
    41,
    0.9,
    390,
    844,
    [],
    neighbours,
    4,
    blocked,
  );
  assert.deepEqual(result, [216, 203]);
  assert.equal(blocked(...result), false);
});

test("use the long side of a narrow room only when the outline permits it", () => {
  const fit = (inside) =>
    fitRoomBadge(
      200,
      200,
      60,
      24,
      7,
      1,
      390,
      844,
      [],
      [{ x: 200, y: 200, w: 60, h: 24 }],
      3,
      (x, y) => Math.abs(x - 200) < 63 && Math.abs(y - 200) < 27,
      inside,
    );
  assert.equal(
    fit(() => false),
    null,
  );
  assert.deepEqual(
    fit((x, y) => x === 200 && y > 200),
    [200, 228],
  );
});

function labelHarness(plan, width = 390, height = 844) {
  const aspect = width / height;
  const camera = plan
    ? new THREE.OrthographicCamera(
        -400 * aspect,
        400 * aspect,
        400,
        -400,
        0.1,
        5000,
      )
    : new THREE.PerspectiveCamera(38, aspect, 0.1, 5000);
  camera.up.set(0, 0, -1);
  camera.position.set(0, plan ? 100 : 1400, 0);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return Object.assign(Object.create(AtlasScene.prototype), {
    camera,
    plan,
    mode: "floor",
    building: "А",
    labelsOn: true,
    host: {
      clientWidth: width,
      clientHeight: height,
      getBoundingClientRect: () => ({ x: 0, y: 0 }),
    },
    roomLabels: [],
    labelObstacles: [],
    updateUserLocationOverlay: () => null,
  });
}
function badge(kind, id, x, z, text = id) {
  return {
    kind,
    id,
    roomRadius: kind === "room" ? 2 : undefined,
    position: new THREE.Vector3(x, kind === "stairs" ? 4.2 : 0.13, z),
    el: { textContent: text, style: {}, classList: { toggle() {} } },
  };
}

test("a route name near the zoom buttons stays anchored to its endpoint", () => {
  const view = labelHarness(true, 320, 568);
  const anchor = (x, y) => {
    const p = new THREE.Vector3(x / 160 - 1, 1 - y / 284, 0).unproject(
      view.camera,
    );
    return [p.x, p.z];
  };
  const label = badge(
    "route",
    "route-1",
    ...anchor(211, 218),
    "К-119 · Туалет М",
  );
  label.offsetY = -24;
  label.boxWidth = 115;
  label.boxHeight = 24;
  view.roomLabels = [label];
  view.labelObstacles = [
    {
      getBoundingClientRect: () => ({ x: 266, y: 188, width: 44, height: 192 }),
    },
  ];
  view.updateLabels();
  assert.equal(label.el.style.display, "block");
  assert.ok(label.screenX + 115 / 2 < 266);
  assert.ok(Math.abs(label.screenX - 211) < 115 / 2);
  assert.ok(Math.abs(label.screenY - 194) < 1);
  view.labelObstacles = [];
  view.updateLabels();
  assert.ok(Math.abs(label.screenX - 211) < 1);
  const [outsideX, outsideZ] = anchor(160, -4);
  label.position.set(outsideX, 0, outsideZ);
  view.updateLabels();
  assert.equal(label.el.style.display, "none");
  label.position.set(0, 0, 0);
  view.labelObstacles = [
    {
      getBoundingClientRect: () => ({ x: 0, y: 200, width: 320, height: 180 }),
    },
  ];
  view.updateLabels();
  assert.equal(label.el.style.display, "none");
});

test("tablet stair names move clear of the desktop help button and return when it is hidden", (t) => {
  const view = labelHarness(true, 1024, 768);
  view.camera.zoom = 10;
  view.camera.updateProjectionMatrix();
  const cx = 444,
    cy = 730;
  const point = new THREE.Vector3(
    (2 * cx) / 1024 - 1,
    1 - (2 * cy) / 768,
    0,
  ).unproject(view.camera);
  const stair = badge(
    "stairs",
    "library-stair",
    point.x,
    point.z,
    "Спуск к библиотеке · корпус И",
  );
  view.roomLabels = [stair];
  delete view.labelObstacles;
  let width = 120;
  const help = {
    getBoundingClientRect: () => ({ x: 380, y: 712, width, height: 36 }),
  };
  const original = globalThis.document;
  globalThis.document = {
    querySelectorAll: (selectors) =>
      selectors.split(",").includes("#desktop-help-open") ? [help] : [],
  };
  t.after(() => {
    if (original) globalThis.document = original;
    else delete globalThis.document;
  });
  const position = () =>
    Number(stair.el.style.transform.match(/,([\d.]+)px\)/)[1]);
  view.updateLabels();
  assert.equal(stair.el.style.display, "block");
  assert.ok(position() + 12 <= 712);
  width = 0;
  view.updateLabels();
  assert.ok(Math.abs(position() - cy) < 1e-6);
});

for (const plan of [true, false]) {
  test(`${plan ? "2D" : "3D"}: far zoom hides detail even with a building selected, preserving selected point and building names`, () => {
    const view = labelHarness(plan);
    const room = badge("room", "А-312", 0, 0);
    const selected = badge("room", "А-311", -150, 0);
    const building = badge("building", "building-А", 150, 0, "А");
    const stair = badge("stairs", "stair", 0, 100);
    view.roomLabels = [room, selected, building, stair];
    view.selectedId = selected.id;
    view.updateLabels();
    assert.equal(room.el.style.display, "none");
    assert.equal(stair.el.style.display, "none");
    assert.equal(selected.el.style.display, "block");
    assert.equal(building.el.style.display, "block");
    if (plan) {
      view.camera.zoom = 8;
      view.camera.updateProjectionMatrix();
    } else {
      view.camera.position.y = 100;
      view.camera.updateMatrixWorld();
    }
    view.updateLabels();
    assert.equal(room.el.style.display, "block", "nearby room names return");
    assert.equal(
      selected.el.style.display,
      "none",
      "an offscreen selection is not pinned to the viewport",
    );
    assert.equal(
      view.selectedId,
      "А-311",
      "panning/zooming does not clear the user's selected card",
    );
  });
}

test("A3 small stair keeps its actual anchor and hides instead of floating around an obstacle or viewport edge", () => {
  const floor = JSON.parse(
    readFileSync(
      new URL("../public/data/campuses/v-78/v-78-floor3.json", import.meta.url),
    ),
  );
  const marker = getMapStairMarkers(floor).find(
    (item) => item.layoutId === "v-78-floor3-photo-stair-small-straight",
  );
  const stair = createStaircase(marker, floor);
  const box = new THREE.Box3().setFromObject(stair);
  assert.ok(marker.center[0] >= box.min.x && marker.center[0] <= box.max.x);
  assert.ok(marker.center[1] >= box.min.z && marker.center[1] <= box.max.z);
  const view = labelHarness(true, 1000, 400);
  view.camera.zoom = 16;
  view.camera.position.set(marker.center[0], 100, marker.center[1]);
  view.camera.lookAt(marker.center[0], 0, marker.center[1]);
  view.camera.updateProjectionMatrix();
  view.camera.updateMatrixWorld();
  const label = badge(
    "stairs",
    marker.id,
    ...marker.center,
    "Малая прямая лестница холла",
  );
  view.roomLabels = [label];
  view.labelObstacles = [
    {
      getBoundingClientRect: () => ({ x: 475, y: 125, width: 50, height: 150 }),
    },
  ];
  view.updateLabels();
  assert.equal(
    label.el.style.display,
    "none",
    "cannot relocate the stair name a badge-width away",
  );
  view.labelObstacles = [];
  view.updateLabels();
  assert.equal(label.el.style.display, "block");
  const coordinates = label.el.style.transform.match(
    /translate\(([\d.]+)px,([\d.]+)px\)/,
  );
  assert.ok(Math.abs(Number(coordinates[1]) - 500) < 1e-8);
  assert.ok(Math.abs(Number(coordinates[2]) - 200) < 1e-8);
  view.camera.position.x += 60;
  view.camera.lookAt(marker.center[0] + 60, 0, marker.center[1]);
  view.camera.updateMatrixWorld();
  view.updateLabels();
  assert.equal(
    label.el.style.display,
    "none",
    "does not clamp a long name far away from an edge anchor",
  );
  stair.traverse((object) => {
    object.geometry?.dispose();
    for (const material of [].concat(object.material || [])) material.dispose();
  });
});

test("numbered rooms reveal the visible center first, follow panning and expand on close zoom", () => {
  const view = labelHarness(true, 1000, 600);
  view.camera.zoom = (view.camera.top - view.camera.bottom) / (600 * 0.22);
  view.camera.updateProjectionMatrix();
  view.labelObstacles = [
    {
      classList: { contains: (value) => value === "sidebar" },
      getBoundingClientRect: () => ({ x: 0, y: 40, width: 300, height: 560 }),
    },
  ];
  const relative = (x, y) => {
    const point = new THREE.Vector3(
      (x * 2) / 1000 - 1,
      1 - (y * 2) / 600,
      0,
    ).unproject(view.camera);
    return [point.x, point.z];
  };
  const place = (id, x, y) => ({
    ...badge("room", id, ...relative(x, y)),
    roomNumber: true,
  });
  const core = place("Г-209", 660, 300);
  const edge = place("Г-211.1", 950, 300);
  const selected = place("Г-210", 900, 60);
  const nonNumbered = badge("room", "Буфет", ...relative(900, 535));
  view.roomLabels = [core, edge, selected, nonNumbered];
  view.selectedId = selected.id;

  view.updateLabels();
  assert.equal(core.el.style.display, "block");
  assert.equal(edge.el.style.display, "none");
  assert.equal(selected.el.style.display, "block");
  assert.equal(nonNumbered.el.style.display, "block");

  view.camera.position.x += 44;
  view.camera.updateMatrixWorld();
  view.updateLabels();
  assert.equal(
    edge.el.style.display,
    "block",
    "the next wing enters focus as the map moves",
  );

  view.camera.zoom = (view.camera.top - view.camera.bottom) / (600 * 0.11);
  view.camera.updateProjectionMatrix();
  const closeEdge = place("Г-212", 955, 510);
  view.roomLabels.push(closeEdge);
  view.updateLabels();
  assert.equal(
    closeEdge.el.style.display,
    "block",
    "close zoom reveals room numbers outside the center",
  );
});

test("small camera adjustments at the edge and next to a label do not flash room numbers", () => {
  const view = labelHarness(true, 390, 844);
  view.camera.zoom = (view.camera.top - view.camera.bottom) / (844 * 0.1);
  view.camera.updateProjectionMatrix();
  const fixed = {
    ...badge("room", "К-104", 0, 0),
    roomNumber: true,
    boxWidth: 40,
  };
  const nearby = {
    ...badge("room", "К-105", 0, 0),
    roomNumber: true,
    boxWidth: 40,
  };
  const atEdge = {
    ...badge("room", "К-106", 0, 10),
    roomNumber: true,
    boxWidth: 40,
  };
  view.roomLabels = [fixed, nearby, atEdge];
  for (const [gap, expected] of [
    [15, "block"],
    [-1, "block"],
    [1, "block"],
    [-1, "block"],
    [4, "block"],
    [7, "block"],
    [1, "block"],
    [-22, "none"],
    [-20, "none"],
    [-22, "none"],
    [-14, "block"],
  ]) {
    nearby.position.x = (47 + gap) * 0.1;
    atEdge.position.x = (20 + gap - 195) * 0.1;
    view.updateLabels();
    assert.equal(fixed.el.style.display, "block");
    assert.equal(nearby.el.style.display, expected);
    assert.equal(atEdge.el.style.display, expected);
    if (expected === "block") {
      assert.ok(nearby.screenX - fixed.screenX >= 43);
      assert.ok(atEdge.screenX > 20);
      assert.ok(Math.abs(atEdge.screenX - (20 + gap)) < 20);
    }
  }
});

test("room focus fits the whole polygon plus context without dwarfing small rooms", () => {
  const small = [
    [1, 4],
    [6, 4],
    [5, 11],
    [1, 8],
  ];
  assert.deepEqual(roomFocusBounds(small), [-3.5, -0.5, 10.5, 15.5]);
  assert.deepEqual(
    roomFocusBounds([
      [0, 0],
      [80, 40],
      [-50, 60],
    ]),
    [-60, -10, 90, 70],
  );
  const medium = roomFocusBounds([
    [0, -10],
    [-5, 0],
    [7, 2],
  ]);
  assert.ok(medium[0] < -9.5 && medium[2] > 11.5);
  assert.ok(medium[2] - medium[0] < 24);
});

test("Короткий путь от своей метки · подпись финиша остаётся снаружи линии, если свободно", () => {
  const view = labelHarness(true, 320, 568);
  const label = badge("route", "route-1", 0, 0, "Г-424");
  Object.assign(label, {
    fromUserEnd: true,
    offsetY: -29,
    boxWidth: 54,
    boxHeight: 24,
  });
  view.roomLabels = [label];
  view.updateUserLocationOverlay = () => ({ x: 152, y: 203, w: 80, h: 48 });
  view.updateLabels();
  assert.equal(label.el.style.display, "block");
  assert.ok(Math.abs(label.screenY - 313) < 1);
  view.labelObstacles = [
    {
      getBoundingClientRect: () => ({ x: 0, y: 300, width: 320, height: 190 }),
    },
  ];
  view.updateLabels();
  assert.equal(label.el.style.display, "block");
  assert.ok(Math.abs(label.screenY - 255) < 1);
  view.labelObstacles = [];
  view.updateUserLocationOverlay = () => ({ x: 154, y: 350, w: 80, h: 48 });
  view.updateLabels();
  assert.ok(Math.abs(label.screenY - 255) < 1);
});
