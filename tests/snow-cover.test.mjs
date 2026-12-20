import { shadowProjection } from "../src/map/site-landscape.js";
import context from "../public/data/exterior-context.json" with { type: "json" };
import { pointInLocationPolygon } from "../src/location.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import sites from "../src/data/campus-sites.json" with { type: "json" };
import { finishGround } from "../src/map/site-finish.js";
import { createSnowbanks, setSnowCover } from "../src/map/snow-cover.js";

for (const [id, site] of Object.entries({
  ...sites,
  "v-78": context.grounds,
})) {
  test(
    id +
      " · tree trunks and snow stay off the final simplified roads and paths",
    () => {
      const surfaces = site.surfaces;
      const pavement = [
        "paths",
        "streets",
        "parking",
        "drives",
        "pitch",
      ].flatMap((k) => surfaces[k] ?? []);
      const check = (point) => {
        assert.ok(
          !pavement.some((shape) => pointInLocationPolygon(point, shape)),
          point.join(", "),
        );
        if (surfaces.lawn)
          assert.ok(
            surfaces.lawn.some((shape) => pointInLocationPolygon(point, shape)),
          );
      };
      for (const [x, z] of site.trees) check([x, z]);
      for (const [x, z, a, b, , angle] of site.snowBanks) {
        check([x, z]);
        for (let i = 0; i < 32; i++) {
          const theta = (i * Math.PI) / 16,
            u = a * Math.cos(theta),
            v = b * Math.sin(theta);
          check([
            x + u * Math.cos(angle) + v * Math.sin(angle),
            z - u * Math.sin(angle) + v * Math.cos(angle),
          ]);
        }
      }
    },
  );
  test(
    id + " · snow never extends beyond the cleared-path exclusion envelopes",
    () => {
      for (const detail of [false, true]) {
        const banks = createSnowbanks(site.snowBanks, detail);
        const { position, normal } = banks.geometry.attributes;
        const count = position.count / site.snowBanks.length;
        assert.ok(count <= 65);
        for (let i = 0; i < position.count; i++) {
          const [cx, cz, a, b, , angle] = site.snowBanks[Math.floor(i / count)];
          const dx = position.getX(i) - cx,
            dz = position.getZ(i) - cz;
          const u = (dx * Math.cos(angle) - dz * Math.sin(angle)) / a;
          const v = (dx * Math.sin(angle) + dz * Math.cos(angle)) / b;
          assert.ok(u * u + v * v <= 1.0001);
          assert.ok(normal.getY(i) > 0);
        }
        assert.equal(banks.userData.groundsSeason, "winter");
        assert.equal(banks.visible, false);
      }
    },
  );
}
test("wind marks remain fixed between redraws and dispose on thaw", () => {
  const a = createSnowbanks(sites["s-20"].snowBanks.slice(0, 3));
  setSnowCover(a, true);
  const uv = a.geometry.getAttribute("uv");
  const map = a.material.map;
  assert.equal(map.wrapS, THREE.RepeatWrapping);
  assert.ok(new Set(map.image.data).size > 30);
  let releases = 0;
  map.addEventListener("dispose", () => releases++);
  setSnowCover(a, true);
  assert.equal(a.material.map, map);
  assert.equal(a.geometry.getAttribute("uv"), uv);
  setSnowCover(a, false);
  assert.equal(a.material.map, null);
  assert.equal(releases, 1);
  setSnowCover(a, true);
  assert.equal(a.material.map.image.data, map.image.data);
  assert.deepEqual(a.geometry.getAttribute("uv").array, uv.array);
  const sign = new THREE.Texture();
  a.material.map = sign;
  setSnowCover(a, true);
  setSnowCover(a, false);
  assert.equal(a.material.map, sign);
});

test("the hall membrane returns with the correct UVs after a thaw and is released on a winter eviction", () => {
  const membrane = new THREE.Texture();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({ map: membrane }),
  );
  mesh.userData.exteriorRole = "roof";
  const originalUV = mesh.geometry.getAttribute("uv");
  let releases = 0;
  membrane.addEventListener("dispose", () => releases++);
  for (let i = 0; i < 3; i++) {
    setSnowCover(mesh, true);
    assert.ok(mesh.material.map.userData.snowCover);
    assert.notEqual(mesh.geometry.getAttribute("uv"), originalUV);
    setSnowCover(mesh, false);
    assert.equal(mesh.material.map, membrane);
    assert.equal(mesh.geometry.getAttribute("uv"), originalUV);
    assert.equal(releases, 0);
  }
  setSnowCover(mesh, true);
  mesh.material.map.dispose();
  mesh.material.dispose();
  mesh.geometry.dispose();
  assert.equal(releases, 1);
});

for (const grass of [true, false]) {
  test(
    (grass ? "lawn" : "pavement") +
      " keeps its texture and orientation through each season",
    () => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 4).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial(),
      );
      finishGround(mesh, grass);
      const surface = mesh.material.map,
        uv = mesh.geometry.getAttribute("uv");
      assert.ok(surface.generateMipmaps);
      assert.equal(surface.wrapS, THREE.RepeatWrapping);
      assert.ok(uv.array.every(Number.isFinite));
      let releases = 0;
      surface.addEventListener("dispose", () => releases++);
      for (let i = 0; i < 3; i++) {
        setSnowCover(mesh, true);
        assert.ok(mesh.material.map.userData.snowCover);
        assert.notDeepEqual(mesh.geometry.getAttribute("uv").array, uv.array);
        setSnowCover(mesh, false);
        assert.equal(mesh.material.map, surface);
        assert.equal(mesh.geometry.getAttribute("uv"), uv);
        assert.equal(releases, 0);
      }
      setSnowCover(mesh, true);
      mesh.material.map.dispose();
      mesh.material.dispose();
      mesh.geometry.dispose();
      assert.equal(releases, 1);
    },
  );
}

test("sunlight passes through courtyard cuts and below elevated connectors", () => {
  const rectangle = (left, top, right, bottom) => [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
  const covered = ({ roof: [points, ...holes], walls }, p) =>
    pointInLocationPolygon(p, { points, holes }) ||
    walls.some((ring) => pointInLocationPolygon(p, { points: ring }));
  // The 10 m projection of a two-metre wing used to leave an 8 m gap.
  const wing = [rectangle(0, 0, 2, 28)];
  const shade = shadowProjection(wing, 0, 16);
  for (let x = 2; x < 12; x += 0.25)
    assert.ok(covered(shade, [x, 10]), String(x));
  assert.ok(!covered(shade, [12.2, 10]));
  const overpass = shadowProjection(wing, 7.2, 10.8);
  assert.ok(!covered(overpass, [2.1, 10]));
  assert.ok(covered(overpass, [5, 10]));
  const outer = rectangle(0, 0, 50, 50);
  for (const hole of [
    rectangle(5, 5, 45, 45),
    rectangle(5, 5, 45, 45).reverse(),
  ]) {
    const court = shadowProjection([outer, hole], 0, 16);
    assert.ok(covered(court, [8, 17]));
    assert.ok(!covered(court, [24, 24]));
    assert.ok(covered(court, [29, 42]));
    assert.ok(!covered(court, [-1, 20]));
  }
});
