import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { pirogovskayaRoom } from "../src/data/pirogovskaya-labs.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { classroomKind } from "../src/map/classroom-layout.js";
import {
  polymerLayouts,
  polymerPlan,
} from "../src/map/pirogovskaya-machines.js";

const { floors, places } = load("mp-1");
const floor = floors.find((f) => f.level === 1);
const layouts = polymerLayouts(floor);
const polygon = (label) => floor.polygons.find((p) => p.label === label);
function footprint(points) {
  const x = points.map((p) => p[0]),
    z = points.map((p) => p[1]);
  return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
}
const apart = ([x, z, X, Z], [u, v, U, V]) =>
  X <= u + 1e-6 || U <= x + 1e-6 || Z <= v + 1e-6 || V <= z + 1e-6;
test("МП-1. Все 75 групп оборудования и отделки внутри контуров. Доступ от пяти отметок свободен", () => {
  assert.deepEqual(
    Object.fromEntries(layouts.map((r) => [r.label, r.places.length])),
    {
      "А-110": 6,
      "А-111": 5,
      "А-150": 10,
      "А-153": 22,
      "А-154": 19,
      "Б-105": 6,
      "Б-115": 7,
    },
  );
  let marks = 0;
  for (const r of layouts) {
    const p = polygon(r.label);
    assert.equal(p.id, r.id);
    assert.equal(classroomKind(p), null);
    const obstacles = [];
    for (const item of r.places) {
      const rect = footprint(item.points);
      assert.ok(
        Math.abs((rect[2] - rect[0]) * (rect[3] - rect[1]) - item.w * item.d) <
          1e-7,
      );
      for (const [x, z] of item.points)
        for (const [dx, dz] of [
          [0.09, 0],
          [-0.09, 0],
          [0, 0.09],
          [0, -0.09],
        ])
          assert.ok(inside([x + dx, z + dz], p), r.label + " " + item.type);
      for (const other of obstacles)
        assert.ok(apart(rect, other), r.label + " " + item.type);
      obstacles.push(rect);
    }
    for (const {
      normal: [dx, dz],
      front: [x, z],
    } of floor.printedThresholds.filter((t) => t.roomId === r.id)) {
      marks++;
      const aisle = footprint([
        [x + 0.26 * dz, z - 0.26 * dx],
        [x - 0.26 * dz - 1.18 * dx, z + 0.26 * dx - 1.18 * dz],
      ]);
      for (const other of obstacles)
        assert.ok(apart(aisle, other), r.label + " " + other);
      assert.ok(inside([x - dx, z - dz], p));
    }
    if (r.label === "А-154") {
      const [x, z] = p.center;
      for (const [a, b, c, d] of [
        [-5.06, 5.91, 1.94, 6.52],
        [-1.95, -3.61, -1.34, 6.31],
        [1.34, -3.61, 1.95, 6.31],
        [-1.95, -3.38, 1.95, -2.77],
      ]) {
        for (const other of obstacles)
          assert.ok(
            apart([x + a, z + b, x + c, z + d], other),
            "А-154 " + other,
          );
      }
    }
  }
  assert.equal(marks, 5);
  assert.ok(polymerPlan(floor).length >= 60 * 24);
});

test("МП-1. Настоящие экземпляры 3D остаются в лабораториях, включая наклонные стенки зонтов и вальцы", () => {
  const matrix = new THREE.Matrix4(),
    point = new THREE.Vector3();
  let total = 0;
  for (const r of layouts) {
    const p = polygon(r.label);
    const group = createCampusInterior({
      ...floor,
      polygons: [p],
      walls: [],
      doors: [],
      markers: [],
      printedThresholds: [],
    });
    let count = 0;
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
              assert.ok(
                inside([point.x, point.z], p),
                r.label + " " + obj.name + " " + i + " " + point.toArray(),
              );
            }
        count++;
      }
    }
    assert.ok(count > 25, r.label);
    total += count;
  }
  assert.ok(total > 1200, String(total));
});

test("МП-1. Поиск по признакам сохраняет разные номера при конфликтующих подписях и пропускает чужие контуры", () => {
  const list = places.map((p) => presentPlaceIdentity(p));
  for (const [query, label] of [
    ["Вулканизация", "А-154"],
    ["Разрывные машины", "А-153"],
    ["Клеи и герметики", "А-150"],
    ["Винтовые прессы", "А-110"],
    ["MonTech", "А-111"],
    ["Класс 3D-печати", "Б-115"],
    ["Экструдеры", "Б-105"],
    ["Деревянная кафедра", "А-61"],
    ["Белая кафедра", "А-63"],
  ]) {
    const results = findPlaces(list, { query });
    assert.deepEqual(
      results.map((r) => r.label),
      [label],
    );
    assert.equal(results[0].id, places.find((p) => p.label === label).id);
    assert.equal(placeDescription(results[0]), results[0].photoHint);
  }
  for (const query of ["А-110", "А-111", "А-151", "А-152", "Б-105", "Б-106"]) {
    assert.equal(findPlaces(list, { query })[0].id, polygon(query).id);
  }
  for (const label of ["А-151", "А-152"])
    assert.equal(pirogovskayaRoom(polygon(label)), null);
  const b = polygon("Б-106");
  assert.equal(classroomKind(b), null);
  assert.equal(polymerPlan({ ...floor, polygons: [b] }), null);
  assert.match(
    placeDescription(list.find((p) => p.id === b.id)),
    /не подтверждены/,
  );
  const p = polygon("А-154");
  for (const stale of [
    { points: polygon("А-153").points },
    { center: [0, 0] },
    { floorId: "mp-1-floor2" },
    { building: "Б" },
    { campusId: "v-86" },
    { label: "А-152" },
  ]) {
    assert.equal(
      polymerPlan({ ...floor, polygons: [{ ...p, ...stale }] }),
      null,
    );
  }
  assert.deepEqual(polymerLayouts({ ...floor, id: "v-86-floor1" }), []);
});

test("А-154 · под трубами каждый предмет находится в своём контуре, оба прохода свободны", () => {
  const p = polygon("А-154");
  const layout = layouts.find((q) => q.id === p.id);
  const group = createCampusInterior({
    ...floor,
    polygons: [p],
    walls: [],
    doors: [],
    markers: [],
    printedThresholds: [],
  });
  const matrix = new THREE.Matrix4(),
    counts = {};
  for (const m of group.children) {
    if (!m.isInstancedMesh || m.name === "Тени у пола") continue;
    m.geometry.computeBoundingBox();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix);
      const { min, max } = m.geometry.boundingBox.clone().applyMatrix4(matrix);
      // Overhead ducts span multiple equipment footprints by design.
      if (min.y > 2.7) continue;
      const owner = layout.places.find((o) => {
        const [x, z, u, v] = footprint(o.points);
        return (
          min.x >= x - 1e-5 &&
          max.x <= u + 1e-5 &&
          min.z >= z - 1e-5 &&
          max.z <= v + 1e-5
        );
      });
      assert.ok(owner, JSON.stringify([min, max]));
      counts[owner.type] = (counts[owner.type] ?? 0) + 1;
    }
  }
  assert.equal(Object.keys(counts).length, 12);
  assert.ok(counts.island >= 200 && counts.mill > 100 && counts.hydraulic > 70);
  assert.equal(counts.panes, 20);
});
