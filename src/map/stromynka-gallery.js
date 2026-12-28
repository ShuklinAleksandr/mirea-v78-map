import { landmarkKit } from "./landmark-kit.js";
// Strominka 029–032. Reuse the same threshold limits and post sections
// for the plan, the corridor lining and the walking clearances.
import * as THREE from "three";
import {
  adminCorridor,
  adminDoors,
  adminPiers,
  adminWall,
  archBays,
} from "../data/stromynka-gallery.js";
import { localFrame } from "./interior-furniture.js";
import { labFixturesPlan } from "./lab-furniture.js";
const shown = (f) =>
  f?.adminGallery && f.polygons.some((p) => p.id === adminCorridor);
export const adminPlan = (f) => (shown(f) ? labFixturesPlan(adminPiers) : null);
export function adminFootprints(f) {
  if (!shown(f)) return null;
  const v = [];
  for (const {
    points: [a, b, c, d],
  } of adminPiers)
    for (const p of [a, b, c, c, d, a]) v.push(p[0], 0.139, p[1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  const mat = new THREE.MeshBasicMaterial({
    color: 0x84a7a5,
    side: THREE.DoubleSide,
  });
  mat.userData.darkColor = 0x456568;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "Опоры арок";
  return mesh;
}
const mint = 0xd4e5bb,
  wood = 0x5d4036,
  chestnut = 0x472e29,
  ebony = 0x362727,
  ivory = 0xfaf7ed,
  silver = 0xdad7cc,
  brass = 0xc6a466,
  height = 2.971,
  belt = 1.339,
  top = 2.354;
const sides = [-1, 1];
const face = (kit, s, z) =>
  localFrame(kit, adminWall(s, z), z, (-s * Math.PI) / 2);

// Use actual wall fragments, including both returns of the short offset
// across from 309. Unidentified door openings are left intact as well.
function lining(kit, f) {
  for (const { a, b } of f.walls) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    const s = x < -53 ? -1 : 1;
    if (z < -48.62 || z > 2.66 || Math.abs(x + 53.17) > 2.24) continue;
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const run = Math.hypot(dx, dz);
    const corner =
      Math.abs(dx) > 0.26 &&
      Math.abs(dz) < 0.012 &&
      Math.abs(x + 51.46) < 0.15 &&
      (Math.abs(z + 27.841) < 0.01 || Math.abs(z + 24.714) < 0.01);
    if (
      !corner &&
      (Math.abs(dz) < 0.01 ||
        Math.abs(dx) > 0.15 * run ||
        Math.abs(x - adminWall(s, z)) > 0.004)
    )
      continue;
    const turn = corner
      ? z < -26
        ? Math.PI
        : 0
      : -Math.atan2(dz * Math.sign(dz) * s, dx * Math.sign(dz) * s);
    const m = localFrame(kit, x, z, turn);
    m.box(0, belt * 0.5, 0.041, run, belt, 0.106, wood);
    m.box(0, (height + belt) / 2, 0.01, run, height - belt, 0.144, mint);
    m.box(0, 0.044, 0.074, run, 0.088, 0.058, chestnut);
    m.box(0, belt - 0.018, 0.088, run, 0.038, 0.03, ebony);
    m.box(0, 2.672, 0.083, run, 0.022, 0.012, ivory);
    m.box(0, height - 0.014, 0.072, run, 0.028, 0.05, silver);
    if (run > 2.54) {
      const n = Math.ceil(run / 2.63);
      for (let i = 1; i < n; i++) {
        let u = run * (i / n - 0.5);
        m.box(u, belt * 0.5, 0.094, 0.018, belt, 0.006, chestnut);
        m.box(
          u,
          (height + belt) / 2,
          0.081,
          0.017,
          height - belt,
          0.011,
          ivory,
        );
      }
    }
  }
}

function pier(kit, side, z, w, d) {
  const m = face(kit, side, z);
  m.shade(0, d / 2, w + 0.11, d + 0.1);
  m.box(0, belt / 2, d / 2, w, belt, d, wood);
  m.box(
    0,
    (height + belt) / 2,
    (d - 0.006) / 2,
    w - 0.012,
    height - belt,
    d - 0.006,
    mint,
  );
  m.box(0, 0.042, d / 2, w + 0.017, 0.084, d + 0.021, chestnut);
  m.box(0, belt - 0.018, d / 2, w + 0.009, 0.04, d + 0.009, ebony);
  m.box(0, 2.672, d / 2, w - 0.009, 0.021, d + 0.003, ivory);
  for (const sign of sides)
    m.box(
      sign * (w / 2 - 0.012),
      (height + 0.085) / 2,
      d - 0.009,
      0.034,
      height - 0.085,
      0.027,
      ivory,
    );
}

// Curved shoulders come down on both sides of the clear opening.
// A single instanced profile spans the nine pairs, preserving the
// small variation in corridor width and the open ceiling in cutaway.
function arches(kit) {
  const path = new THREE.Shape();
  path.moveTo(-0.5, 0);
  path.lineTo(-0.5, 0.648);
  path.lineTo(0.5, 0.648);
  path.lineTo(0.5, 0);
  path.bezierCurveTo(0.455, 0.318, 0.396, 0.486, 0.302, 0.486);
  path.lineTo(-0.302, 0.486);
  path.bezierCurveTo(-0.396, 0.486, -0.455, 0.318, -0.5, 0);
  const geometry = new THREE.ExtrudeGeometry(path, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 12,
  });
  const material = new THREE.MeshStandardMaterial({
    color: ivory,
    roughness: 0.91,
  });
  material.userData.darkColor = 0xadb9c6;
  const bays = archBays.filter((b) => !b.slim);
  const group = new THREE.InstancedMesh(geometry, material, bays.length);
  group.name = "Белые арки у ректората";
  let i = 0;
  for (const { z, slim, half, projection } of archBays) {
    for (const side of sides) pier(kit, side, z, 2 * half, projection);
    if (slim) continue;
    const left = adminWall(-1, z) + projection,
      right = adminWall(1, z) - projection;
    const mat = new THREE.Matrix4().makeScale(
      right - left + 0.027,
      1,
      2 * half - 0.058,
    );
    mat.setPosition((left + right) / 2, height - 0.648, z - half + 0.029);
    group.setMatrixAt(i++, mat);
    for (const s of sides)
      face(kit, s, z).box(
        0,
        height - 0.647,
        projection + 0.01,
        2 * half - 0.058,
        0.022,
        0.027,
        chestnut,
      );
  }
  group.computeBoundingSphere();
  return group;
}

