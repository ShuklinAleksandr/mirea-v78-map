import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { isOutdoorApproach } from "../src/data/campus-arrivals.js";
import {
  busStops,
  createBusStops,
  snowOnFrontage,
} from "../src/map/v78-transport.js";
import {
  frontageParking,
  isFrontageDrive,
  frontagePaths,
  streetHeading,
  streetPoint,
  paintFrontage,
} from "../src/map/v78-street.js";
import { createStudents, crowdLayout } from "../src/map/v78-students.js";
import { createV78Landmarks } from "../src/map/vernadsky78.js";

const { grounds } = JSON.parse(
  readFileSync(
    new URL("../public/data/exterior-context.json", import.meta.url),
  ),
);
const batches = () => ({
  items: [],
  add(...item) {
    this.items.push(item);
  },
});
const xy = new THREE.Vector3();

test("both stops use opposite lanes, with doors toward the pavement and the signed stops staggered", () => {
  const geometry = batches();
  const group = createBusStops(geometry);
  assert.equal(group.children.length, 2);
  assert.equal(busStops.length, 2);
  assert.ok(Math.abs(busStops[0].x - busStops[1].x) > 59);
  group.updateMatrixWorld(true);
  for (const [i, stop] of busStops.entries()) {
    const item = group.children[i];
    assert.equal(item.userData.routingStatus, "display-only");
    assert.equal(item.userData.platform, stop.platform);
    const origin = streetPoint(0, 0);
    const offset =
      Math.sin(streetHeading) * (stop.x - origin[0]) +
      Math.cos(streetHeading) * (stop.z - origin[1]);
    assert.ok(Math.abs(offset) < 0.06);
    const centre = item.getWorldPosition(new THREE.Vector3());
    const sign = i === 0 ? -1 : 1;
    assert.ok(Math.abs(centre.z - stop.z - sign * 1.57) < 0.03);
    const [bus, equipment, shelter] = item.children;
    assert.equal(bus.name, "Голубой городской автобус");
    const platform = shelter.localToWorld(new THREE.Vector3(0, 0, 7.21));
    const [px, pz] = i === 0 ? [142.48, 106.0] : [81.46, 129.268];
    assert.ok(Math.hypot(platform.x - px, platform.z - pz) < 1.3);
    assert.ok((platform.z - centre.z) * sign > 6.9);
    assert.equal(
      snowOnFrontage(platform.x, platform.z, 0.3, 0.2, stop.yaw),
      true,
    );
    assert.ok(new THREE.Box3().setFromObject(equipment).min.y < -0.17);
    assert.ok(bus.geometry.index.count < 1500);
  }
  const [a, b] = group.children;
  assert.equal(a.children[0].geometry, b.children[0].geometry);
  assert.equal(a.children[0].material, b.children[0].material);
  assert.equal(
    a.children[2].children[0].geometry,
    b.children[2].children[0].geometry,
  );
  assert.ok(geometry.items.filter((t) => t[1] === 0xf5c853).length > 20);
});

test("marked crossing follows the walk to the gate, keeping snow away from the signals and pavement", () => {
  const source = structuredClone(grounds.surfaces.paths);
  const extended = frontagePaths(source);
  assert.equal(extended.length, source.length + 2);
  assert.deepEqual(
    source,
    grounds.surfaces.paths,
    "no write into the shared map",
  );
  const parts = [];
  const root = new THREE.Group();
  paintFrontage(root, {
    add(...item) {
      parts.push(item);
    },
  });
  const bars = parts.filter((p) => p[5] === 4.15);
  assert.equal(bars.length, 9);
  for (const [, , x, , z] of bars)
    assert.equal(snowOnFrontage(x, z, 1.3, 0.52, streetHeading), true);
  assert.equal(snowOnFrontage(30, 40, 0.5, 0.5, 0), false);
  assert.ok(root.getObjectByName("Ограда вдоль улицы Коштоянца"));
  assert.ok(grounds.spaces.some(([x, z]) => x > 20 && x < 154 && z > 130));
});

test("the smoking groups leave the entrance clear and contribute one bounded effect", () => {
  const people = crowdLayout();
  assert.deepEqual(people, crowdLayout());
  const marks = [];
  const scene = createStudents({
    add(...item) {
      marks.push(item);
    },
  });
  assert.equal(people.length, 17);
  assert.equal(marks.length, people.length);
  for (const [i, a] of people.entries()) {
    assert.ok(a.x > 51.5 && a.x < 58.7 && a.z > 106.25 && a.z < 112);
    for (const b of people.slice(i + 1))
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.75);
  }
  const effects = scene.getObjectsByProperty("name", "Дым у проходной");
  assert.equal(effects.length, 1);
  const [effect] = effects;
  assert.equal(effect.userData.emitters, 7);
  assert.equal(effect.material.depthWrite, false);
  assert.equal(effect.material.forceSinglePass, true);
  const geo = effect.geometry;
  assert.ok(geo.index.count / 3 < 500);
  for (const attrib of Object.values(geo.attributes)) {
    assert.equal(attrib.count, geo.attributes.position.count);
    assert.ok(attrib.array.every(Number.isFinite));
  }
  for (let i = 0; i < geo.attributes.position.count; i++) {
    xy.fromBufferAttribute(geo.attributes.position, i);
    assert.ok(geo.boundingBox.containsPoint(xy));
    assert.ok(
      geo.boundingBox.containsPoint(xy.add(new THREE.Vector3(0.6, 1.41, 0.4))),
    );
  }
});

test("turning towards either stop, the checkpoint or alley stays outside and normal building zoom still works", () => {
  for (const p of [
    ...busStops,
    { x: 50, z: 102 },
    { x: 49, z: 57 },
    { x: 62, z: 122 },
  ]) {
    assert.equal(isOutdoorApproach("v-78", p), true);
    for (const campus of ["v-86", "s-20", "mp-1"])
      assert.equal(isOutdoorApproach(campus, p), false);
  }
  for (const p of [
    { x: 49, z: 39 },
    { x: 29, z: 9 },
    { x: -50, z: 4 },
    { x: 172, z: -52 },
  ]) {
    assert.equal(isOutdoorApproach("v-78", p), false);
  }
  for (const detail of [true, false]) {
    const gate = createV78Landmarks(grounds.gate, { detail });
    const interior = gate.getObjectByName("Проходная · зал и бюро пропусков");
    assert.ok(interior?.parent?.isLOD);
    assert.ok(interior.parent.levels.at(-1).hysteresis > 0);
    assert.ok(interior.getObjectByName("box-glazing").material.transparent);
  }
});

test("the public footpath and driveway opposite V78 have no painted spaces, parked cars or gap in the approach", () => {
  const raw = structuredClone(grounds.surfaces.parking);
  const extended = frontageParking(raw);
  assert.deepEqual(raw, grounds.surfaces.parking);
  const mouth = extended
    .flatMap((o) => o.points)
    .filter(([x, z]) => x > 112 && x < 117 && z < 122 && z > 120);
  assert.equal(mouth.length, 2);
  const [x0, z0] = streetPoint(0, 0);
  for (const [x, z] of mouth)
    assert.ok(
      Math.sin(streetHeading) * (x - x0) + Math.cos(streetHeading) * (z - z0) <=
        3.08,
    );
  const omitted = grounds.spaces.filter(isFrontageDrive);
  assert.equal(omitted.filter(([, , , colour]) => colour >= 0).length, 4);
  assert.ok(
    omitted.every(([x, z]) => z > 132 && z < 141 && x > 110 && x < 134),
  );
});
