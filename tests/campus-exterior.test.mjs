import assert from "node:assert/strict";
import test from "node:test";
import { createCampusExterior } from "../src/map/campus-exterior.js";

const campuses = ["v-86", "s-20", "mp-1"];
const meshesByRole = ({ group }) =>
  new Map(group.children.map((o) => [o.userData.exteriorRole, o]));
const triangleCount = (meshes) =>
  [...meshes.values()].reduce(
    (n, o) => n + o.geometry.attributes.position.count / 3,
    0,
  );

for (const campus of campuses) {
  test(
    campus + ": low detail preserves the pickable shell and facade windows",
    () => {
      const exterior = createCampusExterior(campus);
      const full = meshesByRole(exterior);
      const low = meshesByRole(createCampusExterior(campus, { detail: false }));
      const plain = meshesByRole(
        createCampusExterior(campus, { facades: false }),
      );
      assert.equal(exterior.group.userData.campusId, campus);
      assert.ok(
        full.size === exterior.group.children.length,
        "one batch per material",
      );
      for (const role of ["wall", "roof", "windows"]) {
        assert.ok(full.has(role) && low.has(role));
      }
      assert.ok(
        plain.has("wall") && plain.has("roof") && !plain.has("windows"),
      );
      assert.ok(triangleCount(low) < triangleCount(full));
      assert.ok(exterior.pickables.includes(full.get("wall")));
      assert.ok(exterior.pickables.includes(full.get("roof")));
      assert.ok(!exterior.pickables.includes(full.get("ground")));
      assert.ok(!exterior.pickables.includes(full.get("snow")));
    },
  );

  test(campus + ": winter snow follows each roof level and slope", () => {
    const meshes = meshesByRole(createCampusExterior(campus));
    const roof = meshes.get("roof").geometry.attributes.position;
    const snow = meshes.get("snow");
    assert.equal(snow.userData.groundsSeason, "winter");
    assert.equal(snow.visible, false);
    const upper = snow.geometry.attributes.position;
    const heights = new Map();
    for (let i = 0; i < upper.count; i++) {
      const key = [upper.getX(i), upper.getZ(i)].join(",");
      if (!heights.has(key)) heights.set(key, new Set());
      heights.get(key).add(upper.getY(i));
    }
    for (let i = 0; i < roof.count; i++) {
      const key = [roof.getX(i), roof.getZ(i)].join(",");
      const y = roof.getY(i);
      assert.ok(
        [...(heights.get(key) || [])].some((h) => h > y && h < y + 0.5),
        "a coating above the roof at " + key,
      );
    }
  });
}

test("the dedicated V-78 exterior stays on its existing path", () => {
  assert.equal(createCampusExterior("v-78"), null);
});

for (const campus of ["s-20", "mp-1"]) {
  test(
    campus +
      " pitches keep their creases and stable roof finish in summer and winter",
    () => {
      const full = meshesByRole(createCampusExterior(campus));
      const low = meshesByRole(createCampusExterior(campus, { detail: false }));
      for (const meshes of [full, low]) {
        for (const role of ["roof", "snow"]) {
          const { normal, position } = meshes.get(role).geometry.attributes;
          assert.equal(normal.count, position.count);
          assert.ok(normal.array.every(Number.isFinite));
        }
      }
      const roof = full.get("roof");
      assert.ok(roof.material.map.generateMipmaps);
      assert.equal(
        roof.geometry.attributes.uv.count,
        roof.geometry.attributes.position.count,
      );
      assert.ok(roof.geometry.attributes.uv.array.every(Number.isFinite));
      assert.equal(low.get("roof").material.map, null);
    },
  );
}
