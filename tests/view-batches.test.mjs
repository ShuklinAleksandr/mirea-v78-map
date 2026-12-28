import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  instanceBatch,
  roomAtFace,
  visibleBatches,
} from "../src/map/view-batches.js";

const target = new THREE.Vector3();
const camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
function move(x, y = 0) {
  target.set(x, y, 0);
  camera.position.set(x, y, 14);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  return camera;
}

function desks(n) {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial(),
    n,
  );
  for (let i = 0; i < n; i++) {
    mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(15 * i, 0, 0));
    mesh.setColorAt(i, new THREE.Color(i / n, 0.3, 1 - i / n));
  }
  return mesh;
}

test("view filtering leaves the initial mesh intact, then keeps colours, bounds and offsets after a round trip", () => {
  const mesh = desks(256);
  const original = mesh.instanceMatrix.array;
  const colors = mesh.instanceColor.array;
  const root = new THREE.Group();
  root.position.set(1, 2, 0);
  root.add(mesh);
  const update = visibleBatches(root);
  assert.deepEqual(mesh.instanceMatrix.array, original);
  assert.deepEqual(mesh.instanceColor.array, colors);
  const whole = mesh.boundingBox.clone();
  for (const i of [25, 200, 0, 255, 25]) {
    update(move(1 + 15 * i, 2), target);
    assert.equal(mesh.count, 1);
    assert.deepEqual(
      mesh.instanceMatrix.array.slice(0, 16),
      original.slice(i * 16, i * 16 + 16),
    );
    assert.deepEqual(
      mesh.instanceColor.array.slice(0, 3),
      colors.slice(i * 3, i * 3 + 3),
    );
    assert.deepEqual(mesh.boundingBox, whole);
    const revision = mesh.instanceMatrix.version;
    update(camera, target);
    update(move(1.05 + 15 * i, 2), target);
    assert.equal(
      mesh.instanceMatrix.version,
      revision,
      "same objects stay in the same GPU slots",
    );
    assert.ok(mesh.instanceMatrix.updateRanges.length <= 1);
    update(move(-500), target);
    assert.equal(mesh.count, 0);
  }
  assert.equal(mesh.instanceMatrix.usage, THREE.DynamicDrawUsage);
  assert.equal(mesh.instanceMatrix.updateRanges.length, 1);
});

test("rotated long objects intersecting a viewport edge survive even when their centres are offscreen", () => {
  const mesh = desks(90);
  const wide = new THREE.Matrix4()
    .makeRotationY(0.52)
    .scale(new THREE.Vector3(31, 2, 0.4))
    .setPosition(-13, 0, 0);
  mesh.setMatrixAt(0, wide);
  const update = visibleBatches(mesh);
  update(move(0), target);
  assert.equal(mesh.count, 1);
  update(move(-48), target);
  assert.equal(mesh.count, 0);
  update(move(0), target);
  assert.deepEqual(
    mesh.instanceMatrix.array.slice(0, 16),
    new Float32Array(wide.elements),
  );
});

test("desk extras are selected as whole rooms after the fixed furniture and can change order", () => {
  const mesh = desks(8);
  const rooms = [
    { x: 30, z: 0, start: 0, count: 3 },
    { x: 75, z: 0, start: 3, count: 3 },
  ];
  const select = instanceBatch(mesh, { fixed: 2, capacity: 4, rooms });
  const update = visibleBatches(mesh);
  select(new THREE.Vector3(74, 0, 0));
  const read = () =>
    Array.from(
      { length: mesh.count },
      (_, i) => mesh.instanceMatrix.array[i * 16 + 12],
    );
  assert.deepEqual(read(), [0, 15, 75, 90, 105]);
  select(new THREE.Vector3(32, 0, 0));
  assert.deepEqual(read(), [0, 15, 30, 45, 60]);
  update(move(104), target);
  assert.deepEqual(read(), [75, 90, 105]);
  update(move(15), target);
  assert.deepEqual(read(), [15]);
  update(move(58), target);
  assert.deepEqual(read(), [30, 45, 60]);
});

