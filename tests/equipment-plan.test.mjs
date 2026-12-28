import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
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
