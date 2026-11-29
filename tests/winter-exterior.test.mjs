import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { getMainEntranceApproach } from "../src/data/navigation.js";
import { pointInLocationPolygon } from "../src/location.js";
import { createWinterExterior } from "../src/map/winter-exterior.js";

const floor = JSON.parse(
  readFileSync(
    new URL("../public/data/campuses/v-78/v-78-floor2.json", import.meta.url),
  ),
);

test("winter props hug the two edges of the verified entrance approach", () => {
  const groundY = -0.2;
  const { group } = createWinterExterior({ floor, groundY });
  const approach = getMainEntranceApproach(floor);
  assert.deepEqual(group.position.toArray(), [
    approach.center[0],
    groundY,
    approach.center[1],
  ]);
  group.updateMatrixWorld(true);
  const drifts = group.getObjectByName("Сугробы по краям прохода");
  assert.equal(drifts.isInstancedMesh, true);
  const pieces = group.children.filter(({ name }) =>
    name.startsWith("Студент"),
  );
  assert.equal(pieces.length, 3);
  for (const worker of pieces) {
    const at = worker.getWorldPosition(new THREE.Vector3());
    assert.ok(pointInLocationPolygon([at.x, at.z], approach));
  }

  const check = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < drifts.count; i++) {
    drifts.getMatrixAt(i, matrix);
    for (let j = 0; j < 20; j++) {
      const angle = (j * Math.PI) / 10;
      check
        .set(Math.cos(angle), 0, Math.sin(angle))
        .applyMatrix4(matrix)
        .applyMatrix4(drifts.matrixWorld);
      assert.ok(pointInLocationPolygon([check.x, check.z], approach));
    }
  }
});

test("the shovels move, toss snow, and settle when motion is reduced", () => {
  const { group, update } = createWinterExterior({ floor });
  const workers = group.children.filter(({ name }) =>
    name.startsWith("Студент"),
  );
  const poses = () =>
    workers.map(
      ({ children }) => children.find(({ isGroup }) => isGroup).rotation.x,
    );
  const resting = poses();
  const chips = group.getObjectByName("Снег, сброшенный лопатами");
  assert.equal(chips.count, 0);
  assert.equal(update(210), true);
  assert.notDeepEqual(poses(), resting);
  assert.ok(chips.count > 0);
  assert.equal(update(211), false, "animation updates at 24 Hz");
  assert.equal(update(900, true), true);
  assert.deepEqual(poses(), resting);
  assert.equal(chips.count, 0);
  assert.equal(update(950, true), false);
});

test("unrelated floors get no outdoor decoration", () => {
  for (const badFloor of [undefined, { ...floor, campusId: "s-20" }]) {
    const { group, update } = createWinterExterior({ floor: badFloor });
    assert.equal(group.children.length, 0);
    assert.equal(update(1000), false);
  }
});
