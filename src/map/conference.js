import * as THREE from "three";
import { auditorium, platform } from "../data/conference.js";
import { localFrame, tileFinish } from "./interior-furniture.js";

// The existing perimeter fit is the datum, the axis is perpendicular to
// the foyer facade. Heights and spacing are ratios fitted to the two
// spherical views, with the last row in front of the operators' desk.
// These are schematic seats, not a reservation plan or a capacity count.
const cx = 95.7939,
  cz = 53.6179,
  bearing = 0.306,
  c = Math.cos(bearing),
  s = Math.sin(bearing);
const world = ([x, z]) => [cx + x * c - z * s, cz + x * s + z * c];
export const tiers = {
  radius: 19.5,
  firstBack: -2.8,
  depth: 1.142,
  step: 0.209,
  width: 0.454,
  side: [10, 9, 10, 11, 12, 12, 12, 10, 10, 10, 9, 4],
};
const { radius, firstBack, depth, step, width, side } = tiers;
const platformHeight = 0.9;
const radial = (a, r) => [
  0.25 + r * Math.sin(a),
  firstBack - radius + r * Math.cos(a),
];
const limit = (r) => (5.265 + (0.17 * (r - radius)) / depth) / r;
const display = (floor, id) =>
  floor?.conference && floor.polygons?.some((p) => p.id === id);
const aisle = 1.26;

// Each tier has three banks and two lit aisles. A tier rises by two
// half-steps. Share the boundaries of adjacent surfaces exactly.
export function conferenceLayout() {
  const seats = [],
    blocks = [];
  function band(r, R, height, limits, n, tread = false) {
    const near = [],
      far = [];
    for (let i = 0; i <= n; i++) {
      for (const [d, row] of [
        [r, near],
        [R, far],
      ]) {
        const [l, h] = limits(d);
        row.push(radial(l + ((h - l) * i) / n, d));
      }
    }

    blocks.push({ near, far, height, tread });
  }
  side.forEach((count, i) => {
    const back = radius + i * depth,
      r = back - 0.82,
      R = r + depth,
      h = 0.016 + i * step;
    const central = limit(back),
      span = 2 * central * back;
    const chairs = Math.round(span / width);
    for (let j = 0; j < chairs; j++)
      seats.push({
        angle: -central + ((j + 0.5) * 2 * central) / chairs,
        r: back,
        h,
      });
    band(r, R, h, (d) => [-limit(d), limit(d)], 14);
    for (const dir of [-1, 1]) {
      for (let j = 0; j < count; j++)
        seats.push({
          angle: dir * (central + (aisle + (j + 0.5) * width) / back),
          r: back,
          h,
        });
      const range = (d) =>
        [limit(d) + aisle / d, limit(d) + (aisle + count * width) / d].map(
          (a) => a * dir,
        );
      band(r, R, h, range, 6);
      const stairs = (d) =>
        [limit(d), limit(d) + aisle / d].map((a) => a * dir);
      band(r, (r + R) / 2, h, stairs, 1, true);
      band((r + R) / 2, R, h + step / 2, stairs, 1, true);
    }
  });
  // Beyond the last row there is a shorter, steeper flight between
  // parapets. Fit it inside each of the two lobes in the source outline.
  const rear = blocks[(side.length - 1) * 7];
  const ledge = rear.far.map(([x]) => [x, 10.367]);
  blocks.push({
    near: rear.far,
    far: ledge,
    height: rear.height,
    tread: false,
  });
  const rails = [];
  for (const d of [-1, 1]) {
    const r = radius + side.length * depth - 0.82;
    const start = [limit(r), limit(r) + aisle / r].map((a) => radial(a * d, r));
    const top = [
      [d * 7.965, 11.965],
      [d * 9.336, 11.674],
    ];
    const line = (i) =>
      start.map((p, j) => p.map((x, k) => x + ((top[j][k] - x) * i) / 8));
    let h0 = 0.016 + 11.5 * step;
    for (let i = 0; i < 8; i++) {
      const near = line(i),
        far = line(i + 1);
      blocks.push({ near, far, height: h0 + (i + 1) * 0.141, tread: true });
    }
    for (const j of [0, 1])
      rails.push([
        [start[j][0], h0 + 0.86, start[j][1]],
        [top[j][0], h0 + 1.128 + 0.86, top[j][1]],
      ]);
  }
  return { seats, blocks, rails };
}

export function conferencePlan(floor) {
  if (!display(floor, auditorium)) return null;
  const lines = [];
  const draw = (a, b) => {
    const [x, z] = world(a),
      [X, Z] = world(b);
    lines.push(x, 0.14, z, X, 0.14, Z);
  };
  for (const { near, far, tread } of conferenceLayout().blocks) {
    for (let i = 1; i < near.length; i++) draw(near[i - 1], near[i]);
    if (tread) for (const i of [0, 1]) draw(near[i], far[i]);
  }
  return lines;
}

