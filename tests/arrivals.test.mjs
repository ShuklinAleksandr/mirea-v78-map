import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { campusArrivals } from "../src/data/campus-arrivals.js";
import { campusDirectory } from "../src/data/campus-directory.js";
import { fitSilhouette } from "../src/map/silhouette-fit.js";

test("each indoor campus has a street camera and opens the plan showing its entrance", () => {
  for (const { id, entranceId, indoor } of campusDirectory) {
    const arrival = campusArrivals[id];
    assert.equal(Boolean(arrival), Boolean(indoor), id);
    if (!indoor) continue;
    const floor = JSON.parse(
      readFileSync(
        new URL(
          "../public/data/campuses/" + id + "/" + arrival.floorId + ".json",
          import.meta.url,
        ),
      ),
    );
    if (!entranceId) {
      assert.equal(arrival.insideLabel, "Первый этаж");
      assert.equal(arrival.direction[2], -1);
      assert.equal(floor.level, 1);
      continue;
    }
    const entrance = floor.polygons.find((p) => p.id === entranceId);
    assert.ok(entrance, id);
    const [x, z] = entrance.center;
    const [a, b, c, d] = arrival.inside;
    assert.ok(x >= a && x <= c && z >= b && z <= d, id + " landing");
    const [left, , right] = arrival.outside;
    assert.ok(x > left && x < right, id + " facade");
  }
});
test("the full silhouette is centred inside the unobstructed view on tall, wide and split screens", () => {
  const points = [
    [-125, 1, 55],
    [82, -4, -74],
    [-30, 8, 90],
    [131, 0, 10],
    [115, 66, 2],
    [-50, 9, 65],
  ].map((p) => new Vector3(...p));
  for (const [aspect, usableX, usableY, offsetX, offsetY] of [
    [0.45, 0.94, 0.71, 0, 0.06],
    [1.6, 0.58, 0.82, 0.25, -0.05],
    [2.12, 0.55, 0.7, -0.23, -0.19],
  ]) {
    const direction = new Vector3(
      aspect < 1 ? -1 : 0.5,
      1,
      aspect < 1 ? 0.17 : -1,
    ).normalize();
    const right = new Vector3(0, 1, 0).cross(direction).normalize();
    const up = direction.clone().cross(right);
    const tanY = 0.39;
    const { distance, shift } = fitSilhouette(points, direction, right, up, {
      tanY,
      aspect,
      usableX,
      usableY,
      offsetX,
      offsetY,
    });
    const camera = shift
      .clone()
      .addScaledVector(right, -offsetX * tanY * aspect * distance)
      .addScaledVector(up, -offsetY * tanY * distance);
    const extent = [];
    for (const point of points) {
      const size = (distance - point.dot(direction)) * tanY;
      assert.ok(size > 0);
      const delta = point.clone().sub(camera);
      extent.push(
        Math.abs((delta.dot(right) / (size * aspect) - offsetX) / usableX),
        Math.abs((delta.dot(up) / size - offsetY) / usableY),
      );
    }
    assert.ok(Math.max(...extent) <= 0.910001);
    assert.ok(Math.max(...extent) > 0.90999);
  }
});
