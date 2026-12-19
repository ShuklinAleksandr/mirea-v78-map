import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import sites from "../src/data/campus-sites.json" with { type: "json" };
import { createSnowbanks, setSnowCover } from "../src/map/snow-cover.js";

for (const [id, site] of Object.entries(sites)) {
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