function amphitheater(blocks) {
  const points = [],
    colors = [];
  const surface = new THREE.Color(0x47485b),
    edge = new THREE.Color(0x272d3d),
    light = new THREE.Color(0xdfecfc);
  const face = (a, b, c, d, shade) => {
    for (const [x, y, z] of [a, b, c, c, d, a]) {
      points.push(x, y, z);
      colors.push(shade.r, shade.g, shade.b);
    }
  };
  for (const { near, far, height: h, tread } of blocks) {
    const at = (p, h) => [p[0], h, p[1]];
    const strip = (p, q) =>
      at(
        p.map((v, i) => 0.936 * v + 0.064 * q[i]),
        h,
      );
    const skirt = (a, b) =>
      face(at(a, 0.001), at(a, h), at(b, h), at(b, 0.001), edge);
    for (let i = 1; i < near.length; i++) {
      const a = near[i - 1],
        b = near[i],
        A = far[i - 1],
        B = far[i];
      const p = tread ? strip(a, A) : at(a, h),
        q = tread ? strip(b, B) : at(b, h);
      face(p, q, at(B, h), at(A, h), surface);
      if (tread) face(at(a, h), at(b, h), q, p, light);
      skirt(a, b);
      skirt(A, B);
    }
    for (const j of [0, near.length - 1]) skirt(near[j], far[j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.89,
  });
  material.userData.darkColor = 0x9caeca;
  const mesh = new THREE.Mesh(g, material);
  mesh.name = "Амфитеатр · два ступенчатых прохода";
  mesh.position.set(cx, 0, cz);
  mesh.rotation.y = -bearing;
  return mesh;
}

function lights(ctx, w, h) {
  const blue = ctx.createLinearGradient(0, 0, 0, h);
  blue.addColorStop(0, "#070f20");
  blue.addColorStop(0.76, "#123461");
  blue.addColorStop(1, "#122137");
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, w, h);
  // Procedural dots along a blue band, never a texture from the tour.
  for (let i = 1; i <= w * 2; i++) {
    const n = (x) => (((Math.sin(x) * 43567.54) % 1) + 1) % 1;
    const x = n(i) * w,
      y =
        (0.68 +
          Math.sin((7 * x) / w) * 0.07 +
          (n(i + 331) - n(i + 1105)) * 0.22) *
        h;
    ctx.fillStyle = i % 4 ? "#5fc7ff" : "#e9ffff";
    const size = i % 7 ? 1 : 1.75;
    ctx.fillRect(x, y, size, size);
  }
}
const ink = 0x202530;
function stageDisplay(room, kit) {
  // Three faces, separate side returns, front wedges and the two
  // speaker banks. Leave the wings and the back of the stage clear.
  const screen = (x, z, a, w) => {
    room.box(x, platformHeight + 1.23, z, w, 2.46, 0.163, 0x0b1630, a);
    const [X, Z] = world([x + 0.088 * Math.sin(a), z + 0.088 * Math.cos(a)]);
    kit.sign(X, platformHeight + 1.23, Z, w - 0.035, 2.415, [""], {
      angle: a - bearing,
      paint: lights,
      resolution: 512,
      relief: false,
    });
  };
  screen(0.4, -11.72, 0, 11.86);
  for (const d of [-1, 1]) {
    screen(0.4 + 7.61 * d, -10.835, -0.487 * d, 3.8);
    const u = 0.4 + d * 3.1;
    const monitor = localFrame(room, u, -5.985, 0.196 * d, platformHeight);
    monitor.box(0, 0.122, 0, 0.81, 0.24, 0.538, ink);
    monitor.box(0, 0.269, 0.127, 0.81, 0.095, 0.284, 0x313644);
    const wing = localFrame(
      room,
      0.4 + d * 8.01,
      -8.623,
      0.54 * d,
      platformHeight,
    );
    for (const x of [-0.54, 0, 0.54]) {
      wing.box(x, 0.204, 0, 0.518, 0.408, 0.656, ink);
      wing.box(x, 0.204, 0.331, 0.436, 0.326, 0.018, 0x313748);
    }
    const truss = localFrame(room, 0.4 + d * 10.523, -6.8, 0.33 * d);
    for (const x of [-0.197, 0.197])
      for (const z of [-0.197, 0.197])
        truss.box(x, 1.58, z, 0.047, 3.16, 0.047, ink);
    for (let j = 0; j < 5; j++) {
      const h = 0.632 * j;
      for (const k of [-1, 1]) {
        truss.beam(
          [-0.197 * k, h, 0.197 * k],
          [0.197 * k, h + 0.632, 0.197 * k],
          0.023,
          ink,
        );
        truss.beam(
          [0.197 * k, h, 0.197 * k],
          [0.197 * k, h + 0.632, -0.197 * k],
          0.023,
          ink,
        );
      }
    }
    truss.box(0, 3.19, 0, 0.683, 0.098, 0.53, ink);
    truss.box(0, 3.11, 0.253, 0.414, 0.158, 0.09, 0xccedff, 0, "light");
  }
}

