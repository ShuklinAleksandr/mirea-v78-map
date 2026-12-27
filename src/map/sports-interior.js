import * as THREE from "three";
import { landmarkKit } from "./landmark-kit.js";
import { localFrame } from "./interior-furniture.js";
import { planOutlineKey } from "../data/plan-guard.js";
import { LARGE_HALL } from "../data/sports-complex.js";
export { LARGE_HALL };

// Looking in from stair Б, the entrance is at (14.4, 17.7), facing -v.
// +u is the visitor's right. Positions and markings are illustrative.
const x = 261.93,
  z = -95.026,
  angle = Math.atan2(0.3661, 0.9306);
const cos = Math.cos(angle),
  sin = Math.sin(angle);
const volleyball = [-24.65, -0.65],
  basketball = 24.4;
const width = 80,
  depth = 40;
const cream = 0xfff8de,
  ink = 0x203e53,
  orange = 0xff5e23;

export function isMainCourt(floor, p) {
  return (
    floor?.sportsPassage &&
    floor.id === "v-78-floor1" &&
    p.id === LARGE_HALL &&
    p.label === "Спортивный зал" &&
    p.points?.length === 37 &&
    !p.holes?.length
  );
}
// Fit the real outline from the entrance: basketball on the right, no
// margin for unrelated stairs elsewhere on the campus.
export function courtCamera(points) {
  return {
    direction: [-sin, 1.63, cos],
    fitPoints: points.flatMap(([u, v]) => [
      [u, 0, v],
      [u, 4.2, v],
    ]),
    verticalBounds: [0, 4.2],
    targetY: 1,
  };
}

// Paint the actual room triangles once. There is no second floor and no
// coplanar linework. Mipmaps filter sub-pixel strokes at an oblique angle.
export function paintCourt(c) {
  c.fillStyle = "#a5bdb9";
  c.fillRect(-40, -20, 80, 40);
  c.lineCap = "round";
  function rect(u, v, w, d, fill) {
    if (fill) {
      c.fillStyle = fill;
      c.fillRect(u - w / 2, v - d / 2, w, d);
    } else c.strokeRect(u - w / 2, v - d / 2, w, d);
  }
  function line(a, b, h, k) {
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(h, k);
    c.stroke();
  }
  function arc(u, v, r, start = 0, end = Math.PI * 2) {
    c.beginPath();
    c.arc(u, v, r, start, end);
    c.stroke();
  }
  function pen(color = "#fff9e9", size = 0.14) {
    c.strokeStyle = color;
    c.lineWidth = size;
  }
  for (const u of volleyball) {
    rect(u, 0, 23.66, 33.6, "#39877e");
    rect(u, 0, 9, 18, "#d69d64");
    pen("#b1dbd4", 0.1);
    rect(u, 0, 19.5, 31.9);
    arc(u, 0, 2.7);
    for (const s of [-1, 1]) {
      arc(
        u,
        15.95 * s,
        5.75,
        s > 0 ? Math.PI : 0,
        s > 0 ? 2 * Math.PI : Math.PI,
      );
      rect(u, 16.34 * s, 3.2, 0.72, "#22525c");
      rect(u, 16.05 * s, 3.2, 0.16, "#fff9e9");
    }
    pen();
    rect(u, 0, 9, 18);
    for (const v of [-3, 0, 3]) line(u - 4.5, v, u + 4.5, v);
    pen("#223e54", 0.19);
    line(u - 5.3, 0, u + 5.3, 0);
    for (const s of [-1, 1]) rect(u + s * 5.3, 0, 0.39, 0.39, "#f6edd6");
  }
  const u = basketball;
  rect(u, 0, 25.64, 33.6, "#4d8696");
  rect(u, 0, 15, 28, "#d9aa73");
  for (const s of [-1, 1]) {
    rect(u, 11.1 * s, 4.9, 5.8, "#ba6c49");
    pen();
    rect(u, 11.1 * s, 4.9, 5.8);
    arc(u, 8.2 * s, 1.8);
    const a = Math.asin(1.43 / 6.75);
    arc(
      u,
      12.42 * s,
      6.75,
      s > 0 ? Math.PI + a : a,
      s > 0 ? 2 * Math.PI - a : Math.PI - a,
    );
    for (const end of [-1, 1])
      line(u + end * 6.6, 11 * s, u + end * 6.6, 14 * s);
    pen("#294c61", 0.19);
    line(u - 1, 12.8 * s, u + 1, 12.8 * s);
    arc(u, 12.42 * s, 0.31);
  }
  pen();
  rect(u, 0, 15, 28);
  line(u - 7.5, 0, u + 7.5, 0);
  arc(u, 0, 1.8);
}

