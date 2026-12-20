import test from "node:test";
import assert from "node:assert/strict";
import { OrthographicCamera, Vector3 } from "three";
import { campusViewDirection } from "../src/map/silhouette-fit.js";
import {
  shortCampusNames,
  separateCampusBadges,
  prepareCampusLabels,
  positionCampusLabels,
} from "../src/map/campus-labels.js";

test("the overview follows the free aspect ratio continuously between provided bearings", () => {
  const stops = [
    [0.5, [1, 1.3, -0.1]],
    [1.5, [1, 1.1, 0.7]],
  ];
  assert.deepEqual(campusViewDirection(stops, 0.4), stops[0][1]);
  assert.deepEqual(campusViewDirection(stops, 3), stops[1][1]);
  const mid = campusViewDirection(stops, 1);
  assert.ok(mid.every((value, i) => Math.abs(value - [1, 1.2, 0.3][i]) < 1e-8));
  const classic = { wide: [0, 1, 1], tall: [1, 1, 0] };
  assert.equal(campusViewDirection(classic, 1), classic.wide);
  assert.equal(campusViewDirection(classic, 0.6), classic.tall);
  assert.equal(campusViewDirection(null, 1), null);
});

test("campus badges wait for stable clearance before restoring full names", () => {
  const pair = [
    { x: 0, y: 0, nameWidth: 72 },
    { x: 85, y: 0, nameWidth: 90 },
  ];
  assert.equal(shortCampusNames(pair, false), false);
  assert.equal(shortCampusNames(pair, true), true);
  pair[1].x -= 2;
  assert.equal(shortCampusNames(pair, false), true);
  pair[1].y = 58;
  assert.equal(shortCampusNames(pair, true), false);
});

test("adjacent V-86 labels stay within reach of their anchors and preserve distinct hit areas", () => {
  const projected = [
    [240, 333],
    [185, 372],
    [192, 279],
    [141, 340],
    [97, 358],
    [192, 444],
    [143, 410],
    [239, 426],
    [246, 379],
  ].map(([x, y]) => ({ x, y, w: 44, h: 44 }));
  const anchors = projected.map(({ x, y }) => [x, y]);
  separateCampusBadges(projected);
  for (const [i, p] of projected.entries()) {
    assert.deepEqual([p.x, p.y], anchors[i]);
    assert.ok(Math.max(Math.abs(p.dx), Math.abs(p.dy)) <= 16);
    for (const q of projected.slice(i + 1)) {
      const dx = Math.abs(p.x + p.dx - q.x - q.dx);
      const dy = Math.abs(p.y + p.dy - q.y - q.dy);
      assert.ok(Math.max(dx, dy) >= 44);
    }
  }
  const repeated = structuredClone(projected);
  separateCampusBadges(repeated);
  assert.deepEqual(repeated, projected);
});

test("only the shown name shortens and a zoom restores the original anchor and the name", () => {
  const camera = new OrthographicCamera(-100, 100, 100, -100, 0.1, 500);
  camera.position.z = 100;
  camera.updateMatrixWorld(true);
  const items = ["А", "ИВЦ"].map((id, i) => ({
    id,
    position: new Vector3(20 * i - 10, 0, 0),
    campusName: "Корпус " + id,
    boxWidth: 80,
    boxHeight: 44,
    el: { textContent: "Корпус " + id, classList: { toggle() {} } },
  }));
  const compact = prepareCampusLabels(items, camera, 320, 480);
  assert.ok(compact.changed);
  for (const label of items) label.boxWidth = 44;
  positionCampusLabels(compact.points);
  assert.deepEqual(
    items.map((p) => p.el.textContent),
    ["А", "ИВЦ"],
  );
  assert.ok(items[0].nudgeX < 0 && items[1].nudgeX > 0);
  assert.equal(prepareCampusLabels(items, camera, 320, 480).changed, false);
  camera.zoom = 4;
  camera.updateProjectionMatrix();
  assert.ok(prepareCampusLabels(items, camera, 320, 480).changed);
  assert.deepEqual(
    items.map((p) => p.el.textContent),
    ["Корпус А", "Корпус ИВЦ"],
  );
  for (const item of items)
    assert.deepEqual([item.nudgeX, item.nudgeY], [0, 0]);
});
