import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { bioRoom } from "../src/data/t119.js";
import { t310, t310Fixtures } from "../src/data/t310.js";
import { tPairRooms } from "../src/data/t-pair.js";
import { kClasses } from "../src/data/k-classes.js";
import { catalysisRooms } from "../src/data/catalysis.js";
import { bioDetail } from "../src/map/t119.js";
import { t310Detail } from "../src/map/t310.js";
import { tPairDetail } from "../src/map/t-pair.js";
import { kClassesDetail } from "../src/map/k-classes.js";
import { catalysisDetail } from "../src/map/catalysis.js";
import { radioRooms, assemblyRoom } from "../src/data/radio-labs.js";
import { radioDetail } from "../src/map/radio-labs.js";
import { geoRoom } from "../src/data/b217.js";
import { geoDetail } from "../src/map/b217.js";
import { situationRoom } from "../src/data/situation-centre.js";
import { situationDetail } from "../src/map/situation-centre.js";
import { laserRoom } from "../src/data/v316.js";
import { gIds } from "../src/data/g322.js";
import { gFixtures } from "../src/data/g322-furniture.js";
import { digitalObstacles, digitalRoom, sectors } from "../src/data/g302.js";
import { lab313 } from "../src/data/d-class.js";
import { digitalDetail } from "../src/map/g302.js";
import { g322Detail } from "../src/map/g322.js";
import { dClassDetail } from "../src/map/d-class.js";
import { laserDetail } from "../src/map/v316.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { physicalRooms } from "../src/data/o-physical.js";
import { analysisRooms } from "../src/data/o-analysis.js";
import { oUpperRooms } from "../src/data/o-upper.js";
import { oLabs } from "../src/data/o-labs.js";
import { computersRooms } from "../src/data/o-computers.js";
import { physicalDetail } from "../src/map/o-physical.js";
import { analysisDetail } from "../src/map/o-analysis.js";
import { oUpperDetail } from "../src/map/o-upper.js";
import { oLabDetail } from "../src/map/o-labs.js";
import { computersDetail } from "../src/map/o-computers.js";
import { altairGround } from "../src/data/altair-fixtures.js";
import { altairUpper } from "../src/data/altair-classes.js";
import { altairLabDetail } from "../src/map/altair-labs.js";
import { altairClassDetail } from "../src/map/altair-classes.js";
import { printRoom } from "../src/data/stromynka-printers.js";
import {
  printerDetail,
  printerInterior,
} from "../src/map/stromynka-printers.js";
import { vrRoom } from "../src/data/stromynka-vr.js";
import { vrBayDetail } from "../src/map/stromynka-vr.js";
import { sClasses } from "../src/data/stromynka-classes.js";
import { classDetail } from "../src/map/stromynka-classes.js";
import { forensicRoom } from "../src/data/stromynka-399.js";
import { forensicDetail } from "../src/map/stromynka-399.js";
import { electronicsRooms } from "../src/data/stromynka-electronics.js";
import { electronicsDetail } from "../src/map/stromynka-electronics.js";
import { instrumentRooms } from "../src/data/stromynka-instruments.js";
import { instrumentDetail } from "../src/map/stromynka-instruments.js";
import { sLabRooms } from "../src/data/stromynka-labs.js";
import { sLabDetail } from "../src/map/stromynka-labs.js";
import { materialsRooms } from "../src/data/stromynka-materials.js";
import { materialsDetail } from "../src/map/stromynka-materials.js";
import { limitPlanDetail, planFrame } from "../src/map/equipment-plan.js";
import {
  polymerDetail,
  polymerLayouts,
} from "../src/map/pirogovskaya-machines.js";

