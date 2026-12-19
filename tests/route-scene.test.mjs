import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  createRouteLayer,
  createSchematicConnection,
  disposeRouteLayer,
  routeArrowAnchors,
  routeBounds,
  updateRouteCues,
  visibleRouteSegments,
} from "../src/map/route.js";
import { AtlasScene } from "../src/map/scene.js";
import {
  createRouteGuidance,
  sampleRouteGuidance,
  withRouteCheckpoints,
} from "../src/map/route-guidance.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const route = {
  segments: [
    {
      floorId: "f1",
      points: [
        [0, 0],
        [0, 0],
        [12, 0],
        [12, 15],
      ],
    },
    {
      floorId: "f2",
      points: [
        [12, 15],
        [12, 30],
      ],
    },
    {
      floorId: "f1",
      points: [
        [12, 30],
        [20, 30],
      ],
    },
  ],
  start: { floorId: "f1", point: [0, 0] },
  end: { floorId: "f1", point: [20, 30], label: "А-101" },
  transitions: [
    {
      fromFloorId: "f1",
      toFloorId: "f2",
      point: [12, 15],
      targetPoint: [12, 15],
      label: "Поднимитесь",
    },
  ],
};

test("route render preserves separate visits to a floor without inventing a connecting leg", () => {
  const segments = visibleRouteSegments(route, "f1");
  assert.equal(segments.length, 2);
  assert.deepEqual(segments[0].points, [
    [0, 0],
    [12, 0],
    [12, 15],
  ]);
  const layer = createRouteLayer(route, "f1");
  try {
    const lines = layer.group.children.filter((object) => object.isLine2);
    assert.equal(
      lines.length,
      4,
      "two independent paths, each with its own underlay",
    );
    assert.ok(
      lines.every((line) => !line.material.worldUnits),
      "stroke width is screen-space",
    );
    assert.equal(
      layer.labels.filter((label) => label.type === "transition").length,
      1,
    );
    assert.deepEqual(routeBounds(route, "f2", 0), [12, 15, 12, 30]);
    assert.equal(routeBounds(route, "missing"), null);
  } finally {
    disposeRouteLayer(layer);
  }
});

test("invalid route vertices do not become fabricated shortcuts", () => {
  const invalid = {
    segments: [
      {
        floorId: "f1",
        points: [
          [0, 0],
          [NaN, 10],
          [20, 20],
        ],
      },
    ],
  };
  assert.deepEqual(visibleRouteSegments(invalid, "f1"), []);
});

test("GPS progress colors only the traveled polyline and keeps repeated floor visits distinct", () => {
  const itinerary = {
    ...route,
    steps: [
      { kind: "start", floorId: "f1", position: [0, 0] },
      { kind: "turn", floorId: "f1", position: [12, 0] },
      {
        kind: "stairs",
        floorId: "f1",
        targetFloorId: "f2",
        position: [12, 15],
      },
      {
        kind: "stairs",
        floorId: "f2",
        targetFloorId: "f1",
        position: [12, 30],
      },
      { kind: "arrive", floorId: "f1", position: [20, 30] },
    ],
  };
  const layer = createRouteLayer(itinerary, "f1");
  const marker = (type) =>
    layer.markers.find((item) => item.userData.routeMarker === type);
  const activeTraveled = () =>
    layer.group.children.find(
      (item) => item.name === "Traveled route" && item.visible,
    );
  const vertices = (stroke, name) => {
    const attribute = stroke.geometry.getAttribute(name);
    return Array.from({ length: attribute.count }, (_, index) => [
      attribute.getX(index),
      attribute.getZ(index),
    ]);
  };
  try {
    assert.equal(
      layer.labels.some(({ type }) => type === "turn"),
      false,
    );
    layer.setProgress({
      sourceSegmentIndex: 0,
      position: [12, 3],
      distance: 15,
      length: 27,
      nextStepIndex: 2,
    });
    assert.deepEqual(vertices(activeTraveled(), "instanceStart"), [
      [0, 0],
      [12, 0],
    ]);
    assert.deepEqual(vertices(activeTraveled(), "instanceEnd"), [
      [12, 0],
      [12, 3],
    ]);
    assert.equal(marker("turn").userData.routeProgress, "passed");
    assert.equal(marker("transition").userData.routeProgress, "next");
    assert.equal(marker("end").userData.routeProgress, "remaining");
    assert.ok(layer.arrows.some((arrow) => arrow.passed));

    layer.setProgress({
      sourceSegmentIndex: 2,
      position: [16, 30],
      distance: 4,
      length: 8,
      nextStepIndex: 4,
    });
    assert.deepEqual(vertices(activeTraveled(), "instanceStart"), [[12, 30]]);
    assert.deepEqual(vertices(activeTraveled(), "instanceEnd"), [[16, 30]]);
    assert.equal(marker("transition").userData.routeProgress, "passed");
    assert.equal(marker("end").userData.routeProgress, "next");

    layer.setProgress(null);
    assert.equal(activeTraveled(), undefined);
    assert.equal(marker("turn").userData.routeProgress, "remaining");
    assert.ok(layer.arrows.every((arrow) => !arrow.passed));
  } finally {
    disposeRouteLayer(layer);
  }
});

