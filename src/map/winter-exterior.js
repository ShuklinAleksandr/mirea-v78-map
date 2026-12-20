import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createCourtyardFir } from "./winter-fir.js";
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
  banks.userData.snowSurface = true;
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

// In the student's frame +Z points towards the blade. Both grips and the load
// are expressed in blade coordinates, so they follow the same rigid shovel.
const grips = [
  new THREE.Vector3(-0.14, 0.99, -0.99),
  new THREE.Vector3(0, 0.52, -0.52),
];
const loadCenter = new THREE.Vector3(0, 0.15, 0.06);
const walkEnds = 0.39;
const releasePhase = 0.775;

// phase, blade height / reach / pitch, pelvis height / shift, forward lean
const strokes = [
  [0, 0.48, 0.96, -0.16, 0.85, 0.0, 0.08],
  [walkEnds, 0.48, 0.96, -0.16, 0.85, 0.0, 0.08],
  [0.51, 0.08, 0.76, -0.01, 0.69, -0.06, 0.43],
  [0.635, 0.08, 1.39, -0.025, 0.69, 0.25, 0.55],
  [0.7, 0.48, 1.13, -0.19, 0.73, 0.16, 0.32],
  [0.81, 1.49, 1.42, -1.02, 0.9, 0.12, -0.1],
  [0.865, 1.36, 1.42, -0.91, 0.89, 0.09, -0.06],
  [1, 0.48, 0.96, -0.16, 0.85, 0.0, 0.08],
];
function sampleStroke(phase, result) {
  const end = strokes.findIndex((p) => p[0] > phase);
  const a = strokes[end - 1];
  const b = strokes[end];
  const t = ease(phase, a[0], b[0]);
  for (let i = 1; i < b.length; i++) result[i - 1] = mix(a[i], b[i], t);
  return result;
}

function buildFigure(primitives, material, limbMaterial, coat, scarf, detail) {
  const figures = new THREE.Group();
  const torso = new THREE.Group();
  const tool = new THREE.Group();
  tool.name = "Лопата";
  figures.add(torso, tool);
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
      start.map((v, i) => mix(v, end[i], 0.5)),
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

  add("oval", coat, [0, 0.35, 0], [0.39, 0.49, 0.28]);
  add("oval", scarf, [0, 0.71, 0.09], [0.26, 0.1, 0.23]);
  add("oval", scarf, [0.13, 0.54, 0.25], [0.08, 0.2, 0.045]);
  // Backpack straps and zipper follow the parka through the bend and twist.
  rod([0, 0.12, 0.225], [0, 0.64, 0.255], 0.014, 0xaebbbf);
  for (const side of [-1, 1]) {
    rod([side * 0.25, 0.64, 0.13], [side * 0.29, 0.35, 0.18], 0.042, 0x394952);
    if (detail) {
      rod([side * 0.25, 0.22, 0.2], [side * 0.14, 0.3, 0.25], 0.022, scarf);
    }
  }
  add("oval", 0x26384a, [0, 0.38, -0.25], [0.27, 0.36, 0.13]);
  add("oval", scarf, [0, 0.43, -0.36], [0.2, 0.095, 0.026]);
  layer(torso);

  const head = new THREE.Group();
  head.name = "Голова";
  head.position.set(0, 0.72, 0.07);
  torso.add(head);
  add("oval", 0xe6ba99, [0, 0.17, 0], [0.21, 0.24, 0.2]);
  add("oval", 0xd6a883, [0, 0.155, 0.19], [0.04, 0.052, 0.044]);
  add("oval", coat, [0, 0.32, -0.02], [0.23, 0.18, 0.22]);
  add("oval", scarf, [0, 0.285, -0.012], [0.233, 0.068, 0.224]);
  add("oval", scarf, [0, 0.48, -0.02], [0.081, 0.081, 0.081]);
  if (detail) {
    for (const side of [-1, 1])
      add(
        "oval",
        0x493b35,
        [side * 0.078, 0.205, 0.185],
        [0.018, 0.016, 0.014],
      );
  }
  layer(head);

  rod([0.15, 0.08, -0.08], grips[0].toArray(), 0.052, 0xbe7a3e);
  for (const side of [-1, 1]) {
    rod(
      grips[0].toArray(),
      [-0.14 + side * 0.145, 1.11, -1.07],
      0.037,
      0xed8b3c,
    );
    add("box", 0x41677b, [side * 0.37, 0.11, 0.015], [0.06, 0.19, 0.47]);
  }
  add("box", 0xe98138, [-0.14, 1.12, -1.08], [0.35, 0.08, 0.08]);
  add("box", 0x347898, [0, 0, 0.035], [0.81, 0.09, 0.57]);
  add("box", 0x90cee2, [0, 0.004, 0.32], [0.81, 0.07, 0.08]);
  add("box", 0x346479, [0, 0.098, -0.215], [0.78, 0.22, 0.055]);
  if (detail) {
    for (const x of [-0.24, 0, 0.24])
      rod([x, 0.084, -0.2], [x, 0.05, 0.24], 0.02, 0x69a2b7);
  }
  layer(tool);

  // One instanced draw per person for both articulated arms, both legs and shoes.
  const limbs = new THREE.InstancedMesh(
    primitives.oval.clone(),
    limbMaterial,
    12,
  );
  limbs.name = "Руки и ноги";
  limbs.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.1);
  limbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < 12; i++) {
    const palette =
      i < 6 ? [0x2c384a, 0x364253, 0x222d38] : [coat, coat, 0x293849];
    limbs.setColorAt(i, new THREE.Color(palette[i % 3]));
  }
  figures.add(limbs);
  return { figures, torso, head, tool, limbs };
}