test("2D. Мелкие штрихи появляются при приближении и снова пропадают на общем плане", () => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(new Float32Array(24), 3),
  );
  const renderer = { domElement: { clientHeight: 600, height: 1800 } };
  const camera = new THREE.OrthographicCamera(-50, 50, 30, -30);
  for (const [zoom, count] of [
    [1, 0],
    [2, 8],
    [4, 8],
    [1.999, 0],
  ]) {
    camera.zoom = zoom;
    limitPlanDetail(renderer, null, camera, geo);
    assert.deepEqual(geo.drawRange, { start: 0, count });
  }
  camera.zoom = 2;
  renderer.domElement.clientHeight = 300;
  limitPlanDetail(renderer, null, camera, geo);
  assert.equal(geo.drawRange.count, 0);
  limitPlanDetail(renderer, null, new THREE.PerspectiveCamera(), geo);
  assert.equal(geo.drawRange.count, 0);
});

test("2D. Поворот значков повторяет локальную систему координат модели", () => {
  const strokes = [];
  const { line } = planFrame(strokes, 8, 21, -0.75);
  line(-1.5, 0.6, 2, 1.7);
  const transform = new THREE.Matrix4()
    .makeRotationY(-0.75)
    .setPosition(8, 0, 21);
  assert.deepEqual(strokes, [
    ...new THREE.Vector3(-1.5, 0.146, 0.6).applyMatrix4(transform).toArray(),
    ...new THREE.Vector3(2, 0.146, 1.7).applyMatrix4(transform).toArray(),
  ]);
});

test("МП-1. Детали семи лабораторий не пересекают проходы и не дублируют чужие планы", () => {
  const { floors } = load("mp-1");
  const floor = floors.find((f) => f.level === 1);
  const rooms = polymerLayouts(floor);
  assert.equal(rooms.length, 7);
  let count = 0;
  for (const { id, label, places } of rooms) {
    const p = floor.polygons.find((a) => a.id === id);
    const strokes = polymerDetail({ ...floor, polygons: [p] });
    assert.ok(strokes.length >= 30 * 6, label);
    assert.equal(strokes.length % 6, 0);
    for (let j = 0; j < strokes.length; j += 6) {
      const [x, y, z, u, h, v] = strokes.slice(j, j + 6);
      assert.equal(y, 0.146);
      assert.equal(h, 0.146);
      assert.ok(Math.hypot(u - x, v - z) > 0.01, label);
      const owners = places.filter((item) => {
        const cos = Math.cos(item.a),
          sin = Math.sin(item.a);
        return [
          [x, z],
          [u, v],
        ].every(([X, Z]) => {
          const dx = X - item.x,
            dz = Z - item.z;
          return (
            Math.abs(dx * cos - dz * sin) <= item.w / 2 + 1e-8 &&
            Math.abs(dx * sin + dz * cos) <= item.d / 2 + 1e-8
          );
        });
      });
      assert.equal(owners.length, 1, [label, x, z, u, v].join(" "));
      count++;
    }
    assert.deepEqual(
      polymerDetail({ ...floor, polygons: [{ ...p, center: [0, 0] }] }),
      [],
    );
  }
  assert.equal(count, polymerDetail(floor).length / 6);
  assert.ok(count >= 452);
  assert.deepEqual(
    polymerDetail({
      ...floor,
      polygons: floor.polygons.filter((p) => p.label === "Б-106"),
    }),
    [],
  );
  for (const other of floors)
    if (other.id !== floor.id) assert.deepEqual(polymerDetail(other), []);
});

function contains(points, x, z) {
  // The footprint may be a rotated slab or a polygonal disc.
  let sign = 0;
  for (let i = 0; i < points.length; i++) {
    const [a, b] = points[i],
      [c, d] = points[(i + 1) % points.length];
    const cross = (x - a) * (d - b) - (z - b) * (c - a);
    if (Math.abs(cross) < 1e-8) continue;
    if (sign * cross < 0) return false;
    sign = Math.sign(cross);
  }
  return !!sign;
}

