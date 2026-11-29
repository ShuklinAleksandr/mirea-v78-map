import * as THREE from "three";
import polygonClipping from "polygon-clipping";

const STONE = [0x8e7c85, 0x9b8990, 0x9e9597, 0xa39197, 0xb39e9f].map(
  (hex) => new THREE.Color(hex),
);
const FACING_OFFSET = 0.105;

function mineralPanels() {
  const columns = 16;
  const rows = 6;
  const grid = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, column) => [
      (column + Math.sin(row * 2.8 + column * 1.9) * 0.31) / columns,
      (row + Math.sin(column * 2.1 + row * 1.7) * 0.26) / rows,
    ]),
  );
  const panels = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = grid[row][column];
      const b = grid[row][column + 1];
      const c = grid[row + 1][column + 1];
      const d = grid[row + 1][column];
      const halves =
        (row + column) % 2
          ? [
              [a, b, d],
              [b, c, d],
            ]
          : [
              [a, b, c],
              [a, c, d],
            ];
      for (const [index, face] of halves.entries()) {
        const center = face.reduce(
          ([x, y], point) => [x + point[0] / 3, y + point[1] / 3],
          [0, 0],
        );
        const [u, v] = center;
        // Broken upper bands around two pale fields evoke the photographed
        // stone mural without reconstructing its particular illustration.
        const opening = (u < 0.49 ? 0.27 : 0.71) + 0.045 * Math.sin(v * 4.2);
        const edge = 0.095 + 0.071 * (1 - v);
        if (
          Math.abs(u - opening) < edge ||
          v < 0.07 ||
          (row < 2 && (column + index) % 5 === 0)
        )
          continue;
        const contour = face.map(([x, y]) => [
          u + (x - u) * 0.89,
          v + (y - v) * 0.89,
        ]);
        panels.push({
          contour,
          color: STONE[(row * 11 + column * 3 + index * 2) % STONE.length],
        });
      }
    }
  }
  return panels;
}

const panels = mineralPanels();
const photo = "https://english.mirea.ru/upload/files/foto-gallery/IMG_8053.jpg";

/** A suggested pattern only, clipped to the same modeled surfaces as the upper wall. */
export function createExteriorMosaic(hall) {
  const segments = (hall?.visibleTopWallSegments || []).filter(
    ({ a, b, base, top, outwardNormal }) =>
      outwardNormal?.[1] > 0 && Math.abs(a[0] - b[0]) > 1e-4 && top > base,
  );
  if (hall?.id !== "main-entrance-hall" || !segments.length) return null;

  const minX = Math.min(...segments.map(({ a, b }) => Math.min(a[0], b[0])));
  const maxX = Math.max(...segments.map(({ a, b }) => Math.max(a[0], b[0])));
  const minY = Math.min(...segments.map(({ base }) => base));
  const maxY = Math.max(...segments.map(({ top }) => top));
  const width = maxX - minX;
  const height = maxY - minY;
  const positions = [];
  const normals = [];
  const colors = [];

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
      for (let index = 1; index + 1 < ring.length; index++) {
        for (const [u, v] of [ring[0], ring[index], ring[index + 1]]) {
          const t = (u - start) / (end - start);
          positions.push(
            minX + u * width + nx * FACING_OFFSET,
            minY + v * height,
            a[1] + (b[1] - a[1]) * t + nz * FACING_OFFSET,
          );
          normals.push(nx, 0, nz);
          colors.push(color.r, color.g, color.b);
        }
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
