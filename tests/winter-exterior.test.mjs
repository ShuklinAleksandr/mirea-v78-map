import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { pointInLocationPolygon } from "../src/location.js";
import { getMainEntranceApproach } from "../src/data/navigation.js";
import {
  entranceWalkLength,
  landingRise,
  sampleEntranceWalk,
} from "../src/map/entrance-walk.js";
import { createWinterExterior } from "../src/map/winter-exterior.js";
import { AtlasScene } from "../src/map/scene.js";

const floor = JSON.parse(
  readFileSync(
    new URL("../public/data/campuses/v-78/v-78-floor2.json", import.meta.url),
  ),
);

function trackCoordinates(x, z) {
  let closest;
  for (let d = 0; d <= entranceWalkLength; d += 0.12) {
    const p = sampleEntranceWalk(d);
    const offset = Math.hypot(x - p.x, z - p.z);
    if (!closest || offset < closest.offset) closest = { distance: d, offset };
  }
  return closest;
}

test("snowbanks border the whole sidewalk from the entrance doors to the roadside pavilion", () => {
  const { group, bounds } = createWinterExterior({ floor });
  const bank = group.getObjectByName("Сугробы по краям прохода");
  const position = bank.geometry.getAttribute("position");
  const normal = bank.geometry.getAttribute("normal");
  const along = [[], []];
  const point = new THREE.Vector3();
  let crest = 0;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const { distance, offset } = trackCoordinates(point.x, point.z);
    assert.ok(
      offset > 3.2 && offset <= 6.2,
      "the central walking lane remains clear",
    );
    assert.ok(normal.getY(i) > 0, "snow surfaces face the sky");
    const side = Number(point.x > sampleEntranceWalk(distance).x);
    along[side].push(distance);
    crest = Math.max(crest, point.y);
  }
  assert.ok(crest > 0.4);
  for (const distances of along) {
    assert.ok(Math.min(...distances) < 3);
    assert.ok(Math.max(...distances) > entranceWalkLength - 3);
  }
  const approach = getMainEntranceApproach(floor);
  assert.ok(bounds.max.z > Math.max(...approach.points.map((p) => p[1])) + 3);
  assert.ok(group.getObjectByName("Следы лопат у кромки снега"));
});

test("the lit fir stands on the entrance courtyard lawn, clear of paths, parking and other trees", () => {
  const { grounds } = JSON.parse(
    readFileSync(
      new URL("../public/data/exterior-context.json", import.meta.url),
    ),
  );
  for (const detail of [false, true]) {
    const { group, update } = createWinterExterior({ floor, detail });
    const fir = group.getObjectByName("Новогодняя ёлка");
    const bulbs = fir.getObjectByName("Гирлянда на ёлке");
    assert.ok(bulbs.isInstancedMesh && bulbs.count >= 40);
    assert.ok(bulbs.material.isMeshBasicMaterial, "bulbs are self-lit");
    assert.equal(fir.children.filter((o) => o.isMesh).length, 4);
    const bounds = new THREE.Box3().setFromObject(fir);
    const canopy = bounds.getSize(new THREE.Vector3());
    assert.ok(canopy.y > 6 && canopy.y < 9);
    const radius = Math.max(canopy.x, canopy.z) / 2;
    const { x, z } = fir.position;
    const surfaces = grounds.surfaces;
    for (let i = 0; i < 24; i++) {
      const phi = (i * Math.PI) / 12;
      const p = [x + radius * Math.cos(phi), z + radius * Math.sin(phi)];
      assert.ok(surfaces.lawn.some((area) => pointInLocationPolygon(p, area)));
      for (const kind of ["paths", "parking", "streets"])
        assert.ok(
          !surfaces[kind].some((area) => pointInLocationPolygon(p, area)),
        );
      assert.ok(
        !floor.polygons.some((area) => pointInLocationPolygon(p, area)),
      );
    }
    assert.ok(trackCoordinates(x, z).offset > radius + 6);
    for (const [tx, tz, scale] of grounds.trees)
      assert.ok(Math.hypot(x - tx, z - tz) > radius + 2.5 * scale);
    update(2000);
    update(3000, true);
    assert.equal(bulbs.visible, true);
    assert.equal(update(5000, true), false);
  }
});

