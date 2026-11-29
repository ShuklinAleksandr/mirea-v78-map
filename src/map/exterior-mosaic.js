import * as THREE from "three";
import polygonClipping from "polygon-clipping";

const STONE = [0x635a64, 0x786973, 0x88767c, 0x747177, 0x99878b].map(
  (hex) => new THREE.Color(hex),
);
const GOLD = new THREE.Color(0xc39d55);
const OCHRE = new THREE.Color(0x947643);
const FACING_OFFSET = 0.105;
const FACADE_ASPECT = 4;

function mineralPanels() {
  const panels = [];
  // The pale wall remains visible as the mortar and as the open fields
  // between the scalloped courses. Stagger the joints in successive courses.
  const bays = [
    [-0.08, 0.229, 0.31],
    [0.275, 0.456, 0.19],
    [0.473, 0.529, 0.43],
    [0.569, 0.631, 0.43],
    [0.652, 0.834, 0.1],
    [0.877, 1.11, 0.34],
  ];
  for (const [bay, [left, right, low]] of bays.entries()) {
    const point = (along, level) => {
      const phase = along + (bay % 2 ? -0.1 : 0.1) * Math.sin(along * Math.PI);
      const arch = Math.sin(phase * Math.PI);
      const sweep = arch * (bay % 2 ? 1 : -1);
      const x = left + (right - left) * (along + 0.075 * sweep * (1 - level));
      const bottom = 0.92 - (0.92 - low) * arch ** 1.3;
      const y = bottom + (0.99 - bottom) * level;
      return [x, y];
    };
    const columns = Math.max(3, Math.round((right - left) * 24));
    const rows = 4;
    for (let row = 0; row < rows; row++) {
      const stagger = (row % 2) * 0.48;
      for (let column = -1; column < columns; column++) {
        const from = Math.max(0, (column + stagger + 0.05) / columns);
        const to = Math.min(1, (column + 0.96 + stagger) / columns);
        if (to - from < 0.02) continue;
        const upper = (row + 0.94) / rows;
        const lower = (row + 0.07) / rows;
        panels.push({
          contour: [
            point(from, lower),
            point(to, lower),
            point(to, upper),
            point(from, upper),
          ],
          color: STONE[(bay + row * 3 + column + 1) % STONE.length],
        });
      }
    }
  }

  // Ochre vertical inlays and short lightning strokes in the light stone.
  for (const [center, width, height] of [
    [0.252, 0.82, 0.92],
    [0.548, 0.72, 0.85],
    [0.852, 0.94, 0.98],
  ]) {
    const motif = (contour, color) =>
      panels.push({
        contour: contour.map(([x, y]) => [
          center + x * width,
          0.04 + y * height,
        ]),
        color,
      });
    for (const [x, tip, foot] of [
      [-0.019, 0.66, 0.1],
      [-0.006, 0.94, 0],
      [0.009, 0.99, 0.04],
      [0.022, 0.79, 0.15],
    ]) {
      const high = [x + 0.004, tip];
      const low = [x - 0.008, foot];
      motif([high, [x + 0.003, tip * 0.47], low], GOLD);
      motif([high, low, [x - 0.005, tip * 0.55]], OCHRE);
    }
    for (const side of [-1, 1]) {
      motif(
        [
          [side * 0.025, 0.41],
          [side * 0.032, 0.6],
          [side * 0.033, 0.48],
          [side * 0.026, 0.34],
        ],
        GOLD,
      );
      motif(
        [
          [side * 0.032, 0.6],
          [side * 0.041, 0.49],
          [side * 0.041, 0.42],
          [side * 0.031, 0.53],
        ],
        OCHRE,
      );
    }
  }
  // A profile in the western field and an orbit in the eastern one give the
  // stonework a readable silhouette even when its smallest joints disappear.
  const stroke = (points, thickness, color) => {
    const edges = points.map(([x, y], i) => {
      const before = points[Math.max(0, i - 1)];
      const after = points[Math.min(points.length - 1, i + 1)];
      const tangent = Math.atan2(
        after[1] - before[1],
        (after[0] - before[0]) * FACADE_ASPECT,
      );
      const dx = (-Math.sin(tangent) * thickness) / FACADE_ASPECT;
      const dy = Math.cos(tangent) * thickness;
      return [
        [x + dx, y + dy],
        [x - dx, y - dy],
      ];
    });
    for (let i = 1; i < edges.length; i++)
      panels.push({
        contour: [edges[i - 1][0], edges[i - 1][1], edges[i][1], edges[i][0]],
        color,
      });
  };
  stroke(
    [
      [0.095, 0.2],
      [0.104, 0.31],
      [0.112, 0.37],
      [0.126, 0.4],
      [0.14, 0.39],
      [0.15, 0.35],
      [0.153, 0.3],
      [0.161, 0.255],
      [0.154, 0.246],
      [0.154, 0.21],
      [0.149, 0.18],
      [0.14, 0.17],
      [0.143, 0.115],
      [0.16, 0.07],
    ],
    0.01,
    STONE[0],
  );
  stroke(
    [
      [0.12, 0.303],
      [0.132, 0.33],
      [0.144, 0.31],
      [0.137, 0.29],
      [0.131, 0.29],
    ],
    0.009,
    STONE[1],
  );
  stroke(
    [
      [0.124, 0.355],
      [0.135, 0.365],
      [0.148, 0.35],
    ],
    0.009,
    STONE[0],
  );
  stroke(
    [
      [0.112, 0.326],
      [0.115, 0.25],
      [0.11, 0.17],
      [0.116, 0.09],
    ],
    0.013,
    STONE[2],
  );
  for (const tilt of [-0.42, 0.42]) {
    const points = Array.from({ length: 15 }, (_, i) => {
      const angle = (i * Math.PI * 2) / 14;
      const x = 0.143 * Math.cos(angle),
        y = 0.036 * Math.sin(angle);
      return [
        0.947 + (x * Math.cos(tilt) - y * Math.sin(tilt)) / FACADE_ASPECT,
        0.2 + x * Math.sin(tilt) + y * Math.cos(tilt),
      ];
    });
    stroke(points, 0.009, STONE[1]);
  }
  return panels;
}

