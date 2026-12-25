import * as THREE from "three";

// Koshtoyantsa. The crossing follows OSM 3524628679 and its two paths
// 345806767 / 1160285103. The centreline is shared with the two stops.
// These are visual features only, separate from the indoor route graph.
export const streetHeading = Math.atan2(117.439 - 115.195, 145.375 - 113.842);
const c = Math.cos(streetHeading),
  s = Math.sin(streetHeading);
const originX = 61.575,
  originZ = 121.169;
export const streetPoint = (u, v) => [
  originX + c * u + s * v,
  originZ - s * u + c * v,
];
const alongStreet = (x, z) => c * (x - originX) - s * (z - originZ);
const acrossStreet = (x, z) => s * (x - originX) + c * (z - originZ);

// Service way 102626510 enters between the two returns of the fence.
// The generic parking grid spans the full rectangle, including this drive
// and the pedestrian approach. Leave both open, including the painted bays.
export function isFrontageDrive([x, z]) {
  return x > 111 && x < 133 && z >= 125 && z < 147;
}

export function frontageParking(parking) {
  return parking.map((area) => {
    const mouth = ([x, z]) => x >= 112 && x < 117 && z > 121 && z < 122;
    if (!area.points.some(mouth)) return area;
    return {
      ...area,
      points: area.points.map((p) => {
        if (!mouth(p)) return p;
        const [x, z] = p;
        return streetPoint(
          alongStreet(x, z),
          Math.min(3.045, acrossStreet(x, z)),
        );
      }),
    };
  });
}

// Both carriageways remain a single surface. The short extra turning lane
// visible on the approach tapers into the campus-side lane by the two stops.
export const turnLane = {
  points: [
    [-42, -2.62],
    [-30, -5.7],
    [5, -5.7],
    [37, -3.04],
    [37, -2.62],
    [37, 2.95],
    [-37, 2.5],
    [-42, 2.3],
  ].map(([u, v]) => streetPoint(u, v)),
};
export const zebraAccess = [
  [
    [-21, -7.42],
    [-3.14, -7.42],
    [-3.16, -13.8],
    [4.67, -12.58],
    [5, -5.67],
    [-21, -5.67],
  ],
  [
    [-2.32, 3.04],
    [11, 3.04],
    [11, 8.95],
    [-1.95, 8.95],
  ],
].map((row) => ({ points: row.map(([u, v]) => streetPoint(u, v)) }));

// The original sidewalk spur goes to the two-lane road edge. Stop it
// flush with the wider edge at this crossing, without changing source paths.
export function frontagePaths(paths) {
  return paths
    .map((p) => {
      if (!p.points.some(([x, z]) => x > 59 && x < 63 && z > 116 && z < 119))
        return p;
      return {
        ...p,
        points: p.points.map(([x, z]) => {
          if (x < 59 || x > 63 || z < 116 || z > 119) return [x, z];
          return streetPoint(alongStreet(x, z), -5.73);
        }),
      };
    })
    .concat(zebraAccess);
}

const rail = 0x46525b,
  stripe = 0xe6e5d7,
  pole = 0x86939a,
  charcoal = 0x243140;
function signals(add, side) {
  const x = side * 2.88,
    z = side === 1 ? 3.8 : -6.29;
  const [px, pz] = streetPoint(x, z);
  const orient = streetHeading + (side === 1 ? 0 : Math.PI);
  const cc = Math.cos(orient),
    ss = Math.sin(orient);
  const piece = (u, y, v, w, h, d, color, angle = 0) =>
    add(
      "box",
      color,
      px + u * cc + ss * v,
      y,
      pz - u * ss + cc * v,
      w,
      h,
      d,
      orient + angle,
    );
  add("post", pole, px, 1.951, pz, 0.106, 4.14, 0.106);
  piece(0, 2.38, -0.146, 0.318, 0.93, 0.193, 0x151d27, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    piece(
      -0.105,
      2.674 - i * 0.297,
      -0.149,
      0.045,
      0.21,
      0.205,
      i === 2 ? 0x2ccca3 : 0x384554,
    );
    piece(-0.132, 2.801 - i * 0.297, -0.149, 0.159, 0.031, 0.253, 0x151d27);
  }
  piece(0, 1.638, -0.119, 0.354, 0.534, 0.186, 0x18202b);
  piece(0, 1.638, -0.222, 0.135, 0.211, 0.024, 0xef483a);
  piece(0, 1.808, -0.222, 0.105, 0.093, 0.024, 0xff463a);
  piece(0, 3.404, 0, 0.066, 0.83, 0.83, 0xc0df37);
  for (const a of [-1, 1]) {
    piece(a * 0.036, 3.404, 0, 0.019, 0.646, 0.646, 0x1968b7);
    for (let i = 0; i < 6; i++)
      piece(
        a * 0.047,
        3.2 + i * 0.081,
        0,
        0.011,
        0.086,
        0.491 - i * 0.081,
        0xffffff,
      );
    piece(a * 0.057, 3.36, 0, 0.01, 0.169, 0.069, charcoal);
  }
}

