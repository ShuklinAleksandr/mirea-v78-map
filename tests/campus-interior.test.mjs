import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as THREE from "three";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  createCampusInterior,
  studySpace,
} from "../src/map/campus-interior.js";
import { indoorOpenings, streetThreshold } from "../src/map/indoor-scale.js";
import {
  pirogovskayaPassages,
  pirogovskayaRooms,
} from "../src/map/pirogovskaya-passages.js";

const read = (campus, n) =>
  JSON.parse(
    readFileSync(
      new URL(
        "../public/data/campuses/" +
          campus +
          "/" +
          campus +
          "-floor" +
          n +
          ".json",
        import.meta.url,
      ),
    ),
  );
const allFloors = () => {
  const root = new URL("../public/data/campuses/", import.meta.url);
  return ["s-20", "v-86", "mp-1", "v-78"].flatMap((id) =>
    readdirSync(new URL(id + "/", root))
      .filter((name) => name.endsWith(".json"))
      .map((name) => JSON.parse(readFileSync(new URL(id + "/" + name, root)))),
  );
};
const length = ({ a, b }) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test("The schematic MP-1 intersection stays open on both axes, with no change to surveyed walls", () => {
  const floor = read("mp-1", 1);
  const walls = pirogovskayaPassages(floor, floor.walls);
  const crossing = floor.walls.filter(({ a, b }) =>
    [a, b].every(
      ([x, z]) => x >= -1.67 && x <= 2.43 && z >= -42.14 && z <= -38.8,
    ),
  );
  assert.equal(crossing.length, 4);
  assert.ok(crossing.every((w) => !walls.includes(w)));
  for (const override of [
    { campusId: "v-78" },
    { source: { geometryStatus: "surveyed" } },
    { doors: [{}] },
  ]) {
    assert.equal(
      pirogovskayaPassages({ ...floor, ...override }, floor.walls),
      floor.walls,
    );
  }
});
test("All six MP-1 schemes keep the outlines of the rooms, the perimeter and small stair symbols", () => {
  for (let n = 0; n < 6; n++) {
    const floor = read("mp-1", n),
      snapshot = JSON.stringify(floor);
    const kept = new Set(pirogovskayaPassages(floor, floor.walls));
    assert.ok(kept.size > 0.8 * floor.walls.length);
    const named = floor.polygons.filter(
      (p) => p.kind !== "circulation" || p.label,
    );
    const paths = floor.polygons.filter(
      (p) => p.kind === "circulation" && !p.label,
    );
    for (const w of floor.walls) {
      if (kept.has(w)) continue;
      const [x, z] = w.a,
        dx = w.b[0] - x,
        dz = w.b[1] - z;
      for (const side of [-0.001, 0.001]) {
        const q = [
          x + dx / 2 + (side * dz) / length(w),
          z + dz / 2 - (side * dx) / length(w),
        ];
        assert.equal(
          named.some((p) => inside(q, p)),
          false,
        );
        assert.equal(
          paths.some((p) => inside(q, p)),
          true,
        );
      }
    }
    assert.equal(JSON.stringify(floor), snapshot);
  }
});
test("A change of the source coordinates no longer gets the campus-specific opening", () => {
  const s = read("s-20", 1);
  const walls = streetThreshold(s, s.walls);
  assert.equal(walls.length, s.walls.length + 1);
  assert.ok(
    Math.abs(
      s.walls.reduce((sum, w) => sum + length(w), 0) -
        walls.reduce((sum, w) => sum + length(w), 0) -
        2.76,
    ) < 0.002,
  );
  assert.equal(streetThreshold({ ...s, polygons: [] }, s.walls), s.walls);
  const k = read("v-86", 1),
    v = indoorOpenings(k.walls, k.doors, k.id);
  const wide = v.doors.filter(
    (d, i) => length(d) > 1 && length(k.doors[i]) < 0.9,
  );
  assert.deepEqual(
    wide.map((d) => d.id),
    ["v-86-floor1-door-20", "v-86-floor1-door-33"],
  );
  assert.ok(wide.every((d) => Math.abs(length(d) - 2.16) < 0.001));
  const moved = k.doors.map((door) => ({
    ...door,
    a: [door.a[0], door.a[1] + 0.5],
    b: [door.b[0], door.b[1] + 0.5],
  }));
  assert.equal(indoorOpenings(k.walls, moved, k.id).doors[33], moved[33]);
});

