import { landmarkKit } from "./landmark-kit.js";
import * as THREE from "three";
import massing from "../data/campus-massing.json" with { type: "json" };
import sites from "../data/campus-sites.json" with { type: "json" };
import { pointInLocationPolygon } from "../location.js";
import { createCourtyardFir, firGeometry } from "./winter-fir.js";

// The local +Z axis points from the main hall to the avenue. Floor coordinates
// come from the V-86 plan. Heights, landscape and furniture are estimates from
// the December photo survey, and must never be treated as graph geometry.
const ivory = 0xeeeae1,
  stone = 0xaba8a6,
  steel = 0x52667a,
  dark = 0x253448,
  glass = 0x386081;
const white = 0xffffff;

function spruce(kit, x, z, h) {
  (kit.trees ??= []).push([x, z, h]);
}

// Illustrative planting, in small groups along the open edges of the site.
// Check each crown against the mapped site once, not on camera updates.
function perimeterTrees(site) {
  const { drives, paths, contact } = site.surfaces;
  const occupied = [...site.footprint, ...drives, ...paths, ...contact];
  const clear = (p) =>
    site.base.some((ring) => pointInLocationPolygon(p, ring)) &&
    !occupied.some((ring) => pointInLocationPolygon(p, ring));
  const trees = [];
  for (const [cx, cz, n, radius] of [
    [-105, 61, 6, 9],
    [-77, 70, 7, 9],
    [-56, 76, 5, 6],
    [-111, 21, 5, 9],
    [-65, 26, 6, 8],
    [-109, -32, 8, 13],
    [-67, -44, 5, 10],
    [-52, -64, 6, 8],
    [-40, -36, 7, 11],
    [-9, -64, 6, 9],
    [17, -48, 7, 12],
    [51, -29, 6, 11],
    [90, -10, 7, 10],
    [108, 27, 5, 7],
    [74, 30, 7, 10],
    [86, 54, 7, 8],
    [59, 73, 6, 9],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + cx,
        r = radius * Math.sqrt(i / n),
        x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a),
        h = 5.5 + 2.4 * Math.cos(i * 3.8 + cz),
        w = h * 0.3;
      if (
        [
          [x, z],
          [x - w, z],
          [x + w, z],
          [x, z - w],
          [x, z + w],
        ].every(clear)
      )
        trees.push([x, z, h]);
    }
  }
  return trees;
}

let planting;

function addTrees(group, trees) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  material.userData.darkColor = 0xb3d2e0;
  const firs = new THREE.InstancedMesh(
    firGeometry(false, false),
    material,
    trees.length,
  );
  const pose = new THREE.Object3D();
  trees.forEach(([x, z, h], i) => {
    pose.position.set(x, -0.1, z);
    pose.scale.set(h / 9, h / 7.2, h / 9);
    pose.rotation.y = i * 1.41;
    pose.updateMatrix();
    firs.setMatrixAt(i, pose.matrix);
  });
  firs.name = "Ели у входа и в сквере";
  group.add(firs);
}

// Project the surveyed outlines onto a single static alpha map. No extra
// shadow pass on the phone and no moving shadows when the camera recentres.
function siteShade(trees, detail) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  const size = detail ? 1024 : 512;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const scale = size / 264;
  ctx.scale(scale, scale);
  ctx.translate(132, 132);
  ctx.fillStyle = "#fff";
  ctx.filter = "blur(" + (detail ? 3 : 1.5) + "px)";
  for (const { top, walls } of massing["v-86"].levels) {
    for (const rings of walls) {
      ctx.beginPath();
      for (const ring of rings) {
        ring.forEach(([x, z], i) => {
          const a = x + 0.33 * top,
            b = z - 0.47 * top;
          if (i) ctx.lineTo(a, b);
          else ctx.moveTo(a, b);
        });
        ctx.closePath();
      }
      ctx.fill("evenodd");
    }
  }
  ctx.fillRect(-6, 101.4, 16, 6.1);
  ctx.fillRect(-6.5, 43, 20.6, 28.6);
  for (const [x, z, h] of trees) {
    ctx.beginPath();
    ctx.ellipse(
      x + 0.1 * h,
      z - 0.14 * h,
      h * 0.25,
      h * 0.43,
      0.5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  const material = new THREE.MeshBasicMaterial({
    color: 0x142c4d,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    toneMapped: false,
  });
  material.userData.darkColor = 0x060f20;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(264, 264), material);
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.008;
  shade.name = "Тени зданий и елей";
  return shade;
}