// Each cycle moves a whole number of steps between two fixed work sites.
// Reversals therefore happen with both boots planted before the next walk.
const sitesPerSection = 6;
function walkingPose(person, cycle, t) {
  const n = (cycle + person.firstSite) % (2 * sitesPerSection);
  const returning = n >= sitesPerSection;
  const along = returning ? 2 * sitesPerSection - n - t : n + t;
  const d = person.start + (along * person.span) / sitesPerSection;
  const p = sampleEntranceWalk(d, person.side * 3.38);
  // Average tangents through the bend by the pavilion.
  const a = sampleEntranceWalk(d - 0.45, person.side * 3.38);
  const b = sampleEntranceWalk(d + 0.45, person.side * 3.38);
  const heading = Math.atan2(b.x - a.x, b.z - a.z);
  const walking = Math.sin(Math.PI * t);
  p.heading =
    heading + person.side * mix(1.43, returning ? Math.PI : 0, walking);
  return p;
}

function footprintAt(person, cycle, t, side) {
  const p = walkingPose(person, cycle, t);
  const x = side * 0.185,
    z = -side * 0.17;
  return {
    x: p.x + x * Math.cos(p.heading) + z * Math.sin(p.heading),
    z: p.z - x * Math.sin(p.heading) + z * Math.cos(p.heading),
    heading: p.heading,
  };
}

function prepareSteps(person, cycle) {
  if (person.cycle === cycle) return;
  person.cycle = cycle;
  person.steps = [-1, 1].map((side, foot) =>
    [0, (1.5 + foot) / 6, (3.5 + foot) / 6, 1].map((t) =>
      footprintAt(person, cycle, t, side),
    ),
  );
  person.site = walkingPose(person, cycle, 1);
}

const axis = new THREE.Vector3(),
  bend = new THREE.Vector3(),
  joint = new THREE.Vector3();
const shoulder = new THREE.Vector3(),
  extremity = new THREE.Vector3();
const legPole = new THREE.Vector3(0, 0, 1),
  armPole = new THREE.Vector3();
const node = new THREE.Object3D(),
  part = new THREE.Object3D();

function drawSegment(mesh, i, a, b, width) {
  axis.subVectors(b, a);
  part.scale.set(width, axis.length() * 0.5 + width * 0.45, width);
  part.quaternion.setFromUnitVectors(Y, axis.normalize());
  part.position.lerpVectors(a, b, 0.5);
  part.updateMatrix();
  mesh.setMatrixAt(i, part.matrix);
}

// Bend both segments towards the elbow/knee pole while keeping the endpoint
// exactly on its grip or boot. The heel remains in world space during loading.
function drawLimb(mesh, i, a, b, pole, length, width) {
  axis.subVectors(b, a);
  const half = axis.length() * 0.5;
  axis.normalize();
  bend.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
  joint
    .lerpVectors(a, b, 0.5)
    .addScaledVector(
      bend,
      Math.sqrt(Math.max(0, length * length - half * half)),
    );
  drawSegment(mesh, i, a, joint, width);
  drawSegment(mesh, i + 1, joint, b, width * 0.87);
}

