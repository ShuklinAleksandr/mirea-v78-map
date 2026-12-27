import {
  historyArc,
  rFixtures,
  rGallery,
  rPassage,
  r105,
  r116,
} from "../data/r-gallery.js";
import * as THREE from "three";
import { localFrame } from "./interior-furniture.js";
import { labFixturesPlan } from "./lab-furniture.js";

const visible = (f) => f.rGallery && f.polygons.some((p) => p.id === rGallery);
export const rGalleryPlan = (f) =>
  visible(f) ? labFixturesPlan(rFixtures) : null;

const cream = 0xf5ebd7,
  bronze = 0xb69b57,
  wood = 0x875332,
  ink = 0x39404b,
  rail = 0xaba9b1;
const navy = 0x434658;
const frameRow = (n, lo, hi) =>
  Array.from({ length: n }, (_, i) => lo + (i * (hi - lo)) / (n - 1));

// A small, offline strip of stylised silhouettes on top of physical frames.
// No photos, individual names or panorama textures are distributed.
function portraits(kit, x, y, z, w, h, rows, angle, step, size) {
  const lines = ["Портреты"];
  kit.sign(x, y, z, w, h, lines, {
    angle,
    resolution: 1024,
    relief: false,
    paint(ctx, W, H) {
      ctx.scale(W / w, H / h);
      for (const [j, n] of rows.entries()) {
        const top = 0.5 * (h - size[1]) + (j - (rows.length - 1) / 2) * 0.465;
        for (let i = 0; i < n; i++) {
          const [a, b] = size;
          const c = w / 2 + step * (i - (n - 1) / 2);
          ctx.save();
          ctx.translate(c - a / 2, top);
          ctx.scale(a, b);
          ctx.fillStyle = ["#989994", "#bda795", "#96a6b0", "#a0a9a9"][i % 4];
          ctx.fillRect(0, 0, 1, 1);
          const k = (i + j * 3) % 5;
          ctx.fillStyle = [
            "#373c49",
            "#565360",
            "#494042",
            "#354454",
            "#405161",
          ][k];
          ctx.beginPath();
          ctx.moveTo(0.04, 1);
          ctx.lineTo(0.11, 0.76);
          ctx.quadraticCurveTo(0.5, 0.498, 0.89, 0.76);
          ctx.lineTo(0.99, 1);
          ctx.fill();
          ctx.fillStyle = "#e1dfd0";
          ctx.beginPath();
          ctx.moveTo(0.34, 0.635);
          ctx.lineTo(0.5, 0.928);
          ctx.lineTo(0.66, 0.635);
          ctx.fill();
          const t = 0.5 + 0.032 * (k - 2);
          ctx.fillStyle = k === 3 ? "#c8c0ab" : "#4e4a4b";
          ctx.beginPath();
          ctx.ellipse(t, 0.331, 0.247, 0.26, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = [
            "#d9caba",
            "#c9ad98",
            "#ddd3c1",
            "#c8bba3",
            "#b6ac9c",
          ][k];
          ctx.beginPath();
          ctx.ellipse(
            t + 0.019,
            0.411,
            0.205,
            0.228,
            0.037 * (k - 2),
            0,
            Math.PI * 2,
          );
          ctx.fill();
          ctx.restore();
        }
      }
    },
  });
}

function portraitWalls(kit) {
  const a = Math.PI - 0.0095,
    x = -34.57,
    z = 77.0288;
  const south = localFrame(kit, x, z, a);
  south.box(0, 1.078, 0.063, 6.52, 2.156, 0.086, cream);
  for (const u of [-3.21, 3.21])
    south.box(u, 1.49, 0.136, 0.083, 1.33, 0.047, bronze);
  south.box(0, 0.841, 0.14, 6.51, 0.062, 0.047, bronze);
  south.box(0, 1.994, 0.142, 6.42, 0.321, 0.071, 0xccc6bd);
  kit.sign(x, 1.992, z - 0.184, 6.15, 0.244, ["РЕКТОРЫ МВЖК – 2 МГУ – МИТХТ"], {
    angle: a,
    color: "#704723",
  });
  const step = 0.434;
  for (const u of frameRow(13, -6 * step, 6 * step)) {
    south.box(u, 1.559, 0.121, 0.346, 0.43, 0.031, 0x8dbefa, 0, "light");
    south.box(u, 1.559, 0.15, 0.307, 0.386, 0.034, 0xe5effa);
    south.box(u, 1.265, 0.122, 0.215, 0.061, 0.024, bronze);
  }
  portraits(
    kit,
    x,
    1.559,
    z - 0.172,
    5.67,
    0.43,
    [13],
    a,
    step,
    [0.226, 0.298],
  );
  const north = localFrame(kit, -34.68, 73.044, 0.005);
  north.box(0.075, 1.077, 0.063, 8.04, 2.154, 0.093, cream);
  north.box(-0.02, 0.601, 0.128, 7.77, 0.182, 0.056, rail);
  for (const [j, n] of [18, 17].entries()) {
    const d = (n - 1) * 0.201;
    for (const u of frameRow(n, -d, d)) {
      const h = 1.856 - j * 0.465;
      north.box(u, h, 0.125, 0.282, 0.384, 0.029, ink);
      north.box(u, h, 0.146, 0.252, 0.354, 0.022, 0xdedbc8);
      north.box(u, h - 0.148, 0.162, 0.148, 0.019, 0.01, 0x96836c);
    }
  }
  portraits(
    kit,
    -34.68,
    1.661,
    73.207,
    7.31,
    0.861,
    [18, 17],
    0.005,
    0.402,
    [0.205, 0.249],
  );
}

function entrance(kit, floor) {
  for (const [threshold, angle, col, w, label] of [
    [r105, Math.PI - 0.0325, wood, 1.25, "Р-105"],
    [r116, 0.005, 0xb28145, 0.82, "Р-116"],
  ]) {
    const [x, z] = threshold.centre;
    const { box } = localFrame(kit, x, z, angle);
    const two = w > 1;
    for (const sign of [-1, 1]) {
      box(sign * (w / 2 + 0.023), 0.96, 0, 0.048, 1.92, 0.17, 0x543529);
      box(sign * (w / 2 + 0.023), 0.96, 0.093, 0.074, 1.92, 0.043, col);
      if (two)
        box(
          sign * (w / 4),
          0.012,
          0.013,
          w / 2 - 0.022,
          0.022,
          0.159,
          0xad875a,
        );
    }
    box(0, 1.943, 0, w + 0.119, 0.142, 0.166, 0x543529);
    box(0, 1.946, 0.096, w + 0.13, 0.118, 0.043, col);
    box(0, 1.94, 0.131, 0.32, 0.104, 0.019, bronze);
    const d = two ? -1 : 1;
    kit.sign(x, 1.938, z + d * 0.147, 0.32, 0.103, [label], {
      angle,
      resolution: 192,
      color: "#fff9df",
    });
    if (two) {
      for (let i = 0; i < 6; i++)
        box(
          -0.912,
          1.797 - i * 0.131,
          0.099,
          0.383,
          0.119,
          0.022,
          i < 3 ? 0xeedca8 : 0xe6bf2a,
        );
      box(1.043, 1.331, 0.096, 0.313, 0.406, 0.032, 0xdbd1be);
    } else {
      box(-0.752, 1.382, 0.099, 0.302, 0.232, 0.025, bronze);
      kit.sign(x - 0.75, 1.382, z + 0.124, 0.281, 0.125, ["Р-116"], {
        angle,
        resolution: 192,
        color: "#34221b",
      });
    }
  }
  // The 117 opening is left at its plan position with the standard reveal.
  if (floor.doors.some((d) => d.id === "v-86-floor1-door-217")) {
    const { box } = localFrame(kit, -24.916, 75.352, -0.016);
    for (const s of [-1, 1])
      box(s * 0.481, 0.931, 0.083, 0.05, 1.86, 0.049, 0x6a3d32);
    box(0, 1.862, 0.069, 1.014, 0.092, 0.076, 0x774128);
    box(-0.627, 1.419, 0.094, 0.29, 0.198, 0.042, 0x967446);
    kit.sign(-25.548, 1.422, 75.469, 0.269, 0.119, ["Р-117"], {
      angle: -0.016,
      resolution: 192,
      color: "#fff8dc",
    });
  }
  const a = Math.PI - 0.01;
  const x = -29.06,
    z = 77.08;
  const { box } = localFrame(kit, x, z, a);
  box(0, 1.36, 0.1, 1.73, 1.25, 0.04, rail);
  kit.sign(
    x,
    1.877,
    z - 0.132,
    1.644,
    0.137,
    ["Сотрудники и выпускники МИТХТ", "члены академий наук"],
    { angle: a, resolution: 512, color: "#624327" },
  );
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 12; j++)
      box(
        (i - 2) * 0.337,
        0.8 + j * 0.083,
        0.13,
        0.319,
        0.071,
        0.016,
        (i + j) % 3 ? 0xd4b268 : 0xc9a86b,
      );
  const fire = localFrame(kit, -27.86, 75.305, -0.016);
  fire.box(0, 1.28, 0.101, 0.792, 0.932, 0.067, 0x996543);
  fire.box(0, 1.28, 0.141, 0.174, 0.159, 0.02, 0xc84832);
  fire.box(0, 1.28, 0.159, 0.12, 0.068, 0.015, cream);
  for (const y of [1.035, 1.554]) {
    fire.box(0.981, y, 0.096, 0.52, 0.496, 0.057, 0xc5c7c4);
    fire.box(0.981, y, 0.132, 0.468, 0.444, 0.023, 0xdedfdc);
    fire.box(1.164, y, 0.151, 0.02, 0.066, 0.023, ink);
  }
}

