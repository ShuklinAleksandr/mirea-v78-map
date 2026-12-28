import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paradeProfile as P } from "../data/stromynka-main.js";

// Shared detail for the two cutaways of the same three flights.
// Colours describe the VR visit, not a second set of floor polygons.
const red = 0x8c3541,
  lip = 0xb15b60,
  rail = 0x75333d,
  plaster = 0xfff5e1,
  cream = 0xf5ebd2,
  tile = 0xe6d6c1,
  side = 0xe8dbc4,
  wood = 0x593b35,
  gold = 0xb28a4c,
  black = 0x473b3a;
const sides = [-1, 1];
const rad = Math.PI / 2;
function parts() {
  const pieces = [];
  function add(shape, x, y, z, tint) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    if (g !== shape) shape.dispose();
    g.translate(x, y, z);
    const count = g.attributes.position.count,
      color = new THREE.Color(tint),
      c = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(c, 3 * i);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    pieces.push(g);
  }
  function box(x, y, z, w, h, d, c, rotation = 0) {
    add(new THREE.BoxGeometry(w, h, d).rotateZ(rotation), x, y, z, c);
  }
  const slope = (a, h, b, k, z, t, w, c) =>
    box(
      (a + b) / 2,
      (h + k) / 2,
      z,
      Math.hypot(b - a, k - h),
      t,
      w,
      c,
      Math.atan2(k - h, b - a),
    );
  const moulding = (x, y, z, r, h, c) =>
    add(new THREE.CylinderGeometry(r, r, h, 12), x, y, z, c);
  function panel(x0, x1, y0, y1, top0, top1, z, d, c) {
    const s = new THREE.Shape();
    s.moveTo(x0, y0);
    s.lineTo(x1, y1);
    s.lineTo(x1, top1);
    s.lineTo(x0, top0);
    s.closePath();
    add(
      new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, steps: 1 }),
      0,
      0,
      z - d * 0.5,
      c,
    );
  }
  const rim = (x, y, z, r, tint) =>
    add(new THREE.TorusGeometry(r, 0.018, 5, 24).rotateX(rad), x, y, z, tint);
  const bar = (a, b, d, c) => {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      v = B.clone().sub(A);
    const p = A.clone().lerp(B, 0.5);
    const g = new THREE.BoxGeometry(v.length() + 0.017, d, d).applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(1, 0, 0),
        v.normalize(),
      ),
    );
    add(g, p.x, p.y, p.z, c);
  };
  const coin = (x, y, z, r, h, tint) =>
    add(new THREE.CylinderGeometry(r, r, h, 18).rotateZ(rad), x, y, z, tint);
  // The photographed balusters widen at the base and again below the rail.
  const vase = new THREE.LatheGeometry(
    [
      [0.082, 0],
      [0.082, 0.054],
      [0.053, 0.091],
      [0.053, 0.137],
      [0.076, 0.164],
      [0.102, 0.254],
      [0.087, 0.364],
      [0.063, 0.44],
      [0.038, 0.55],
      [0.03, 0.718],
      [0.06, 0.78],
      [0.045, 0.839],
      [0.081, 0.905],
      [0.081, 1],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    8,
  );
  function spindle(x, y, z, h) {
    add(vase.clone().scale(1, h, 1), x, y, z, plaster);
    box(x, y + 0.027, z, 0.173, 0.054, 0.173, plaster);
  }
  function finish() {
    vase.dispose();
    const geometry = mergeGeometries(pieces);
    pieces.forEach((p) => p.dispose());
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.8,
    });
    material.userData.darkColor = 0xd0d5e0;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = "Мозаичные ступени, балясины и зеркало";
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  return { box, slope, moulding, coin, spindle, finish, panel, bar, rim };
}

