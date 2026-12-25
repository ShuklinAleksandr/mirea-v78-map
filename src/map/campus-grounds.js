import { random } from "./surface-noise.js";
import { wingPoint } from "./teaching-wing.js";
import { finishGround } from "./site-finish.js";
import { stromynkaGarden } from "./stromynka.js";
import polygonClipping from "polygon-clipping";
import { pointInLocationPolygon } from "../location.js";
import { createStudents } from "./v78-students.js";
import { createV78Landmarks } from "./vernadsky78.js";
import {
  paintFrontage,
  turnLane,
  frontagePaths,
  frontageParking,
  isFrontageDrive,
} from "./v78-street.js";
import { createBusStops, snowOnFrontage } from "./v78-transport.js";
import { addTrees, siteShade, streetTreeProfile } from "./site-landscape.js";
import { createSnowbanks } from "./snow-cover.js";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  ENTRANCE_WALK,
  entranceWalkLength,
  sampleEntranceWalk,
} from "./entrance-walk.js";

const UP = new THREE.Vector3(0, 1, 0);
const CAR_COLORS = [
  0xa34d42, 0x657a92, 0xe1dfd5, 0x425568, 0x4f737f, 0xa0abb4, 0x34578a,
];

function addSurface(group, name, polygons, elevation, palette, flatGeometry) {
  const pieces = polygons
    .map((p) => flatGeometry(p, elevation))
    .filter(Boolean);
  if (!pieces.length) return;
  const geometry = mergeGeometries(pieces);
  pieces.forEach((g) => g.dispose());
  const [color, darkColor, winterLight, winterDark] = palette;
  // These are overlapping cartographic surfaces, all below the architecture.
  // Paint them low to high before solids, even on a 16-bit depth buffer.
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    depthWrite: false,
  });
  material.userData = { darkColor, winterLight, winterDark };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.snowSurface = elevation <= -0.2;
  finishGround(
    mesh,
    mesh.userData.snowSurface && material.color.g > material.color.r,
  );
  mesh.renderOrder = elevation;
  mesh.name = name;
  group.add(mesh);
}

// Store transform and colour per instance. Each primitive / season costs a
// single draw call, including car windows, lamp globes and snow-laden boughs.
function softShadowMaterial(tree = false) {
  const size = 32,
    pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5) * 2) / size - 1,
        dy = ((y + 0.5) * 2) / size - 1;
      const alpha = Math.max(0, 1 - dx * dx - dy * dy);
      const i = (y * size + x) * 4;
      pixels.set([255, 255, 255, Math.round(255 * alpha * alpha)], i);
    }
  const map = new THREE.DataTexture(pixels, size, size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const material = new THREE.MeshBasicMaterial({
    map,
    color: 0x283735,
    transparent: true,
    opacity: tree ? 0.21 : 0.33,
    depthWrite: false,
  });
  material.userData.darkColor = 0x263545;
  return material;
}

function makeBatches(group) {
  const batches = new Map();
  const pose = new THREE.Object3D();
  const colors = new THREE.Color();
  // Dark windows slope into a shorter roof, giving a readable car profile
  // even when each vehicle covers only a few pixels.
  function cabinGeometry() {
    const g = new THREE.BoxGeometry();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0)
        p.setXYZ(i, p.getX(i) * 0.86, p.getY(i), p.getZ(i) * 0.62);
    }
    g.computeVertexNormals();
    return g;
  }
  const shapes = {
    box: () => new THREE.BoxGeometry(),
    cabin: cabinGeometry,
    shadow: () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    twig: () => new THREE.CylinderGeometry(0.116, 0.5, 1, 5, 1, true),
    "tree-shadow": () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    post: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
    crown: () => new THREE.IcosahedronGeometry(1, 0),
    globe: () => new THREE.SphereGeometry(1, 8, 6),
  };
  function add(
    shape,
    color,
    x,
    y,
    z,
    sx,
    sy,
    sz,
    angle = 0,
    season = "always",
  ) {
    const key = shape + ":" + season;
    let batch = batches.get(key);
    if (!batch)
      batches.set(key, (batch = { shape, season, matrices: [], colors: [] }));
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (typeof angle === "number") pose.rotation.set(0, angle, 0);
    else pose.quaternion.copy(angle);
    pose.updateMatrix();
    batch.matrices.push(pose.matrix.clone());
    batch.colors.push(color);
  }
  function branch(a, b, width, color) {
    const delta = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const height = delta.length();
    const rotation = new THREE.Quaternion().setFromUnitVectors(
      UP,
      delta.normalize(),
    );
    add(
      "twig",
      color,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      width,
      height,
      width,
      rotation,
    );
  }
  function finish() {
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      flatShading: true,
      roughness: 0.93,
    });
    material.userData.darkColor = 0xc6d4e3;
    for (const {
      shape,
      season,
      matrices,
      colors: swatches,
    } of batches.values()) {
      const mesh = new THREE.InstancedMesh(
        shapes[shape](),
        shape === "shadow"
          ? softShadowMaterial()
          : shape === "tree-shadow"
            ? softShadowMaterial(true)
            : material,
        matrices.length,
      );
      matrices.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, colors.setHex(swatches[i]));
      });
      mesh.computeBoundingSphere();
      mesh.name = `Территория · ${shape} · ${season}`;
      mesh.userData.groundsSeason = season;
      group.add(mesh);
    }
  }
  return { add, branch, finish };
}

