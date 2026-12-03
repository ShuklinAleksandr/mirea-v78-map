import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadBootstrapData } from "../src/data/bootstrap.js";
import * as THREE from "three";
import { AtlasScene } from "../src/map/scene.js";

const read = (name) =>
  JSON.parse(
    readFileSync(new URL(`../public/data/${name}.json`, import.meta.url)),
  );
const assets = {
  "/data/manifest.json": read("manifest"),
  "/data/search-index.json": read("search-index"),
  "/data/assumptions.json": read("assumptions"),
};

test("all optional assets may fail while the complete indoor catalog still boots", async () => {
  const data = await loadBootstrapData(async (url) => {
    if (url in assets) return structuredClone(assets[url]);
    throw new Error("503 unavailable");
  });
  assert.deepEqual(
    data.manifest.campuses.map((campus) => campus.id),
    ["v-78", "v-86", "s-20", "mp-1"],
  );
  assert.equal(data.manifest.campuses[0].floors.length, 5);
  assert.equal(data.search.length, 2659);
  assert.equal(
    data.search.filter((room) => room.campusId === "v-78").length,
    1148,
  );
  assert.equal(data.unavailable.length, 6);
  assert.deepEqual(data.exterior, { campuses: {} });
  assert.deepEqual(data.photos, { images: [] });
  assert.equal(
    assets["/data/manifest.json"].campuses.length,
    4,
    "source metadata is preserved",
  );
});

test("missing essential plans and invalid model dimensions remain actionable startup errors", async () => {
  for (const required of Object.keys(assets))
    await assert.rejects(
      loadBootstrapData(async (url) => {
        if (url === required) throw new Error(`Failed ${url}`);
        return structuredClone(assets[url] ?? {});
      }),
      /Failed/,
    );
  await assert.rejects(
    loadBootstrapData(async (url) => {
      if (url.endsWith("assumptions.json"))
        return { floorHeight: 0, wallHeight: -2 };
      return structuredClone(assets[url] ?? {});
    }),
    /Параметры модели/,
  );
  await assert.rejects(
    loadBootstrapData(async (url) => {
      if (url.endsWith("manifest.json")) return { campuses: [] };
      return structuredClone(assets[url] ?? {});
    }),
    /Вернадского/,
  );
});

test("stale catalog entries cannot expose removed campuses or missing floors", async () => {
  const data = await loadBootstrapData(async (url) => {
    const value = structuredClone(assets[url] ?? null);
    if (url.endsWith("search-index.json")) {
      const rooms = Array.isArray(value) ? value : value.rooms;
      rooms.push({ id: "stale", campusId: "v-78", floorId: "missing" });
    }
    return value;
  });
  assert.ok(!data.search.some((room) => room.id === "stale"));
  assert.equal(data.search.length, 2659);
  assert.ok(data.unavailable.includes("exterior"));
});

test("the current optional packages expose the mapped surfaces and road geometry", async () => {
  const data = await loadBootstrapData(async (url) =>
    read(url.replace("/data/", "").replace(/\.json$/, "")),
  );
  assert.deepEqual(data.unavailable, []);
  assert.ok(data.exterior.campuses["v-78"].shells.length);
  assert.deepEqual(data.nearbyRoads, read("exterior-context").roads);
  assert.deepEqual(data.campusGrounds, read("exterior-context").grounds);
});

test("a damaged landscape layer leaves the independently valid roads and floor map available", async () => {
  const data = await loadBootstrapData(async (url) => {
    const value = read(url.replace("/data/", "").replace(/\.json$/, ""));
    if (url.endsWith("exterior-context.json"))
      value.grounds.gate.points = [
        [10, 20],
        [12, 20],
        [13, 20],
      ];
    return value;
  });
  assert.equal(data.campusGrounds, null);
  assert.ok(data.nearbyRoads.length);
  assert.equal(data.manifest.campuses[0].id, "v-78");
});

test("a hung optional request reaches its deadline while essential maps still boot", async () => {
  let lateReject;
  const data = await loadBootstrapData(
    async (url) => {
      if (url in assets) return structuredClone(assets[url]);
      if (url.endsWith("photo-index.json"))
        return new Promise((_resolve, reject) => {
          lateReject = reject;
        });
      throw new Error("503 unavailable");
    },
    { optionalTimeoutMs: 10 },
  );
  assert.equal(data.search.length, 2659);
  assert.ok(data.unavailable.includes("photos"));
  assert.deepEqual(data.photos, { images: [] });
  lateReject(new Error("the abandoned request eventually failed"));
  await Promise.resolve();
  assert.deepEqual(data.photos, { images: [] });
});

test("all optional deadlines are cleaned up when essential startup fails", async (t) => {
  const active = new Set();
  const setTimer = globalThis.setTimeout;
  const clearTimer = globalThis.clearTimeout;
  t.mock.method(globalThis, "setTimeout", (callback, delay) => {
    const id = setTimer(callback, delay);
    active.add(id);
    return id;
  });
  t.mock.method(globalThis, "clearTimeout", (id) => {
    active.delete(id);
    return clearTimer(id);
  });
  await assert.rejects(
    loadBootstrapData(async (url) => {
      if (url.endsWith("manifest.json")) throw new Error("essential failed");
      if (url in assets) return structuredClone(assets[url]);
      return new Promise(() => {});
    }),
    /essential failed/,
  );
  assert.equal(active.size, 0);
});

