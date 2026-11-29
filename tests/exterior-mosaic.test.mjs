import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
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

    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i);
      const y = vertices.getY(i);
      const z = vertices.getZ(i);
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
  } finally {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  assert.equal(
    createExteriorMosaic({ ...hall, visibleTopWallSegments: [] }),
    null,
  );
});
