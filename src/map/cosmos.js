import {
  cosmosFrame,
  cosmosFixtures,
  cosmosHall,
  cosmosLabs,
  cosmosPoint,
} from "../data/cosmos.js";
import { planFrame } from "./equipment-plan.js";
import { localFrame, table } from "./interior-furniture.js";
const yaw = -Math.atan2(cosmosFrame.axisU[1], cosmosFrame.axisU[0]),
  p2 = Math.PI / 2;
const white = 0xf5f3ec,
  steel = 0xa9b4be,
  alu = 0xd6d9d7,
  ink = 0x29303c,
  blue = 0x4166a1,
  sky = 0xb9dbed;
const glassTypes = ["wave", "points", "stripes", "mesh"];
const active = (f) =>
  f?.cosmos && f.polygons.some((p) => p.id === cosmosHall && p.cosmos);
function sideFrame(kit, { a, b }) {
  const x = (a[0] + b[0]) / 2,
    z = (a[1] + b[1]) / 2;
  const [cx, cz] = cosmosFrame.origin;
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    w = Math.hypot(dx, dz);
  const angle =
    -Math.atan2(dz, dx) + ((cz - z) * dx - (cx - x) * dz < 0 ? Math.PI : 0);
  const frame = localFrame(kit, x, z, angle);
  function print(h, v, width, height, title, opts = {}, shift = 0) {
    kit.sign(
      x + v * Math.sin(angle) + shift * Math.cos(angle),
      h,
      z + v * Math.cos(angle) - shift * Math.sin(angle),
      width,
      height,
      [title],
      { angle, resolution: 512, ...opts },
    );
  }
  return { ...frame, w, print };
}
export function cosmosPlan(f) {
  if (!active(f)) return null;
  const lines = [];
  function line(a, b) {
    lines.push(a[0], 0.14, a[1], b[0], 0.14, b[1]);
  }
  for (const { points, type, cell } of cosmosFixtures) {
    if (cell === "cua" && !f.polygons.some((p) => p.id.endsWith("area-107")))
      continue;
    for (let i = 0; i < points.length; i++)
      line(points[i], points[(i + 1) % points.length]);
    if (type === "seats")
      for (const z of [2.31, 3.07])
        line(cosmosPoint([-3.76, z]), cosmosPoint([1.52, z]));
  }
  for (const s of f.walls) {
    if (!glassTypes.includes(s.cosmosSide)) continue;
    const [x, z] = s.a,
      [u, v] = s.b,
      l = Math.hypot(x - u, z - v),
      als = Math.ceil(l / 1.26);
    const move = (t) => [
      x + (u - x) * t + (0.12 * (z - v)) / l,
      z + (v - z) * t + (0.12 * (u - x)) / l,
    ];
    for (let i = 0; i < als; i++)
      line(move((i + 0.04) / als), move((i + 0.96) / als));
  }
  return lines;
}
function frost(kind) {
  return (ctx, w, h) => {
    ctx.fillStyle = ctx.strokeStyle = "rgba(235,248,255,.92)";
    if (kind === "wave") {
      ctx.lineWidth = Math.max(1, h * 0.025);
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        for (let j = 0; j <= 96; j++) {
          const u = j / 96;
          ctx.lineTo(
            w * u,
            h * (0.28 + i * 0.048 + Math.sin(u * 8 + i * 0.23) * 0.21),
          );
        }
        ctx.stroke();
      }
      return;
    }
    if (kind === "stripes") {
      const n = Math.max(6, Math.round((w / h) * 7));
      for (let j = 0; j < n; j++)
        for (let i = 0; i < 8; i++) {
          const y = 0.5 + (i - 3.5) * 0.084 + 0.11 * Math.cos(0.83 * j);
          ctx.fillRect(
            (j * w) / n,
            y * h,
            (0.75 * w) / n,
            i % 7 === 0 ? 0.025 * h : 0.073 * h,
          );
        }
      return;
    }
    const dots = kind === "points",
      n = Math.floor((w / h) * (dots ? 10 : 14));
    for (let j = 0; j < n; j++)
      for (let i = -6; i <= 6; i++) {
        const t = (j + 0.5) / n;
        if (
          Math.abs(i) >
          (dots ? 3.5 : 4.2) + (dots ? 2 : 1.55) * Math.cos(14 * t)
        )
          continue;
        const x = t * w,
          y = h * (0.5 + i * 0.072),
          r = 0.033 * h;
        ctx.beginPath();
        if (dots) ctx.arc(x, y, r, 0, Math.PI * 2);
        else {
          ctx.moveTo(x - r, y);
          ctx.lineTo(x, y - r);
          ctx.lineTo(x + r, y);
          ctx.lineTo(x, y + r);
          ctx.closePath();
        }
        ctx.fill();
      }
  };
}