export function conferenceInterior(kit, floor, flatGeometry, fittings = kit) {
  if (!floor?.conference || floor.stacked) return null;
  const room = localFrame(kit, cx, cz, -bearing);
  const group = new THREE.Group();
  group.name = "Конференц-зал «Черепаха»";
  if (display(floor, platform)) {
    const stage = floor.polygons.find((p) => p.id === platform);
    const surface = tileFinish([stage], flatGeometry, {
      tint: 0xe9d5bd,
      repeat: 4,
      parquet: true,
    });
    if (surface) {
      surface.position.y = platformHeight - 0.136;
      group.add(surface);
    }
    stageDisplay(room, kit);
    // The actual stage lip has a light nosing and dark inset panels.
    const path = stage.points.slice(18, 119);
    for (const [a, b] of [
      [0, 1],
      [100, 99],
    ])
      path[a] = path[a].map((x, i) => x * 0.75 + path[b][i] * 0.25);
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i];
      kit.beam([x, platformHeight, z], [X, platformHeight, Z], 0.037, 0xf6edda);
    }
  }
  if (display(floor, auditorium)) {
    const { seats, blocks, rails } = conferenceLayout();
    group.add(amphitheater(blocks));
    for (const [a, b] of rails) {
      room.beam(a, b, 0.055, ink);
      for (let i = 0; i <= 4; i++) {
        const [x, y, z] = a.map((v, k) => v + i * 0.25 * (b[k] - v));
        room.box(x, y - 0.425, z, 0.055, 0.85, 0.055, 0xa9bbc9);
      }
    }
    if (flatGeometry) {
      const ground = flatGeometry(
        floor.polygons.find((p) => p.id === auditorium),
        -0.004,
      );
      if (ground) {
        const velvet = new THREE.MeshStandardMaterial({
          color: 0x555569,
          roughness: 0.99,
        });
        velvet.userData.darkColor = 0x3c465f;
        group.add(new THREE.Mesh(ground, velvet));
      }
    }
    // Keep every seat and backrest on the overview. The side panels and
    // armrests share the proximity pass with the classroom supports.
    const supports = localFrame(fittings, cx, cz, -bearing);
    for (const { angle, r, h } of seats) {
      const [x, z] = radial(angle, r);
      const chair = localFrame(room, x, z, angle, h);
      chair.box(0, 0.369, -0.208, 0.389, 0.12, 0.43, 0x087aab);
      chair.box(0, 0.628, 0, 0.389, 0.506, 0.122, 0x1593cb);
      const side = localFrame(supports, x, z, angle, h);
      side.box(0.213, 0.29, -0.179, 0.053, 0.58, 0.364, ink);
      side.box(0.213, 0.578, -0.218, 0.059, 0.055, 0.45, 0x593e38);
    }
    const desk = localFrame(room, 0.16, 10.673, 0, step * 11);
    desk.box(0, -0.795, 0, 6.83, 3.008, 0.615, 0x767a87);
    for (const d of [-1, 1]) {
      const rig = localFrame(room, 0.16 + d * 3.771, 10.46);
      for (const x of [-0.156, 0.156])
        rig.box(x, 2.03, 0, 0.043, 4.06, 0.086, ink);
      for (let i = 0; i < 5; i++) {
        const sign = i % 2 ? 1 : -1;
        rig.beam(
          [0.156 * sign, 2.2 + i * 0.372, 0],
          [-0.156 * sign, 2.572 + i * 0.372, 0],
          0.022,
          ink,
        );
      }
      rig.box(0, 4.06, 0, 0.46, 0.085, 0.29, ink);
      rig.box(0, 4, -0.14, 0.242, 0.112, 0.081, 0xdff1ff, 0, "light");
    }
    desk.box(0, 0.705, 0, 6.93, 0.077, 0.646, 0xe6dbca);
    for (let i = -3; i <= 3; i++) desk.box(i, 0.85, 0, 0.49, 0.204, 0.061, ink);
  }
  return group.children.length ? group : null;
}