function fencing(group, add) {
  // 102626500, 537533680, 1160285101 and 1160285112. Keep the gaps
  // at both entrances. Batched two-sided strips give thin steel uprights
  // without drawing hundreds of full cylinders or adding a tiled texture.
  const paths = [
    [
      [8.8, 136.5],
      [63.9, 131.6],
      [75.1, 133.7],
      [89.5, 132.4],
      [95.3, 128.9],
      [111.5, 127.5],
      [114.2, 142.3],
      [108.6, 146],
    ],
    [
      [132.7, 145.4],
      [129.8, 126.3],
      [170.6, 123.8],
    ],
    [
      [8, 109.11],
      [40.275, 106.665],
    ],
    [
      [58.743, 105.267],
      [173, 96.65],
    ],
  ];
  const verts = [],
    indices = [];
  for (const line of paths)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i],
        dx = X - x,
        dz = Z - z;
      const length = Math.hypot(dx, dz),
        yaw = Math.atan2(-dz, dx),
        n = Math.ceil(length / 2.63);
      for (const y of [0.23, 1.67])
        add(
          "box",
          rail,
          (x + X) / 2,
          y,
          (z + Z) / 2,
          length,
          0.056,
          0.055,
          yaw,
        );
      for (let j = 0; j <= n * 12; j++) {
        const a = x + (dx * j) / (n * 12),
          b = z + (dz * j) / (n * 12);
        if (j % 12 === 0) {
          if (j > 0 || i === 1)
            add("box", rail, a, 0.892, b, 0.093, 2.218, 0.093, yaw);
          continue;
        }
        const u = (dx * 0.019) / length,
          v = (dz * 0.019) / length,
          t = verts.length / 3;
        verts.push(
          a - u,
          0.058,
          b - v,
          a + u,
          0.058,
          b + v,
          a + u,
          1.899,
          b + v,
          a - u,
          1.899,
          b - v,
        );
        indices.push(t, t + 1, t + 2, t, t + 2, t + 3);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x50606d,
    side: THREE.DoubleSide,
  });
  mat.userData.darkColor = 0x3e4c60;
  geo.userData.batchByView = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "Ограда вдоль улицы Коштоянца";
  group.add(mesh);
}

export function paintFrontage(group, { add }) {
  const mark = (x, z, l, w, color = stripe, heading = streetHeading) => {
    const [a, b] = streetPoint(x, z);
    add("box", color, a, -0.137, b, l, 0.014, w, heading);
  };
  // Clear a gap in both centre lines across the crossing.
  for (let i = 0; i < 9; i++) {
    const v = -5.102 + i * 0.938;
    mark(0.054 * v, v, 4.15, 0.473, stripe, streetHeading + 0.034);
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.097, 0.097]) mark(side * 17.065, z, 29.4, 0.083);
    mark(
      -side * 6.28,
      side === 1 ? 1.54 : -2.84,
      0.249,
      side === 1 ? 2.99 : 5.48,
    );
    signals(add, side);
  }
  // Continue the divider between the two staggered stops. Leave the gap
  // across the service drive. The extra lane ends before the first shelter.
  for (const [a, b] of [
    [31.77, 49],
    [56.1, 107.8],
  ])
    mark((a + b) / 2, 0, b - a, 0.097);
  const taper = Math.atan2(2.66, 32);
  mark(20.92, -4.13, 32.13, 0.089, 0xecc864, streetHeading - taper);
  mark(0.49, -5.46, 8.94, 0.087, 0xecc864);
  // Paint right up to the kerb, stopping at the marked crossing.
  mark(-17.45, -5.46, 29, 0.087, 0xecc864);
  mark(-17.45, 2.81, 29, 0.087, 0xecc864);
  for (let u = -27; u < 8; u += 4.5)
    if (Math.abs(u) > 3.4) mark(u, -2.886, 2.68, 0.083);
  // A low cycle rack by the entrance, outside the two door axes.
  for (const v of [-0.23, 0.23])
    add(
      "box",
      rail,
      61.59,
      -0.025,
      109.17 + v,
      4.265,
      0.046,
      0.048,
      streetHeading,
    );
  for (let j = -3; j <= 3; j++) {
    const x = 61.59 + j * 0.644,
      z = 109.17 - j * 0.046;
    add("box", rail, x, 0.581, z, 0.039, 0.037, 0.454, streetHeading);
    for (const v of [-1, 1])
      add(
        "box",
        rail,
        x + 0.016 * v,
        0.268,
        z + 0.227 * v,
        0.038,
        0.651,
        0.044,
        streetHeading,
      );
  }
  fencing(group, add);
}
