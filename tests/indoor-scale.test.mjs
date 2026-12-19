import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import {
  indoorOpenings,
  cutawayThickness,
  cutawayBox,
  wallContactShade,
  setWalkwayHeight,
} from "../src/map/indoor-scale.js";
const wall = (a, b) => ({ a, b, source: "source-svg-boundary" });
const door = (a, b) => ({ a, b, source: "source-svg-door-opening" });
const span = ({ a, b }) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const close = (a, b) =>
  assert.ok(Math.abs(a - b) < 0.00001, "Expected " + a + " ≈ " + b);
const read = (file) =>
  JSON.parse(
    readFileSync(
      new URL("../public/data/" + file + ".json", import.meta.url),
      "utf8",
    ),
  );

test("Door widths are presentation-only. Shorten both adjacent walls equally, including diagonals", () => {
  const walls = [wall([0, 0], [1, 1]), wall([4, 4], [1.2, 1.2])];
  const doors = [door([1, 1], [1.2, 1.2])];
  const out = indoorOpenings(walls, doors);
  assert.notEqual(out.walls, walls);
  close(span(out.doors[0]), 0.9);
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(out.walls[i].b, out.doors[0][i ? "b" : "a"]);
    assert.deepEqual(out.walls[i].a, walls[i].a);
  }
  assert.deepEqual(walls[0].b, [1, 1]);
  assert.deepEqual(doors[0].b, [1.2, 1.2]);
});
test("A narrow pier between two doors survives, even when both openings use it", () => {
  const walls = [
    wall([0, 0], [1, 0]),
    wall([1.2, 0], [1.58, 0]),
    wall([1.78, 0], [3, 0]),
  ];
  const doors = [door([1, 0], [1.2, 0]), door([1.58, 0], [1.78, 0])];
  for (const order of [doors, [...doors].reverse()]) {
    const view = indoorOpenings(walls, order);
    close(span(view.walls[1]), 0.1);
    close(span(view.doors[0]), 0.48);
    close(span(view.doors[1]), 0.48);
  }
});
test("Corners, branches, survey barriers, unmatched ends and openings already large enough stay intact", () => {
  const a = wall([0, 0], [1, 0]);
  const b = wall([1.3, 0], [4, 0]);
  const doors = [door(a.b, b.a)];
  for (const walls of [
    [a],
    [a, b, wall([1, 0], [1, 3])],
    [a, wall(b.a, [1.3, 5])],
    [a, { ...b, width: 0.12 }],
    [a, { ...b, source: "survey" }],
    [a, { ...b, sourceWing: "В" }],
    [a, wall(b.a, [1.35, 0])],
  ])
    assert.equal(indoorOpenings(walls, doors).walls, walls);
  const wide = [door([1, 0], [2.5, 0])];
  assert.equal(indoorOpenings([a, wall([2.5, 0], b.b)], wide).doors, wide);
  assert.equal(cutawayThickness({ ...a, width: 0.32 }), 0.32);
  assert.equal(cutawayThickness(a), 0.15);
});
test("All campus plans preserve original door IDs, centres, room contours and wall directions", () => {
  let count = 0,
    improved = 0;
  for (const campus of read("manifest").campuses)
    for (const { id } of campus.floors) {
      const floor = read("campuses/" + campus.id + "/" + id);
      const { walls, doors } = floor;
      const before = JSON.stringify(floor);
      const view = indoorOpenings(walls, doors);
      assert.equal(view.walls.length, walls.length);
      assert.equal(view.doors.length, doors.length);
      for (const [i, d] of view.doors.entries()) {
        const source = doors[i];
        assert.equal(d.id, source.id);
        for (let j = 0; j < 2; j++)
          close(d.a[j] + d.b[j], source.a[j] + source.b[j]);
        assert.ok(span(d) + 1e-6 >= span(source));
        assert.ok(span(d) <= Math.max(0.90001, span(source)));
        if (span(source) < 0.7 && span(d) >= 0.7) improved++;
        count++;
      }
      for (const [i, w] of view.walls.entries()) {
        if (w === walls[i]) continue;
        let u = walls[i];
        assert.ok(span(w) > 0.098 && span(w) <= span(u) + 0.0001);
        assert.ok(
          (w.a[0] - w.b[0]) * (u.a[0] - u.b[0]) +
            (w.a[1] - w.b[1]) * (u.a[1] - u.b[1]) >
            0,
        );
      }
      assert.equal(JSON.stringify(floor), before);
    }
  assert.ok(count >= 2600 && improved >= 590);
});
test("Route cutaway is reversible on a cached floor, without cumulative drift or scaling staircases", () => {
  const mesh = new THREE.Mesh(cutawayBox(), new THREE.MeshBasicMaterial());
  const shade = wallContactShade([wall([-2, 1], [2, 1])]);
  mesh.userData.cutaway = true;
  for (let i = 0; i < 4; i++) {
    setWalkwayHeight([mesh, shade], true);
    close(mesh.position.y + 0.13 * mesh.scale.y, 0.13);
    assert.ok(mesh.scale.y < 0.8);
    assert.equal(shade.scale.y, 1);
    setWalkwayHeight([mesh, shade], false);
    close(mesh.scale.y, 1);
    close(mesh.position.y, 0);
  }
  assert.ok(mesh.geometry.getAttribute("color"));
  assert.equal(shade.count, 1);
  assert.ok(Number.isFinite(shade.boundingSphere.radius));
  for (const m of [mesh, shade]) {
    m.material.dispose();
    m.geometry.dispose();
  }
});