function furniture({ add }, detail) {
  const point = (distance, offset) => sampleEntranceWalk(distance, offset);
  const half = ENTRANCE_WALK.width / 2;
  // Continuous pale curbs, benches on stone supports, square bins and dark
  // globe lamps match the university's head-on photo of the entrance alley.
  for (const side of [-1, 1]) {
    for (let start = 5.55; start < entranceWalkLength - 0.5; start += 2) {
      const end = Math.min(entranceWalkLength, start + 2);
      const a = point(start, side * half),
        b = point(end, side * half);
      add(
        "box",
        0xc7c8bd,
        (a.x + b.x) / 2,
        0.015,
        (a.z + b.z) / 2,
        0.19,
        0.16,
        Math.hypot(a.x - b.x, a.z - b.z),
        Math.atan2(b.x - a.x, b.z - a.z),
      );
    }
    for (let i = 0; i < 7; i++) {
      const d = 8.44 + i * 6.72;
      const bench = point(d, side * (half - 0.44));
      add(
        "shadow",
        0xffffff,
        bench.x,
        -0.057,
        bench.z,
        1.4,
        1,
        3.8,
        bench.heading,
      );
      for (const offset of [-1.12, 1.12]) {
        const foot = point(d + offset, side * (half - 0.44));
        add(
          "box",
          0xac927f,
          foot.x,
          0.21,
          foot.z,
          0.57,
          0.5,
          0.42,
          bench.heading,
        );
      }
      const slats = detail ? 4 : 1;
      for (let s = 0; s < slats; s++) {
        const seat = point(
          d,
          side * (half - 0.44) + (s - (slats - 1) / 2) * 0.135,
        );
        add(
          "box",
          s % 2 ? 0x805d46 : 0x9b775b,
          seat.x,
          0.49,
          seat.z,
          slats === 1 ? 0.51 : 0.115,
          0.105,
          2.94,
          seat.heading,
        );
      }
      if (i % 2 === 0) {
        const bin = point(d + 2.5, side * (half - 0.36));
        add("box", 0x9f8673, bin.x, 0.36, bin.z, 0.54, 0.78, 0.54, bin.heading);
        add(
          "box",
          0x394449,
          bin.x,
          0.757,
          bin.z,
          0.39,
          0.025,
          0.39,
          bin.heading,
        );
      }
    }
    for (let i = 0; i < 5; i++) {
      const lamp = point(8.15 + i * 10.85, side * (half + 0.87));
      add("post", 0x52616a, lamp.x, 1.81, lamp.z, 0.112, 3.69, 0.112);
      add("post", 0x414f56, lamp.x, 3.64, lamp.z, 0.237, 0.131, 0.237);
      add("globe", 0xffdfa5, lamp.x, 3.845, lamp.z, 0.238, 0.241, 0.238);
      add("globe", 0x5c6060, lamp.x, 3.98, lamp.z, 0.236, 0.109, 0.236);
    }
  }
}

const leaves = [0x65894c, 0x82a968, 0x4f8154, 0x91aa58, 0x74a259];