function poseLimbs(person, t, at) {
  const { limbs, tool, torso } = person;
  const sin = Math.sin(at.heading),
    cos = Math.cos(at.heading);
  torso.updateMatrix();
  tool.updateMatrix();
  for (let foot = 0; foot < 2; foot++) {
    const side = foot * 2 - 1;
    const progress = THREE.MathUtils.clamp(t * 6 - foot, 0, 6);
    const step = Math.min(2, Math.floor(progress / 2));
    const swing = Math.min(1, progress - step * 2);
    const weight = ease(swing, 0, 1);
    const from = person.steps[foot][step],
      to = person.steps[foot][step + 1];
    const dx = mix(from.x, to.x, weight) - at.x,
      dz = mix(from.z, to.z, weight) - at.z;
    const lift = 0.19 * Math.sin(Math.PI * swing) ** 2;
    extremity.set(dx * cos - dz * sin, 0.12 + lift, dx * sin + dz * cos);
    shoulder.set(side * 0.17, 0, 0).applyMatrix4(torso.matrix);
    drawLimb(limbs, foot * 3, shoulder, extremity, legPole, 0.45, 0.14);
    part.rotation.set(0, mix(from.heading, to.heading, weight) - at.heading, 0);
    part.position.copy(extremity);
    part.scale.set(0.16, 0.12, 0.265);
    part.updateMatrix();
    limbs.setMatrixAt(foot * 3 + 2, part.matrix);

    shoulder.set(side * 0.31, 0.54, 0.02).applyMatrix4(torso.matrix);
    extremity.copy(grips[foot]).applyMatrix4(tool.matrix);
    armPole.set(side, -0.15, -0.6);
    drawLimb(limbs, 6 + foot * 3, shoulder, extremity, armPole, 0.39, 0.135);
    part.rotation.set(0, 0, 0);
    part.position.copy(extremity);
    part.scale.set(0.11, 0.11, 0.12);
    part.updateMatrix();
    limbs.setMatrixAt(8 + foot * 3, part.matrix);
  }
  limbs.instanceMatrix.needsUpdate = true;
}