let panels;
const templates = new WeakMap();
const photo = "https://english.mirea.ru/upload/files/foto-gallery/IMG_8053.jpg";

function clipMosaicToHall(hall) {
  const segments = (hall?.visibleTopWallSegments || []).filter(
    ({ a, b, base, top, outwardNormal }) =>
      outwardNormal?.[1] > 0 && Math.abs(a[0] - b[0]) > 1e-4 && top > base,
  );
  if (hall?.id !== "main-entrance-hall" || !segments.length) return null;

  panels ??= mineralPanels();
  const minX = Math.min(...segments.map(({ a, b }) => Math.min(a[0], b[0])));
  const maxX = Math.max(...segments.map(({ a, b }) => Math.max(a[0], b[0])));
  const minY = Math.min(...segments.map(({ base }) => base));
  const maxY = Math.max(...segments.map(({ top }) => top));
  const width = maxX - minX;
  const height = maxY - minY;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  for (const { a, b, base, top, outwardNormal } of segments) {
    const start = (a[0] - minX) / width;
    const end = (b[0] - minX) / width;
    const left = Math.min(start, end);
    const right = Math.max(start, end);
    const bottom = (base - minY) / height;
    const upper = (top - minY) / height;
    const boundary = [
      [left, bottom],
      [right, bottom],
      [right, upper],
      [left, upper],
    ];
    const [nx, nz] = outwardNormal;
    for (const { contour, color } of panels) {
      if (
        contour.every(([x]) => x > right) ||
        contour.every(([x]) => x < left) ||
        contour.every(([, y]) => y > upper) ||
        contour.every(([, y]) => y < bottom)
      )
        continue;
      const [part] = polygonClipping.intersection([contour], [boundary]);
      if (!part?.length) continue;
      const ring = part[0].slice(0, -1);
      const first = positions.length / 3;
      for (const [u, v] of ring) {
        const t = (u - start) / (end - start);
        positions.push(
          minX + u * width + nx * FACING_OFFSET,
          minY + v * height,
          a[1] + (b[1] - a[1]) * t + nz * FACING_OFFSET,
        );
        normals.push(nx, 0, nz);
        colors.push(color.r, color.g, color.b);
      }
      const triangles = THREE.ShapeUtils.triangulateShape(
        ring.map(([u, v]) => new THREE.Vector2(u, v)),
        [],
      );
      for (const [i, j, k] of triangles)
        indices.push(first + i, first + j, first + k);
    }
  }
  if (!positions.length) return null;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

/** The immutable reference hall shares the CPU tessellation between visits.
 * Each visible mesh owns its copy so the scene can dispose GPU buffers normally. */
export function createExteriorMosaic(hall) {
  let template = templates.get(hall);
  if (!template) {
    template = clipMosaicToHall(hall);
    if (!template) return null;
    templates.set(hall, template);
  }
  const geometry = template.clone();
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.87,
    vertexColors: true,
  });
  material.userData.darkColor = 0x8a9bb5;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "Корпус А · мозаика фасада";
  mesh.userData = {
    exteriorFeature: hall.id,
    exteriorRole: "mosaic",
    approximate: true,
    evidence: photo,
  };
  return mesh;
}