function historyWall(kit) {
  kit.box(-29.521, 1.064, 73.383, 0.055, 2.128, 0.704, cream);
  for (let i = 0; i < historyArc.length - 1; i++) {
    const [x, z] = historyArc[i],
      [u, v] = historyArc[i + 1];
    const d = Math.hypot(u - x, v - z);
    const a = -Math.atan2(v - z, u - x);
    const { box } = localFrame(kit, (x + u) / 2, (z + v) / 2, a);
    box(0, 1.064, -0.035, d + 0.011, 2.128, 0.068, cream);
    box(0, 1.968, 0.014, d + 0.003, 0.313, 0.033, rail);
    box(0, 0.382, 0.014, d + 0.003, 0.164, 0.033, rail);
  }
  const segment = (i, j) => {
    const [x, z] = historyArc[i],
      [u, v] = historyArc[j],
      d = Math.hypot(u - x, v - z);
    const a = -Math.atan2(v - z, u - x);
    return { x: (x + u) / 2, z: (z + v) / 2, a, d };
  };
  for (let i = 0; i < 12; i += 3) {
    const { x, z, a, d } = segment(i, i + 3);
    const { box } = localFrame(kit, x, z, a);
    for (const y of [0.728, 1.353]) {
      box(0, y + 0.282, 0.018, d * 0.686, 0.051, 0.035, 0xad9479);
      box(0, y, 0.033, d * 0.82, 0.401, 0.045, 0x8e7963);
      box(0, y, 0.062, d * 0.77, 0.371, 0.018, cream);
      box(
        0,
        y + 0.035,
        0.08,
        d * 0.651,
        0.222,
        0.017,
        i % 2 ? 0xa9afb8 : 0xa3a5a0,
      );
      box(0, y - 0.12, 0.078, d * 0.545, 0.051, 0.016, 0xc0ad98);
      for (const k of [-1, 0, 1])
        box(
          k * d * 0.173,
          y + 0.012,
          0.096,
          d * 0.137,
          0.086 + (0.5 - Math.abs(k)) * 0.049,
          0.022,
          navy,
        );
    }
  }
  for (const i of [0, 6]) {
    const { x, z, a, d } = segment(i, i + 6);
    kit.sign(
      x + Math.sin(a) * 0.046,
      1.962,
      z + Math.cos(a) * 0.046,
      d * 0.953,
      0.157,
      [i ? "ВЕХИ ИСТОРИИ" : "МИТХТ"],
      { angle: a, resolution: 384, color: "#6c4d29" },
    );
  }
}

