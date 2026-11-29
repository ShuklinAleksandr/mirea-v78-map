import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { getMainEntranceApproach } from "../data/navigation.js";
import { getEntranceLayout } from "./entrance-layout.js";

const Y = new THREE.Vector3(0, 1, 0);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (phase, start, end) =>
  THREE.MathUtils.smoothstep(phase, start, end);

function approachFrame(floor) {
  const approach = getMainEntranceApproach(floor);
  const entrance = getEntranceLayout(floor);
  if (!approach || !entrance || approach.points.length !== 4) return null;
  const { a, b } = entrance.front;
  const along = entrance.along;
  const across = (point) => point[0] * along[0] + point[1] * along[1];
  const far = approach.points
    .filter(
      (point) =>
        ![a, b].some(([x, z]) => Math.hypot(point[0] - x, point[1] - z) < 0.05),
    )
    .sort((first, second) => across(first) - across(second));
  if (far.length !== 2) return null;
  const center = approach.center;
  return {
    center,
    point: (u, v) =>
      center.map(
        (origin, i) =>
          mix(mix(a[i], b[i], u), mix(far[0][i], far[1][i], u), v) - origin,
      ),
  };
}

function buildFigure(primitives, material, coat, scarf) {
  const figures = new THREE.Group();
  const torso = new THREE.Group();
  torso.position.y = 0.81;
  const tool = new THREE.Group();
  tool.position.y = 0.24;
  torso.add(tool);
  figures.add(torso);
  let batch = [];

  function add(shape, color, position, scale, rotation) {
    const piece = primitives[shape].clone().scale(...scale);
    if (rotation) piece.applyQuaternion(rotation);
    piece.translate(...position);
    const tint = new THREE.Color(color);
    const colors = new Float32Array(piece.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    piece.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    batch.push(piece);
  }

  function rod(start, end, radius, color) {
    const direction = new THREE.Vector3(...end).sub(
      new THREE.Vector3(...start),
    );
    const length = direction.length();
    add(
      "rod",
      color,
      start.map((value, i) => mix(value, end[i], 0.5)),
      [radius, length, radius],
      new THREE.Quaternion().setFromUnitVectors(Y, direction.normalize()),
    );
  }

  function layer(parent) {
    const geometry = mergeGeometries(batch);
    for (const item of batch) item.dispose();
    batch = [];
    parent.add(new THREE.Mesh(geometry, material));
  }

  for (const [side, lean] of [
    [-1, 0.11],
    [1, -0.17],
  ]) {
    const x = side * 0.19;
    add("oval", 0x253044, [x, 0.42, lean], [0.17, 0.46, 0.17]);
    add("oval", 0x263840, [x, 0.12, lean + 0.08], [0.2, 0.12, 0.29]);
  }
  layer(figures);

  add("oval", coat, [0, 0.35, 0], [0.42, 0.5, 0.29]);
  add("oval", 0xd1e1eb, [0, 0.72, 0.04], [0.28, 0.09, 0.25]);
  add("oval", scarf, [0.02, 0.72, 0.2], [0.28, 0.1, 0.15]);
  add("oval", scarf, [0.13, 0.54, 0.26], [0.08, 0.2, 0.045]);
  add("oval", 0xe6ba99, [0, 0.91, 0.07], [0.22, 0.25, 0.21]);
  add("oval", coat, [0, 1.06, 0.05], [0.24, 0.19, 0.23]);
  add("oval", scarf, [0, 1.23, 0.05], [0.082, 0.086, 0.082]);
  add("oval", 0x242d40, [0, 0.39, -0.26], [0.28, 0.37, 0.13]);
  add("oval", scarf, [0, 0.45, -0.36], [0.23, 0.13, 0.025]);
  layer(torso);

  const leftGrip = [-0.09, 0.21, 0.43];
  const rightGrip = [0.12, -0.01, 0.69];
  rod([-0.34, 0.39, 0.02], leftGrip, 0.14, coat);
  rod([0.33, 0.4, 0.04], rightGrip, 0.14, coat);
  add("oval", 0x283442, leftGrip, [0.11, 0.12, 0.12]);
  add("oval", 0x283442, rightGrip, [0.11, 0.12, 0.12]);
  rod([-0.15, 0.31, 0.3], [0.36, -0.92, 1.39], 0.047, 0xb67a43);
  add("box", 0xe77c3c, [-0.16, 0.33, 0.29], [0.28, 0.09, 0.12]);
  add(
    "box",
    0x6287a1,
    [0.36, -0.97, 1.47],
    [0.57, 0.07, 0.53],
    new THREE.Quaternion().setFromAxisAngle(Y, 0.18),
  );
  add("box", 0xeef6ff, [0.39, -0.94, 1.71], [0.5, 0.055, 0.05]);
  layer(tool);
  return { figures, torso, tool };
}

export function createWinterExterior({ floor, groundY = -0.12 } = {}) {
  const group = new THREE.Group();
  group.name = "Зимний подход к главному входу";
  const frame = approachFrame(floor);
  if (!frame) return { group, update: () => false };
  group.position.set(frame.center[0], groundY, frame.center[1]);

  const snow = new THREE.MeshStandardMaterial({
    color: 0xf1f8ff,
    roughness: 0.95,
  });
  snow.userData.darkColor = 0xaecce6;
  const clothes = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    vertexColors: true,
  });
  clothes.userData.darkColor = 0xb8c9df;
  const transform = new THREE.Object3D();
  const drifts = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 5),
    snow,
    16,
  );
  drifts.name = "Сугробы по краям прохода";
  for (let i = 0; i < drifts.count; i++) {
    const left = i < drifts.count / 2;
    const step = i % (drifts.count / 2);
    const u = (left ? 0.103 : 0.897) + Math.sin(i * 4.41) * 0.017;
    const v = 0.14 + step * 0.083 + Math.cos(i * 2.17) * 0.012;
    const [x, z] = frame.point(u, v);
    transform.position.set(x, 0.008, z);
    transform.scale.set(
      0.52 + (i % 4) * 0.075,
      0.14 + (i % 5) * 0.05,
      1.2 + ((i * 3) % 5) * 0.24,
    );
    transform.rotation.set(0, Math.sin(i * 2.7) * 0.1, 0);
    transform.updateMatrix();
    drifts.setMatrixAt(i, transform.matrix);
  }
  group.add(drifts);

  const primitives = {
    oval: new THREE.SphereGeometry(1, 8, 6),
    box: new THREE.BoxGeometry(1, 1, 1),
    rod: new THREE.CylinderGeometry(1, 1, 1, 6),
  };
  const people = [
    {
      u: 0.247,
      v: 0.25,
      side: -1,
      coat: 0xdc573c,
      scarf: 0xffdf83,
      offset: 0.14,
    },
    {
      u: 0.753,
      v: 0.38,
      side: 1,
      coat: 0x1a8293,
      scarf: 0xf8b754,
      offset: 0.49,
    },
    {
      u: 0.235,
      v: 0.61,
      side: -1,
      coat: 0x5e5bc0,
      scarf: 0xf7ae87,
      offset: 0.81,
    },
  ].map(({ u, v, side, coat, scarf, offset }, index) => {
    const worker = buildFigure(primitives, clothes, coat, scarf);
    const [x, z] = frame.point(u, v);
    const [edgeX, edgeZ] = frame.point(u + side * 0.1, v + 0.01);
    const direction = Math.atan2(edgeX - x, edgeZ - z);
    worker.figures.position.set(x, 0.02, z);
    worker.figures.rotation.y = direction;
    worker.figures.scale.setScalar(1.06);
    worker.figures.name = `Студент с лопатой ${index + 1}`;
    group.add(worker.figures);
    return { ...worker, x, z, direction, offset };
  });
  for (const geometry of Object.values(primitives)) geometry.dispose();

  const chips = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    snow,
    people.length * 10,
  );
  chips.name = "Снег, сброшенный лопатами";
  chips.frustumCulled = false;
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(chips);
  let lastFrame;

  function update(time, reducedMotion = false) {
    const frameNumber = reducedMotion ? -1 : Math.floor(time * 0.024);
    if (frameNumber === lastFrame) return false;
    lastFrame = frameNumber;
    let visibleChips = 0;
    for (const person of people) {
      const phase = reducedMotion ? 0.16 : (time / 3650 + person.offset) % 1;
      const scoop = ease(phase, 0.08, 0.37) * (1 - ease(phase, 0.38, 0.58));
      const toss = ease(phase, 0.39, 0.56) * (1 - ease(phase, 0.61, 0.87));
      person.torso.rotation.x = 0.09 + 0.33 * scoop - 0.08 * toss;
      person.tool.rotation.x = 0.02 + 0.12 * scoop - 0.73 * toss;
      person.tool.rotation.y = -0.03 + 0.42 * toss;
      if (reducedMotion || phase < 0.53 || phase > 0.75) continue;
      for (let i = 0; i < 10; i++) {
        const t = (phase - 0.53) * 3.65 - i * 0.009;
        if (t < 0 || t >= 0.65) continue;
        const forward = 1.15 + (0.48 + (i % 4) * 0.15) * t;
        const sideways = 0.43 + ((i % 7) - 3) * 0.21 * t;
        const sin = Math.sin(person.direction);
        const cos = Math.cos(person.direction);
        const height = 0.96 + (1.4 + (i % 3) * 0.42) * t - 4.9 * t * t;
        if (height <= 0.08) continue;
        transform.position.set(
          person.x + forward * sin + sideways * cos,
          height,
          person.z + forward * cos - sideways * sin,
        );
        transform.scale.setScalar((0.095 + (i % 3) * 0.032) * (1 - t * 0.65));
        transform.rotation.set(t * 4, t * 5, i);
        transform.updateMatrix();
        chips.setMatrixAt(visibleChips++, transform.matrix);
      }
    }
    chips.count = visibleChips;
    if (visibleChips) chips.instanceMatrix.needsUpdate = true;
    return true;
  }

  update(0, true);
  return { group, update };
}