function outsideEntrance(kit, detail) {
  const { box, beam, round, sign } = kit,
    x = 1.74;
  // Blind auditorium cantilever over the glazed vestibule. Its edges match
  // the upper footprint. Leave space for the actual entrance between piers.
  box(1.86, 9.25, 60.59, 20.36, 4.6, 29.52, ivory);
  box(1.86, 11.58, 60.59, 20.58, 0.15, 29.74, 0xc0ccd4);
  box(1.86, 11.69, 60.59, 20.08, 0.1, 29.24, white, 0, "paving");
  box(1.75, 7.53, 75.4, 20.31, 7.9, 0.26, 0xf5f2ea);
  box(1.75, 3.54, 71.8, 20.25, 0.13, 7.5, 0xa9a599);
  for (const dir of [-1, 1]) {
    box(1.75 + dir * 10.08, 5.25, 71.76, 0.18, 3.42, 7.32, ivory);
    if (detail)
      for (let i = 0; i < 4; i++)
        box(
          1.75 + dir * (1.9 + i * 2.15),
          3.466,
          71.75,
          0.39,
          0.03,
          0.24,
          white,
          0,
          "light",
        );
  }
  for (const a of [-7, -2.8, 6.3, 10.45]) {
    box(a, 1.77, 73.85, 0.35, 3.56, 0.36, dark);
    if (detail) box(a, 1.6, 69.3, 0.32, 3.2, 0.32, steel);
  }
  sign(
    x,
    7.43,
    75.545,
    18.55,
    4.85,
    [
      "МИРЭА – РОССИЙСКИЙ",
      "ТЕХНОЛОГИЧЕСКИЙ УНИВЕРСИТЕТ",
      "ИНСТИТУТ ТОНКИХ ХИМИЧЕСКИХ ТЕХНОЛОГИЙ",
      "ИМЕНИ М. В. ЛОМОНОСОВА",
    ],
    { color: "#565955" },
  );
  // A text monogram at the position of the relief.
  sign(x, 10.51, 75.55, 2.1, 1.22, ["РТУ"], { color: "#4c6281" });
  // The door is recessed under the slab. Put the glass on the outer side
  // of the landing, high enough that the top step cannot hide the handles.
  box(x, 2.06, 71.4, 11.28, 2.68, 0.18, 0x284560);
  for (let i = -5; i <= 5; i++) {
    box(
      x + i,
      2.04,
      71.52,
      0.934,
      2.44,
      0.08,
      white,
      0,
      i % 4 === 0 ? "reflection" : "glazing",
    );
    box(x + i, 1.65, 71.605, 0.92, 0.055, 0.05, steel);
    if (detail) {
      box(x + i, 2.38, 71.614, 0.77, 0.055, 0.05, white, 0, "light");
      box(x + i - 0.32, 1.86, 71.63, 0.045, 0.58, 0.055, dark);
    }
  }
  box(x, 3.06, 74.05, 7.7, 0.83, 4.9, dark);
  box(x, 2.64, 74.05, 7.4, 0.065, 4.9, 0x9daabb);
  for (const dir of [-1, 1]) {
    box(x + dir * 3.59, 1.57, 75.56, 0.2, 2.34, 0.22, dark);
    box(x + dir * 3.79, 3.15, 74.02, 0.18, 1, 4.97, 0xc3cdd5);
  }
  box(x, 0.34, 70.54, 15.9, 0.8, 6.82, stone);
  for (let i = 0; i < 10; i++) {
    const h = (10 - i) * 0.093;
    box(x, h / 2 - 0.186, 74.15 + i * 0.39, 12.9, h, 0.393, 0x777e8d);
  }
  for (const dx of [-6.4, 6.4, -2.25, 2.25]) {
    const a = x + dx;
    beam([a, 1.59, 73.97], [a, 0.67, 77.99], 0.059, steel);
    for (let i = 0; i < 5; i++)
      round(a, 1.13 - i * 0.23, 74.02 + i * 0.98, 0.032, 0.91, steel);
    if (Math.abs(dx) > 5) {
      box(a, 1.67, 74.77, 0.35, 2.39, 0.38, steel);
      beam([a, 1.12, 73.92], [a, 0.17, 78.01], 0.32, 0x7d8590);
      beam([a, 1.29, 73.92], [a, 0.34, 78.01], 0.08, white, "blue");
    }
  }
  for (const dx of [-6.35, 6.35]) {
    box(x + dx, 1.67, 70.82, 0.095, 1.93, 6, 0xc0cad3);
    for (let i = 0; i < 8; i++)
      box(x + dx, 1.73, 68.45 + i * 0.67, 0.15, 1.75, 0.53, glass);
  }
  for (let i = 0; i < 3; i++) {
    const a = -6.5 - i * 0.92;
    round(a, 2.95, 75.81, 0.049, 5.9, steel);
    if (!i)
      [white, 0x305fb6, 0xbc4d58].forEach((col, k) =>
        box(a + 0.67, 5.66 - k * 0.29, 75.85, 1.32, 0.287, 0.04, col),
      );
    else
      box(
        a + 0.68,
        5.36,
        75.8 + i * 0.18,
        1.34,
        0.86,
        0.036,
        i === 1 ? 0x365283 : 0xb03b4c,
        0.18 * i,
      );
  }
}

