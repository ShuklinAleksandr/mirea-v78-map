import * as THREE from "three";
import polygonClipping from "polygon-clipping";

// The centre faces the alley. In the frontal university photograph the
// darker waves bend around two broad fields of limestone, above a continuous
// transom. The close side view supplies the rosier stone and brass folds.
const STONE = [0x80717a, 0x94838a, 0x89787e, 0x756e77, 0x998487, 0xa69799].map(
  (hex) => new THREE.Color(hex),
);
const GOLD = new THREE.Color(0xe4b858);
const OCHRE = new THREE.Color(0x9e7537);
const FACING_OFFSET = 0.105;
const claddings = new WeakMap();

// The walls of the set-back top floor and the outer skin are different
// surfaces. Follow the outermost chain of the existing lower edges, spanning
// small recesses but retaining the original curvature. The two end returns
// stay inside the horizontal extent of the upper storey.
export function mosaicCladding(hall) {
  if (hall?.id !== "main-entrance-hall" || !hall.visibleTopWallSegments?.length)
    return null;
  if (claddings.has(hall)) return claddings.get(hall);
  const walls = hall.visibleTopWallSegments;
  const bottom = Math.min(...walls.map((w) => w.base));
  const top = Math.max(...walls.map((w) => w.top));
  const upper = walls
    .filter((w) => w.top === top)
    .flatMap((w) => [w.a[0], w.b[0]]);
  const low = walls.filter((w) => w.base === bottom).flatMap((w) => [w.a, w.b]);
  // The steepest oblique frontage edge has |dz/dx| = 0.33. Reject the
  // geometrically deeper secondary contours within the same frontage.
  const profile = low
    .filter(
      ([x, z]) =>
        x >= Math.min(...upper) &&
        x <= Math.max(...upper) &&
        !low.some(([u, v]) => v - z > 0.42 * Math.abs(u - x) + 0.001),
    )
    .sort(([x], [u]) => x - u)
    .filter(([x], i, all) => !i || x > all[i - 1][0] + 0.01)
    .map(([x, z]) => [x, z + 0.22]);
  if (profile.length < 2 || top - bottom < 5) return null;
  const segments = profile.slice(1).map((b, i) => {
    const a = profile[i];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return {
      a,
      b,
      base: bottom + 2.48,
      top,
      outwardNormal: [(a[1] - b[1]) / len, (b[0] - a[0]) / len],
    };
  });
  const result = { id: hall.id, visibleTopWallSegments: segments, bottom };
  claddings.set(hall, result);
  return result;
}