function surfaces() {
  const vertices = [],
    rooms = [];
  for (let i = 0; i < 650; i++) {
    const x = i * 42;
    vertices.push(x - 1, -1, 0, x + 1, -1, 0, x, 1, 0);
    rooms.push({ id: "room-" + i });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  mesh.userData.faceRooms = rooms;
  return mesh;
}
test("a ray on the visible floor or stair resolves its original room after index compaction", () => {
  const mesh = surfaces();
  const ray = new THREE.Raycaster();
  const pick = () => {
    ray.setFromCamera(new THREE.Vector2(), camera);
    const [hit] = ray.intersectObject(mesh);
    return roomAtFace(hit).id;
  };
  move(42 * 62);
  assert.equal(pick(), "room-62");
  const update = visibleBatches(mesh);
  assert.equal(pick(), "room-62");
  for (const i of [62, 75, 511, 2, 0, 649, 62]) {
    update(move(42 * i), target);
    assert.equal(mesh.geometry.drawRange.count, 3);
    assert.equal(pick(), "room-" + i);
    assert.deepEqual(
      mesh.geometry.index.array.slice(0, 3),
      Uint16Array.of(i * 3, i * 3 + 1, i * 3 + 2),
    );
    update(move(-54), target);
    assert.equal(mesh.geometry.drawRange.count, 0);
  }
});

test("indexed outlines are filtered in pairs, preserving their source index order", () => {
  const geo = new THREE.BufferGeometry();
  const points = [],
    indices = [];
  for (let i = 0; i < 910; i++) {
    points.push(i * 30, 0, 0, i * 30, 1, 0);
    indices.push(2 * i + 1, 2 * i);
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.userData.batchByView = true;
  const lines = new THREE.LineSegments(geo);
  const update = visibleBatches(lines);
  for (let i of [80, 370, 901, 80]) {
    update(move(i * 30), target);
    assert.equal(geo.drawRange.count, 2);
    assert.deepEqual(
      geo.index.array.slice(0, 2),
      Uint16Array.of(i * 2 + 1, i * 2),
    );
  }
});

test("shared geometry, manually clipped surfaces and animated instances stay under their original owner", () => {
  const left = surfaces(),
    right = left.clone(),
    moving = desks(100),
    partial = surfaces();
  right.position.x = 80;
  moving.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  partial.geometry.setDrawRange(6, 87);
  assert.equal(visibleBatches(left, right, moving, partial), null);
  assert.equal(left.geometry.index, null);
  assert.deepEqual(partial.geometry.drawRange, { start: 6, count: 87 });
  assert.equal(moving.count, 100);
});

test("A full overview can reuse offscreen slots at close zoom and restore all fixed furniture without overwriting colours", () => {
  const mesh = desks(7),
    matrices = mesh.instanceMatrix.array,
    colours = mesh.instanceColor.array;
  const rooms = [{ x: 75, z: 0, start: 0, count: 3 }];
  const select = instanceBatch(mesh, { fixed: 4, capacity: 0, rooms });
  const update = visibleBatches(mesh);
  const verify = (src, count) => {
    assert.equal(mesh.count, count);
    assert.equal(mesh.instanceMatrix.count, 4);
    assert.deepEqual(
      mesh.instanceMatrix.array.slice(0, 16 * count),
      matrices.slice(16 * src, 16 * (src + count)),
    );
    assert.deepEqual(
      mesh.instanceColor.array.slice(0, 3 * count),
      colours.slice(3 * src, 3 * (src + count)),
    );
  };
  for (const modest of [false, true]) {
    select(target);
    verify(0, 4);
    update(move(75), target, modest);
    verify(4, 3);
    update(move(30), target, modest);
    verify(2, 1);
    update(move(89), target, modest);
    verify(4, 3);
  }
  select(target);
  verify(0, 4);
});