test("Стромынка. На четырёх этажах детали ограничены контурами оборудования в 19 залах", () => {
  const { floors } = load("s-20");
  const areas = [
    [printerDetail, [printRoom]],
    [vrBayDetail, [vrRoom]],
    [classDetail, sClasses],
    [forensicDetail, [forensicRoom]],
    [electronicsDetail, electronicsRooms],
    [instrumentDetail, instrumentRooms],
    [sLabDetail, sLabRooms],
    [materialsDetail, materialsRooms],
  ];
  const covered = new Set();
  for (const [get, rooms] of areas)
    for (const floor of floors) {
      assert.deepEqual(get({ ...floor, polygons: [] }), []);
      const strokes = get(floor);
      const present = rooms.filter((r) =>
        floor.polygons.some((p) => p.id === r.id),
      );
      if (!present.length) assert.deepEqual(strokes, []);
      const fixtures = present
        .flatMap((r) => r.fixtures)
        .filter((o) => o.type !== "heat");
      assert.equal(strokes.length % 6, 0, get.name);
      for (let i = 0; i < strokes.length; i += 6) {
        const [x, y, z, u, h, v] = strokes.slice(i, i + 6);
        assert.equal(y, 0.146);
        assert.equal(h, 0.146);
        assert.ok(Math.hypot(u - x, v - z) > 0.01, get.name);
        const owners = fixtures.filter(
          (a) => contains(a.points, x, z) && contains(a.points, u, v),
        );
        assert.equal(owners.length, 1, [get.name, x, z, u, v].join(" "));
        covered.add(owners[0].areaId);
      }
      for (const r of present) assert.ok(covered.has(r.id), r.id);
    }
  assert.equal(covered.size, 19);
});

test("185. Корпуса, направляющие и катушки 3D-принтеров остаются над рабочими островками", () => {
  const { floors } = load("s-20");
  const groups = new Set(["press", "mill", "resin", "filament", "black"]);
  const items = printRoom.fixtures.filter((o) => groups.has(o.type));
  const checked = new Set();
  let owner;
  function inside(x, z) {
    if (!owner) return;
    assert.ok(contains(owner.points, x, z), [owner.type, x, z].join(" "));
    checked.add(owner.type);
  }
  function corners(x, z, w, d, a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (const i of [-w / 2, w / 2])
      for (const j of [-d / 2, d / 2])
        inside(x + i * c + j * s, z + j * c - i * s);
  }
  // The actual instance transforms, including rotated spools. Assign boxes
  // only after fixtureFrame registers the matching worktop centre.
  const kit = { shade() {}, box() {}, dot() {}, round() {}, beam() {} };
  const fittings = {
    shade(x, z) {
      owner = items.find((o) => {
        const [u, v] = printRoom.point([(o.x + o.u) / 2, (o.z + o.v) / 2]);
        return Math.hypot(u - x, v - z) < 1e-5;
      });
    },
    box(x, y, z, w, h, d, color, angle) {
      corners(x, z, w, d, angle);
    },
    round(x, y, z, r) {
      corners(x, z, r * 2, r * 2, printRoom.angle);
    },
    dot(x, y, z, r, color, angle, depth) {
      corners(x, z, 2 * r, depth, angle);
    },
    beam(a, b, w) {
      for (const [x, , z] of [a, b]) corners(x, z, w, w, printRoom.angle);
    },
  };
  printerInterior(kit, floors[0], () => {}, { fittings: () => fittings });
  assert.deepEqual(checked, groups);
});

