import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { createExteriorMosaic } from "../src/map/exterior-mosaic.js";

const hall = JSON.parse(
  readFileSync(new URL("../public/data/exterior-hall.json", import.meta.url)),
);

test("the V78 mosaic is a single untextured mesh clipped to the existing upper facade", () => {
  const mesh = createExteriorMosaic(hall);
  try {
    assert.equal(mesh.userData.approximate, true);
    assert.equal(mesh.material.vertexColors, true);
    assert.equal(mesh.material.map, null);
    assert.equal(mesh.geometry.groups.length, 0);
    const vertices = mesh.geometry.getAttribute("position");
    assert.ok(vertices.count > 0 && vertices.count < 2_000);
    const { index } = mesh.geometry;
    assert.ok(index.count / 3 < 1_000);
    const normals = mesh.geometry.getAttribute("normal");
    const a = new Vector3(),
      b = new Vector3(),
      c = new Vector3(),
      n = new Vector3();
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i);
      a.fromBufferAttribute(vertices, first);
      b.fromBufferAttribute(vertices, index.getX(i + 1)).sub(a);
      c.fromBufferAttribute(vertices, index.getX(i + 2)).sub(a);
      n.fromBufferAttribute(normals, first);
      assert.ok(b.cross(c).dot(n) > 0, "every clipped inlay faces outward");
    }

    const colors = mesh.geometry.getAttribute("color");
    const goldFields = Array.from({ length: 3 }, () => []);

    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i);
      const y = vertices.getY(i);
      const z = vertices.getZ(i);
      if (colors.getY(i) > 2 * colors.getZ(i)) {
        const field = x < 45 ? 0 : x < 62 ? 1 : 2;
        goldFields[field].push(y);
      }
      assert.ok(
        hall.visibleTopWallSegments.some(
          ({ a, b, base, top, outwardNormal }) => {
            if (y < base - 1e-5 || y > top + 1e-5) return false;
            const [nx, nz] = outwardNormal;
            const alongX = x - a[0] - nx * 0.105;
            const alongZ = z - a[1] - nz * 0.105;
            const dx = b[0] - a[0];
            const dz = b[1] - a[1];
            const t = Math.max(
              0,
              Math.min(1, (alongX * dx + alongZ * dz) / (dx * dx + dz * dz)),
            );
            return Math.hypot(alongX - t * dx, alongZ - t * dz) < 1e-5;
          },
        ),
        "each triangle vertex lies on a photographed upper facade segment",
      );
    }
    for (const inlay of goldFields)
      assert.ok(
        Math.max(...inlay) - Math.min(...inlay) > 8,
        "each ochre motif runs vertically across the upper facade",
      );
  } finally {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  assert.equal(
    createExteriorMosaic({ ...hall, visibleTopWallSegments: [] }),
    null,
  );
});