function frames(kit, leaves) {
  for (const {
    label,
    centre: [x, z],
    opening: { a, b },
  } of adminDoors) {
    const side = x < -53 ? -1 : 1;
    const theta =
      (-side * Math.PI) / 2 + Math.atan((b[0] - a[0]) / (b[1] - a[1]));
    const m = localFrame(kit, x, z, theta);
    // Keep a full-height clear door in the walker’s line of sight.
    for (const s of sides) {
      m.box(s * 0.552, top / 2, 0.017, 0.068, top, 0.186, chestnut);
      m.box(s * 0.583, top / 2, 0.109, 0.013, top, 0.018, ebony);
    }
    m.box(0, (top + height) * 0.5, 0.01, 1.052, height - top, 0.144, mint);
    m.box(0, 2.672, 0.083, 1.053, 0.022, 0.012, ivory);
    m.box(0, height - 0.014, 0.072, 1.053, 0.028, 0.05, silver);
    m.box(0, top + 0.036, 0.016, 1.176, 0.079, 0.19, chestnut);
    m.box(0, top + 0.042, 0.118, 0.334, 0.164, 0.021, brass);
    m.box(0, top + 0.042, 0.131, 0.319, 0.149, 0.01, ebony);
    kit.sign(
      x + 0.139 * Math.sin(theta),
      top + 0.042,
      z + 0.139 * Math.cos(theta),
      0.294,
      0.129,
      [label],
      { color: "#fffbed", resolution: 112, angle: theta },
    );
    const hinge = label === "309" ? -1 : 1;
    for (const y of [0.37, 1.87])
      m.box(hinge * 0.533, y, 0.108, 0.023, 0.115, 0.016, brass);
    // The photographed dark timber leaves are visible only at eye level
    // when exploring. Leave thresholds completely open for directions.
    const leaf = localFrame(leaves[side], x, z, theta);
    leaf.box(0, top * 0.5, 0, 1.026, top - 0.026, 0.055, 0x51332e);
    for (const u of [-0.464, 0.464])
      leaf.box(u, top * 0.5, 0.029, 0.012, top - 0.052, 0.008, chestnut);
    leaf.box(0, top - 0.048, 0.033, 0.924, 0.016, 0.01, chestnut);
    leaf.box(-hinge * 0.396, 0.943, 0.037, 0.056, 0.127, 0.022, brass);
    leaf.box(-hinge * 0.396, 0.987, 0.073, 0.043, 0.039, 0.078, silver);
    leaf.box(-hinge * 0.341, 0.987, 0.112, 0.156, 0.022, 0.025, brass);
  }
}