// Check each area alone as well as a whole floor. A stroke extending
// across an aisle or borrowing its neighbour's fixture must fail.
function checkPlans(floors, get, rooms) {
  const seen = new Set();
  let total = 0;
  for (const floor of floors) {
    assert.deepEqual(get({ ...floor, polygons: [] }), []);
    let count = 0;
    for (const r of rooms) {
      const shape = floor.polygons.find((p) => p.id === r.id);
      if (!shape) continue;
      const strokes = get({ ...floor, polygons: [shape] });
      assert.ok(strokes.length > 0, r.id);
      assert.equal(strokes.length % 6, 0, r.id);
      for (let j = 0; j < strokes.length; j += 6) {
        const [x, y, z, u, h, v] = strokes.slice(j, j + 6);
        assert.equal(y, 0.146);
        assert.equal(h, 0.146);
        assert.ok(Math.hypot(u - x, v - z) > 0.01, r.id);
        const owners = r.fixtures.filter(
          (a) => contains(a.points, x, z) && contains(a.points, u, v),
        );
        // In О-101 and О-137 a seat is tucked under the bench. Only
        // the side of the instrument directly above can belong to both.
        if (get === physicalDetail && owners.length === 2) {
          assert.deepEqual(
            owners.map((a) => a.type),
            ["island", "stools"],
          );
          assert.ok(Math.abs(Math.hypot(u - x, v - z) - 0.309) < 1e-8);
        } else assert.equal(owners.length, 1, [r.id, x, z, u, v].join(" "));
        count++;
      }
      seen.add(r.id);
    }
    assert.equal(get(floor).length, count * 6, floor.id);
    total += count;
  }
  assert.equal(seen.size, rooms.length);
  return total;
}

test("Альтаир. Места в 11 классах и приборы в 11 лабораториях совпадают со своими контурами", () => {
  const { floors } = load("v-86");
  assert.equal(altairGround.length, 11);
  assert.equal(altairUpper.length, 11);
  assert.ok(checkPlans(floors, altairLabDetail, altairGround) >= 1000);
  assert.ok(checkPlans(floors, altairClassDetail, altairUpper) >= 1371);
  for (const floor of floors) {
    const stale = { ...floor, altairRooms: false };
    assert.deepEqual(altairClassDetail(stale), []);
    assert.deepEqual(altairLabDetail(stale), []);
  }
});

test("Альтаир 101. Оба корпуса тренажёров остаются в пределах исходных площадок", () => {
  const floor = load("v-86").floors.find((f) => f.level === 1);
  const scene = createCampusInterior(floor);
  const mesh = scene.getObjectByName("Альтаир 101 · кабины тренажёров");
  assert.ok(mesh?.isMesh);
  const { position, normal } = mesh.geometry.attributes;
  const rigs = altairGround[0].fixtures.filter(
    (p) => p.type === "sphere" || (p.type === "racer" && p.index === 1),
  );
  assert.equal(rigs.length, 2);
  const seen = new Set();
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = new THREE.Vector3()
      .fromBufferAttribute(position, i)
      .toArray();
    assert.ok(y > 0 && y < 2.2);
    const rig = rigs.find((p) => contains(p.points, x, z));
    assert.ok(rig, [x, y, z].join(" "));
    assert.ok(
      Number.isFinite(
        new THREE.Vector3().fromBufferAttribute(normal, i).length(),
      ),
    );
    seen.add(rig.type);
  }
  assert.equal(seen.size, 2);
});
test("Корпус О. Десять помещений на четырёх этажах, включая оба компьютерных класса", () => {
  const { floors } = load("v-86");
  const views = [
    [computersDetail, computersRooms],
    [physicalDetail, physicalRooms],
    [analysisDetail, analysisRooms],
    [oLabDetail, oLabs],
    [oUpperDetail, oUpperRooms],
  ];
  for (const [get, rooms] of views) {
    assert.equal(rooms.length, 2);
    assert.ok(checkPlans(floors, get, rooms) > 0);
  }
  const fifth = floors.find((f) => f.level === 5);
  for (const room of computersRooms) {
    const strokes = computersDetail({
      ...fifth,
      polygons: fifth.polygons.filter((p) => p.id === room.id),
    });
    const seats = room.fixtures.filter(
      (o) => o.type === "seat" || o.type === "spare",
    ).length;
    // Each screen and keyboard uses five lines. Stacked seats get one footprint.
    assert.equal(strokes.length / 6, 27 * 5 + seats * 4);
  }
});
test("Корпуса Т, К, С. Проверка рабочих мест по отдельным контурам, без смещения в галерею", () => {
  const { floors } = load("v-86");
  const lab310 = { id: t310, fixtures: t310Fixtures };
  const views = [
    [bioDetail, [bioRoom]],
    [tPairDetail, tPairRooms],
    [t310Detail, [lab310]],
    [kClassesDetail, kClasses],
    [catalysisDetail, [catalysisRooms[0]]],
  ];
  let total = 0;
  for (const [get, rooms] of views) total += checkPlans(floors, get, rooms);
  assert.ok(total >= 1014);
  const [a, b] = kClasses;
  assert.equal(a.desks.filter((p) => p.pc).length, 0);
  assert.equal(b.desks.filter((p) => p.pc).length, 10);
});
test("Вернадского, 78. Приборы В-316, рабочие места Д-313 и семи участков Г-322 остаются внутри своих групп", () => {
  const { floors } = load("v-78");
  const floor = floors.find((f) => f.id === "v-78-floor2");
  const area = (id) => ({
    id,
    fixtures: floor.fixedObstacles.filter((a) => a.areaId === id),
  });
  const parts = Object.keys(gFixtures).map((k) => area(gIds[k]));
  assert.equal(parts.length, 7);
  assert.ok(checkPlans(floors, laserDetail, [laserRoom]) >= 108);
  assert.equal(
    checkPlans(floors, dClassDetail, [area(lab313)]),
    25 * 5 + 28 * 4,
  );
  assert.ok(checkPlans(floors, g322Detail, parts) >= 663);
  assert.deepEqual(
    g322Detail({
      ...floor,
      polygons: floor.polygons.filter((p) => p.id === gIds.A1),
    }),
    [],
  );
});