test("passed and remaining route fills meet without overlap, including retreat and exact turns", () => {
  const itinerary = { segments: [route.segments[0]] };
  const layer = createRouteLayer(itinerary, "f1", { dark: true });
  const strokes = () =>
    layer.group.children.filter((object) => object.isLine2 && object.visible);
  const path = () => strokes().find((object) => object.name === "Route path");
  const passed = () =>
    strokes().find((object) => object.name === "Traveled route");
  const edges = (stroke) => {
    const a = stroke.geometry.getAttribute("instanceStart");
    const b = stroke.geometry.getAttribute("instanceEnd");
    return Array.from({ length: a.count }, (_, i) => [
      [a.getX(i), a.getZ(i)],
      [b.getX(i), b.getZ(i)],
    ]);
  };
  const set = (position, distance) =>
    layer.setProgress({
      sourceSegmentIndex: 0,
      position,
      distance,
      length: 27,
    });
  try {
    const initialColor = path().material.color.getHex();
    for (const [position, distance, expectedPassed, expectedRemaining] of [
      [
        [12, 3],
        15,
        [
          [
            [0, 0],
            [12, 0],
          ],
          [
            [12, 0],
            [12, 3],
          ],
        ],
        [
          [
            [12, 3],
            [12, 15],
          ],
        ],
      ],
      [
        [6, 0],
        6,
        [
          [
            [0, 0],
            [6, 0],
          ],
        ],
        [
          [
            [6, 0],
            [12, 0],
          ],
          [
            [12, 0],
            [12, 15],
          ],
        ],
      ],
      [
        [12, 0],
        12,
        [
          [
            [0, 0],
            [12, 0],
          ],
        ],
        [
          [
            [12, 0],
            [12, 15],
          ],
        ],
      ],
    ]) {
      set(position, distance);
      assert.deepEqual(edges(passed()), expectedPassed);
      assert.deepEqual(edges(path()), expectedRemaining);
      assert.equal(strokes().length, 3, "one outline and two adjoining fills");
      assert.equal(
        passed().geometry.getAttribute("instanceStart").getY(0),
        path().geometry.getAttribute("instanceStart").getY(0),
        "progress does not offset the gray path above its blue continuation",
      );
      assert.equal(path().material.color.getHex(), initialColor);
      assert.notEqual(passed().material.color.getHex(), initialColor);
      const geometry = path().geometry;
      assert.equal(set(position, distance), false);
      assert.equal(
        path().geometry,
        geometry,
        "unchanged progress keeps buffers",
      );
    }
    set([12, 15], 27);
    assert.equal(passed(), undefined);
    assert.equal(strokes().length, 2, "a completed leg has only one fill");
    assert.notEqual(path().material.color.getHex(), initialColor);
    const fullPath = [
      [
        [0, 0],
        [12, 0],
      ],
      [
        [12, 0],
        [12, 15],
      ],
    ];
    assert.deepEqual(edges(path()), fullPath);
    layer.setProgress(null);
    assert.equal(path().material.color.getHex(), initialColor);
    assert.deepEqual(edges(path()), fullPath);
    assert.equal(passed(), undefined);
  } finally {
    disposeRouteLayer(layer);
  }
});