test("malformed optional geometry is rejected before reaching the scene", async () => {
  const damaged = {
    "/data/exterior-context.json": { campusId: "v-78", roads: {} },
    "/data/exterior-shells.json": { campuses: { "v-78": {} } },
    "/data/exterior-hall.json": { campusId: "v-78", lowPolygon: {} },
    "/data/exterior-special.json": { campusId: "v-78", features: {} },
    "/data/facade-style.json": { roofFeatures: {} },
  };
  const data = await loadBootstrapData(async (url) =>
    structuredClone(assets[url] ?? damaged[url] ?? { images: [] }),
  );
  assert.deepEqual(data.unavailable.sort(), [
    "exterior",
    "facadeStyle",
    "hall",
    "nearbyRoads",
    "special",
  ]);
  assert.deepEqual(data.exterior, { campuses: {} });
  assert.equal(data.search.length, 2659);
});

const footprint = {
  points: [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ],
  holes: [],
};
function overviewHarness() {
  const floor = {
    id: "v-78-floor1",
    level: 1,
    footprints: [footprint],
    polygons: [{ ...footprint, id: "room", label: "А-101", kind: "room" }],
  };
  const view = Object.assign(Object.create(AtlasScene.prototype), {
    model: new THREE.Group(),
    context: new THREE.Group(),
    selection: new THREE.Group(),
    hover: new THREE.Group(),
    renderer: { shadowMap: {} },
    labelLayer: { replaceChildren() {} },
    campus: { id: "v-78" },
    floors: [floor],
    floorHeight: 3.6,
    wallHeight: 2.7,
    buildingCenters: {},
    callbacks: {},
    addLabel() {
      return {};
    },
    fit() {},
    applyTheme() {},
    refreshRoute() {},
  });
  return { view, floor };
}

test("damaged exterior, special, hall or facade falls back to plans and keeps indoor rooms selectable", () => {
  const exterior = {
    campuses: {
      "v-78": {
        shells: [{ ...footprint, height: 3.6 }],
        facadeBands: [],
      },
    },
  };
  for (const damaged of [
    { exterior: { campuses: { "v-78": {} } } },
    { special: { campusId: "v-78", features: {} } },
    {
      hall: { campusId: "v-78", lowPolygon: footprint, volumePolygons: [null] },
    },
    { style: { roofFeatures: {} } },
  ]) {
    const { view, floor } = overviewHarness();
    view.setExterior(
      damaged.exterior ?? exterior,
      damaged.style,
      damaged.hall,
      damaged.special,
    );
    try {
      assert.doesNotThrow(() => view.setOverview());
      assert.ok(
        view.model.children.some((mesh) => mesh.userData.floor === floor),
        "overview is built from essential floor footprints",
      );
      assert.equal(view.exteriorData["v-78"], null);
      assert.doesNotThrow(() => view.setFloor(floor));
      assert.equal(view.mode, "floor");
      assert.ok(
        view.pickables.some((mesh) =>
          mesh.userData.faceRooms?.some((room) => room.id === "room"),
        ),
      );
    } finally {
      view.clear();
    }
  }
});

test("outdoor views omit surrounding features and merge overlapping 2D floor outlines", () => {
  const { view, floor } = overviewHarness();
  floor.outdoorPolygons = [footprint];
  floor.uncertaintyRegions = [{ ...footprint, kind: "test-area" }];
  view.floors.push({ ...floor, id: "v-78-floor2", level: 2 });
  view.setExterior({ campuses: {} });
  try {
    view.setOverview();
    assert.ok(
      view.model.children.some((mesh) => mesh.userData.floor === floor),
    );
    assert.equal(view.context.children.length, 0);
    view.plan = true;
    view.setOverview();
    assert.equal(view.context.children.length, 0);
    assert.equal(view.pickables[0].geometry.index.count, 6);
    view.setFloor(floor);
    assert.equal(view.mode, "floor");
    assert.ok(
      view.context.children.length,
      "indoor uncertainty remains available",
    );
  } finally {
    view.clear();
  }
});

test("nearby access roads form one untextured, non-pickable mesh outside only", () => {
  const { view, floor } = overviewHarness();
  const sportsFootprint = {
    points: footprint.points.map(([x, z]) => [x + 80, z]),
    holes: [],
  };
  floor.polygons.push({
    ...sportsFootprint,
    id: "v-78--floor-1--6kk",
    center: [85, 5],
    label: "Спортивный зал",
    kind: "room",
  });
  view.setExterior(
    {
      campuses: {
        "v-78": {
          footprints: [footprint, sportsFootprint],
          shells: [footprint, sportsFootprint].map((p) => ({
            ...p,
            height: 3.6,
          })),
          facadeBands: [],
        },
      },
    },
    {},
    null,
    null,
    [
      {
        kind: "service",
        points: [
          [-5, -4],
          [-5, 14],
        ],
        width: 3,
      },
      {
        kind: "service",
        points: [
          [75, 0],
          [75, 12],
        ],
        width: 3,
      },
      {
        kind: "service",
        points: [
          [-9, 6],
          [-1, 6],
        ],
        width: 3,
      },
    ],
  );
  try {
    for (const plan of [true, false]) {
      view.plan = plan;
      view.setOverview();
      assert.equal(view.context.children.length, 1);
      const [roads] = view.context.children;
      assert.equal(roads.material.map, null);
      assert.ok(!view.pickables.includes(roads));
      assert.ok(roads.geometry.index.count > 6);
      roads.geometry.computeBoundingBox();
      assert.ok(roads.geometry.boundingBox.max.x < 20, "rear spur is omitted");
      assert.ok(new THREE.Box3().setFromObject(view.model).max.x >= 90);
    }
    view.setFloor(floor);
    assert.equal(view.context.children.length, 0);
  } finally {
    view.clear();
  }
});
