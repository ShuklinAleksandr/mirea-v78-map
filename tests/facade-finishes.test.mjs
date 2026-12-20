import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createExterior } from "../src/map/exterior.js";
import { setRooftopWinter } from "../src/map/rooftop-details.js";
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

test("the four end windows, crest and south wall use one plane up to the V-78 parapet", () => {
  const corner = new THREE.Vector3(239.445, 0, 60.7674);
  const end = new THREE.Vector3(244.254, 0, 46.2334);
  const tangent = end.clone().sub(corner).normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
  const ray = new THREE.Raycaster();
  for (const photoDetail of [false, true]) {
    const { group, pickables } = createExterior(campus, {
      photoDetail,
      facades: true,
      hall,
      special,
      style,
    });
    group.updateMatrixWorld(true);
    for (const u of [1.12, 6.65, 8.48, 12.79, 14.12]) {
      for (const y of [...windowAxes(0, 14.4), 16.01, 17.74]) {
        const origin = corner
          .clone()
          .addScaledVector(tangent, u)
          .addScaledVector(normal, 4);
        origin.y = y;
        ray.set(origin, normal.clone().negate());
        const [hit] = ray.intersectObjects(pickables, false);
        assert.ok(
          hit && Math.abs(hit.distance - 4) < 0.085,
          "wall behind sign or pane at " + u + ", " + y,
        );
      }
    }
    const marks = createV78Landmarks(context.grounds.gate, {
      detail: photoDetail,
    });
    const crest = marks.getObjectByName("В-78 · герб на торце");
    assert.ok(crest && !pickables.includes(crest));
    const { position } = crest.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const p = new THREE.Vector3()
        .fromBufferAttribute(position, i)
        .sub(corner);
      assert.ok(p.y > 14.45 && p.y < 17.65);
      assert.ok(p.dot(normal) > 0.09 && p.dot(normal) < 0.3);
      assert.ok(p.dot(tangent) > 0.75 && p.dot(tangent) < 3.35);
    }
    assert.equal(
      Boolean(marks.getObjectByName("В-78 · пандус у торца")),
      photoDetail,
    );
  }
});

test("the two visible dishes and access housings stay above solid V-78 roofs through a thaw", () => {
  const ray = new THREE.Raycaster(
    new THREE.Vector3(),
    new THREE.Vector3(0, -1, 0),
  );
  for (const photoDetail of [false, true]) {
    const { group, pickables } = createExterior(campus, {
      photoDetail,
      facades: true,
      style,
      hall,
      special,
    });
    const roof = pickables.find((m) => m.userData.exteriorRole === "roof");
    const equipment = group.children.filter(
      (m) => m.userData.exteriorRole === "rooftop-equipment",
    );
    assert.equal(equipment.length, 1);
    const [mesh] = equipment;
    assert.ok(!pickables.includes(mesh));
    const { position, normal, color } = mesh.geometry.attributes;
    const floors = new Map();
    const dishes = [new THREE.Box3(), new THREE.Box3()];
    for (let i = 0; i < position.count; i++) {
      assert.ok(
        new THREE.Vector3().fromBufferAttribute(normal, i).lengthSq() > 0.99,
      );
      const o = ray.ray.origin.fromBufferAttribute(position, i);
      if (o.y > 17.55 && o.x > 180 && o.z < 0)
        dishes[o.x > 193.5 ? 0 : 1].expandByPoint(o);
      const y = o.y,
        key = o.x + "," + o.z;
      if (!floors.has(key)) {
        o.y = 45;
        const [hit] = ray.intersectObject(roof);
        assert.ok(hit, "unsupported rooftop point " + key);
        floors.set(key, hit.point.y);
      }
      const height = y - floors.get(key);
      assert.ok(height > -0.01 && height < 9);
    }
    for (const box of dishes)
      assert.ok(box.getSize(new THREE.Vector3()).length() > 3);
    const original = color.array.slice();
    setRooftopWinter(mesh, true);
    assert.ok(color.array.some((value, i) => value > original[i] + 0.1));
    const version = color.version;
    setRooftopWinter(mesh, true);
    assert.equal(color.version, version);
    setRooftopWinter(mesh, false);
    assert.deepEqual(color.array, original);
  }
});