// Shift weight over the lead boot to scoop, then turn into the throw. Feet
// stay planted and both hands still follow the same rigid shaft.
function throwTurn(phase) {
  return ease(phase, 0.64, 0.8) - ease(phase, 0.85, 1);
}
function setBlade(tool, stroke, turn, lift = 0) {
  tool.position.set(0.12 + 0.25 * turn, stroke[0] + lift, stroke[1]);
  tool.rotation.set(stroke[2], 0.28 * turn, -0.16 * turn, "YXZ");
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
  const fir = createCourtyardFir(detail);
  group.add(buildSnowbanks(), buildShovelMarks(), fir);

  const snow = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.95,
  });
  snow.userData.darkColor = 0xc8dded;
  const clothes = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    vertexColors: true,
  });
  clothes.userData.darkColor = 0xc0cfe0;
  const limbMaterial = clothes.clone();
  limbMaterial.vertexColors = false; // Sleeves and boots use per-instance color.
  const primitives = {
    oval: new THREE.SphereGeometry(1, detail ? 8 : 6, detail ? 6 : 4),
    box: new THREE.BoxGeometry(1, 1, 1),
    rod: new THREE.CylinderGeometry(1, 1, 1, 6),
  };
  // Coat, scarf, work cadence (ms), starting phase and site in the section.
  const crew = [
    [0xd44a30, 0xffdf83, 5550, 0.12, 0],
    [0x087f8b, 0xffca54, 5870, 0.56, 4],
    [0x6255ab, 0xffb28a, 5370, 0.29, 2],
    [0x318361, 0xffad80, 5680, 0.79, 1],
  ];
  const section = (entranceWalkLength - 3.2) / crew.length;
  const people = crew.map(([coat, scarf, period, offset, firstSite], i) => {
    const worker = buildFigure(
      primitives,
      clothes,
      limbMaterial,
      coat,
      scarf,
      detail,
    );
    const load = new THREE.Mesh(primitives.oval.clone(), snow);
    load.name = "Снег в ковше";
    load.position.copy(loadCenter);
    worker.tool.add(load);
    worker.figures.name = `Студент с лопатой ${i + 1}`;
    group.add(worker.figures);
    return {
      ...worker,
      load,
      side: i % 2 ? 1 : -1,
      period,
      offset,
      firstSite,
      start: 1.6 + i * section - (i > 0 ? 1 : 0),
      span: section + (i > 0 ? 1 : 0) + (i + 1 < crew.length ? 1 : 0),
    };
  });

  function instances(geometry, material, count, name) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  }
  const patches = instances(
    primitives.oval.clone(),
    snow,
    people.length,
    "Снег перед ковшами",
  );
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
  const shadows = instances(
    footprint,
    shadowMaterial,
    people.length + 1,
    "Тени во дворе",
  );
  node.position.copy(fir.position);
  node.position.y += 0.015;
  node.scale.set(3.5, 1, 3.1);
  node.rotation.set(0, 0, 0);
  node.updateMatrix();
  shadows.setMatrixAt(people.length, node.matrix);
  const chipsPerShovel = detail ? 10 : 5;
  // The economy renderer runs at 30 Hz: one pose every two frames.
  const framesPerSecond = detail ? 24 : 15;
  const chips = instances(
    new THREE.IcosahedronGeometry(1, 0),
    snow,
    people.length * chipsPerShovel,
    "Снег, сброшенный лопатами",
  );
  const stroke = [];
  const release = new THREE.Object3D();
  setBlade(release, sampleStroke(releasePhase, []), throwTurn(releasePhase));
  release.updateMatrix();
  const launch = loadCenter.clone().applyMatrix4(release.matrix);
  let lastFrame;

  function update(time, reducedMotion = false) {
    const frame = reducedMotion
      ? -1
      : Math.floor(((time + 0.75) * framesPerSecond) / 1000);
    if (frame === lastFrame) return false;
    lastFrame = frame;
    let visibleChips = 0;
    for (let i = 0; i < people.length; i++) {
      const person = people[i];
      const cycle = (reducedMotion ? 0 : time / person.period) + person.offset;
      const phase = cycle % 1;
      prepareSteps(person, Math.floor(cycle));
      const t = ease(phase, 0, walkEnds);
      const at = t === 1 ? person.site : walkingPose(person, person.cycle, t);
      person.figures.position.set(at.x, 0.02, at.z);
      person.figures.rotation.y = at.heading;
      node.position.set(at.x + 0.07, 0.018, at.z - 0.09);
      node.rotation.set(0, at.heading, 0);
      node.scale.set(0.51, 1, 0.74);
      node.updateMatrix();
      shadows.setMatrixAt(i, node.matrix);

      sampleStroke(phase, stroke);
      const bob = 0.055 * Math.sin(t * Math.PI * 6) ** 2;
      const turn = throwTurn(phase);
      const crouch = ease(phase, walkEnds, 0.52) - ease(phase, 0.64, 0.8);
      const stride = Math.sin(t * Math.PI * 6);
      person.torso.position.set(
        0.055 * stride - 0.08 * crouch + 0.11 * turn,
        stroke[3] + bob,
        stroke[4],
      );
      person.torso.rotation.set(
        stroke[5],
        0.32 * turn - 0.14 * crouch,
        -0.045 * stride,
      );
      person.head.rotation.set(
        0.16 * crouch - 0.12 * turn,
        0.22 * turn - 0.08 * stride,
        0,
      );
      setBlade(person.tool, stroke, turn, bob);
      poseLimbs(person, t, at);
      const fill = ease(phase, 0.515, 0.635);
      person.load.visible = fill > 0.001 && phase < releasePhase;
      person.load.scale.set(0.36 * fill, 0.21 * fill, 0.32 * fill);

      const site = person.site;
      const sin = Math.sin(site.heading),
        cos = Math.cos(site.heading);
      const patch = Math.min(1 - fill, ease(phase, 0, 0.18));
      node.position.set(
        site.x + sin * 1.22 + cos * 0.12,
        0.04,
        site.z + cos * 1.22 - sin * 0.12,
      );
      node.rotation.set(0, site.heading, 0);
      node.scale.set(0.62 * patch, 0.24 * patch, 0.48 * patch);
      node.updateMatrix();
      patches.setMatrixAt(i, node.matrix);

      if (reducedMotion || phase < releasePhase) continue;
      const seconds = ((phase - releasePhase) * person.period) / 1000;
      for (let j = 0; j < chipsPerShovel; j++) {
        const height =
          launch.y + (1.6 + (j % 3) * 0.34) * seconds - 4.905 * seconds ** 2;
        if (height <= 0.12) continue;
        const forward = launch.z + (1.55 + (j % 4) * 0.22) * seconds;
        const sideways = launch.x + (0.42 + ((j % 5) - 2) * 0.33) * seconds;
        node.position.set(
          site.x + forward * sin + sideways * cos,
          0.02 + height,
          site.z + forward * cos - sideways * sin,
        );
        node.rotation.set(seconds * 4, seconds * 5, j);
        node.scale.setScalar((0.14 + (j % 3) * 0.032) * (1 - 0.27 * seconds));
        node.updateMatrix();
        chips.setMatrixAt(visibleChips++, node.matrix);
      }
    }
    shadows.instanceMatrix.needsUpdate = true;
    patches.instanceMatrix.needsUpdate = true;
    chips.count = visibleChips;
    if (visibleChips) chips.instanceMatrix.needsUpdate = true;
    return true;
  }

  update(0, true);
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(
    group.getObjectByName("Сугробы по краям прохода"),
  );
  bounds.max.y = groundY + 3;
  return { group, update, bounds };
}