test("Г-302. Один сектор без монитора, каждый стул в своей группе и проходы вдоль колонн свободны", () => {
  const { floors } = load("v-78");
  const floor = floors.find((f) => f.id === "v-78-floor2");
  const strokes = digitalDetail(floor);
  assert.equal(sectors.length, 24);
  assert.equal(sectors.filter((a) => a.display).length, 23);
  assert.equal(strokes.length / 6, 24 * 4 + 23 * 5);
  assert.deepEqual(digitalDetail({ ...floor, polygons: [] }), []);
  assert.deepEqual(digitalDetail({ ...floor, g302: false }), []);
  const groups = digitalObstacles.filter((p) =>
    ["cluster", "bay"].includes(p.type),
  );
  const counts = groups.map(() => 0);
  // These are concave. Sample along the line, not just its end points.
  for (let i = 0; i < strokes.length; i += 6) {
    const [x, y, z, u, h, v] = strokes.slice(i, i + 6);
    assert.equal(y, 0.146);
    assert.equal(h, 0.146);
    const fitted = groups.filter((p) =>
      [0, 0.25, 0.5, 0.75, 1].every((t) =>
        inside([x + (u - x) * t, z + (v - z) * t], p),
      ),
    );
    assert.equal(fitted.length, 1);
    counts[groups.indexOf(fitted[0])]++;
  }
  assert.deepEqual(counts, [54, 54, 54, 22, 27]);
});

test("Б-202, Б-210, Б-215 и Б-412. Видимые штрихи принадлежат одной рабочей группе", () => {
  const { floors } = load("v-78");
  assert.equal(
    checkPlans(floors, radioDetail, [...radioRooms, assemblyRoom]),
    1366 + 418,
  );
});
test("Б-217. Детали плана совпадают с контурами оборудования лаборатории ГИС", () => {
  const { floors } = load("v-78");
  assert.equal(checkPlans(floors, geoDetail, [geoRoom]), 707);
});

test("И1. Все детали ВСЦМ на плане умещаются в тех же контурах, что и оборудование зала", () => {
  const { floors } = load("v-78");
  assert.equal(checkPlans(floors, situationDetail, [situationRoom]), 504);
});