test("students walk the length of the sidewalk, work the shovels and settle with reduced motion", () => {
  const { group, update } = createWinterExterior({ floor });
  const workers = group.children.filter(({ name }) =>
    name.startsWith("Студент"),
  );
  assert.equal(workers.length, 4);
  const pose = () =>
    workers.map((w) => [
      w.position.x,
      w.position.z,
      w.children[0].rotation.x,
      w.children[1].rotation.x,
    ]);
  const resting = pose();
  const chips = group.getObjectByName("Снег, сброшенный лопатами");
  assert.equal(chips.count, 0);
  const covered = workers.map(() => new Set());
  let sawToss = false;
  for (let ms = 0; ms <= 75000; ms += 375) {
    update(ms);
    if (chips.count > 0) sawToss = true;
    workers.forEach((w, i) => {
      const { distance, offset } = trackCoordinates(w.position.x, w.position.z);
      assert.ok(offset > 3 && offset < 3.65);
      covered[i].add(Math.floor(distance));
    });
  }
  assert.ok(sawToss);
  assert.ok(covered.every((distances) => distances.size > 11));
  const walked = new Set(covered.flatMap((s) => [...s]));
  for (let d = 2; d < entranceWalkLength - 2; d++)
    assert.ok(walked.has(d), `walked metre ${d}`);
  assert.notDeepEqual(pose(), resting);
  assert.equal(update(75001), false, "animation updates at 24 Hz");
  assert.equal(update(76000, true), true);
  assert.deepEqual(pose(), resting);
  assert.equal(chips.count, 0);
  assert.equal(update(77000, true), false);
});

test("zoom, offscreen culling and re-opening the courtyard preserve the same winter frame", () => {
  for (const detail of [true, false]) {
    const camera = new THREE.PerspectiveCamera(45, 0.65, 0.1, 1000);
    const view = Object.assign(Object.create(AtlasScene.prototype), {
      camera,
      winterExterior: createWinterExterior({ floor, detail }),
    });
    const { bounds } = view.winterExterior;
    const center = bounds.getCenter(new THREE.Vector3());
    const frame = (time, distance, away = false) => {
      camera.position.copy(center);
      camera.position.y = bounds.max.y + distance;
      camera.lookAt(away ? new THREE.Vector3(500, 0, 0) : center);
      camera.updateMatrixWorld();
      return view.updateWinterExterior(time);
    };
    const pose = () => {
      const { group } = view.winterExterior;
      const chips = group.getObjectByName("Снег, сброшенный лопатами");
      return {
        students: group.children
          .filter((obj) => obj.name.startsWith("Студент"))
          .map((obj) => obj.position.toArray()),
        shadows: [
          ...group.getObjectByName("Тени во дворе").instanceMatrix.array,
        ],
        patches: [
          ...group.getObjectByName("Снег перед ковшами").instanceMatrix.array,
        ],
        snow: [...chips.instanceMatrix.array.slice(0, 16 * chips.count)],
      };
    };
    const initial = pose();
    assert.ok(frame(28800, 178));
    const visible = pose();
    assert.notDeepEqual(visible.students, initial.students);
    assert.ok(visible.snow.length > 0);
    assert.equal(frame(28816, 181), false);
    assert.deepEqual(pose(), visible);
    assert.equal(frame(38600, 181), false);
    assert.ok(frame(38616, 179));
    assert.deepEqual(pose(), visible);
    assert.equal(frame(38632, 90, true), false);
    assert.ok(frame(59000, 90));
    assert.deepEqual(pose(), visible);
    view.winterExterior = createWinterExterior({ floor, detail });
    assert.equal(frame(71000, 240), false);
    assert.deepEqual(pose(), visible);
    assert.ok(frame(72000, 93));
    assert.deepEqual(pose(), visible);
    assert.ok(frame(72500, 93));
    assert.notDeepEqual(pose(), visible);
    view.reducedMotion = true;
    assert.equal(frame(73000, 93), false);
    assert.deepEqual(pose(), initial);
  }
});

test("low quality keeps the four walking students with simpler figures and a lower animation budget", () => {
  const modest = createWinterExterior({ floor, detail: false });
  const full = createWinterExterior({ floor });
  const vertices = (scene) => {
    let count = 0;
    scene.group.traverse((obj) => {
      count += obj.geometry?.attributes.position.count || 0;
    });
    return count;
  };
  assert.ok(vertices(modest) < vertices(full));
  assert.equal(
    modest.group.children.filter((o) => o.name.startsWith("Студент")).length,
    4,
  );
  modest.update(0);
  full.update(0);
  assert.equal(full.update(50), true);
  assert.equal(modest.update(50), false);
  assert.equal(modest.update(70), true);
});