test("3D endpoint pins remain visible at doors while the path respects the walls", () => {
  const view = createRouteLayer(route, "f1", { overlayEndpoints: true });
  try {
    const endpoints = view.markers.filter((marker) =>
      ["start", "end"].includes(marker.userData.routeMarker),
    );
    assert.ok(endpoints.length);
    for (const pin of endpoints) {
      for (const part of pin.children) {
        assert.equal(part.material.depthTest, false);
        assert.equal(part.material.transparent, true);
        assert.equal(part.material.depthWrite, false);
      }
    }
    const strokes = view.group.children.filter((item) => item.isLine2);
    assert.ok(strokes.length);
    assert.ok(strokes.every((item) => item.material.depthTest));
  } finally {
    disposeRouteLayer(view);
  }
});

test("stacked route draws after transparent slabs, with all path cues visible through upper floors", () => {
  const stairPaths = [
    {
      sourcePoint: [11, 15],
      points: [
        [12, 0.35, 15],
        [12, 1.8, 18],
        [12, 3.95, 15],
      ],
      status: "photo-backed",
      sourceEdgeId: "stairs",
    },
  ];
  const overlay = createRouteLayer(route, "f1", { overlay: true, stairPaths });
  const singleFloor = createRouteLayer(route, "f1");
  const connector = createSchematicConnection([
    [12, 3.95, 15],
    [14, 3.95, 15],
  ]);
  try {
    for (const layer of [overlay, connector]) {
      layer.group.traverse((object) => {
        for (const material of [].concat(object.material || [])) {
          assert.equal(
            material.transparent,
            true,
            "same queue as translucent architecture",
          );
          assert.equal(
            material.depthTest,
            false,
            "upper floors cannot hide a lower path",
          );
          assert.equal(
            material.depthWrite,
            false,
            "route does not obscure other floors",
          );
          assert.ok(
            object.renderOrder > 0,
            "draw after the architecture, including endpoint markers",
          );
        }
      });
    }
    singleFloor.group.traverse((object) => {
      for (const material of [].concat(object.material || []))
        assert.equal(
          material.depthTest,
          true,
          "single-floor view retains physical occlusion",
        );
    });
  } finally {
    for (const layer of [overlay, singleFloor, connector])
      disposeRouteLayer(layer);
  }
});

test("direction arrows follow each actual source leg, including sharp corners", () => {
  const arrows = routeArrowAnchors([
    [0, 0],
    [12, 0],
    [12, 15],
  ]);
  assert.ok(arrows.length > 2);
  for (const arrow of arrows) {
    const [x, z] = arrow.point;
    assert.ok(
      (z === 0 && x >= 0 && x <= 12) || (x === 12 && z >= 0 && z <= 15),
    );
    assert.ok(arrow.angle === 0 || Math.abs(arrow.angle + Math.PI / 2) < 1e-8);
  }
  assert.deepEqual(
    routeArrowAnchors([
      [0, 0],
      [0.5, 0],
      [2, 0],
    ]).map(({ point }) => point),
    [[1, 0]],
    "short paths keep a centered direction marker across source vertices",
  );
});

