import * as THREE from "three";
import { panels } from "./facade-panels.js";

// The local u axis follows the street end of each surveyed slab, v runs
// into the wing. Dimensions of the raised sections are estimates from the
// RTUITLab aerial, not accessible floors. See EXTERIOR_REFERENCES.md.
const wings = [
  // left corner, right corner, height, housings [u,v,width,depth,rise]
  [
    [239.445, 60.7674],
    [244.254, 46.2334],
    18,
    [
      [11.77, 6.6, 6.45, 12.25, 0.84],
      [11.92, 53.42, 5.92, 12.2, 2.38],
    ],
  ],
  [
    [255.7, 33.4],
    [276.2, -25.6],
    14.4,
    [
      [13.36, 22, 8.4, 9.3, 2.44],
      [44.5, 4, 4.35, 8.28, 1.98],
      [44.9, 41.1, 4.1, 6.4, 1.91],
    ],
  ],
  [
    [186.6, 16.2],
    [206.4, -40.8],
    14.4,
    [
      [12.4, 21.5, 8, 9.4, 2.65],
      [43.05, 3.54, 4.28, 8.15, 2.32],
      [43.6, 40.5, 4, 7.44, 2.41],
    ],
    // Antennas on Б. The first is mounted on the street-end housing.
    [
      [43.05, 3.78, 2.46, -0.28, 2.47],
      [49.1, 13.55, 0, 0.03, 2.6],
    ],
  ],
  [
    [115.5, -10.5],
    [135.8, -65.9],
    14.4,
    [
      [12.84, 20.8, 7.7, 9.3, 2.53],
      [42.2, 4, 4.18, 7.68, 2.18],
      [42.8, 37.9, 3.82, 7.35, 1.94],
    ],
  ],
  [
    [27.2, -28.7],
    [9.9, -80.8],
    14.4,
    [
      [11.6, 31.7, 6.36, 8.7, 1.96],
      [38.8, 4.2, 3.24, 6.36, 2.27],
      [38.2, 54.1, 3.8, 7.7, 2.02],
    ],
  ],
];
// Store only the vertices of the small horizontal caps. Updating the same
// colour buffer leaves the bright metal and the shaded sides intact.
const seasonal = new WeakMap();
export function setRooftopWinter(mesh, winter) {
  const change = seasonal.get(mesh);
  if (!change || change.winter === winter) return;
  const colors = mesh.geometry.attributes.color;
  const color = new THREE.Color();
  for (const [index, summer, snow] of change.faces) {
    color.setHex(winter ? snow : summer);
    for (let i = 0; i < 6; i++)
      colors.setXYZ(index + i, color.r, color.g, color.b);
  }
  colors.needsUpdate = true;
  change.winter = winter;
}

// A shallow paraboloid, folded rim, three struts and a collector, all in
// the same static batch as the access housings. Only the two dishes visible
// in the aerial are modelled. The other positions have not been verified.
function dish({ face, box }, u, v, bottom, angle, r, detail) {
  const ca = Math.cos(angle),
    sa = Math.sin(angle),
    up = 0.59,
    flat = Math.sqrt(1 - up * up);
  const local = (x, y, z) => [
    u + ca * x + sa * (flat * z - up * y),
    bottom + r * 1.12 + flat * y + up * z,
    v + sa * x - ca * (flat * z - up * y),
  ];
  const count = detail ? 24 : 12;
  const rim = (f, i, h = 0) =>
    local(
      r * f * Math.cos((2 * Math.PI * i) / count),
      r * f * Math.sin((2 * Math.PI * i) / count),
      r * f * f * 0.31 + h,
    );
  const rings = detail ? 5 : 3;
  box(u, bottom + 0.16, v, 1.85, 0.32, 1.65, 0x76828b);
  box(u, bottom + r * 0.57, v, 0.42, r * 1.14, 0.46, 0x94a2ab);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < rings; k++) {
      const lo = k ? k / rings : 0.045,
        hi = (k + 1) / rings;
      face(
        rim(lo, i),
        rim(hi, i),
        rim(hi, i + 1),
        rim(lo, i + 1),
        i % 4 ? 0xf9faf6 : 0xe6edf2,
      );
    }
    face(
      rim(1, i),
      rim(1, i + 1),
      rim(1, i + 1, -0.09),
      rim(1, i, -0.09),
      0xa2adb8,
    );
  }
  const f = r * 0.82;
  for (let i = 0; i < count; i += count / 3) {
    const [x, y, z] = rim(0.93, i);
    face(
      [x - 0.043, y, z],
      [x + 0.043, y, z],
      local(0.043, 0, f),
      local(-0.043, 0, f),
      0x445667,
    );
  }
  box(...local(0, 0, f), 0.21, 0.21, 0.23, 0x526372);
}

export function createRooftopDetails(detail) {
  const batch = panels();
  const faces = [];
  let next = 0;
  for (const [[x, z], [X, Z], height, blocks, dishes = []] of wings) {
    const len = Math.hypot(X - x, Z - z),
      c = (X - x) / len,
      s = (z - Z) / len;
    const project = ([u, y, v]) => [
      x + c * u - s * v,
      height + y,
      z - s * u - c * v,
    ];
    function face(a, b, c, d, base, finish = base) {
      batch.worldFace(
        project(a),
        project(b),
        project(c),
        project(d),
        base,
        finish,
      );
      next += 6;
    }
    function box(u, y, v, w, h, d, color, top = color, cap = color, snow) {
      const corners = (t) =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => [u + (w * i) / 2, y + (t * h) / 2, v + (d * j) / 2]);
      const low = corners(-1),
        high = corners(1);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        face(low[i], low[j], high[j], high[i], color, top);
      }
      if (snow) faces.push([next, cap, snow]);
      face(...high, cap);
    }
    for (const [u, v, w, d, h] of blocks) {
      box(u, 0.105, v, w + 0.31, 0.21, d + 0.31, 0x556572);
      box(u, h / 2, v, w, h, d, 0xb7b9b8, 0xf5f2e7);
      box(
        u,
        h + 0.025,
        v,
        w + 0.22,
        0.14,
        d + 0.22,
        0xc0c8cc,
        0xe3e9ec,
        0x7b8998,
        0xe5f0f8,
      );
      if (!detail) continue;
      // Standing seam, raised flashing and ventilated returns.
      box(
        u,
        h + 0.121,
        v,
        w - 0.24,
        0.052,
        d - 0.25,
        0x424f5f,
        0x526379,
        0x5c6e83,
        0xd1e4f6,
      );
      if (h < 1.6) continue;
      for (const side of [-1, 1]) {
        const wall = u + side * (w / 2 + 0.033),
          mid = h * 0.59;
        box(wall, mid, v, 0.065, 0.75, 2.45, 0x596a76, 0x253642);
        for (let i = -1; i <= 1; i++)
          box(
            wall + side * 0.041,
            mid + i * 0.2,
            v,
            0.093,
            0.047,
            2.43,
            0x9eaab3,
          );
      }
    }
    for (const [u, v, h, angle, radius] of dishes)
      dish({ face, box }, u, v, h, angle, radius, detail);
  }
  const mesh = batch.mesh(
    { id: "v-78-rooftops" },
    "Надстройки и антенны корпуса Б",
    "rooftop-equipment",
  );
  seasonal.set(mesh, { faces, winter: false });
  return mesh;
}