function panel(kit, w) {
  const kind = w.cosmosSide;
  const { box, print, w: length } = sideFrame(kit, w);
  if (glassTypes.includes(kind)) {
    const count = Math.ceil(length / 1.53);
    box(0, 1.128, 0, length, 2.1, 0.035, 0xa8cddd, 0, "glass");
    for (const y of [0.09, 2.18]) box(0, y, 0, length, 0.052, 0.059, ink);
    for (let i = 0; i <= count; i++)
      box(
        (i / count - 0.5) * (length - 0.031),
        1.121,
        0,
        0.034,
        2.13,
        0.061,
        ink,
      );
    print(1.09, 0.025, length - 0.027, 1.34, "Плёнка на стекле · " + kind, {
      paint: frost(kind),
      doubleSided: true,
    });
  } else if (kind === "windows") {
    const width = length * 0.73;
    for (const d of [-1, 1])
      box(
        (d * (length + width)) / 4,
        1.458,
        0,
        (length - width) / 2,
        1.492,
        0.126,
        white,
      );
    box(0, 1.424, 0, width, 1.359, 0.031, sky, 0, "glass");
    box(0, 0.758, 0.031, width, 0.083, 0.194, white);
    box(0, 2.112, 0, width, 0.19, 0.103, white);
    for (const d of [-1, 0, 1])
      box(d * width * 0.494, 1.441, 0, 0.058, 1.32, 0.08, white);
    const n = Math.floor(width / 0.164);
    for (let i = 0; i < n; i++)
      box(
        ((i + 0.5) / n - 0.5) * width,
        1.457,
        0.076,
        0.109,
        1.09,
        0.019,
        (i + 2) % 5 ? 0xcbd6de : 0xd9e1eb,
        -0.67,
      );
    box(0, 0.431, 0.102, width * 0.71, 0.438, 0.084, white);
  } else if (kind === "roundels") {
    box(0, 1.121, 0.079, length - 0.012, 2.19, 0.052, 0x151b27);
    print(1.128, 0.111, length - 0.048, 2.14, "Кольца на простенке", {
      paint: (ctx, x, y) =>
        rings(ctx, x, y, "#d4d7da", Math.round(length / 0.428), 5),
    });
  }
}
function rings(ctx, w, h, c, n, m) {
  ctx.strokeStyle = c;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const r = Math.min(w / n, h / m);
      ctx.beginPath();
      ctx.arc(
        ((i + 0.5) * w) / n,
        ((j + 0.5) * h) / m,
        0.422 * r,
        0,
        Math.PI * 2,
      );
      ctx.lineWidth = r * [0.113, 0.065, 0.037][(i + j) % 3];
      ctx.stroke();
    }
}
const patterns = { 420: "wave", 425: "points", 423: "mesh", 422: "stripes" };
function door(kit, d) {
  const name = d.cosmosDoor;
  if (name === "open") return;
  const { box, print, w } = sideFrame(kit, d);
  const exterior = name === "exit",
    glass = patterns[name];
  const color = glass || exterior ? ink : 0xc2bbb2;
  for (const s of [-1, 1])
    box((s * w) / 2, 1.026, 0, 0.055, 2.05, 0.092, color);
  box(0, 2.021, 0, w, 0.083, 0.101, color);
  if (!exterior) {
    const title = "Б-" + name;
    box(0, 2.136, 0.01, 0.601, 0.173, 0.073, white);
    print(2.136, 0.059, 0.534, 0.157, title, {
      resolution: 128,
      background: "#fdfdfc",
    });
  }
  // Keep the walkable threshold clear. The glass/matte treatment stops
  // at the jambs. Closed status is painted by the main scene.
  for (const s of [-1, 1])
    box((w / 2) * s, 1.026, 0.082, 0.026, 0.188, 0.027, steel);
}
function monitor(kit, x, wide) {
  const { box } = kit;
  box(x, 0.84, -0.23, 0.047, 0.145, 0.05, ink);
  box(x, 1.045, -0.221, wide ? 0.461 : 0.383, 0.276, 0.041, ink);
  box(x, 1.045, -0.196, wide ? 0.429 : 0.347, 0.238, 0.012, 0x233d57);
  box(x - 0.022, 0.791, 0.007, 0.337, 0.026, 0.109, ink);
}
// Both renderers use the same local centres. Keep schematic station counts
// inside the surveyed obstacle envelopes, including chairs and deep shelves.
function benchLayout(o) {
  const w = o.u - o.x,
    d = o.v - o.z,
    ux = (o.x + o.u) / 2,
    vz = (o.z + o.v) / 2;
  const double = o.angle === 0 && d > w;
  const length = double || o.angle === p2 || o.angle === -p2 ? d : w;
  const span = double ? p2 : o.angle;
  const faces = (double ? [-1, 1] : [1]).map((side) => ({
    z: double ? side * 0.47 : 0,
    turn: side === 1 ? 0 : Math.PI,
    stations: Array.from({ length: o.count }, (_, i) => ({
      s: ((i + 0.5) / o.count - 0.5) * (length - 0.075),
      wide: length / o.count > 0.94,
      device: o.cell !== "ctw" && ((i + side) % 3 !== 0 || !double),
      // mirea-044/045, 046/047, 038/039 respectively.
      accessory:
        o.cell === "cu5"
          ? "board"
          : o.cell === "cto"
            ? i % 2 === 0
              ? "phone"
              : "meter"
            : o.cell === "cub"
              ? "pad"
              : null,
    })),
  }));
  return { ux, vz, length, span, double, faces };
}