test("manual steps activate the matching map arrows in both directions without marking the GPS path as walked", () => {
  const floorId = "f1";
  const itinerary = withRouteCheckpoints({
    segments: [
      {
        floorId,
        points: [
          [0, 0],
          [48, 0],
          [48, 10],
        ],
      },
    ],
    start: { floorId, point: [0, 0] },
    end: { floorId, point: [48, 10] },
    steps: [
      { kind: "start", floorId, position: [0, 0] },
      { kind: "walk", floorId, position: [0, 0] },
      { kind: "turn", floorId, position: [48, 0] },
      { kind: "arrive", floorId, position: [48, 10] },
    ],
  });
  const guide = createRouteGuidance(itinerary);
  const layer = createRouteLayer(itinerary, floorId);
  const camera = new THREE.OrthographicCamera(-30, 30, 30, -30, 0.1, 200);
  camera.position.set(24, 100, 5);
  camera.up.set(0, 0, -1);
  camera.lookAt(24, 0, 5);
  const select = (stepIndex) => {
    const anchor = guide.anchors[stepIndex];
    layer.setProgress(null, {
      ...sampleRouteGuidance(guide, anchor.sectionIndex, anchor.distance),
      nextStepIndex: stepIndex,
    });
    updateRouteCues([layer], camera, 390, 390);
  };
  try {
    assert.deepEqual(
      guide.anchors.map(({ distance }) => distance),
      [0, 24, 48, 58],
    );
    assert.deepEqual(
      layer.arrows.map(({ stepIndex }) => stepIndex),
      [1, 2],
    );
    assert.ok(Math.abs(layer.arrows.at(-1).angle + Math.PI / 2) < 1e-8);
    for (const index of [1, 2, 1]) {
      select(index);
      assert.equal(layer.activeArrowMesh.count, 1);
      const matrix = new THREE.Matrix4();
      layer.activeArrowMesh.getMatrixAt(0, matrix);
      const { x, z } = new THREE.Vector3().setFromMatrixPosition(matrix);
      const [expectedX, expectedZ] = itinerary.steps[index].position;
      assert.ok(Math.hypot(x - expectedX, z - expectedZ) < 1e-5);
      assert.equal(
        layer.arrows.find(({ progress }) => progress === "next")?.stepIndex,
        index,
      );
      assert.ok(
        !layer.group.children.some(({ name }) => name === "Traveled route"),
      );
    }
    select(3);
    assert.equal(layer.activeArrowMesh.count, 0);
    assert.equal(
      layer.markers.find(({ userData }) => userData.routeMarker === "end")
        .userData.routeProgress,
      "next",
    );
  } finally {
    disposeRouteLayer(layer);
  }
});