const slate = 0x30456a;
const zRow = (-30.318 - 35.931) / 2;
function gallery(kit) {
  const s = 1,
    theta =
      -Math.PI * 0.5 +
      Math.atan((adminWall(1, zRow + 2) - adminWall(1, zRow - 2)) / 4);
  const x = adminWall(1, zRow),
    m = localFrame(kit, x, zRow, theta);
  // The spotlights are on the opposite wall, not over the portraits.
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) * 0.509;
    m.box(u, 2.073, 0.107, 0.441, 0.674, 0.046, brass);
    m.box(u, 2.073, 0.13, 0.426, 0.654, 0.011, ivory, 0, "light");
    m.box(u, 1.595, 0.107, 0.329, 0.135, 0.037, brass);
    for (const [y, w] of [
      [1.608, 0.166],
      [1.576, 0.24],
    ])
      m.box(u, y, 0.127, w, 0.009, 0.006, 0x6f5842);
    const lamp = face(kit, -s, zRow + u);
    lamp.box(0, 2.9, 0.127, 0.066, 0.132, 0.095, ebony);
    lamp.box(0, 2.816, 0.19, 0.085, 0.084, 0.144, 0x31343b);
    lamp.dot(0, 2.815, 0.269, 0.032, 0xf3fcff);
  }
  const sign = (y, v, w, h, text, options) =>
    kit.sign(
      x + v * Math.sin(theta),
      y,
      zRow + v * Math.cos(theta),
      w,
      h,
      [text],
      { angle: theta, ...options },
    );
  sign(2.827, 0.107, 4.267, 0.236, "РУКОВОДИТЕЛИ          УНИВЕРСИТЕТА", {
    resolution: 832,
    color: "#876427",
    relief: false,
  });
  // Tinted silhouettes, without copied portraits, names or dates.
  sign(2.073, 0.141, 4.581, 0.476, "Девять портретов", {
    resolution: 1152,
    relief: false,
    paint(ctx, W, H) {
      ctx.scale(W / 9, H);
      for (let i = 0; i < 9; i++) {
        ctx.save();
        ctx.translate(i + 0.5, 0);
        const bg = ctx.createLinearGradient(-0.26, 0.9, 0.18, 0);
        bg.addColorStop(0, ["#3f547e", "#544965", "#51476a"][i % 3]);
        bg.addColorStop(1, "#99a8ce");
        ctx.fillStyle = bg;
        ctx.fillRect(-0.302, 0, 0.604, 1);
        ctx.fillStyle = ["#253053", "#283858", "#24233c"][i % 3];
        ctx.beginPath();
        ctx.moveTo(-0.302, 1);
        ctx.lineTo(-0.302, 0.78);
        ctx.quadraticCurveTo(0, 0.35, 0.302, 0.78);
        ctx.lineTo(0.302, 1);
        ctx.fill();
        ctx.fillStyle = "#f1ecde";
        ctx.beginPath();
        ctx.moveTo(-0.113, 0.58);
        ctx.lineTo(0.113, 0.58);
        ctx.lineTo(0.013, 0.85);
        ctx.fill();
        ctx.fillStyle = i % 4 ? "#601f43" : "#325576";
        ctx.fillRect(-0.027, 0.641, 0.054, 0.213);
        ctx.fillStyle = "#c7a69d";
        ctx.fillRect(-0.058, 0.42, 0.116, 0.195);
        const ellipse = (x, y, w, h, tint) => {
          ctx.fillStyle = tint;
          ctx.beginPath();
          ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
          ctx.fill();
        };
        ellipse(
          0.007,
          0.32,
          0.153,
          0.2,
          ["#39354a", "#bbb2a4", "#554846", "#cfd0c8"][i % 4],
        );
        ellipse(((i % 3) - 1) * 0.025, 0.388, 0.133, 0.188, "#e3c2b2");
        ctx.restore();
      }
    },
  });
}