function hallSeats(o, draw) {
  const w = (o.u - o.x) / o.count;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < o.count; i++)
      draw(o.x + (i + 0.5) * w, o.z + 0.34 + j * 0.76);
}

export function cosmosDetail(f) {
  const lines = [];
  if (!active(f)) return lines;
  const base = planFrame(lines, ...cosmosFrame.origin, yaw);
  const rooms = new Set(f.polygons.map((p) => p.id));
  for (const o of cosmosFixtures) {
    if (!rooms.has(o.areaId)) continue;
    const x = (o.x + o.u) / 2,
      z = (o.z + o.v) / 2;
    if (o.type === "bench") {
      const { ux, vz, length, span, faces } = benchLayout(o);
      const b = base.subframe(ux, vz, span);
      for (const row of faces) {
        const { rect, circle, line } = b.subframe(0, row.z, row.turn);
        rect(0, -0.102, length - 0.047, 0.644);
        for (const { s, wide, accessory } of row.stations) {
          line(
            s - (wide ? 0.23 : 0.19),
            -0.221,
            s + (wide ? 0.23 : 0.19),
            -0.221,
          );
          rect(s - 0.022, 0.007, 0.337, 0.109);
          if (accessory) {
            const u = s + (accessory === "board" ? -0.319 : 0.305);
            rect(u, -0.043, 0.177, 0.226);
            if (accessory === "phone") line(u - 0.048, -0.114, u - 0.048, 0.03);
          }
          circle(s, 0.264, 0.168, 0, 6);
        }
      }
    } else if (o.type === "seats") {
      hallSeats(o, (u, v) => {
        base.rect(u, v, 0.454, 0.418);
        base.line(u - 0.205, v + 0.126, u + 0.205, v + 0.126);
      });
    } else if (o.type === "case") {
      base.circle(x, z, 0.312);
      base.line(x + 0.132, z - 0.193, x + 0.132, z + 0.193);
      base.line(x - 0.177, z, x + 0.132, z);
    } else if (o.type === "rack") {
      for (const offset of [-0.111, 0, 0.111])
        base.line(x - 0.17, z + offset, x + 0.17, z + offset);
    } else if (o.type === "console") {
      base.monitor(x, z - 0.221, 0.461, 0.228, 0.337, 0.109);
    }
  }
  return lines;
}