function trees(group, { add, branch }, sites, detail) {
  const firs = [];
  for (const [i, [x, z, s]] of sites.entries()) {
    // Ground contact stays close to the trunk. The much broader directional
    // shadow of the crown already lives in the shared site mask.
    add(
      "tree-shadow",
      0xffffff,
      x + 0.12 * s,
      -0.208,
      z - 0.09 * s,
      3.54 * s,
      1,
      2.67 * s,
      i,
    );
    const { height: h, fir } = streetTreeProfile(i, s);
    if (fir) {
      firs.push([x, z, h]);
      continue;
    }
    const birch = s > 0.6 && (i < 26 ? i % 3 !== 2 : i % 5 === 0);
    const bark = birch ? 0xd5d2c3 : 0x716052;
    const wood = birch ? 0x81786e : 0x70594d;
    const topY = h * 0.55;
    add("post", bark, x, (topY - 0.25) / 2, z, 0.3 * s, topY + 0.25, 0.31 * s);
    if (birch && detail) {
      for (let k = 0; k < 6; k++) {
        const a = i + k * 1.65;
        add(
          "box",
          0x6e7067,
          x + Math.sin(a) * 0.14 * s,
          h * (0.1 + k * 0.068),
          z + Math.cos(a) * 0.14 * s,
          0.14 * s,
          0.075 * s,
          0.04 * s,
          a,
        );
      }
    }
    const count = detail ? 6 : 4;
    for (let k = 0; k < count; k++) {
      const n = i * 313 + k * 27;
      const a = i * 1.73 + k * 2.4 + random(n) * 0.45;
      const radius = (1.34 + random(n + 1) * 0.85) * s;
      const tx = x + Math.cos(a) * radius,
        tz = z + Math.sin(a) * radius,
        top = h * (0.71 + 0.03 * k + random(n + 2) * 0.13);
      const fork = h * (0.265 + k * 0.051);
      const tip = [tx, top, tz];
      const elbow = [
        x + Math.cos(a + 0.3) * radius * 0.6,
        fork + (top - fork) * 0.51,
        z + Math.sin(a + 0.3) * radius * 0.6,
      ];
      if (detail) {
        branch([x, fork, z], elbow, 0.203 * s, bark);
        branch(elbow, tip, 0.104 * s, wood);
        const dir = a + (k % 2 ? 1 : -1) * (1.12 + random(n + 3) * 0.57);
        const sprig = [
          elbow[0] + Math.cos(dir) * 1.12 * s,
          top - (0.26 + random(n + 4) * 0.66) * s,
          elbow[2] + Math.sin(dir) * 1.12 * s,
        ];
        branch(elbow, sprig, 0.097 * s, wood);
        const end = [
          tx + Math.cos(a - 1) * 0.61 * s,
          top + (0.32 + random(n + 5) * 0.76) * s,
          tz + Math.sin(a - 1) * 0.61 * s,
        ];
        branch(tip, end, 0.063 * s, wood);
        // Keep fork junctions on the branch instead of mid air.
        const between = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t);
        branch(
          between(elbow, tip, 0.59),
          [
            tx + Math.cos(a + 0.88) * s,
            top + (birch ? -0.32 : 0.23) * s,
            tz + Math.sin(a + 0.88) * s,
          ],
          0.057 * s,
          wood,
        );
        branch(
          between(elbow, sprig, 0.67),
          [
            sprig[0] + Math.cos(dir - 0.6) * 0.58 * s,
            sprig[1] + (birch ? -0.73 : 0.61) * s,
            sprig[2] + Math.sin(dir - 0.6) * 0.58 * s,
          ],
          0.055 * s,
          wood,
        );
        if (k % 2 === 0) {
          add(
            "crown",
            leaves[(i + k + 1) % 5],
            ...sprig,
            1.14 * s,
            1.26 * s,
            1.25 * s,
            dir,
            "summer",
          );
          const p = between(elbow, sprig, 0.31);
          add(
            "crown",
            0xe4eff7,
            p[0],
            p[1] + 0.041 * s,
            p[2],
            0.27 * s,
            0.09 * s,
            0.19 * s,
            dir,
            "winter",
          );
        }
      } else {
        branch([x, fork, z], tip, 0.16 * s, bark);
      }
      const r = (1.41 + 0.46 * random(n + 7)) * s;
      add(
        "crown",
        leaves[(i + k) % 5],
        tx,
        top,
        tz,
        r,
        1.18 * r,
        0.95 * r,
        a,
        "summer",
      );
    }
    // A leader rounds the crown above the radial branches.
    branch([x, topY, z], [x + 0.18 * s, h * 1.09, z - 0.15 * s], 0.2 * s, bark);
    add(
      "crown",
      leaves[(i + 3) % 5],
      x,
      h * 0.998,
      z,
      1.59 * s,
      1.77 * s,
      1.67 * s,
      i,
      "summer",
    );
  }
  addTrees(group, firs);
}