test("mobile direction markers stay readable and spaced across zoom, rotation, and tilt", () => {
  const width = 390;
  const height = 844;
  const layer = createRouteLayer(
    {
      segments: [
        {
          floorId: "f1",
          points: [
            [0, 0],
            [90, 0],
          ],
        },
      ],
      start: { floorId: "f1", point: [0, 0] },
      end: { floorId: "f1", point: [90, 0] },
    },
    "f1",
    { dark: true },
  );
  const camera = new THREE.OrthographicCamera(
    -60,
    60,
    (60 * height) / width,
    (-60 * height) / width,
    0.1,
    500,
  );
  camera.position.set(45, 100, 0);
  const project = (point, view = camera) => {
    point.project(view);
    return new THREE.Vector2(
      ((point.x + 1) * width) / 2,
      ((point.y + 1) * height) / 2,
    );
  };
  const layouts = (view = camera) => {
    updateRouteCues([layer], view, width, height);
    return Array.from({ length: layer.arrowMesh.count }, (_, index) => {
      const matrix = new THREE.Matrix4();
      layer.arrowMesh.getMatrixAt(index, matrix);
      const world = new THREE.Vector3().setFromMatrixPosition(matrix);
      return {
        center: project(world.clone(), view),
        edge: project(new THREE.Vector3(0.5, 0, 0).applyMatrix4(matrix), view),
        world,
        floorClearance:
          world.y - 0.5 * Math.hypot(matrix.elements[1], matrix.elements[5]),
      };
    });
  };
  try {
    camera.up.set(0, 0, -1);
    camera.lookAt(45, 0, 0);
    const full = layouts();
    assert.ok(full.length >= 5 && full.length <= 7);
    const endpoints = layer.markers.map(({ position }) =>
      project(position.clone()),
    );
    for (const [i, { center, edge }] of full.entries()) {
      assert.ok(Math.abs(edge.x - center.x - 8) < 0.001);
      assert.ok(Math.abs(edge.y - center.y) < 0.001);
      if (i) assert.ok(center.distanceTo(full[i - 1].center) >= 43.99);
      assert.ok(
        endpoints.every((endpoint) => endpoint.distanceTo(center) >= 23),
      );
    }

    camera.zoom = 2.2;
    camera.up.set(1, 0, 0);
    camera.lookAt(45, 0, 0);
    camera.updateProjectionMatrix();
    const closer = layouts();
    assert.ok(closer.length >= 7 && closer.length <= 14);
    for (const [i, { center, edge }] of closer.entries()) {
      assert.ok(Math.abs(edge.y - center.y - 8) < 0.001);
      assert.ok(Math.abs(edge.x - center.x) < 0.001);
      if (i) assert.ok(center.distanceTo(closer[i - 1].center) >= 43.99);
    }

    layer.setProgress({
      sourceSegmentIndex: 0,
      position: [60, 0],
      distance: 60,
      length: 90,
    });
    const remaining = layouts();
    assert.ok(remaining.length > 0 && remaining.length < closer.length);
    assert.ok(remaining.every(({ world }) => world.x > 60));

    const tilted = new THREE.PerspectiveCamera(38, width / height, 0.1, 500);
    tilted.position.set(49, 18, 24);
    tilted.lookAt(70, 0, 0);
    const perspective = layouts(tilted);
    assert.ok(perspective.length >= 2);
    const actualRouteCenters = layer.arrows
      .filter(({ passed }) => !passed)
      .map(({ point: [x, z] }) =>
        project(new THREE.Vector3(x, 0.37, z), tilted),
      );
    for (const { center, edge, world, floorClearance } of perspective) {
      assert.ok(floorClearance >= 0.1799);
      assert.ok(
        actualRouteCenters.some((anchor) => center.distanceTo(anchor) < 0.001),
      );
      const arrow = edge.sub(center);
      const path = project(world.setX(world.x + 1), tilted).sub(center);
      assert.ok(Math.abs(arrow.length() - 8) < 0.001);
      assert.ok(arrow.normalize().dot(path.normalize()) > 0.999);
    }
  } finally {
    disposeRouteLayer(layer);
  }
});

test("route fitting leaves a mobile bottom sheet clear in orthographic projection", () => {
  const camera = new THREE.OrthographicCamera(-30, 30, 50, -50, 0.1, 5000);
  camera.up.set(0, 0, -1);
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    host: { clientWidth: 390, clientHeight: 844 },
    perspectiveCamera: { aspect: 390 / 844 },
    planCamera: camera,
    camera,
    plan: true,
    mode: "floor",
    model: new THREE.Group(),
    controls: { maxDistance: 0 },
    sun: new THREE.DirectionalLight(),
    invalidate() {},
    moveCamera(position, target) {
      camera.position.copy(position);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
    },
  });
  view.fit([0, 0, 20, 40], false, {
    top: 100,
    bottom: 300,
    left: 20,
    right: 40,
  });
  for (const point of [
    [0, 0],
    [20, 40],
    [0, 40],
    [20, 0],
  ]) {
    const projected = new THREE.Vector3(point[0], 0, point[1]).project(camera);
    const x = (projected.x / 2 + 0.5) * 390;
    const y = (-projected.y / 2 + 0.5) * 844;
    assert.ok(x >= 20 && x <= 350, `x=${x}`);
    assert.ok(y >= 100 && y <= 544, `y=${y}`);
  }
});