// Desktop equipment is schematic. Avoid putting extra objects in the
// walking lanes for the sake of displaying a full-size keyboard or stool.
function accessory(frame, s, type) {
  if (!type) return;
  const { box } = frame;
  const x = s + (type === "board" ? -0.319 : 0.305);
  if (type === "phone") {
    box(x, 0.806, -0.043, 0.177, 0.083, 0.226, ink);
    box(x + 0.02, 0.851, -0.092, 0.09, 0.012, 0.072, steel);
    box(x - 0.05, 0.865, -0.047, 0.044, 0.044, 0.199, 0x151d27);
    for (const z of [-0.127, 0.033])
      box(x - 0.05, 0.853, z, 0.062, 0.052, 0.055, 0x151d27);
  } else if (type === "meter") {
    box(x, 0.839, -0.043, 0.177, 0.148, 0.226, white);
    box(x - 0.028, 0.845, 0.073, 0.092, 0.078, 0.012, ink);
    box(x + 0.052, 0.845, 0.073, 0.041, 0.104, 0.012, steel);
  } else {
    const dark = type === "board";
    box(x, 0.786, -0.043, 0.177, 0.042, 0.226, dark ? ink : blue);
    box(x, 0.811, -0.043, 0.156, 0.016, 0.198, dark ? 0x384342 : white);
    for (const z of [-0.087, -0.049, -0.011])
      box(x, 0.825, z, 0.116, 0.011, 0.016, dark ? steel : blue);
  }
}

function bench(base, o) {
  const { ux, vz, length, span, double, faces } = benchLayout(o);
  const b = localFrame(base, ux, vz, span);
  b.shade(0, 0, length - 0.06, double ? 1.66 : 0.845);
  for (const row of faces) {
    const face = localFrame(b, 0, row.z, row.turn);
    const { box } = face;
    box(0, 0.738, -0.102, length - 0.047, 0.052, 0.644, white);
    for (let i = 0; i <= o.count; i++) {
      const s = (i / o.count - 0.5) * (length - 0.112);
      box(s, 0.856, -0.396, 0.031, 1.712, 0.035, steel);
      box(s, 0.377, 0.155, 0.029, 0.738, 0.043, steel);
    }
    box(0, 1.699, -0.302, length - 0.085, 0.045, 0.244, white);
    box(0, 1.368, -0.319, length - 0.071, 0.029, 0.211, alu);
    for (const { s, wide, device, accessory: type } of row.stations) {
      monitor(face, s, wide);
      accessory(face, s, type);
      if (device) {
        const vintage = o.cell === "ctg";
        box(s, 1.457, -0.309, 0.27, 0.12, 0.17, vintage ? 0x9ca99e : steel);
        box(
          s - 0.051,
          1.461,
          -0.215,
          0.107,
          0.068,
          0.025,
          vintage ? 0xcdc6b3 : ink,
        );
        box(s + 0.073, 1.46, -0.21, 0.053, 0.084, 0.026, white);
      }
      face.round(s, 0.448, 0.264, 0.168, 0.062, ink);
      face.round(s, 0.224, 0.264, 0.032, 0.408, steel);
      face.round(s, 0.053, 0.264, 0.116, 0.048, ink);
      if (["cu5", "ctw", "cto"].includes(o.cell)) {
        box(s, 0.547, 0.394, 0.058, 0.224, 0.037, steel);
        box(s, 0.72, 0.415, 0.316, 0.239, 0.044, ink);
      }
      if (o.cell === "ctw") {
        box(s + 0.342, 0.553, -0.087, 0.237, 0.308, 0.468, white);
        for (const y of [0.486, 0.583, 0.681])
          box(s + 0.342, y, 0.151, 0.192, 0.016, 0.018, steel);
      }
    }
  }
}

