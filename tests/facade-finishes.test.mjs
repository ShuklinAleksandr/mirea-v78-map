import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createExterior } from "../src/map/exterior.js";
import { createV78Landmarks } from "../src/map/vernadsky78.js";
import { windowAxes } from "../src/map/ribbon-windows.js";
import style from "../public/data/facade-style.json" with { type: "json" };
import context from "../public/data/exterior-context.json" with { type: "json" };
import data from "../public/data/exterior-shells.json" with { type: "json" };
import hall from "../public/data/exterior-hall.json" with { type: "json" };
import special from "../public/data/exterior-special.json" with { type: "json" };

const campus = data.campuses["v-78"];
test("V-78: adjoining half-height volumes never add window rows", () => {
  const rows = campus.displayFacadeBands.flatMap(({ base, top }) =>
    windowAxes(base, top),
  );
  assert.deepEqual(
    rows.map((y) => Math.floor(y / 3.6)),
    [0, 1, 2, 3, 4],
  );
  assert.deepEqual(windowAxes(3.6, 5), []);
  assert.deepEqual(windowAxes(7.2, 8), []);
  assert.equal(windowAxes(0, 14.4).length, 4);
});
test("V-78: reduced detail retains the four rows below the university name, without extra pick targets", () => {
  for (const photoDetail of [false, true]) {
    const { group, pickables } = createExterior(campus, {
      photoDetail,
      facades: true,
      hall,
      special,
    });
    const panes = group.children.filter((o) => o.name.startsWith("В-78 ·"));
    assert.equal(panes.length, 2);
    const rows = new Set();
    for (const mesh of panes) {
      assert.ok(!pickables.includes(mesh));
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 4) {
        const x = p.getX(i),
          z = p.getZ(i);
        if (x > 237 && x < 244 && z > 47 && z < 55)
          rows.add(Math.floor(p.getY(i) / 3.6));
      }
    }
    assert.deepEqual([...rows].sort(), [0, 1, 2, 3]);
    if (photoDetail) {
      assert.ok(pickables[0].material.map.isDataTexture);
      const uvs = pickables[0].geometry.attributes.uv;
      assert.ok(uvs.array.every(Number.isFinite));
    }
  }
});
test("V-78: the detached entrance cap is aligned to the mapped street edge", () => {
  for (const detail of [true, false]) {
    const { gate } = context.grounds;
    const group = createV78Landmarks(gate, { detail });
    const cap = group.children.find((m) => m.userData.exteriorRole === "roof");
    assert.ok(cap);
    const bounds = new THREE.Box3().setFromObject(cap);
    for (const [x, z] of gate.points) {
      assert.ok(bounds.containsPoint(new THREE.Vector3(x, cap.position.y, z)));
    }
    assert.ok(group.children.filter((o) => o.isInstancedMesh).length <= 6);
  }
});

test("returning indoors on V-86 keeps the courtyard and activates snow only in winter", async () => {
  const { createV86Court } = await import("../src/map/vernadsky86.js");
  const group = createV86Court();
  const firs = group.getObjectByName("Ели у входа и в сквере");
  const caps = group.getObjectByName("Снег на ветвях елей");
  assert.equal(caps.count, firs.count);
  assert.deepEqual(caps.instanceMatrix.array, firs.instanceMatrix.array);
  assert.equal(caps.visible, false);
  assert.equal(caps.userData.groundsSeason, "winter");
});

test("V-78: shed lanterns and panes stay over one roof level and never intercept a tap", () => {
  const { group, pickables } = createExterior(campus, {
    photoDetail: true,
    hall,
    special,
    style,
  });
  const roof = group.children.find((c) => c.userData.exteriorRole === "roof");
  assert.ok(roof.material.map?.isDataTexture);
  const lanterns = group.getObjectByName("Шедовые фонари");
  const panes = group.getObjectByName("Остекление фонарей");
  assert.ok(lanterns.userData.approximate);
  assert.equal(lanterns.userData.exteriorRole, "roof");
  const ray = new THREE.Raycaster(
    new THREE.Vector3(),
    new THREE.Vector3(0, -1, 0),
  );
  const checked = new Set();
  for (const mesh of [lanterns, panes]) {
    assert.ok(!pickables.includes(mesh));
    const { position, normal } = mesh.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(normal.array.every(Number.isFinite));
    for (let i = 0; i < position.count; i++) {
      const point = ray.ray.origin.fromBufferAttribute(position, i);
      const key = [point.x, point.y, point.z].join(",");
      if (checked.has(key)) continue;
      checked.add(key);
      const height = point.y;
      point.y = 50;
      const [hit] = ray.intersectObject(roof);
      assert.ok(
        hit && height > hit.point.y && height - hit.point.y < 1.8,
        "glass or frame outside its supporting roof",
      );
    }
  }
  assert.ok(checked.size > 100);
});