function notices(kit) {
  for (const [side, z, w, h, format] of [
    [-1, -12.125, 1.127, 0.884, "news"],
    [1, -28.746, 2.025, 0.896, "history"],
    [-1, -31.38, 1.102, 0.83, "board"],
    [-1, -32.188, 0.38, 0.51, "flyer"],
    [-1, -38.927, 1.626, 0.944, "album"],
    [1, -42.568, 1.102, 0.864, "board"],
  ]) {
    const m = face(kit, side, z),
      y = belt + h / 2 + 0.033;
    m.box(0, y, 0.12, w, h, 0.054, silver);
    m.box(0, y, 0.15, w - 0.047, h - 0.047, 0.011, ivory);
    if (format === "history" || format === "album") {
      const archive = format === "history",
        n = archive ? 2 : 4;
      m.box(
        0,
        y + h * 0.374,
        0.16,
        w * 0.588,
        0.039,
        0.018,
        archive ? slate : 0x9a5643,
      );
      for (let i = 0; i < n; i++) {
        const u = ((i - (n - 1) / 2) * (w - 0.067)) / n;
        if (archive) {
          m.box(u, y, 0.159, (w - 0.113) / 2, h - 0.128, 0.009, 0xe2d6c6);
          m.box(u, y + 0.19, 0.163, 0.636, 0.038, 0.007, slate);
          for (let j = 0; j < 12; j++) {
            const offset = u + ((j % 6) - 2.5) * 0.136;
            const high = y + 0.046 - Math.floor(j / 6) * 0.18;
            m.box(offset, high, 0.167, 0.089, 0.118, 0.008, 0x806969);
            m.box(offset, high - 0.078, 0.167, 0.099, 0.012, 0.008, 0x966d63);
          }
        } else {
          for (let j = 0; j < 3; j++) {
            const k = i * 3 + j,
              high = y + 0.166 - j * 0.24;
            m.box(
              u,
              high,
              0.163,
              w / 4 - 0.047,
              0.204,
              0.016,
              [0x94839a, 0xc0ad81, 0xa6a9c5, 0xa0917b, 0x70849e][k % 5],
            );
            for (let l = 0; l < 4; l++) {
              const a = u + (l - 1.5) * 0.072,
                b = high - 0.053 + 0.013 * ((k + l) % 4);
              m.box(
                a,
                b,
                0.175,
                0.064,
                0.082,
                0.009,
                [0x454667, 0xf7edd0, 0x725652][(l + k) % 3],
              );
              m.dot(a, b + 0.061, 0.178, 0.025, 0xd7b5a3);
            }
          }
        }
      }
    } else {
      const tiny = format === "flyer",
        news = format === "news",
        width = (w - 0.11) / (tiny ? 1 : 3);
      m.box(
        0,
        y + h * 0.28,
        0.163,
        w - 0.111,
        h * 0.27,
        0.015,
        news ? 0xb7bdca : slate,
      );
      for (let i = 0; i < (tiny ? 1 : 3); i++) {
        const u = tiny ? 0 : (i - 1) * width;
        if (news)
          m.box(
            u,
            y,
            0.173,
            width - 0.018,
            h * (i === 0 ? 0.81 : 0.642),
            0.013,
            ivory,
          );
        for (let j = 0; j < (tiny ? 4 : 6); j++)
          m.box(
            u,
            y + h * (0.07 - j * 0.084),
            0.185,
            width * (0.81 - ((i + j) % 3) * 0.147),
            h * (news ? 0.031 : 0.053),
            0.012,
            news && i === 1 && j > 3 ? 0xe1b535 : slate,
          );
      }
    }
  }
  for (const [side, z, tint, triple] of [
    [-1, -12.9, brass],
    [1, -12.82, silver],
    [-1, -26.097, brass, true],
    [1, -38.57, silver, true],
    [-1, -42.533, brass],
  ]) {
    const m = face(kit, side, z);
    for (let i = 0; i < (triple ? 3 : 1); i++) {
      const y = 2.066 - i * 0.189 - (i === 2 ? 0.059 : 0);
      m.box(0, y, 0.116, 0.434, 0.166, 0.027, i === 2 ? 0xf9d534 : tint);
      if (side === 1 && triple && i === 2)
        kit.sign(adminWall(side, z) - 0.135, y, z, 0.393, 0.111, ["РЕКТОРАТ"], {
          resolution: 224,
          angle: -Math.PI / 2,
          color: "#382920",
        });
      else
        for (const [v, w] of [
          [0.027, 0.272],
          [-0.016, 0.226],
          [-0.057, 0.162],
        ])
          m.box(0, y + v, 0.131, w, 0.011, 0.007, 0x655440);
    }
  }
}