function seating(base, o) {
  hallSeats(o, (x, z) => {
    const frame = localFrame(base, x, z);
    const { box, shade } = frame;
    shade(0, 0, 0.49, 0.5);
    box(0, 0.448, 0, 0.454, 0.085, 0.418, 0xd3be9c);
    box(0, 0.731, 0.187, 0.415, 0.491, 0.075, 0xe3ceab);
    for (const d of [-0.229, 0.229]) {
      box(d, 0.602, -0.025, 0.045, 0.043, 0.322, ink);
      box(d, 0.297, -0.149, 0.028, 0.594, 0.03, steel);
      box(d, 0.047, 0.029, 0.032, 0.031, 0.403, steel);
    }
  });
}
function projection(ctx, w, h) {
  const blue = ctx.createLinearGradient(0, 0, 0, h);
  blue.addColorStop(0, "#153766");
  blue.addColorStop(0.59, "#245fa1");
  blue.addColorStop(1, "#add8f5");
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 1.77, w * 0.83, h * 1.43, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#4a93ca";
  ctx.fill();
  ctx.lineWidth = h * 0.035;
  ctx.strokeStyle = "#bdeaff";
  ctx.stroke();
  for (let i = 0; i < 52; i++) {
    ctx.fillStyle = "rgba(213,245,243,.58)";
    ctx.fillRect(
      (0.5 + 0.34 * Math.sin(i * 0.27)) * w,
      (0.61 + 0.23 * Math.cos(i * 0.38) + 0.079 * Math.sin(i)) * h,
      w * 0.027,
      h * 0.026,
    );
  }
}
function central(kit, base) {
  const { beam, box } = base;
  for (const [x, a, b] of [
    [-4.2, -1.69, 1.43],
    [4.29, -1.23, 1.71],
  ]) {
    box(x, 0.183, b - 0.277, 0.338, 0.365, 0.552, white);
    const m = (a + b - 0.08) / 2;
    beam([x, 0.32, b - 0.221], [x, 2.495, m + 0.116], 0.171, white);
    beam([x, 0.911, a + 0.02], [x, 2.495, m - 0.116], 0.171, white);
    box(x, 2.473, m, 0.186, 0.168, 0.467, white);
  }
  box(-13.51, 1.169, -0.11, 0.42, 2.338, 0.42, white);
  box(-13.51, 0.059, -0.11, 0.429, 0.117, 0.429, ink);

  // Projected image on the Б-421 wall. Six repeated motif strips on
  // the broad solid returns distinguish it from the glass laboratories.
  const label = (x, z, a, w, title, paint) => {
    const [X, Z] = cosmosPoint([x, z]);
    kit.sign(X, 1.126, Z, w, title === "Проекция" ? 1.43 : 2.08, [title], {
      angle: yaw + a,
      resolution: 512,
      paint,
    });
  };
  label(-0.96, -3.913, 0, 2.964, "Проекция", projection);
  for (const d of [-1, 1]) {
    for (const x of [-3.34, 1.42])
      label(x, d * 3.926, d < 0 ? 0 : Math.PI, 1.41, "Орнамент", (ctx, w, h) =>
        rings(ctx, w, h, "#242836", 3, 5),
      );
  }
}
// mirea-045. The round shield has an upright disc inside it and a
// separate skirt. The entire assembly stays in Б-422’s reserved square.
function coveredRig(base, x, z) {
  const { box, round, dot, dome } = localFrame(base, x, z);
  box(0, 0.372, 0, 0.388, 0.706, 0.423, white);
  for (const s of [-1, 1]) {
    box(0, 0.065, s * 0.244, 0.814, 0.052, 0.043, steel);
    box(s * 0.185, 0.37, 0, 0.046, 0.63, 0.495, steel);
  }
  round(0, 0.747, 0, 0.316, 0.049, white);
  round(0, 0.936, 0, 0.312, 0.342, 0xaccfdd, "glass");
  dome(0, 1.107, 0, 0.312, 0xaccfdd);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    round(0.311 * Math.cos(a), 0.935, 0.311 * Math.sin(a), 0.007, 0.341, alu);
  }
  box(-0.066, 0.894, 0, 0.136, 0.253, 0.136, ink);
  box(-0.011, 1.038, 0, 0.274, 0.067, 0.079, steel, 0, "stone", 0.216);
  dot(0.132, 1.076, 0, 0.193, ink, p2, 0.025);
  dot(0.147, 1.076, 0, 0.061, steel, p2, 0.013);
}

