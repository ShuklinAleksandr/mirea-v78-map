import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { getMainEntranceApproach } from "../data/navigation.js";
import {
  ENTRANCE_WALK,
  entranceWalkLength,
  sampleEntranceWalk,
} from "./entrance-walk.js";

const Y = new THREE.Vector3(0, 1, 0);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (phase, start, end) =>
  THREE.MathUtils.smoothstep(phase, start, end);

// Fixed variations keep the snow in place when switching away from the exterior.
function noise(seed) {
  const v = Math.sin(seed * 53.19 + 17.3) * 43758.5453;
  return v - Math.floor(v);
}

function buildSnowbanks() {
  const positions = [],
    colors = [],
    indices = [];
  const baseColor = new THREE.Color();
  // Windward lip, packed ridge and a longer soft shoulder at the curb.
  const profile = [
    [-1, 0.015],
    [-0.62, 0.37],
    [-0.28, 0.82],
    [0.03, 1],
    [0.46, 0.69],
    [1, 0.018],
  ];
  for (const side of [-1, 1]) {
    let distance = 1.1 + noise(side) * 1.1;
    let seed = side + 2;
    while (distance < entranceWalkLength - 2.3) {
      const length = Math.min(
        3.6 + noise(++seed) * 7.5,
        entranceWalkLength - 1.4 - distance,
      );
      const steps = Math.ceil(length / 0.65);
      const height = 0.28 + noise(++seed) * 0.54;
      const start = positions.length / 3;
      for (let row = 0; row <= steps; row++) {
        const t = row / steps;
        const taper = 0.07 + 0.93 * Math.sin(Math.PI * t) ** 0.52;
        const d = distance + t * length;
        const ridge =
          ENTRANCE_WALK.width / 2 - 1.05 + 0.25 * Math.sin(0.85 * d + side);
        const width = (0.79 + 0.2 * Math.cos(d * 1.5)) * taper;
        for (const [col, [offset, rise]] of profile.entries()) {
          const grain = noise(seed + row * 7 + col * 41);
          const at = sampleEntranceWalk(d, side * (ridge + width * offset));
          positions.push(
            at.x,
            0.012 + rise * height * taper * (0.82 + 0.23 * grain),
            at.z,
          );
          baseColor.setHex(
            offset < -0.5 ? 0xc4d5e6 : offset > 0.6 ? 0xd6e3ec : 0xf4f8ff,
          );
          baseColor.multiplyScalar(0.91 + grain * 0.08);
          colors.push(baseColor.r, baseColor.g, baseColor.b);
          if (!row || !col) continue;
          const i = start + row * profile.length + col;
          const a = i - profile.length - 1,
            b = i - profile.length,
            c = i - 1;
          if (side > 0) indices.push(a, c, b, b, c, i);
          else indices.push(a, b, c, b, i, c);
        }
      }
      distance += length + 0.18 + noise(++seed) * 1.3;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
  });
  material.userData.darkColor = 0xb9cce1;
  const banks = new THREE.Mesh(geometry, material);
  banks.name = "Сугробы по краям прохода";
  banks.receiveShadow = true;
  return banks;
}