test("perspective route fitting keeps route corners outside mobile controls", () => {
  const camera = new THREE.PerspectiveCamera(38, 390 / 844, 0.1, 5000);
  const model = new THREE.Group();
  model.add(new THREE.Mesh(new THREE.BoxGeometry(50, 4, 20)));
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    host: { clientWidth: 390, clientHeight: 844 },
    perspectiveCamera: camera,
    camera,
    plan: false,
    mode: "floor",
    model,
    controls: { maxDistance: 0 },
    sun: new THREE.DirectionalLight(),
    invalidate() {},
    moveCamera(position, target) {
      camera.position.copy(position);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
    },
  });
  view.fit([0, 0, 50, 20], false, {
    top: 100,
    bottom: 300,
    left: 20,
    right: 60,
  });
  for (const point of [
    [0, 0],
    [50, 20],
    [0, 20],
    [50, 0],
  ]) {
    const projected = new THREE.Vector3(point[0], 0.3, point[1]).project(
      camera,
    );
    const x = (projected.x / 2 + 0.5) * 390;
    const y = (-projected.y / 2 + 0.5) * 844;
    assert.ok(x >= 20 && x <= 330, `x=${x}`);
    assert.ok(y >= 100 && y <= 544, `y=${y}`);
  }
  model.children[0].geometry.dispose();
  model.children[0].material.dispose();
});