let master;
function courtMap() {
  if (!master) {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const c = canvas.getContext?.("2d", { alpha: false });
    if (!c) return null;
    c.translate(canvas.width / 2, canvas.height / 2);
    c.scale(canvas.width / width, canvas.height / depth);
    paintCourt(c);
    master = new THREE.CanvasTexture(canvas);
    master.colorSpace = THREE.SRGBColorSpace;
    master.anisotropy = 4;
    master.minFilter = THREE.LinearMipmapLinearFilter;
  }
  // Clones share the same source / GPU upload. Cached floor views retain
  // separate, disposable material handles.
  return master.clone();
}

export function courtFloor(g, p) {
  const pos = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - x,
      dz = pos.getZ(i) - z;
    uv.setXY(
      i,
      0.5 + (cos * dx + sin * dz) / width,
      0.5 - (-sin * dx + cos * dz) / depth,
    );
  }
  const map = courtMap();
  const material = new THREE.MeshBasicMaterial({
    map,
    color: map ? 0xffffff : 0x79a59e,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = map ? 0xc2d0e3 : 0x4c766f;
  const mesh = new THREE.Mesh(g, material);
  mesh.name = "Большой зал · игровые площадки";
  mesh.userData = { faceRooms: Array(pos.count / 3).fill(p), schematic: true };
  return mesh;
}

// All solid parts (including the hoops) share one instanced box draw.
// In the distance the painted diagram is sufficient. No simulated net,
// shadow maps, per-frame animation, or texture downloads.
export function sportsEquipment() {
  const kit = landmarkKit("Большой зал · инвентарь", 0.12);
  const { box, beam } = localFrame(kit, 0, 0);
  for (const u of volleyball) {
    for (const s of [-1, 1]) {
      const pole = u + s * 5.3;
      box(pole, 1.27, 0, 0.12, 2.54, 0.12, ink);
      box(pole, 0.6, 0, 0.23, 1.2, 0.23, 0x197e96);
      const v = 16.02 * s;
      for (const post of [u - 1.55, u + 1.55]) {
        box(post, 1, v, 0.125, 2, 0.125, cream);
        box(post, 0.06, v + s * 0.5, 0.1, 0.12, 1, ink);
        beam([post, 0.1, v + s * 0.98], [post, 2, v], 0.09, ink);
        for (const y of [0.5, 1.48])
          box(post, y, v, 0.136, 0.4, 0.136, 0xba453a);
      }
      box(u, 2, v, 3.22, 0.13, 0.13, cream);
      box(u, 0.08, v + s * 0.98, 3.1, 0.12, 0.1, ink);
    }
    box(u, 2.42, 0, 10.6, 0.105, 0.083, cream);
    box(u, 1.5, 0, 10.6, 0.066, 0.056, ink);
    for (const y of [1.73, 1.96, 2.19]) box(u, y, 0, 10.45, 0.044, 0.035, ink);
    for (let i = -6; i <= 6; i++)
      box(u + i * 0.8, 1.96, 0, 0.039, 0.89, 0.035, ink);
  }
  for (const s of [-1, 1]) {
    const u = basketball,
      v = s * 12.8;
    box(u, 1.65, s * 15.65, 0.3, 3.3, 0.32, ink);
    box(u, 0.86, s * 15.65, 0.53, 1.72, 0.57, 0x277596);
    box(u, 3.28, s * 14.3, 0.22, 0.21, 2.92, ink);
    beam([u, 2.1, s * 15.65], [u, 3.22, s * 13.8], 0.135, ink);
    box(u, 3.45, v, 1.9, 1.17, 0.094, cream);
    box(u, 3.32, v - s * 0.06, 0.82, 0.59, 0.056, ink);
    box(u, 3.32, v - s * 0.096, 0.65, 0.43, 0.04, cream);
    box(u, 3.04, v - s * 0.16, 0.18, 0.084, 0.26, orange);
    const rim = (a) => [
      u + 0.3 * Math.cos(a),
      3.05,
      s * 12.32 + 0.3 * Math.sin(a),
    ];
    for (let k = 0; k < 12; k++)
      beam(rim((k * Math.PI) / 6), rim(((k + 1) * Math.PI) / 6), 0.077, orange);
    for (const side of [-1, 1]) {
      beam(
        [u + side * 0.27, 3.03, s * 12.32],
        [u + side * 0.17, 2.64, s * 12.32],
        0.039,
        cream,
      );
      beam(
        [u, 3.03, s * 12.32 + side * 0.27],
        [u, 2.64, s * 12.32 + side * 0.17],
        0.039,
        cream,
      );
    }
  }
  const lod = new THREE.LOD();
  lod.position.set(x, 0, z);
  lod.rotation.y = -angle;
  lod.name = "Большой зал · оборудование";
  lod.userData = { schematic: true };
  lod.addLevel(kit.finish(), 0);
  lod.addLevel(new THREE.Group(), 295, 0.1);
  return lod;
}

// Shortened interior elevation. Each strip faces into the court, so the
// near side drops away automatically when looking over the cutaway. There
// is no new ceiling, pick surface, room boundary or downloaded texture.
export function courtWalls(p) {
  if (p?.id !== LARGE_HALL || planOutlineKey(p) !== "40543e48") return null;
  const vertices = [],
    colors = [],
    indices = [];
  const tint = new THREE.Color();
  function wall(cx, cz, nx, nz) {
    return function strip(s, y, w, h, color, offset = 0) {
      const first = vertices.length / 3;
      tint.setHex(color);
      for (const [u, v] of [
        [s - w / 2, y],
        [s + w / 2, y],
        [s + w / 2, y + h],
        [s - w / 2, y + h],
      ]) {
        vertices.push(cx + nz * u + nx * offset, v, cz - nx * u + nz * offset);
        colors.push(tint.r, tint.g, tint.b);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    };
  }
  const porcelain = 0xf0f0e2,
    steel = 0x5c7583,
    blue = 0x347fb4;
  // Back the recesses with the actual inner return faces. The imported
  // long wall is not parallel to the local court axis at both ends.
  const contour = p.points.map(([X, Z]) => [
    (X - x) * cos + (Z - z) * sin,
    -(X - x) * sin + (Z - z) * cos,
  ]);
  const normal = ([u, v], [U, V]) => {
    const d = Math.hypot(U - u, V - v);
    return [(V - v) / d, (u - U) / d];
  };
  const n = contour.length;
  const inset = contour.map((p, i) => {
    const a = normal(contour[(i + n - 1) % n], p),
      b = normal(p, contour[(i + 1) % n]);
    const d = 0.055 / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * d, p[1] + (a[1] + b[1]) * d];
  });
  const doorX = new Map([
    [11, -13.94],
    [19, 14.37],
  ]);
  for (const [i, p] of inset.entries()) {
    const q = inset[(i + 1) % n],
      [nx, nz] = normal(p, q);
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const face = wall(p[0], p[1], nx, nz);
    const field = length < 2 ? 0xa9bbc4 : 0xe8ebe5;
    const top = length < 2 ? 4.31 : 3.58;
    if (doorX.has(i)) {
      const c = (doorX.get(i) - p[0]) / -nz;
      const half = 0.49;
      face(-(c - half) / 2, 0, c - half, 2.38, field);
      face(-(length + c + half) / 2, 0, length - c - half, 2.38, field);
      face(-length / 2, 2.38, length, top - 2.38, field);
    } else face(-length / 2, 0, length, top, field);
    face(-length / 2, top - 0.09, length, 0.09, steel, 0.016);
  }
  function bay(strip, w) {
    strip(0, 0, w, 2.52, porcelain);
    strip(0, 0.01, w, 0.18, 0x496b7d, 0.03);
    strip(0, 1.58, w, 0.19, blue, 0.03);
    strip(0, 2.46, w + 0.1, 0.12, 0xa0b2b4, 0.03);
    const count = Math.max(2, Math.round(w / 5.9));
    for (let i = 0; i <= count; i++) {
      const u = (i / count - 0.5) * (w - 0.32);
      strip(u, 0, 0.32, 3.55, 0xd1dde0, 0.06);
      strip(u, 0, 0.38, 1.93, blue, 0.09);
      strip(u, 1.86, 0.38, 0.07, 0x32628d, 0.11);
    }
  }
  function window(strip, w) {
    const count = w > 3 ? 6 : 3;
    strip(0, 0, w, 1.83, 0xd4e7e9);
    strip(0, 0.16, w - 0.21, 1.3, 0x7d969f, 0.03);
    for (let i = 0; i < 5; i++)
      strip(0, 0.3 + i * 0.226, w - 0.26, 0.104, 0xb7c9c9, 0.055);
    strip(0, 1.6, w + 0.04, 0.13, steel, 0.09);
    // Cold and warm panes in the long rows of recesses on ПМ 7.2.
    for (let j = 0; j < count; j++) {
      strip(
        ((j + 0.5) / count - 0.5) * w,
        1.73,
        w / count,
        2.58,
        j % 3 === 0 ? 0xc7e4ea : 0xa4cad9,
      );
      strip(
        ((j + 0.5) / count - 0.5) * w,
        3.67,
        w / count,
        0.53,
        j % 3 === 0 ? 0xb6d5e0 : 0xc9e6ef,
        0.021,
      );
    }
    for (let i = 0; i <= count; i++)
      strip(
        (i / count - 0.5) * w,
        1.72,
        0.075,
        2.61,
        i === 0 || i === count ? 0xac5440 : porcelain,
        0.052,
      );
    for (const y of [2.83, 3.66, 4.27])
      strip(0, y, w + 0.06, 0.083, porcelain, 0.064);
    strip(0, 1.8, w, 0.065, 0xb95543, 0.07);
  }
  function bars(strip, s) {
    for (let i = -1; i <= 1; i++) {
      const u = s + i * 1.04;
      for (const side of [-1, 1])
        strip(u + side * 0.45, 0.09, 0.094, 2.63, 0x925935, 0.14);
      for (let j = 0; j < 10; j++)
        strip(u, 0.26 + j * 0.246, 0.92, 0.063, 0xd69d62, 0.17);
    }
  }
  // The ten recessed groups come directly from the stepped outline.
  for (const [u, z, w] of [
    [-17.84, -18.34, 4.92],
    [17.57, -18.16, 4.92],
    [-18.84, 18.05, 2.43],
    [-9.87, 18.05, 2.4],
    [10.26, 18.17, 2.36],
    [19.1, 18.2, 2.44],
  ])
    window(wall(u, z, 0, -Math.sign(z)), w);
  for (const sign of [-1, 1]) {
    for (const z of [-14.85, 15.1])
      window(wall(sign * 38.32, z, -sign, 0), 4.09);
    const end = wall(sign * 37.36, 0, -sign, 0);
    bay(end, 24.51);
    bars(end, -7.65);
    bars(end, 7.65);
  }
  for (const [u, z, w] of [
    [-29.78, -17.24, 17.92],
    [0, -17.14, 29.52],
    [29.54, -17.03, 18.02],
    [-29.35, 17.19, 17.94],
    [0.18, 17.08, 17.36],
    [29.58, 17.37, 17.9],
  ])
    bay(wall(u, z, 0, -Math.sign(z)), w);
  // A single actual door per cell in the current navigation plan.
  // Leave their whole widths open. No decorative double doors.
  for (const [u, z] of [
    [-13.94, 17.35],
    [14.37, 17.43],
  ]) {
    const edge = wall(u, z, 0, -1);
    for (const k of [-1, 1]) {
      edge(k * 1.72, 0, 2.46, 2.38, porcelain);
      edge(k * 0.535, 0, 0.11, 2.43, blue, 0.04);
      edge(k * 1.82, 0.06, 2.42, 0.14, steel, 0.026);
    }
    edge(0, 2.32, 1.18, 0.16, blue, 0.051);
    edge(0, 2.65, 5.94, 0.11, steel, 0.04);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });
  material.userData.darkColor = 0x93acc2;
  const mesh = new THREE.Mesh(g, material);
  mesh.name = "Большой зал · окна, защитные панели и стенки";
  const lod = new THREE.LOD();
  lod.position.set(x, 0.12, z);
  lod.rotation.y = -angle;
  lod.name = "Большой зал · внутренняя отделка";
  lod.userData = { schematic: true };
  lod.addLevel(mesh, 0);
  lod.addLevel(new THREE.Group(), 152, 0.1);
  return lod;
}