export function addStreetTrees(group, sites, detail) {
  const batches = makeBatches(group);
  trees(group, batches, sites, detail);
  batches.finish();
}

// Keep the garden under the open U of the first-floor plan, so a zoom
// through the roof never trades the court for an empty grid. Exclude the
// building itself, even where an upper level recedes behind a courtyard.
const clippedCourts = new WeakMap();
function cutawayGarden(site) {
  if (clippedCourts.has(site)) return clippedCourts.get(site);
  const rings = (p) => [p.points, ...(p.holes || [])];
  const perimeter = [
    [
      [-42, -48],
      [42, -48],
      [42, 47],
      [11, 47],
      [7, 51],
      [-22, 51],
      [-42, 30],
    ],
  ];
  const open = polygonClipping.difference(perimeter, site.footprint.map(rings));
  const polygons = (data) =>
    data.map(([points, ...holes]) => ({
      points: points.slice(0, -1),
      holes: holes.map((r) => r.slice(0, -1)),
    }));
  const clip = (shapes) =>
    shapes.length
      ? polygons(polygonClipping.intersection(open, shapes.map(rings)))
      : [];
  const { grove, trees } = stromynkaGarden(site);
  const base = polygons(open);
  const { green, paths, drives, pitch } = site.surfaces;
  const court = {
    base,
    grass: clip([...grove, ...green]),
    pavement: clip([...paths, ...drives]),
    sports: clip(pitch),
    trees: [...site.trees, ...trees].filter(([x, z]) =>
      base.some((p) => pointInLocationPolygon([x, z], p)),
    ),
  };
  clippedCourts.set(site, court);
  return court;
}

export function createStromynkaCourt(site, flatGeometry) {
  const { base, grass, pavement, sports, trees } = cutawayGarden(site);
  const group = new THREE.Group();
  group.name = "Стромынка · внутренний двор";
  group.userData.cutawayCourt = true;
  group.userData.routingStatus = "display-only";
  addSurface(
    group,
    "Двор",
    base,
    -0.25,
    [0xd2cfc0, 0x40525e, 0xd5e4ef, 0x668097],
    flatGeometry,
  );
  addSurface(
    group,
    "Сквер",
    grass,
    -0.22,
    [0x82b284, 0x396957, 0xe2eff5, 0x7d99b2],
    flatGeometry,
  );
  addSurface(
    group,
    "Площадка",
    sports,
    -0.18,
    [0x90ad99, 0x456456, 0xb6cbd5, 0x748e9e],
    flatGeometry,
  );
  addSurface(
    group,
    "Дорожки",
    pavement,
    -0.15,
    [0xbdb7a6, 0x73847f, 0x9ca9b9, 0x556877],
    flatGeometry,
  );
  // Low canopies preserve the sightline to the opposite rooms and labels.
  addStreetTrees(
    group,
    trees.map(([x, z, s]) => [x, z, s * 0.64]),
    false,
  );
  return group;
}