// Thin scuffs in leftover powder beside the cleared lane. All marks share one draw.
function buildShovelMarks() {
  const positions = [],
    colors = [];
  const tint = new THREE.Color();
  for (let i = 0; i < 96; i++) {
    const side = i % 2 ? -1 : 1;
    const d = 1.5 + noise(i + 23) * (entranceWalkLength - 3);
    const edge = side * (3.77 + noise(i + 41) * 0.92);
    const length = 0.38 + noise(i + 72) * 1.08;
    const width = 0.03 + noise(i + 51) * 0.09;
    const a = sampleEntranceWalk(d, edge);
    const b = sampleEntranceWalk(d + length * 0.62, edge - side * width);
    const c = sampleEntranceWalk(d + length, edge + side * 0.1);
    tint.setHex(i % 3 ? 0xd4e0e7 : 0xaabfca);
    positions.push(a.x, 0.012, a.z, b.x, 0.012, b.z, c.x, 0.012, c.z);
    for (let n = 0; n < 3; n++) colors.push(tint.r, tint.g, tint.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = 0xa3b9cc;
  const marks = new THREE.Mesh(geometry, material);
  marks.name = "Следы лопат у кромки снега";
  return marks;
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

  const legs = [];
  for (const [side, lean] of [
    [-1, 0.11],
    [1, -0.17],
  ]) {
    const x = side * 0.19;
    const hip = new THREE.Group();
    hip.position.set(x, 0.81, 0);
    add("oval", 0x253044, [0, -0.39, lean], [0.17, 0.46, 0.17]);
    add("oval", 0x263840, [0, -0.69, lean + 0.08], [0.2, 0.12, 0.29]);
    layer(hip);
    figures.add(hip);
    legs.push(hip);
  }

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
  return { figures, torso, tool, legs };
}

export function createWinterExterior({
  floor,
  groundY = ENTRANCE_WALK.surfaceY,
  detail = true,
} = {}) {
  const group = new THREE.Group();
  group.name = "Зимний подход к главному входу";
  if (!getMainEntranceApproach(floor)) return { group, update: () => false };
  group.position.y = groundY;
  group.add(buildSnowbanks(), buildShovelMarks());

  const snow = new THREE.MeshStandardMaterial({
    color: 0xf1f8ff,
    roughness: 0.95,
  });
  snow.userData.darkColor = 0xb9d0e6;
  const clothes = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    vertexColors: true,
  });
  clothes.userData.darkColor = 0xb8c9df;
  const transform = new THREE.Object3D();
  const primitives = {
    oval: new THREE.SphereGeometry(1, detail ? 8 : 6, detail ? 6 : 4),
    box: new THREE.BoxGeometry(1, 1, 1),
    rod: new THREE.CylinderGeometry(1, 1, 1, 6),
  };
  const uniforms = [
    [0xd95438, 0xffdf83],
    [0x208b91, 0xf8b754],
    [0x5e5bc0, 0xf7ae87],
    [0x368364, 0xfdab85],
  ];
  const people = uniforms.map(([coat, scarf], index) => {
    const worker = buildFigure(primitives, clothes, coat, scarf);
    const load = new THREE.Mesh(primitives.oval.clone(), snow);
    load.position.set(0.36, -0.88, 1.45);
    worker.tool.add(load);
    worker.figures.name = `Студент с лопатой ${index + 1}`;
    group.add(worker.figures);
    const section = (entranceWalkLength - 3.2) / uniforms.length;
    const start = 1.6 + index * section - (index > 0 ? 1 : 0);
    const end =
      1.6 + (index + 1) * section + (index + 1 < uniforms.length ? 1 : 0);
    return {
      ...worker,
      load,
      side: index % 2 ? 1 : -1,
      offset: (index * 0.31 + 0.12) % 1,
      start,
      span: end - start,
    };
  });
  for (const geometry of Object.values(primitives)) geometry.dispose();

  const footprint = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const opacity = new Float32Array(
    footprint.getAttribute("position").count * 4,
  );
  for (let i = 0; i < opacity.length; i += 4)
    opacity.set([1, 1, 1, i === 0 ? 0.4 : 0], i);
  footprint.setAttribute("color", new THREE.BufferAttribute(opacity, 4));
  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: 0x435567,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  shadowMaterial.userData.darkColor = 0x172330;
  const shadows = new THREE.InstancedMesh(
    footprint,
    shadowMaterial,
    people.length,
  );
  shadows.name = "Тени под ногами";
  shadows.frustumCulled = false;
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(shadows);

  const chipsPerShovel = detail ? 10 : 5;
  const framesPerSecond = detail ? 24 : 16;
  const chips = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    snow,
    people.length * chipsPerShovel,
  );
  chips.name = "Снег, сброшенный лопатами";
  chips.frustumCulled = false;
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(chips);
  let lastFrame;

  function update(time, reducedMotion = false) {
    const frameNumber = reducedMotion
      ? -1
      : Math.floor((time * framesPerSecond) / 1000);
    if (frameNumber === lastFrame) return false;
    lastFrame = frameNumber;
    let visibleChips = 0;
    for (const [personIndex, person] of people.entries()) {
      // Each student walks one stretch, stops, gathers snow, tosses it to the curb,
      // then carries on. Adjacent stretches cover both ends of the alley.
      const cycle = (reducedMotion ? 0 : time / 5100) + person.offset;
      const phase = cycle % 1;
      const walk = ease(phase, 0, 0.45);
      const travel =
        (Math.floor(cycle) + walk) * 2.15 + person.span * person.offset;
      const lap = travel % (person.span * 2);
      const returning = lap >= person.span;
      const distance = person.start + (returning ? person.span * 2 - lap : lap);
      const at = sampleEntranceWalk(distance, person.side * 3.38);
      const facing = THREE.MathUtils.clamp(
        (Math.sin((Math.PI * lap) / person.span) * person.span) / 2.5,
        -1,
        1,
      );
      const walkingAngle = Math.acos(facing);
      const shovel = ease(phase, 0.3, 0.53) * (1 - ease(phase, 0.85, 1));
      const direction =
        at.heading + person.side * mix(walkingAngle, Math.PI * 0.48, shovel);
      person.figures.position.set(at.x, 0.02, at.z);
      person.figures.rotation.y = direction;
      transform.position.set(at.x + 0.11, 0.018, at.z - 0.13);
      transform.rotation.set(0, direction, 0);
      transform.scale.set(0.56, 1, 0.83);
      transform.updateMatrix();
      shadows.setMatrixAt(personIndex, transform.matrix);
      const stride = Math.sin(walk * Math.PI * 6) * 0.39;
      person.legs[0].rotation.x = stride;
      person.legs[1].rotation.x = -stride;
      const scoop = ease(phase, 0.44, 0.58) * (1 - ease(phase, 0.61, 0.72));
      const toss = ease(phase, 0.61, 0.74) * (1 - ease(phase, 0.8, 0.98));
      person.torso.rotation.x = 0.06 + 0.34 * scoop - 0.12 * toss;
      person.tool.rotation.x = -0.16 + 0.32 * scoop - 0.8 * toss;
      person.tool.rotation.y = 0.22 * toss * person.side;
      const amount = ease(phase, 0.52, 0.63) * (1 - ease(phase, 0.69, 0.74));
      person.load.visible = amount > 0.02;
      person.load.scale.set(0.26, amount * 0.17, 0.24);
      if (reducedMotion || phase < 0.71 || phase > 0.91) continue;
      for (let i = 0; i < chipsPerShovel; i++) {
        const t = (phase - 0.71) * 3.65 - i * 0.009;
        if (t < 0 || t >= 0.65) continue;
        const forward = 1.15 + (0.48 + (i % 4) * 0.15) * t;
        const sideways = 0.43 + ((i % 7) - 3) * 0.21 * t;
        const sin = Math.sin(direction);
        const cos = Math.cos(direction);
        const height = 0.96 + (1.4 + (i % 3) * 0.42) * t - 4.9 * t * t;
        if (height <= 0.08) continue;
        transform.position.set(
          at.x + forward * sin + sideways * cos,
          height,
          at.z + forward * cos - sideways * sin,
        );
        transform.scale.setScalar((0.095 + (i % 3) * 0.032) * (1 - t * 0.65));
        transform.rotation.set(t * 4, t * 5, i);
        transform.updateMatrix();
        chips.setMatrixAt(visibleChips++, transform.matrix);
      }
    }
    shadows.instanceMatrix.needsUpdate = true;
    chips.count = visibleChips;
    if (visibleChips) chips.instanceMatrix.needsUpdate = true;
    return true;
  }

  update(0, true);
  // Static world bounds cover the entire walking cycle for visibility checks.
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(
    group.getObjectByName("Сугробы по краям прохода"),
  );
  bounds.max.y = groundY + 3;
  return { group, update, bounds };
}