function gatehouse({ box, sign, beam }, detail) {
  const x = 1.74,
    z = 106;
  box(x, 2.01, z, 14.4, 4.21, 5.85, 0xbecad4);
  box(x, 4.18, z, 14.67, 0.17, 6.07, 0xd7dfe4);
  box(x, 4.29, z, 14.42, 0.09, 5.82, white, 0, "paving");
  for (const dir of [-1, 1]) {
    const front = z + dir * 2.965;
    box(x, 1.21, front, 7.85, 2.46, 0.11, dark);
    for (let i = 0; i < 8; i++) {
      const a = x + (i - 3.5) * 0.95;
      box(
        a,
        1.2,
        front + dir * 0.061,
        0.85,
        2.18,
        0.05,
        i % 3 ? glass : 0x537fa0,
      );
      box(a, 1.03, front + dir * 0.11, 0.91, 0.085, 0.064, dark);
      if (detail)
        box(a + 0.24, 1.47, front + dir * 0.12, 0.12, 0.12, 0.064, 0xffc333);
    }
    for (const dx of [-5.62, 5.62]) {
      box(x + dx, 1.85, front, 2.19, 1.41, 0.1, dark);
      box(x + dx, 1.85, front + dir * 0.061, 2.01, 1.29, 0.041, glass);
      box(x + dx, 1.85, front + dir * 0.09, 0.065, 1.34, 0.05, steel);
    }
    for (const dx of [-5.6, -3.3, -1.45, 1.45, 3.3, 5.6])
      box(
        x + dx,
        2.78,
        front + dir * 0.065,
        0.87,
        0.095,
        0.15,
        white,
        0,
        "light",
      );
  }
  sign(
    x,
    3.59,
    z + 2.996,
    12.3,
    0.66,
    ["МИРЭА – РОССИЙСКИЙ ТЕХНОЛОГИЧЕСКИЙ УНИВЕРСИТЕТ"],
    { color: "#6b4c26" },
  );
  for (let i = 0; i < 4; i++)
    box(x, 0.115 - i * 0.063, z + 3.1 + i * 0.36, 11.4, 0.19, 0.38, steel);
  for (const dx of [-5.55, 5.55])
    beam([x + dx, 1.07, z + 3.03], [x + dx, 0.83, z + 4.5], 0.065, steel);
}

function tiers(kit, detail) {
  const { box } = kit;
  // The K plan shows the sunken square with L-shaped tiers. Keep it open
  // above the spruce instead of roofing over the courtyard.
  box(2, -0.048, 29.2, 34.4, 0.068, 33.3, white, 0, "lawn");
  for (let i = 0; i < 6; i++) {
    const rise = (6 - i) * 0.205;
    box(
      1.93,
      rise / 2,
      13.21 + i * 0.84,
      34.25,
      rise,
      0.85,
      white,
      0,
      "paving",
    );
    box(
      -14.67 + i * 0.84,
      rise / 2,
      29.6 + i * 0.42,
      0.85,
      rise,
      31.9 - i * 0.84,
      white,
      0,
      "paving",
    );
    box(
      18.91 - i * 0.84,
      rise / 2,
      35.88 + i * 0.42,
      0.85,
      rise,
      19.65 - i * 0.84,
      white,
      0,
      "paving",
    );
    if (detail)
      box(1.93, rise - 0.06, 13.65 + i * 0.84, 34.25, 0.075, 0.045, steel);
  }
  spruce(kit, 2.42, 27.28, 10.85);
}

export function createV86Court() {
  const kit = landmarkKit("В-86 · внутренний двор", -0.13);
  tiers(kit, true);
  const group = kit.finish();
  addTrees(group, kit.trees);
  return group;
}

