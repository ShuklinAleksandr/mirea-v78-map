import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  amphitheatres,
  amphitheatrePlan,
  amphitheatreDetail,
  updateAmphitheatres,
} from "../src/map/pirogovskaya-halls.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
const { floors } = load("mp-1");
const floor = floors.find((f) => f.id === "mp-1-floor2");
const halls = floor.polygons.filter((p) => /^А-6[13]$/.test(p.label));
function sample(p, stacked = false) {
  const pieces = [],
    beams = [];
  const kit = {
    beam: (a, b, w) => beams.push({ a, b, w }),
    box: (x, y, z, w, h, d, c, t = 0) =>
      pieces.push({ x: x - p.center[0], z: z - p.center[1], y, w, h, d, c, t }),
  };
  const target = { ...floor, polygons: [p], stacked, floorRise: 3.26 };
  const display = amphitheatres(kit, target);
  const group = new THREE.Group();
  display.attach(group);
  const slabs = pieces.filter(
    (b) => b.t === 0 && Math.abs(b.h - 2 * b.y) < 0.00001 && b.w >= 1,
  );
  function at(x, z) {
    const parts = slabs.filter(
      (b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2,
    );
    assert.equal(parts.length, 1, p.label + " " + [x, z]);
    return parts[0].h;
  }
  return { target, display, group, pieces, beams, at };
}

test("Two surveyed room shapes receive their own seats, paired treads and plans within the rounded outlines", () => {
  assert.equal(halls.length, 2);
  for (const p of halls) {
    const { target, display, pieces, beams, at } = sample(p);
    assert.deepEqual(display.ids, [p.id]);
    assert.equal(pieces.filter((b) => b.c === 0xc3996d).length, 50);
    assert.equal(beams.length, 2);
    for (const { x, y, z, w, h, d, t } of pieces) {
      assert.ok(w * h * d > 0 && y - h / 2 > -0.01);
      assert.ok(
        Math.abs(x) +
          (Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * d) / 2 <=
          8.01,
      );
      assert.ok(
        Math.abs(z) +
          (Math.abs(Math.sin(t)) * w + Math.abs(Math.cos(t)) * d) / 2 <=
          8.83,
      );
    }
    for (const side of [-1, 1]) {
      const deck = at(side * 6.92, 4.2);
      let h = at(side * 3.1, -0.38);
      assert.equal(h, at(side * 7.5, -0.38));
      for (let i = 0; i < 20; i++) {
        const next = at(side * 3.1, 0.12 + i * 0.414);
        assert.ok(next - h > 0.12 && next - h < 0.14);
        h = next;
      }
      assert.equal(h, deck);
      assert.equal(at(side * 3.1, 8.35), deck);
      assert.equal(at(side * 1, 8.35), deck);
      const drops = [0.2, 0.46, 0.77, 1.08, 1.4, 1.9].map((z) =>
        at(side * 6.91, z),
      );
      assert.equal(new Set(drops).size, p.label === "А-61" ? 5 : 1);
      assert.equal(drops[4], drops[5]);
    }
    const lower = [-5.21, -4.43, -3.69, -2.899, -2.206].map((z) => at(0, z));
    assert.equal(new Set(lower).size, p.label === "А-61" ? 1 : 5);
    const path = amphitheatrePlan(target);
    assert.equal(path.length % 6, 0);
    for (let i = 0; i < path.length; i += 3) {
      assert.ok(Math.abs(path[i] - p.center[0]) < 8.05);
      assert.ok(Math.abs(path[i + 2] - p.center[1]) < 8.86);
    }
    assert.equal(amphitheatrePlan({ ...target, id: "mp-1-floor3" }), null);
  }
});

test("Wall finishes face into one room, switch with focus and never obscure route or stacked-floor views", () => {
  const group = createCampusInterior(floor);
  const panels = halls.map((p) =>
    group.getObjectByName("auditorium-lining-" + p.label),
  );
  const hall = new THREE.Group();
  hall.add(group);
  for (const [i, p] of halls.entries()) {
    const mesh = panels[i];
    assert.ok(mesh.isInstancedMesh);
    assert.equal(mesh.material.side, THREE.FrontSide);
    const [x, z] = p.center;
    for (let j = 0; j < mesh.count; j++) {
      const m = new THREE.Matrix4();
      mesh.getMatrixAt(j, m);
      const n = new THREE.Vector3(0, 0, 1).transformDirection(m);
      const v = new THREE.Vector3(x, 0, z).sub(
        new THREE.Vector3().setFromMatrixPosition(m),
      );
      assert.ok(n.dot(v) > 7.8);
    }
    for (const [off, routing, shown] of [
      [11, false, true],
      [12, true, false],
      [50, false, false],
      [7, false, true],
    ]) {
      updateAmphitheatres(hall, { x, y: 12, z: z + off }, { x, z }, routing);
      assert.equal(mesh.visible, shown);
      assert.equal(panels[1 - i].visible, false);
    }
    const cut = sample(p, true);
    assert.equal(cut.group.children.length, 0);
    for (const { y, h } of cut.pieces)
      assert.ok(y + h / 2 + 0.14 < cut.target.floorRise);
  }
});

test("Unknown room IDs or missing lecture outlines never create this decoration", () => {
  const other = { ...floor, polygons: [{ ...halls[0], id: "elsewhere" }] };
  assert.equal(amphitheatrePlan(other), null);
  assert.deepEqual(amphitheatres({}, other).ids, []);
});

test("МП-1. Ближний план подчёркивает границы рядов, оставляя лестницы и проходы свободными", () => {
  for (const p of halls) {
    const { target, pieces } = sample(p),
      oak = p.label === "А-61";
    const detail = amphitheatreDetail(target);
    assert.equal(detail.length / 6, oak ? 203 : 182);
    const backs = pieces.filter((q) => q.h === 0.141 && q.c === 0xa5794b);
    const matches = new Set();
    for (let i = 0; i < detail.length; i += 6) {
      const [x, y, z, X, Y, Z] = detail.slice(i, i + 6);
      assert.equal(y, 0.146);
      assert.equal(Y, y);
      const mid = [(x + X) / 2 - p.center[0], (z + Z) / 2 - p.center[1]];
      const back = backs.find(
        (q) => Math.hypot(q.x - mid[0], q.z - mid[1]) < 1e-5,
      );
      if (back) matches.add(back);
      for (const [a, b] of [
        [x, z],
        [X, Z],
        [(x + X) / 2, (z + Z) / 2],
      ]) {
        assert.ok(inside([a, b], p));
        const u = Math.abs(a - p.center[0]),
          v = b - p.center[1];
        assert.ok(v <= -1.64 || v >= 0.1, "Поперечный проход");
        if (v >= 0.1) assert.ok(Math.abs(u - 3.1) >= 0.5, "Верхние лестницы");
        if (v > -6.21 && v < -1.64) assert.ok(u > 0.62, "Нижний проход");
      }
    }
    assert.equal(matches.size, 50);
    assert.equal(
      pieces.filter((q) => q.h === 0.318 && q.w === 0.014).length,
      oak ? 8 : 0,
    );
    assert.deepEqual(amphitheatreDetail({ ...target, id: "mp-1-floor3" }), []);
    assert.deepEqual(
      amphitheatreDetail({ ...target, polygons: [{ ...p, label: "А-60" }] }),
      [],
    );
  }
});