// The normal cutaway is only 1.2 m high, and lower when routing.
// Keep the wainscot and each upper side separate. The near wall can
// then recede without stretching the pictures or obscuring a route.
const views = new WeakMap();
export function adminInterior(kit, f, tile) {
  if (!shown(f)) return null;
  tile([adminCorridor], { tint: 0xd9d3bb });
  const low = landmarkKit("Панели и цоколи"),
    west = landmarkKit("Нечётная сторона"),
    east = landmarkKit("Чётная сторона");
  const upper = (x) => (x < -53 ? west : east);
  const shell = {
    shade: kit.shade,
    box(x, y, z, w, h, d, ...params) {
      const bottom = y - h / 2,
        high = y + h / 2;
      if (bottom < belt - 0.00001) {
        const span = Math.min(high, belt) - bottom;
        low.box(x, bottom + span / 2, z, w, span, d, ...params);
      }
      if (high > belt + 0.00001) {
        const span = high - Math.max(bottom, belt);
        upper(x).box(x, high - span / 2, z, w, span, d, ...params);
      }
    },
    dot: (x, ...args) => upper(x).dot(x, ...args),
    sign: (x, ...args) => upper(x).sign(x, ...args),
  };
  lining(shell, f);
  const odd = landmarkKit("Полотна нечётной стороны"),
    even = landmarkKit("Полотна чётной стороны");
  frames(shell, { "-1": odd, 1: even });
  notices(shell);
  gallery(shell);
  const vault = arches(shell);
  const view = {
    low: low.finish(),
    west: west.finish(),
    east: east.finish(),
    odd: odd.finish(),
    even: even.finish(),
    vault,
  };
  return {
    id: adminCorridor,
    addTo(group) {
      group.add(...Object.values(view));
      view.even.visible = view.odd.visible = false;
      views.set(group, view);
      if (f.stacked) reveal(view, { x: 0, y: 100 }, true);
    },
  };
}

function reveal({ low, west, east, vault, odd, even }, { x, y }, routing) {
  const reading = y < 3.36,
    near = reading || (!routing && y < 21);
  west.visible = near && x > -54.947;
  east.visible = near && x < -51.66;
  vault.visible =
    near && (reading || (!routing && y < 12)) && west.visible && east.visible;
  odd.visible = reading && west.visible && !routing;
  even.visible = reading && east.visible && !routing;
  low.scale.y = routing && !reading ? 0.572 : near ? 1 : 0.902;
}
export function updateAdminView(hall, eye, routing) {
  if (!hall?.visible) return;
  for (const child of hall.children) {
    const view = views.get(child);
    if (view) reveal(view, eye, routing);
  }
}