function flight(kit, x0, x1, y0, y1, z, width, rails) {
  const { box, spindle, slope } = kit;
  const step = (x1 - x0) / (P.risers - 1),
    going = Math.abs(step),
    dir = Math.sign(step),
    rise = (y1 - y0) / P.risers;
  const first = y0 + rise;
  slope(x0, first - 0.234, x1, y1 - 0.234, z, 0.163, width - 0.06, side);
  for (let j = 0; j < P.risers; j++) {
    const h = first + j * rise,
      x = x0 + step * j;
    box(
      x + 0.024 * dir,
      h - rise / 2 - 0.012,
      z,
      0.048,
      rise + 0.047,
      width,
      red,
    );
    box(x - 0.002 * dir, h - 0.012, z, 0.043, 0.027, width, lip);
    if (j === P.risers - 1) continue;
    const u = x + step * 0.5;
    box(u, h - 0.05, z, going + 0.002, 0.094, width, red);
    box(u, h - 0.012, z, going - 0.006, 0.024, width - 0.426, tile);
    for (const s of sides)
      box(u, h - 0.026, z + s * (width / 2 - 0.055), going, 0.142, 0.112, red);
    if (j % 2 === 0) box(u, h + 0.001, z, going - 0.01, 0.003, 0.008, 0xb8ab96);
  }
  for (const s of rails) {
    const at = z + s * (width * 0.5 - 0.101);
    const top = first + 0.868;
    for (let j = 0; j < P.risers; j++) {
      const x = x0 + step * j,
        h = first + rise * j;
      spindle(x, h, at, 0.851);
    }
    slope(x0, top, x1, y1 + 0.868, at, 0.094, 0.141, rail);
    slope(x0, top + 0.048, x1, y1 + 0.916, at, 0.019, 0.106, 0x9f4b52);
  }
}

function mantel({ box, coin }, y) {
  const x = -P.back + 0.194;
  // Dark ornamental frame over the brown shelf. No image texture.
  box(x - 0.016, y + 0.416, 0, 0.24, 0.822, 1.66, wood);
  box(x + 0.114, y + 0.41, 0, 0.025, 0.541, 1.19, 0xa27b56);
  box(x + 0.131, y + 0.41, 0, 0.018, 0.462, 1.096, 0x875d40);
  box(x + 0.049, y + 0.832, 0, 0.445, 0.087, 1.93, black);
  box(x + 0.049, y + 0.88, 0, 0.41, 0.031, 1.88, 0x8a6246);
  for (const s of sides) {
    box(x + 0.137, y + 0.405, s * 0.732, 0.122, 0.74, 0.1, black);
    for (const h of [0.082, 0.693])
      box(x + 0.151, y + h, s * 0.733, 0.163, 0.101, 0.18, 0x78523b);
  }
  const w = 0.85,
    b = 0.902,
    t = 3.118;
  box(x, y + (t + b) / 2, 0, 0.066, t - b, 2 * w, black);
  box(
    x + 0.036,
    y + (t + b) / 2,
    0,
    0.017,
    t - b - 0.237,
    2 * w - 0.212,
    0xadc4cc,
  );
  box(
    x + 0.046,
    y + (t + b) / 2 - 0.02,
    0.088,
    0.007,
    t - b - 0.45,
    0.045,
    0xd1e4e6,
  );
  for (const s of sides) {
    box(x + 0.066, y + (t + b) / 2, s * (w - 0.061), 0.079, t - b, 0.115, wood);
    box(
      x + 0.108,
      y + (t + b) / 2,
      s * (w - 0.119),
      0.015,
      t - b - 0.223,
      0.015,
      gold,
    );
    for (const h of [b + 0.062, t - 0.062]) {
      box(x + 0.065, y + h, 0, 0.088, 0.117, 2 * w, wood);
      coin(x + 0.119, y + h, s * (w - 0.068), 0.035, 0.025, gold);
    }
  }
}
function upperFace({ box, coin }, y) {
  // On the upper view the wall around the central window protects the
  // edge over the lower flight. Keep both return openings unobstructed.
  const x = -P.end + 0.041;
  box(x, y - 0.551, 0, 0.153, 1.147, 3.073, cream);
  box(x, y + 0.403, 0, 0.16, 0.815, 3.08, cream);
  box(x, y + 0.835, 0, 0.186, 0.054, 3.08, plaster);
  for (const s of sides) {
    box(x, y + 1.135, 1.142 * s, 0.153, 0.56, 0.787, cream);
    box(x, y + 1.424, 1.142 * s, 0.18, 0.042, 0.81, plaster);
  }
  // A small medallion identifies the face seen from the landing.
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const z = s * (0.154 + i * 0.056);
      box(
        x - 0.103,
        y - 0.088 + i * 0.026,
        z,
        0.045,
        0.505 - i * 0.02,
        0.057,
        gold,
      );
    }
  }
  coin(x - 0.111, y - 0.179, 0, 0.219, 0.045, gold);
  coin(x - 0.144, y - 0.179, 0, 0.169, 0.028, 0x2d61a0);
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    coin(
      x - 0.16,
      y - 0.179 + 0.091 * Math.sin(a),
      0.091 * Math.cos(a),
      0.019,
      0.011,
      plaster,
    );
  }
}

