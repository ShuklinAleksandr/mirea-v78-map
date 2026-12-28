import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load, campuses } from "../scripts/vr-audit/maps.mjs";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { indoorOpenings, streetThreshold } from "../src/map/indoor-scale.js";
import {
  getStairDisplayCutouts,
  withStairDisplayCutouts,
} from "../src/map/stairs.js";
import { getStairPartitionView } from "../src/map/stair-partitions.js";
import { rightStairWindow } from "../src/map/library-stair.js";
import { getIndoorDisplayGeometry } from "../src/map/indoor-overrides.js";
import { createIndoorHallDetails } from "../src/map/hall.js";
import { iStairScreen } from "../src/map/i-hall.js";
import { visibleBatches } from "../src/map/view-batches.js";

function assembled(f) {
  const display = getIndoorDisplayGeometry(f);
  const { walls } = getStairPartitionView({ ...f, walls: display.walls });
  const drawn = iStairScreen(
    f,
    indoorOpenings(streetThreshold(f, walls), display.doors, f.id),
  );
  const cutouts = getStairDisplayCutouts(f);
  return createCampusInterior(
    {
      ...f,
      ...drawn,
      floorRise: 3.6,
      stairBuffets: createIndoorHallDetails(f, display).userData.buffets,
      entranceLayout: display.entrance,
      stairWindow: rightStairWindow(f, drawn.walls),
    },
    undefined,
    f.polygons.map((p) => withStairDisplayCutouts(p, cutouts, new Set())),
  );
}
function measure(group) {
  let batches = 0,
    triangles = 0;
  group.traverse((o) => {
    if (!o.isInstancedMesh) return;
    assert.ok(o.count <= o.instanceMatrix.count);
    if (o.instanceColor) assert.ok(o.count <= o.instanceColor.count);
    batches++;
    triangles +=
      (o.count *
        (o.geometry.index?.count ?? o.geometry.attributes.position.count)) /
      3;
  });
  return [batches, triangles];
}
function focus(group) {
  const update = visibleBatches(group);
  return (x, z, radius = 5, modest = false) => {
    const camera = new THREE.OrthographicCamera(
      -radius,
      radius,
      radius,
      -radius,
      0.1,
      80,
    );
    const target = new THREE.Vector3(x, 0, z);
    camera.up.set(0, 0, -1);
    camera.position.set(x, 18, z);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    update(camera, target, modest);
    const origin = new THREE.Vector3(),
      v = new THREE.Vector3(),
      matrix = new THREE.Matrix4();
    let fine = [],
      chairs = [];
    group.traverse((mesh) => {
      if (
        !mesh.isInstancedMesh ||
        !["box-stone", "classroom-seats"].includes(mesh.name)
      )
        return;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        origin.setFromMatrixPosition(matrix);
        if (Math.abs(origin.x - x) > radius || Math.abs(origin.z - z) > radius)
          continue;
        v.setFromMatrixScale(matrix);
        if (
          Math.abs(v.x - 0.445) < 0.00001 &&
          Math.abs(v.y - 0.07) < 0.00001 &&
          Math.abs(v.z - 0.45) < 0.00001
        )
          chairs.push(origin.toArray());
        if (Math.max(v.x, v.y, v.z) < 0.43) fine.push(origin.toArray());
      }
    });
    return { chairs, fine, stats: measure(group) };
  };
}

test("The reviewed interiors on all floors respect the instancing limits with the survey adapters active", () => {
  let count = 0;
  for (const campus of campuses) {
    const { floors } = load(campus);
    for (const f of floors) {
      const [b, t] = measure(createCampusInterior(f));
      assert.ok(b <= 12 && t <= 116000, f.id + " " + [b, t]);
      count++;
    }
  }
  assert.equal(count, 23);
});
test("On the full A2 sheet the detailed labs, ordinary seats and supports return after a visit to a different wing", () => {
  const group = assembled(load("v-78").floors[2]);
  const pick = focus(group);
  for (const modest of [true, false]) {
    const overview = () => {
      const {
        stats: [b, t],
      } = pick(50, -24, 349, modest);
      assert.ok(b <= 12 && t <= 116000);
    };
    overview();
    const first = pick(128.48, 16.12, 3.8, modest);
    assert.equal(first.chairs.length, 19);
    assert.ok(first.fine.length >= 38);
    assert.ok(pick(18.73, -2.81, 5, modest).chairs.length > 38);
    assert.ok(pick(9.4, 1.22, 5, modest).chairs.length > 29);
    const lab = pick(-32.37, -54.14, 5, modest);
    assert.ok(lab.fine.length > 160);
    assert.ok(pick(226, 18, 5, modest).fine.length > 209);
    assert.ok(pick(-13, -58, 5, modest).fine.length > 117);
    assert.deepEqual(pick(-32.37, -54.14, 5, modest), lab);
    overview();
    assert.deepEqual(pick(128.48, 16.12, 3.8, modest), first);
  }
});

test("The V86 inset and museum recover the small fittings after switching sites without losing seats on modest screens", () => {
  const group = assembled(load("v-86").floors[1]);
  const pick = focus(group);
  for (const modest of [true, false]) {
    const points = [
      [-0.8, 50.83, 2.51],
      [4.2, 50.89, 2.34],
      [-93, -0.3, 2.4],
      [-87.16, -17, 4.2],
    ];
    const views = () =>
      points.map(([x, z, r]) => {
        const view = pick(x, z, r, modest);
        assert.ok(view.fine.length > 20, [x, z, view.fine.length].join(" "));
        assert.ok(view.stats[0] <= 12 && view.stats[1] <= 116000);
        return view.fine.map((q) => q.join(" ")).sort();
      });
    const first = views();
    assert.deepEqual(views(), first);
  }
});

test("Б2 и И1 · полная карта сохраняет предел и возвращает приборы после смены корпуса", () => {
  const { floors, places } = load("v-78");
  // These physical floors share one drawing. Include the stair and hall
  // fittings that aren't present in a single-room cutaway.
  const sheet = floors.find((f) => f.id === "v-78-floor1");
  const pick = focus(assembled(sheet));
  const points = [
    ["Б-217", 350],
    ["Б-202", 210],
    ["Б-210", 180],
    ["Б-215", 105],
    ["ВСЦМ", 130],
  ].map(([label, minimum]) => [
    places.find((p) => p.floorId === sheet.id && p.label === label).center,
    minimum,
  ]);
  for (const modest of [true, false]) {
    const visit = () => {
      const {
        stats: [batches, triangles],
      } = pick(51, -2, 340, modest);
      assert.ok(batches <= 12 && triangles <= 116000);
      return points.map(([center, minimum]) => {
        const { fine } = pick(...center, 4, modest);
        assert.ok(fine.length >= minimum, center.join(" "));
        return fine.map((p) => p.join(" ")).sort();
      });
    };
    assert.deepEqual(visit(), visit());
  }
});
