import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { applySceneLighting } from "../src/map/scene-light.js";
import { createStromynkaCourt } from "../src/map/campus-grounds.js";
import campusSites from "../src/data/campus-sites.json" with { type: "json" };
import { pointInLocationPolygon as inside } from "../src/location.js";

test("street light is reversible across seasons, night mode, cutaways and plan", () => {
  const view = {
    renderer: {},
    sun: new THREE.DirectionalLight(),
    hemisphere: new THREE.HemisphereLight(),
  };
  const measure = (mode, theme, winterTheme = false, plan = false) => {
    applySceneLighting(Object.assign(view, { mode, theme, winterTheme, plan }));
    const { renderer, sun, hemisphere } = view;
    return [
      renderer.toneMapping,
      renderer.toneMappingExposure,
      sun.intensity,
      sun.color.getHex(),
      hemisphere.intensity,
      hemisphere.color.getHex(),
      hemisphere.groundColor.getHex(),
    ];
  };
  const room = measure("floor", "light");
  const summer = measure("overview", "light");
  assert.equal(summer[0], THREE.NeutralToneMapping);
  const snow = measure("overview", "light", true);
  assert.notDeepEqual(snow.slice(2), summer.slice(2));
  assert.equal(
    measure("overview", "dark", true)[0],
    THREE.ACESFilmicToneMapping,
  );
  assert.equal(
    measure("overview", "light", false, true)[0],
    THREE.NoToneMapping,
  );
  assert.deepEqual(measure("floor", "light", true), room);
  assert.equal(room[0], THREE.ACESFilmicToneMapping);
  assert.deepEqual(measure("overview", "light"), summer);
});

test("Stromynka courtyard paths and trees survive the cutaway outside the indoor footprint", () => {
  const site = campusSites["s-20"];
  const original = JSON.stringify(site);
  const paths = [];
  const group = createStromynkaCourt(site, (p, y) => {
    assert.ok(p.points.length >= 3 && y < 0);
    for (const ring of [p.points, ...p.holes])
      assert.ok(ring.flat().every(Number.isFinite));
    if (y === -0.15) paths.push(p);
    return new THREE.PlaneGeometry(1, 1);
  });
  assert.equal(group.userData.routingStatus, "display-only");
  assert.ok(group.userData.cutawayCourt);
  assert.ok(paths.length);
  const mesh = group.getObjectByName("Дорожки");
  assert.equal(mesh.material.depthWrite, false);
  assert.ok(mesh.renderOrder > group.getObjectByName("Двор").renderOrder);
  assert.ok(group.getObjectByName("Сквер").userData.snowSurface);
  const instances = group.children.filter((c) => c.isInstancedMesh);
  assert.ok(instances.some((c) => c.userData.groundsSeason === "winter"));
  const disk = instances.find((c) => c.name.includes("shadow"));
  assert.ok(disk.count > 25);
  const m = new THREE.Matrix4();
  for (let i = 0; i < disk.count; i++) {
    disk.getMatrixAt(i, m);
    const v = new THREE.Vector3().setFromMatrixPosition(m);
    assert.ok(site.footprint.every((p) => !inside([v.x, v.z], p)));
  }
  assert.equal(JSON.stringify(site), original);
});