function landing(kit, lo, mid, high) {
  const { box, slope } = kit;
  const c = -(P.landing + P.back) / 2,
    len = P.back - P.landing;
  box(c, mid - 0.115, 0, len, 0.186, P.width, side);
  box(c, mid - 0.016, 0, len, 0.032, P.width, tile);
  for (let j = -10; j <= 10; j++)
    box(c, mid + 0.001, j * 0.313, len, 0.003, 0.008, 0xb5a798);
  for (let i = 1; i <= 5; i++)
    box(
      -P.landing - (i * len) / 6,
      mid + 0.001,
      0,
      0.007,
      0.003,
      P.width - 0.06,
      0xb5a798,
    );
  box(-P.back + 0.003, mid + 1.619, 0, 0.111, 3.271, P.width, cream);
  box(-P.back + 0.065, mid + 0.07, 0, 0.019, 0.146, P.width, red);
  mantel(kit, mid);
  for (const sign of sides) {
    const z = sign * 1.345,
      x = -P.landing - 0.067;
    box(x, mid + 0.572, z, 0.305, 1.144, 0.305, plaster);
    box(x, mid + 0.073, z, 0.352, 0.146, 0.352, red);
    box(x, mid + 0.164, z, 0.336, 0.037, 0.336, cream);
    box(x, mid + 1.161, z, 0.342, 0.065, 0.342, rail);
    box(x, mid + 1.204, z, 0.299, 0.042, 0.299, 0x96474a);
    const rimBase = mid + 0.868,
      rimTop = mid + 0.868 + (high - mid) / P.risers;
    kit.bar([x, rimBase, z], [-P.landing, rimBase, sign * 1.097], 0.103, rail);
    kit.bar([x, rimTop, z], [-P.landing, rimTop, sign * 1.557], 0.103, rail);
    // Only the visible inner cheeks are closed. The plate below them
    // remains a separate source region, without a new door from the hall.
    kit.panel(
      -P.landing,
      -P.end,
      lo,
      lo,
      mid - 0.107,
      high - 0.097,
      sign * 1.375,
      0.207,
      cream,
    );
    box(
      -P.end * 0.49,
      lo + (high - lo - 0.088) / 2,
      sign * 1.374,
      P.end * 1.02,
      high - lo - 0.088,
      0.207,
      cream,
    );
    kit.panel(
      -P.landing,
      -P.end,
      mid - 0.125,
      high - 0.119,
      mid - 0.093,
      high - 0.066,
      sign * 1.247,
      0.054,
      red,
    );
    const w = 3.331 * sign;
    // Window reveals, dark radiators and the low red return of the skirting.
    box(c, mid + 0.876, w, len, 1.792, 0.074, cream);
    box(c, mid + 0.078, w - 0.042 * sign, len, 0.154, 0.032, red);
    box(c, mid + 0.422, w - 0.044 * sign, 1.135, 0.798, 0.033, black);
    for (let j = -5; j <= 5; j++)
      box(
        c + j * 0.095,
        mid + 0.414,
        w - 0.082 * sign,
        0.051,
        0.747,
        0.083,
        0x786357,
      );
    box(-P.back + 0.42, mid + 1.962, w, 0.57, 1.34, 0.067, 0xc0dce5);
    for (const h of [1.32, 2.597])
      box(-P.back + 0.422, mid + h, w - 0.04 * sign, 0.65, 0.062, 0.1, plaster);
    for (const j of [0.12, 0.72])
      box(
        -P.back + j,
        mid + 1.95,
        w - 0.05 * sign,
        0.062,
        1.335,
        0.084,
        plaster,
      );
    kit.panel(
      -P.landing,
      -P.end,
      lo,
      lo,
      mid + 1.921,
      high + 0.603,
      w,
      0.075,
      cream,
    );
    slope(
      -P.landing,
      mid + 0.17,
      -P.end,
      high + 0.11,
      w - 0.041 * sign,
      0.164,
      0.049,
      red,
    );
    slope(-P.landing, mid + 0.021, -P.end, high - 0.014, w, 0.36, 0.076, side);
    for (let j = 0; j < 3; j++) {
      const a = -P.landing + 0.59 + j * 0.889,
        offset = w - 0.061 * sign;
      const h = mid + 1.39 + 0.194 * j;
      box(a, h, w - sign * 0.028, 0.801, 0.718, 0.045, 0xd7d1c2);
      box(a, h, offset, 0.776, 0.689, 0.022, 0xf2f1e9);
      box(
        a,
        h + 0.282,
        offset - 0.014 * sign,
        0.776,
        0.09,
        0.015,
        sign < 0 ? 0x467c9b : 0xd9ac68,
      );
      for (let k = 0; k < 4; k++)
        box(
          a,
          h + 0.15 - k * 0.109,
          offset - 0.014 * sign,
          0.595 - k * 0.028,
          0.026,
          0.014,
          0x8597ae,
        );
    }
  }
}
function chandelier(kit, y) {
  const { box, moulding } = kit;
  const x = -3.021;
  moulding(x, y + 0.73, 0, 0.022, 0.941, gold);
  for (let j = 0; j < 3; j++) {
    const r = 0.295 + j * 0.163,
      h = y + j * 0.19;
    kit.rim(x, h + 0.214, 0, r, gold);
    if (j === 2) kit.rim(x, h + 0.31, 0, r * 0.981, gold);
    for (const s of [-1, 1])
      kit.bar([x, h + 0.35, 0], [x + r * s, h + 0.214, 0], 0.021, gold);
    const n = 10 + 6 * j;
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      kit.bar(
        [x + r * Math.sin(a), h + 0.214, r * Math.cos(a)],
        [
          x + r * 0.762 * Math.sin(a),
          h - 0.022 - (i % 2) * 0.07,
          r * 0.762 * Math.cos(a),
        ],
        0.034,
        i % 2 ? 0xf9ecc9 : 0xd9e4ed,
      );
    }
  }
  moulding(x, y, 0, 0.067, 0.135, gold);
}
export function attachParade(group, layout, base, rise, stack) {
  const i = layout.physicalFloor - 1;
  const lo = base - i * rise,
    mid = lo + P.riseFraction * rise,
    hi = lo + rise;
  const kit = parts();
  if (!i) {
    // Floor extends from the vestibule to the first riser. Keep the
    // service door under the south return, not a second open flight.
    kit.box(
      -P.start / 2,
      lo - 0.037,
      0,
      P.start + 0.018,
      0.114,
      2.532,
      0x765d57,
    );
    for (const s of sides) {
      kit.box(
        -0.084,
        lo + (hi - lo - 0.062) / 2,
        s * 2.412,
        0.071,
        hi - lo - 0.062,
        2.32,
        cream,
      );
      kit.box(-0.043, lo + 0.064, s * 2.412, 0.024, 0.123, 2.32, 0x684d4b);
    }
  }
  flight(kit, -P.start, -P.landing, lo, mid, 0, 2.396, sides);
  for (const s of sides) {
    flight(kit, -P.landing, -P.end, mid, hi, s * P.side, 1.824, [-s]);
    // Short overhang of the floor above the lower portal. Keep it
    // separate from the top floor slab in the registered two-storey view.
    const length = i || stack ? 0.087 : 0.944;
    kit.box(
      -P.end + length / 2,
      hi - 0.103,
      s * P.side,
      length,
      0.195,
      1.824,
      side,
    );
    kit.box(
      -P.end + length / 2,
      hi - 0.008,
      s * P.side,
      length,
      0.016,
      1.811,
      tile,
    );
  }
  kit.box(
    -(P.back + P.landing) / 2,
    lo + (mid - lo - 0.16) * 0.5,
    0,
    P.back - P.landing,
    mid - lo - 0.16,
    P.width - 0.04,
    cream,
  );
  landing(kit, lo, mid, hi);
  if (i || stack) upperFace(kit, hi);
  if (i && !stack) chandelier(kit, hi + 1.816);
  const mesh = kit.finish();
  const [x, z] = P.frames[i];
  mesh.geometry.translate(x - group.position.x, 0, z - group.position.z);
  group.add(mesh);
  group.name = "Парадная лестница · Стромынка";
  Object.assign(group.userData, {
    visualGeometrySource: "stromynka-main",
    visualStepCounts: [13, 13, 13],
    materialBatches: 1,
  });
  return group;
}