function parking({ add }, spaces, detail) {
  for (const [x, z, angle, color] of spaces) {
    const at = (u, v) => [
      x + Math.cos(angle) * u + Math.sin(angle) * v,
      z - Math.sin(angle) * u + Math.cos(angle) * v,
    ];
    const [px, pz] = at(-1.39, 0);
    add("box", 0xd9d9c8, px, -0.079, pz, 0.11, 0.008, 4.5, angle);
    if (color < 0) continue;
    add("shadow", 0xffffff, x, -0.086, z, 3, 1, 5.45, angle);
    const [cx, cz] = at(0, -0.16);
    add("box", 0x343b41, x, 0.23, z, 1.63, 0.39, 3.52, angle);
    add("box", CAR_COLORS[color], x, 0.54, z, 1.82, 0.5, 4.03, angle);
    add("cabin", 0x506878, cx, 0.96, cz, 1.64, 0.49, 2.72, angle);
    add("box", CAR_COLORS[color], cx, 1.22, cz, 1.42, 0.055, 1.67, angle);
    if (detail) {
      const axle = new THREE.Quaternion().setFromUnitVectors(
        UP,
        new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle)),
      );
      for (const side of [-1, 1]) {
        for (const v of [-1.22, 1.22]) {
          const [wx, wz] = at(side * 0.85, v);
          add("post", 0x333b42, wx, 0.24, wz, 0.6, 0.17, 0.6, axle);
        }
        const [hx, hz] = at(side * 0.61, 1.99);
        add("box", 0xe1dfca, hx, 0.56, hz, 0.36, 0.14, 0.09, angle);
      }
    }
  }
}

// A short alternating curb and hedge visible below the signed end.
// End segments follow the registered asphalt edge. Leave the ramp clear.
function teachingGarden({ add }, detail) {
  const curb = (u, v, U, V) => {
    const [x, z] = wingPoint(u, v),
      [X, Z] = wingPoint(U, V);
    const length = Math.hypot(X - x, Z - z);
    const count = Math.ceil(length / (detail ? 0.97 : 1.9));
    const yaw = Math.atan2(z - Z, X - x);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      add(
        "box",
        i % 2 ? 0x474e51 : 0xefeee6,
        x + t * (X - x),
        -0.133,
        z + t * (Z - z),
        length / count - 0.008,
        0.232,
        0.128,
        yaw,
      );
    }
  };
  curb(-4.83, 4.44, 15.03, 6.98);
  curb(-4.83, 4.44, -4.32, -4.37);
  curb(-4.31, -7.91, -4.41, -15.27);
  curb(15.03, 6.98, 15.03, 1.49);
  for (let i = 0; i < (detail ? 38 : 19); i++) {
    const u = -0.65 + i * (detail ? 0.4 : 0.8);
    const [x, z] = wingPoint(u, 4.28 + 0.127 * u + random(i) * 0.14);
    const r = 0.335 + 0.224 * random(99 + i);
    add(
      "crown",
      i % 3 ? 0x467043 : 0x66904d,
      x,
      0.02,
      z,
      r,
      r * 0.87,
      detail ? 0.49 : 0.7,
      1.12,
      "summer",
    );
    add(
      "crown",
      0x456053,
      x,
      -0.02,
      z,
      r,
      r * 0.76,
      detail ? 0.49 : 0.7,
      1.12,
      "winter",
    );
    add(
      "crown",
      i % 2 ? 0xe1ecf5 : 0xf5f8fa,
      x,
      0.46 * r,
      z,
      0.91 * r,
      r * 0.44,
      detail ? 0.47 : 0.68,
      1.12,
      "winter",
    );
  }
}