function courtyard(kit, detail) {
  const { box } = kit;
  tiers(kit, detail);
  for (const [a, b, w, d] of [
    [-21.46, 22.35, 12.53, 11.84],
    [-21.74, 36.98, 12.48, 11.88],
    [26.5, 22.32, 13.73, 11.92],
    [26.45, 36.99, 13.98, 12.03],
    [-7.56, 6.12, 6.81, 13.42],
    [2.57, 6.23, 9.25, 13.3],
    [13.07, 6.25, 6.96, 13.22],
  ]) {
    box(a, 6.75, b, w, 6.49, d, 0xd8d5ca);
    box(a, 10.05, b, w + 0.09, 0.15, d + 0.09, white, 0, "paving");
    box(a, 3.5, b, w + 0.07, 0.11, d + 0.07, 0x99a3ae);
  }
}

function campusLandscape(kit, detail) {
  const { box, round, sphere } = kit;
  // Estimate the apron between the survey boundary and the gatehouse.
  box(1.74, -0.191, 102.2, 37.25, 0.127, 18.8, white, 0, "paving");
  box(1.74, -0.084, 90.88, 14.37, 0.083, 26.24, 0xb8c0ce);
  for (const dir of [-1, 1]) {
    const x = 1.74 + dir * 13.72;
    box(x, -0.077, 75.29, 9.67, 0.104, 19.94, white, 0, "lawn");
    box(x, -0.07, 101.86, 8.9, 0.123, 17.1, white, 0, "lawn");
    for (let i = 0; i < 4; i++) {
      const z = 80 + i * 6.66,
        a = 1.74 + dir * 7.58;
      round(a, 1.95, z, 0.075, 4, steel);
      sphere(a, 4.07, z, 0.27, white, "light");
    }
    for (const z of [95.3, 100.3, 106.8])
      spruce(kit, x + dir * Math.sin(z), z, 4.5 + Math.cos(z));
  }
  spruce(kit, -12.1, 76.4, 8.2);
  spruce(kit, -15.1, 80.8, 6.2);
  spruce(kit, 15.65, 77.73, 6.84);
  // Raised piers, dark sockle and a second ribbon of windows on the low
  // east wing where the basement emerges on the sloping site.
  box(36.92, 4.96, 72.95, 28.73, 3.15, 19.99, ivory);
  for (const [x, z, n, angle] of [
    [36.92, 83.03, 7, 0],
    [22.46, 73, 5, -Math.PI / 2],
  ]) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const part = (offset, y, push, w, h, d, col) =>
      box(
        x + c * offset + s * push,
        y,
        z - s * offset + c * push,
        w,
        h,
        d,
        col,
        angle,
      );
    part(0, 6.57, 0.02, n * 4 + 0.55, 0.27, 0.39, 0xdce6ec);
    part(0, 0.27, 0.13, n * 4 + 0.43, 0.64, 0.34, steel);
    for (let i = 0; i <= n; i++) {
      const a = (i - n * 0.5) * 4;
      part(a, 3.47, 0.16, 0.34, 6.34, 0.36, ivory);
      if (i === n) continue;
      part(a + 2, 4.93, 0.035, 3.27, 1.77, 0.15, glass);
      if (detail)
        for (let k = -1; k <= 1; k++)
          part(a + 2 + k * 0.82, 4.93, 0.135, 0.087, 1.78, 0.09, 0xd4e1ed);
    }
  }
  // Lit blue/green cornices of the stepped laboratory wing.
  for (const [start, y, end] of [
    [-110, 7.2, -96.5],
    [-96.5, 10.8, -86.8],
    [-86.8, 14.4, -76.9],
    [-76.9, 18, -66.2],
    [-66.2, 21.6, -56.6],
    [-56.6, 25.2, -34.3],
  ]) {
    const x = (start + end) / 2;
    box(
      x,
      y + 0.09,
      48.12 + (x + 29) * 0.014,
      end - start,
      0.26,
      13.88,
      0xc0cddb,
    );
    box(
      x,
      y + 0.24,
      55.11 + (x + 29) * 0.014,
      end - start,
      0.23,
      0.13,
      white,
      0,
      "blue",
    );
  }
}

export function createV86Exterior({ detail = true, facades = true } = {}) {
  const kit = landmarkKit("В-86 · входная площадь и двор");
  outsideEntrance(kit, detail && facades);
  courtyard(kit, detail);
  campusLandscape(kit, detail && facades);
  gatehouse(kit, detail && facades);
  planting ??= perimeterTrees(sites["v-86"]);
  for (let i = 0; i < planting.length; i += detail ? 1 : 4)
    spruce(kit, ...planting[i]);
  const group = kit.finish();
  addTrees(group, kit.trees);
  const shadow = siteShade(kit.trees, detail);
  if (shadow) group.add(shadow);
  const fir = createCourtyardFir(detail);
  fir.position.set(-9.45, 0, 78.98);
  fir.userData.groundsSeason = "winter";
  group.add(fir);
  return group;
}