function cabinet(base, o, x, z) {
  const { box } = localFrame(base, x, z, -p2);
  const w = o.v - o.z,
    d = o.u - o.x;
  const server = o.cell === "ctw";
  const tint = server ? ink : alu;
  box(0, 1, -0.032, w, 2, d - 0.064, tint);
  if (server) {
    for (let i = 0; i < 10; i++)
      box(
        0,
        0.19 + i * 0.173,
        d / 2 - 0.056,
        w - 0.125,
        0.127,
        0.026,
        i % 3 ? 0x141b27 : 0x414754,
      );
    box(0, 1, d / 2 - 0.03, w - 0.062, 1.911, 0.022, 0x4c6069, 0, "glass");
    box(0, 1.575, d / 2 - 0.012, 0.23, 0.036, 0.018, 0x4bb39f);
  } else {
    box(0, 1, d / 2 - 0.036, w - 0.029, 1.943, 0.044, alu);
  }
  box(
    w / 2 - 0.07,
    0.87,
    d / 2 - 0.011,
    0.046,
    0.193,
    0.021,
    server ? steel : ink,
  );
}
export function cosmosInterior(kit, f, tile) {
  if (!active(f)) return [];
  const base = localFrame(kit, ...cosmosFrame.origin, yaw);
  const ids = cosmosLabs.filter((a) => a.label !== "Б-421").map((a) => a.id);
  const { box } = base;
  for (const o of cosmosFixtures) {
    const x = (o.x + o.u) * 0.5,
      z = (o.z + o.v) * 0.5;
    switch (o.type) {
      case "bench":
        bench(base, o);
        break;
      case "seats":
        seating(base, o);
        break;
      case "desk":
        table(base, x, z, o.u - o.x, o.v - o.z, 0xd4c4a8);
        box(x, 0.521, z - 0.228, o.u - o.x - 0.144, 0.394, 0.033, alu);
        break;
      case "rack":
        cabinet(base, o, x, z);
        break;
      case "case":
        coveredRig(base, x, z);
        break;
      case "console":
        table(base, x, z, 0.761, 0.583, steel);
        monitor(localFrame(base, x, z), 0, true);
        break;
    }
  }
  if (!f.stacked) {
    tile([...ids, cosmosHall], { repeat: 4.85, tint: 0xe9e5db, rotation: yaw });
    for (const w of f.walls) if (w.cosmosSide) panel(kit, w);
    for (const d of f.doors) if (d.cosmosDoor) door(kit, d);
    central(kit, base);
  }
  return ids;
}