// The generator already clips paths and marks spaces. No polygon booleans,
// textures, map tiles or separate model downloads during a scene transition.
export function createCampusGrounds(
  data,
  { flatGeometry, detail = true, facades = true, shells = [] },
) {
  if (
    !data?.surfaces ||
    !data?.gate?.points?.length ||
    !Array.isArray(data.trees) ||
    !Array.isArray(data.spaces)
  )
    return null;
  const group = new THREE.Group();
  group.name = "Территория кампуса В-78";
  const { surfaces } = data;
  addSurface(
    group,
    "Газоны",
    surfaces.lawn,
    -0.23,
    [0x83b58a, 0x3e6355, 0xe0e9f0, 0xa7b8cb],
    flatGeometry,
  );
  addSurface(
    group,
    "Улица Коштоянца",
    [...surfaces.streets, turnLane],
    -0.16,
    [0x66707b, 0x485662, 0x6d7780, 0x4e5c69],
    flatGeometry,
  );
  addSurface(
    group,
    "Парковка и проезды",
    frontageParking(surfaces.parking),
    -0.11,
    [0x82898c, 0x4c5b68, 0x88959d, 0x596c7a],
    flatGeometry,
  );
  addSurface(
    group,
    "Тротуары",
    frontagePaths(surfaces.paths),
    -0.096,
    [0xcbbda8, 0x8d8b83, 0xcccfcc, 0x95a6af],
    flatGeometry,
  );
  const points = [];
  for (const side of [-1, 1]) {
    let dist = 0;
    const line = ENTRANCE_WALK.centerline.map(([x, z], i) => {
      if (i) {
        const prev = ENTRANCE_WALK.centerline[i - 1];
        dist += Math.hypot(x - prev[0], z - prev[1]);
      }
      const p = sampleEntranceWalk(dist, (side * ENTRANCE_WALK.width) / 2);
      return [p.x, p.z];
    });
    points.push(...(side === 1 ? line.reverse() : line));
  }
  addSurface(
    group,
    "Аллея между проходной и входом",
    [{ points }],
    ENTRANCE_WALK.surfaceY,
    [0xcdbca3, 0x95938a, 0xb2b8bc, 0x88969e],
    flatGeometry,
  );
  const batches = makeBatches(group);
  furniture(batches, detail);
  trees(group, batches, data.trees, detail);
  parking(
    batches,
    data.spaces.filter((space) => !isFrontageDrive(space)),
    detail,
  );
  group.add(createBusStops(batches));
  paintFrontage(group, batches);
  group.add(createStudents(batches));
  if (data.snowBanks?.length)
    group.add(createSnowbanks(data.snowBanks, detail, snowOnFrontage));
  if (facades) {
    group.add(createV78Landmarks(data.gate, { detail }));
    teachingGarden(batches, detail);
  } else {
    const { points } = data.gate;
    const x = points.reduce((s, p) => s + p[0], 0) / points.length;
    const z = points.reduce((s, p) => s + p[1], 0) / points.length;
    batches.add("box", 0xabb9c5, x, 2, z, 18, 4, 8, 0.073);
  }
  if (shells.length) {
    const shade = siteShade("v-78", [], detail, {
      shells,
      plantings: data.trees,
    });
    if (shade) group.add(shade);
  }
  batches.finish();
  return group;
}

// Registered street and courtyard context for the other mapped campuses.
// Surface heights set paint order only. These paths never enter the routing graph.
export function createMappedSite(
  data,
  { flatGeometry, detail = true, landscaped = false, campusId },
) {
  const group = new THREE.Group();
  group.name = "Территория кампуса · OpenStreetMap";
  const garden = campusId === "s-20" ? stromynkaGarden(data) : null;
  const layers = [
    [
      "Основание макета",
      data.base,
      -0.25,
      landscaped
        ? [0x7fbb89, 0x38695a, 0xe0edf8, 0x829cbb]
        : [0xcfcbc1, 0x495968, 0xe1edf8, 0x839bb5],
    ],
    [
      "Двор Стромынки · газоны по фото",
      garden?.grove || [],
      -0.224,
      [0x81b783, 0x44685c, 0xe2eff5, 0x8298b0],
    ],
    [
      "Зелёные участки",
      data.surfaces.green,
      -0.22,
      [0x88b782, 0x63755e, 0xe2eff5, 0x8298b0],
    ],
    [
      "Спортивная площадка",
      data.surfaces.pitch,
      -0.2,
      [0x90ab9e, 0x547776, 0xc1cfca, 0x7f969b],
    ],
    [
      "Улица",
      data.surfaces.streets,
      -0.16,
      [0x78818a, 0x445462, 0x8c9498, 0x576979],
    ],
    [
      "Проезды",
      data.surfaces.drives,
      -0.13,
      [0xa19e98, 0x69747c, 0x8e9ba8, 0x5e7185],
    ],
    [
      "Тротуары",
      data.surfaces.paths,
      -0.1,
      [0xc1af94, 0x8b867b, 0xb1b5b6, 0x849299],
    ],
    [
      "Кромка у фасада",
      data.surfaces.contact,
      -0.06,
      [0x99958e, 0x4c5763, 0xa2adb5, 0x687b8e],
    ],
  ];
  for (const [name, polygons, height, palette] of layers)
    addSurface(group, name, polygons, height, palette, flatGeometry);
  if (data.snowBanks.length) group.add(createSnowbanks(data.snowBanks, detail));
  const plantings = garden ? [...data.trees, ...garden.trees] : data.trees;
  if (plantings.length) addStreetTrees(group, plantings, detail);
  return group;
}