test("stacked route preserves source level heights, keeps focus, and disposes geometry on return", () => {
  const previousDocument = globalThis.document;
  function element() {
    return {
      style: {},
      dataset: {},
      children: [],
      append(child) {
        this.children.push(child);
      },
      replaceChildren(...children) {
        this.children = children;
      },
      setAttribute() {},
      remove() {},
    };
  }
  globalThis.document = { createElement: element };
  const floors = [0, 1, 2].map((level) => ({
    id: `test-floor${level}`,
    level,
    label: `${level + 1} этаж`,
    polygons: [
      {
        id: `corridor-${level}`,
        kind: "corridor",
        points: [
          [0, 0],
          [30, 0],
          [30, 30],
          [0, 30],
        ],
        center: [15, 15],
      },
    ],
    footprints: [
      {
        points: [
          [0, 0],
          [30, 0],
          [30, 30],
          [0, 30],
        ],
      },
    ],
    markers: [],
    transitions: [],
    walls: [],
    doors: [],
  }));
  const route = {
    ok: true,
    segments: [floors[0], floors[2]].map((floor) => ({
      floorId: floor.id,
      points: [
        [5, 5],
        [20, 5],
      ],
      nodes: [
        {
          building: "А",
          physicalLevel: floor.level + 1,
          sourceLevel: floor.level,
        },
      ],
    })),
    transitions: [
      {
        fromFloorId: floors[0].id,
        toFloorId: floors[2].id,
        point: [20, 5],
        targetPoint: [5, 5],
        sourceEdgeId: "source-stair",
      },
    ],
    start: { floorId: floors[0].id, point: [5, 5] },
    end: { floorId: floors[2].id, point: [20, 5], label: "А-301" },
  };
  const camera = new THREE.PerspectiveCamera(38, 1.5, 0.1, 5000);
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    host: { clientWidth: 900, clientHeight: 600 },
    scene: new THREE.Scene(),
    model: new THREE.Group(),
    context: new THREE.Group(),
    selection: new THREE.Group(),
    hover: new THREE.Group(),
    labelLayer: element(),
    roomLabels: [],
    pickables: [],
    perspectiveCamera: camera,
    camera,
    plan: false,
    controls: new OrbitControls(camera, null),
    renderer: { shadowMap: {} },
    sun: new THREE.DirectionalLight(),
    ground: new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial(),
    ),
    theme: "light",
    callbacks: {},
    floorHeight: 3.6,
    wallHeight: 2.7,
    floors,
    floor: floors[0],
    route,
  });
  view.scene.add(view.model, view.context, view.selection, view.hover);
  try {
    view.setRouteOverview(true);
    assert.equal(view.routeOverview, true);
    assert.equal(view.mode, "route-overview");
    assert.equal(view.floor.id, floors[0].id);
    assert.deepEqual(
      view.routeStages.map((stage) => stage.floorId),
      [floors[0].id, floors[2].id],
    );
    assert.equal(
      view.routeStages[1].group.position.y,
      7.2,
      "two source levels retain two 3.6-unit rises",
    );
    assert.ok(
      view.roomLabels.some((label) => label.el.textContent === "А · 3 этаж"),
    );
    for (const [index, stage] of view.routeStages.entries()) {
      const layer = stage.view.routeLayer;
      assert.ok(layer, "each visited floor renders its own route");
      for (const material of layer.materials) {
        assert.equal(material.transparent, true);
        assert.equal(material.depthTest, false);
        assert.equal(material.depthWrite, false);
        assert.equal(material.opacity, index === 0 ? 1 : 0.88);
        assert.ok(
          material.linewidth >= 6.3,
          "inactive floor route remains a substantial screen-space stroke",
        );
      }
    }
    const geometries = new Set();
    let disposed = 0;
    view.model.traverse((object) => {
      if (!object.geometry) return;
      assert.ok(
        !geometries.has(object.geometry),
        "stage geometry is not shared",
      );
      geometries.add(object.geometry);
      object.geometry.addEventListener("dispose", () => disposed++);
    });
    assert.ok(
      view.routeLayers.some((layer) =>
        layer.group.children.some(
          (child) =>
            child.userData.status === "source-stair-placement-approximate",
        ),
      ),
    );
    view.setRouteOverview(false);
    assert.equal(view.routeOverview, false);
    assert.equal(view.mode, "floor");
    assert.equal(view.route, route);
    assert.equal(
      disposed,
      geometries.size,
      "all stage geometries are disposed once",
    );
    view.clearRoute();
    // Source/metadata refreshes replace immutable floor views, as chooseFloor
    // does. Replacing the fixture also exercises scope-cache invalidation.
    floors.forEach((floor, index) => {
      floors[index] = {
        ...floor,
        polygons: floor.polygons.map((polygon) => ({
          ...polygon,
          building: "А",
        })),
        buildingLevels: { А: floor.level + 2 },
      };
    });
    assert.equal(view.setBuildingOverview("А"), true);
    assert.equal(view.buildingOverview, true);
    assert.equal(view.routeOverview, false);
    assert.equal(view.route, null, "exploration does not fabricate a route");
    assert.deepEqual(
      view.routeStages.map((stage) => stage.y),
      [0, 3.6, 7.2],
    );
    assert.ok(
      view.roomLabels.some(
        (label) => label.el.textContent === "В фокусе · А · 2 этаж",
      ),
    );
    assert.ok(
      view.roomLabels.some((label) => label.el.textContent === "А · 4 этаж"),
    );
    for (const stage of view.routeStages.slice(1)) {
      stage.view.model.traverse((object) => {
        assert.equal(
          object.castShadow,
          false,
          "transparent floors cannot cast solid shadows onto the focus",
        );
      });
    }
    view.setRouteOverview(false);
    assert.equal(view.buildingOverview, false);
    assert.equal(view.floor.id, floors[0].id);
  } finally {
    view.clear();
    view.clearRoute({ rebuild: false });
    view.ground.geometry.dispose();
    view.ground.material.dispose();
    globalThis.document = previousDocument;
  }
});

test("architecture theme roundtrip preserves original colors and uses a slate dark palette", () => {
  const material = new THREE.MeshStandardMaterial({ color: 0xb7ccc2 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  const original = material.color.clone();
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    model: new THREE.Group(),
    context: new THREE.Group(),
    theme: "dark",
  });
  view.model.add(mesh);
  try {
    view.applyTheme();
    const hsl = {};
    material.color.getHSL(hsl);
    assert.ok(Math.abs(hsl.h - 0.61) < 1e-6);
    view.theme = "light";
    view.applyTheme();
    assert.deepEqual(material.color.toArray(), original.toArray());
    view.theme = "dark";
    view.applyTheme();
    view.applyTheme();
    material.color.getHSL(hsl);
    assert.ok(
      Math.abs(hsl.h - 0.61) < 1e-6,
      "reapplying dark does not accumulate color changes",
    );
  } finally {
    mesh.geometry.dispose();
    material.dispose();
  }
});