function emblem(kit) {
  const x = -38.677,
    z = 74.079,
    a = Math.PI / 2 - 0.0425;
  const { box, beam, sphere } = localFrame(kit, x, z, a);
  box(0, 1.076, 0.063, 1.995, 2.152, 0.091, cream);
  box(0, 0.559, 0.122, 1.994, 0.215, 0.056, rail);
  box(0, 1.869, 0.139, 1.972, 0.527, 0.042, 0x76504b);
  kit.sign(
    x + 0.17,
    1.87,
    z + 0.007,
    1.883,
    0.479,
    ["Vivat Academia,", "Vivant professores!"],
    { angle: a, nightInk: "#ff8064", color: "#ff8561", resolution: 512 },
  );
  const points = [
    [-0.66, 0.768, 0.197],
    [0.639, 0.768, 0.197],
    [0, 1.374, 0.197],
    [0.046, 0.907, 0.273],
  ];
  for (const [i, p] of points.entries()) {
    for (let j = 0; j < i; j++) beam(p, points[j], 0.028, 0xa27b31);
    sphere(...p, 0.105, 0xc39c46);
  }
  // Local glow behind the brass emblem, with no dynamic lights.
  kit.sign(x + 0.115, 1.05, z + 0.005, 1.89, 1.153, ["Подсветка"], {
    angle: a,
    resolution: 256,
    paint(ctx, W, H) {
      for (const [u, y] of points) {
        const U = W * (0.5 + u / 1.89),
          V = H * (0.5 - (y - 1.05) / 1.153),
          r = 0.184 * W;
        const g = ctx.createRadialGradient(U, V, 0, U, V, r);
        g.addColorStop(0, "#ffec70");
        g.addColorStop(0.318, "#ff4838");
        g.addColorStop(1, "rgba(255,66,22,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    },
  });
  box(0, 1.153, 0.298, 1.217, 0.224, 0.056, bronze);
  box(0, 1.153, 0.339, 1.158, 0.187, 0.041, cream, 0, "light");
  kit.sign(x + 0.369, 1.155, z + 0.016, 1.099, 0.178, ["М И Т Х Т"], {
    angle: a,
    color: "#754426",
    resolution: 384,
  });
}
function plants(kit) {
  const xyz = [],
    colours = [];
  for (const [i, f] of rFixtures.entries()) {
    if (f.type === "history") continue;
    const [[x, z], , [u, v]] = f.points,
      w = u - x,
      d = v - z;
    const { box, shade } = localFrame(kit, (x + u) / 2, (z + v) / 2);
    shade(0, 0, w, d);
    box(0, 0.045, 0, w - 0.068, 0.09, d - 0.064, ink);
    box(0, 0.19, 0, w - 0.01, 0.213, d - 0.01, 0xaaa6a4);
    box(0, 0.301, 0, w - 0.052, 0.021, d - 0.049, 0x514439);
    const height = [1, 4, 12].includes(i) ? 0.54 : i === 9 ? 0.393 : 0.237;
    // Fold each blade along its midrib. Three intervals for a bent tip,
    // a wide base and a lifted centre. One shared mesh for the entire row.
    for (let j = 0; j < 13; j++) {
      const a = j * 2.39996 + i * 0.871;
      const c = Math.cos(a),
        s = Math.sin(a);
      const h = height * (0.73 + 0.26 * Math.cos(i * j + 1.84)),
        reach = 0.316 + 0.15 * Math.sin(j + 3 * i);
      const origin = [(x + u) / 2 + 0.041 * c, 0.305, (z + v) / 2 + 0.029 * s];
      const width = 0.034 + 0.026 * Math.abs(Math.sin(j));
      const vert = (t, f, side = 0) => [
        origin[0] + c * (w - 0.085) * reach * t - s * width * side,
        origin[1] + h * f - 0.011 * Math.abs(side),
        origin[2] + s * (d - 0.064) * reach * t + c * width * side,
      ];
      const middle = vert(0.57, 1.005);
      const tip = vert(1, 0.76 - 0.271 * Math.sin(j));
      const colour = new THREE.Color(
        [0x659454, 0x346340, 0x598359, 0x385d3f][j % 4],
      );
      for (const sign of [-1, 1]) {
        const edge = vert(0.47, 0.956, sign);
        xyz.push(...origin, ...edge, ...middle, ...middle, ...edge, ...tip);
        for (const m of [0.46, 0.81, 1.27, 1.27, 0.81, 0.94])
          colours.push(colour.r * m, colour.g * m, colour.b * m);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.71,
  });
  mat.userData.darkColor = 0x9caeca;
  const leaves = new THREE.Mesh(geo, mat);
  leaves.name = "Галерея МИТХТ · растения";
  return leaves;
}
export function rGalleryInterior(kit, floor, tile) {
  if (!visible(floor)) return;
  portraitWalls(kit);
  entrance(kit, floor);
  historyWall(kit);
  emblem(kit);
  const foliage = plants(kit);
  tile([rGallery, rPassage], {
    planks: true,
    repeat: 2.5,
    tint: 0xeacdac,
    dark: 0x93867a,
  });
  return foliage;
}