function mineralPanels() {
  const panels = [];
  // Hand-drawn guide curves for the two fans of the frieze. Each pair of
  // curves defines a row of individual, staggered stones. Normalised to the
  // width of the facade, so the courses stay aligned across its bends.
  const fans = [
    [
      [
        [0.008, 0.1],
        [0.056, 0.02],
        [0.136, 0.04],
        [0.179, 0.24],
        [0.2, 0.55],
        [0.214, 0.99],
      ],
      [
        [0.008, 0.255],
        [0.053, 0.159],
        [0.119, 0.17],
        [0.149, 0.32],
        [0.179, 0.59],
        [0.201, 0.99],
      ],
      [
        [0.008, 0.477],
        [0.048, 0.437],
        [0.086, 0.315],
        [0.132, 0.412],
        [0.154, 0.681],
        [0.182, 0.99],
      ],
      [
        [0.008, 0.647],
        [0.048, 0.612],
        [0.076, 0.485],
        [0.111, 0.507],
        [0.138, 0.719],
        [0.16, 0.99],
      ],
      [
        [0.008, 0.815],
        [0.039, 0.817],
        [0.071, 0.625],
        [0.103, 0.676],
        [0.12, 0.856],
        [0.132, 0.99],
      ],
      [
        [0.008, 0.99],
        [0.028, 0.99],
        [0.058, 0.93],
        [0.088, 0.954],
        [0.106, 0.976],
        [0.111, 0.99],
      ],
    ],
    [
      [
        [0.314, 0.99],
        [0.36, 0.821],
        [0.402, 0.45],
        [0.423, 0.158],
        [0.474, 0.046],
      ],
      [
        [0.342, 0.99],
        [0.381, 0.83],
        [0.419, 0.53],
        [0.439, 0.291],
        [0.476, 0.211],
      ],
      [
        [0.365, 0.99],
        [0.394, 0.872],
        [0.429, 0.681],
        [0.456, 0.43],
        [0.48, 0.392],
      ],
      [
        [0.391, 0.99],
        [0.406, 0.909],
        [0.433, 0.852],
        [0.457, 0.65],
        [0.481, 0.481],
      ],
      [
        [0.415, 0.99],
        [0.431, 0.954],
        [0.45, 0.899],
        [0.466, 0.783],
        [0.483, 0.718],
      ],
      [
        [0.439, 0.99],
        [0.45, 0.986],
        [0.463, 0.988],
        [0.475, 0.918],
        [0.485, 0.908],
      ],
    ],
  ];
  for (const mirror of [false, true]) {
    const reflect = ([x, y]) => {
      // Leave space for the raised brass folds, even at grazing angles.
      const u = x < 0.25 ? 0.034 + 0.911 * x : 0.81 * x + 0.069;
      return [mirror ? 1 - u : u, y];
    };
    const mix = ([x, y], [a, b], t) => [x + (a - x) * t, y + (b - y) * t];
    for (const [f, rows] of fans.entries()) {
      for (let j = 1; j < rows.length; j++) {
        const lower = rows[j - 1],
          upper = rows[j];
        const from = (col, t) => mix(lower[col], upper[col], t);
        for (let i = 1; i < lower.length; i++) {
          const fold = ((i + j) % 2 ? 1 : -1) * 0.064;
          const inset = (s, t) =>
            mix(from(i - 1, t), from(i, t), s + fold * (t - 0.5));
          const contour = [
            inset(0.055, 0.08),
            inset(0.937, 0.08),
            inset(0.927, 0.901),
            inset(0.047, 0.901),
          ];
          panels.push({
            contour: contour.map(reflect),
            color: STONE[(i * 3 + j * 5 + f + Number(mirror)) % STONE.length],
          });
        }
      }
    }
  }

  // The narrow glints are split into light and shadow planes.
  for (const [center, ratio] of [
    [0.019, 0.39],
    [0.5, 0.91],
    [0.981, 0.39],
  ]) {
    const motif = (contour, color) =>
      panels.push({
        contour: contour.map(([x, y]) => [center + x * ratio, 0.04 + y * 0.94]),
        color,
      });
    for (const [x, tip, foot] of [
      [-0.012, 0.902, 0.136],
      [-0.004, 0.994, 0.002],
      [0.005, 0.99, 0.024],
      [0.013, 0.8, 0.152],
    ]) {
      const high = [x + 0.0007, tip],
        low = [x - 0.001, foot];
      motif([high, [x + 0.0038, tip * 0.43], low], GOLD);
      motif([high, low, [x - 0.0036, tip * 0.58]], OCHRE);
    }
    for (const s of [-1, 1]) {
      motif(
        [
          [s * 0.016, 0.47],
          [s * 0.022, 0.665],
          [s * 0.025, 0.457],
          [s * 0.018, 0.341],
        ],
        GOLD,
      );
      motif(
        [
          [s * 0.022, 0.665],
          [s * 0.032, 0.538],
          [s * 0.038, 0.62],
          [s * 0.032, 0.426],
          [s * 0.024, 0.535],
        ],
        OCHRE,
      );
    }
  }
  return panels;
}

let panels;
const templates = new WeakMap();
const photo =
  "https://www.mirea.ru/upload/medialibrary/ba8/u6b73f1rzw4p9fwnhpmhpzdqzfh1q4cb/02.jpg";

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
      for (const part of polygonClipping.intersection([contour], [boundary])) {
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