const specific = new Set([
  "v-78--floor-1--66f",
  "v-78--floor-1--6ap",
  "v-78--floor-2--a0j",
  "v-86--floor-3--2r3",
  "s-20--floor-0--12i",
  "s-20--floor-1--1yp",
  "v-78-floor1-area-466",
  "v-78-floor2-area-328",
  "v-78--floor-1--6h2",
  "v-78--floor-1--6je",
  "v-78-floor1-area-475",
  "v-78-floor1-area-440",
  "v-78-floor2-area-6",
  "v-78--floor-2--9y7",
  "v-78--floor-2--9yc",
  "s-20--floor-0--10a",
  "s-20--floor-0--10x",
  "s-20--floor-0--12y",
  "s-20--floor-3--3cs",
  "v-86--floor-4--4gb",
  "v-86-floor0-area-39",
  "s-20--floor-0--11j",
  "mp-1-floor1-area-169",
]);
test("The 3D classroom, cafe, wardrobe and lobby models stay within the source rooms, including the angled gallery", () => {
  const matrix = new THREE.Matrix4(),
    point = new THREE.Vector3();
  let count = 0;
  for (const floor of allFloors()) {
    for (const p of floor.polygons) {
      const layout = studySpace(p);
      if (!layout && !specific.has(p.id)) continue;
      if (layout)
        assert.ok(layout.offset - (layout.compact ? 0.56 : 0.71) > 0.67, p.id);
      // Isolate this polygon exactly as a building cutaway would.
      const group = createCampusInterior({
        ...floor,
        polygons: [p],
        doors: [],
        walls: [],
      });
      assert.ok(group, p.id);
      for (const obj of group.children) {
        if (!obj.isInstancedMesh || obj.name === "Тени у пола") continue;
        obj.geometry.computeBoundingBox();
        const { min, max } = obj.geometry.boundingBox;
        for (let i = 0; i < obj.count; i++) {
          obj.getMatrixAt(i, matrix);
          for (const x of [min.x, max.x])
            for (const y of [min.y, max.y])
              for (const z of [min.z, max.z]) {
                point.set(x, y, z).applyMatrix4(matrix);
                if (!inside([point.x, point.z], p))
                  assert.fail(
                    p.id + " " + obj.name + " " + i + " at " + point.toArray(),
                  );
              }
          count++;
        }
      }
    }
  }
  assert.ok(count > 55000);
});
test("All 23 levels use bounded instanced batches, none changes floor data or pick surfaces", () => {
  const floors = allFloors();
  assert.equal(floors.length, 23);
  for (const floor of floors) {
    const before = JSON.stringify(floor);
    const model = createCampusInterior(floor);
    assert.ok(model, floor.id);
    assert.equal(model.userData.routingStatus, "display-only");
    assert.equal(model.userData.approximate, true);
    let batches = 0,
      triangles = 0;
    model.traverse((o) => {
      assert.equal(o.userData.faceRooms, undefined);
      if (!o.isInstancedMesh) return;
      batches++;
      assert.ok(Number.isFinite(o.boundingSphere.radius));
      triangles +=
        (o.count *
          (o.geometry.index?.count || o.geometry.attributes.position.count)) /
        3;
    });
    assert.ok(batches <= 12, floor.id);
    assert.ok(triangles < 120000, floor.id);
    assert.equal(
      createCampusInterior({ ...floor, polygons: [], doors: [], walls: [] }),
      null,
    );
    assert.equal(JSON.stringify(floor), before);
  }
});

test("MP-1 merges only overlapping fragments of one place, preserving hits and IDs", () => {
  let count = 0;
  for (let level = 0; level < 6; level++) {
    const floor = read("mp-1", level);
    const before = JSON.stringify(floor);
    const display = pirogovskayaRooms(floor);
    assert.equal(pirogovskayaRooms(floor), display);
    assert.equal(
      new Set(display.polygons.map((p) => p.id)).size,
      display.polygons.length,
    );
    const parts = new Map();
    for (const p of floor.polygons) {
      if (!parts.has(p.id)) parts.set(p.id, []);
      parts.get(p.id).push(p);
    }
    for (const p of display.polygons) {
      const fragments = parts.get(p.id);
      if (fragments.length === 1) {
        assert.equal(p, fragments[0]);
        continue;
      }
      count++;
      for (const f of fragments) assert.ok(inside(f.center, p), p.id);
    }
    assert.equal(JSON.stringify(floor), before);
  }
  assert.equal(count, 7);
  const floor = read("mp-1", 1),
    p = floor.polygons.find((p) => p.label === "А-142");
  const isolated = { ...p, points: p.points.map(([x, z]) => [x + 20, z]) };
  const another = { ...p, id: "other", roomId: "other" };
  const sample = { ...floor, polygons: [p, another, isolated] };
  assert.equal(pirogovskayaRooms(sample), sample);
});