test("both boots stay planted through the push and the snow leaves the loaded blade towards the curb", () => {
  const { group, update } = createWinterExterior({ floor, detail: false });
  const worker = group.getObjectByName("Студент с лопатой 1");
  const limbs = worker.getObjectByName("Руки и ноги");
  const shovel = worker.getObjectByName("Лопата");
  const load = worker.getObjectByName("Снег в ковше");
  const chips = group.getObjectByName("Снег, сброшенный лопатами");
  const sample = (phase) => {
    update((phase - 0.12) * 5550);
    group.updateMatrixWorld(true);
  };
  function instancePosition(mesh, index) {
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(index, matrix);
    return mesh.localToWorld(new THREE.Vector3().setFromMatrixPosition(matrix));
  }
  sample(0.51);
  const head = worker.getObjectByName("Голова");
  const loadingGaze = head.rotation.x;
  const heels = [2, 5].map((i) => instancePosition(limbs, i));
  const resting = shovel.position.clone();
  assert.equal(load.visible, false);
  for (const phase of [0.55, 0.6, 0.635, 0.7, 0.76]) {
    sample(phase);
    for (const [i, index] of [2, 5].entries())
      assert.ok(heels[i].distanceTo(instancePosition(limbs, index)) < 0.001);
    for (const [index, grip] of [
      [8, [-0.14, 0.99, -0.99]],
      [11, [0, 0.52, -0.52]],
    ])
      assert.ok(
        shovel
          .localToWorld(new THREE.Vector3(...grip))
          .distanceTo(instancePosition(limbs, index)) < 0.001,
      );
    assert.equal(load.visible, true);
    if (phase === 0.635) {
      assert.ok(shovel.position.z - resting.z > 0.5);
      assert.ok(shovel.position.y < 0.1);
    }
  }
  sample(0.775);
  assert.equal(load.visible, false);
  assert.ok(shovel.rotation.y > 0.15 && head.rotation.y > 0.1);
  assert.ok(head.rotation.x < loadingGaze);
  assert.ok(chips.count >= 5);
  const origin = load.getWorldPosition(new THREE.Vector3());
  assert.ok(origin.distanceTo(instancePosition(chips, 0)) < 0.001);
  sample(0.81);
  const flying = instancePosition(chips, 0);
  assert.ok(flying.y > origin.y && flying.x < origin.x - 0.2);
});

test("unrelated floors get no outdoor decoration", () => {
  for (const badFloor of [undefined, { ...floor, campusId: "s-20" }]) {
    const { group, update } = createWinterExterior({ floor: badFloor });
    assert.equal(group.children.length, 0);
    assert.equal(update(1000), false);
  }
});

test("the stone threshold supports the snow and boots on both sides of the oblique V-78 entrance", () => {
  const edge = JSON.parse(
    readFileSync(new URL("../public/data/exterior-hall.json", import.meta.url)),
  ).entranceFrontSegment;
  const rise = landingRise(edge);
  const reference = [-4.9, 4.9].map((side) => sampleEntranceWalk(3.63, side));
  assert.equal(rise(reference[0].x, reference[0].z), 0);
  assert.ok(rise(reference[1].x, reference[1].z) > 0.1);
  assert.equal(landingRise(null)(reference[1].x, reference[1].z), 0);
  for (const detail of [false, true]) {
    const { group, update } = createWinterExterior({
      floor,
      entranceEdge: edge,
      detail,
    });
    const geo = group.getObjectByName("Сугробы по краям прохода").geometry;
    const pos = geo.attributes.position;
    const landings = new Set();
    for (let i = 0; i < pos.count; i++) {
      const ground = rise(pos.getX(i), pos.getZ(i));
      landings.add(ground);
      assert.ok(pos.getY(i) >= ground);
      assert.ok(geo.attributes.normal.getY(i) > 0);
    }
    assert.equal(landings.size, 2);
    assert.ok(pos.count < (detail ? 8000 : 3000));
    const worker = group.getObjectByName("Студент с лопатой 1");
    const limbs = worker.getObjectByName("Руки и ноги");
    const matrix = new THREE.Matrix4(),
      foot = new THREE.Vector3();
    const stepped = new Set();
    for (let time = 0; time < 57000; time += 96) {
      update(time);
      group.updateMatrixWorld(true);
      for (const index of [2, 5]) {
        limbs.getMatrixAt(index, matrix);
        limbs.localToWorld(foot.setFromMatrixPosition(matrix));
        const ground = rise(foot.x, foot.z) + group.position.y;
        assert.ok(
          foot.y - ground >= 0.05,
          "a boot must clear the top of the step",
        );
        if (foot.y - ground < 0.15) stepped.add(ground);
      }
    }
    assert.equal(stepped.size, 2);
  }
});
