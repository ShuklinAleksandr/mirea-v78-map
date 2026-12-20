import { withPirogovskayaPlan } from "../src/data/pirogovskaya-navigation.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { campusArrivals } from "../src/data/campus-arrivals.js";
import { campusDirectory } from "../src/data/campus-directory.js";
import {
  cutawaySpans,
  fitSilhouette,
  walkViewYaw,
} from "../src/map/silhouette-fit.js";

test("the eye stays on the V-78 alley when the toolbar moves across the frame", () => {
  const { approach } = campusArrivals["v-78"];
  assert.ok(approach.alignWithWalk);
  const vertical = new Vector3(0, 1, 0);
  for (const [w, h, left, right, top, bottom] of [
    [360, 298, 16, 116, 64, 112],
    [440, 956, 16, 66, 64, 120],
    [956, 440, 340, 64, 64, 16],
    [1366, 768, 390, 66, 72, 16],
    [412, 915, 16, 16, 64, 116],
  ]) {
    const tan = Math.tan((19 * Math.PI) / 180);
    const sx = (left - right) / w;
    const sy = (bottom - top) / h;
    for (const initial of Object.values(approach.campusView)) {
      const direction = new Vector3(...initial);
      const yaw = walkViewYaw(direction, tan, w / h, sx, sy);
      direction.normalize().applyAxisAngle(vertical, yaw);
      const x = vertical.clone().cross(direction).normalize();
      const y = direction.clone().cross(x);
      const eye = direction
        .clone()
        .addScaledVector(x, (-sx * tan * w) / h)
        .addScaledVector(y, -sy * tan);
      assert.ok(Math.abs(eye.x / eye.z - initial[0] / initial[2]) < 1e-10);
    }
  }
});

test("the fitted Pirogovskaya overview restores its roof on unfolded and tablet displays", () => {
  for (const [fit, limit] of [
    [208.84, 240.17], // Galaxy Z Fold 7, 984 × 1016
    [222, 257], // Galaxy Tab S9
  ]) {
    const { open, close } = cutawaySpans(true, fit, limit);
    assert.ok(open > fit * 0.75 ** 2);
    assert.ok(close < fit);
    assert.ok(close > open);
    assert.ok(close < limit);
  }
});

test("the roof threshold remains reachable after a resize without flickering around the entry scale", () => {
  for (const portrait of [true, false]) {
    for (const fit of [56, 125, 202, 318, 1000, undefined]) {
      for (const limit of [172, 212, 240, 570, Infinity]) {
        const { open, close } = cutawaySpans(portrait, fit, limit);
        assert.ok(open > 0 && open <= close * 0.8);
        assert.ok(close < limit);
        if (fit) assert.ok(close < fit);
      }
    }
  }
});

test("large campus cutaways keep their usual entry and return scales", () => {
  for (const [portrait, base] of [
    [true, 152],
    [false, 101],
  ]) {
    assert.deepEqual(cutawaySpans(portrait, 600, 700), {
      open: base,
      close: base * 1.65,
    });
  }
});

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
    assert.ok(entranceId, id);
    if (id === "mp-1") {
      assert.equal(arrival.insideLabel, "Вестибюль");
      assert.equal(arrival.direction[2], -1);
      assert.equal(floor.level, 1);
    }
    const plan = withPirogovskayaPlan(floor);
    const entrance = [...plan.polygons, ...plan.markers].find(
      (p) => p.id === entranceId,
    );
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

import {
  facilityDestinations,
  entranceHint,
} from "../src/data/entrance-hints.js";
import { findPlaces } from "../src/data/place-search.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { resolveSavedRoutePlace } from "../src/data/saved-map-place.js";

test("the single Stromynka clinic result and its existing second-room link lead to the mapped corridor door", () => {
  const read = (path) =>
    JSON.parse(
      readFileSync(
        new URL("../public/data/" + path + ".json", import.meta.url),
      ),
    );
  const records = read("search-index").filter((r) => r.campusId === "s-20");
  const raw = records.filter((r) => r.kind === "medical");
  assert.equal(raw.length, 2);
  const items = facilityDestinations(records);
  const [clinic] = findPlaces(items, { query: "Медпункт 103" });
  assert.equal(clinic.id, "s-20--floor-0--14q");
  assert.deepEqual(findPlaces(items, { category: "medical" }), [clinic]);
  const annex = raw.find((r) => r.id !== clinic.id);
  assert.equal(entranceHint(annex).viaRoomId, clinic.id);
  assert.deepEqual(facilityDestinations([annex]), [annex]);
  assert.equal(items.length, records.length - 1);
  const graph = read("routing/s-20");
  const floors = Object.keys(graph.floors).map((f) =>
    read("campuses/s-20/" + f),
  );
  const saved = resolveSavedRoutePlace(annex.id, items, floors);
  assert.equal(saved?.id, annex.id, "old links retain the second room");
  const entrance = records.find((r) => r.kind === "entrance");
  for (const reverse of [false, true]) {
    const route = findIRouteOptions(
      graph,
      reverse ? saved : entrance,
      reverse ? entrance : saved,
      { floors, walkingFloors: floors },
    );
    assert.ok(route.ok && route.partial);
    const leg = reverse ? route.firstLeg : route.lastLeg;
    assert.equal(leg.viaRoomId, clinic.id);
    assert.match(leg.directions, /между комнатами/);
    assert.equal(leg.geometryAvailable, false);
    assert.equal((reverse ? route.start : route.end).roomId, clinic.id);
  }
  const result = findIRouteOptions(graph, entrance, clinic, {
    floors,
    walkingFloors: floors,
  });
  assert.equal(result.ok, true);
  assert.ok(!result.partial);
  const [x, z] = result.end.point;
  assert.ok(
    floors
      .find((f) => f.id === clinic.floorId)
      .doors.some(
        ({ a, b }) =>
          Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z) < 0.001,
      ),
  );
});

test("V-86 arrival frames both the distant overhang and the lower gate", () => {
  const { campusView, fitPoints } = campusArrivals["v-86"].approach;
  assert.ok(fitPoints.some(([x, y, z]) => z > 109 && y === 0 && x > 9));
  assert.ok(fitPoints.some(([x, y, z]) => z === 67 && y > 11 && x < 0));
  for (const [framing, aspect] of [
    ["wide", 1.94],
    ["square", 1],
    ["tall", 0.46],
  ]) {
    const dir = new Vector3(...campusView[framing]).normalize();
    const right = new Vector3(0, 1, 0).cross(dir).normalize();
    const up = dir.clone().cross(right);
    const points = fitPoints.map((p) => new Vector3(...p));
    const { distance, shift } = fitSilhouette(points, dir, right, up, {
      tanY: 0.39,
      aspect,
      usableX: 0.78,
      usableY: 0.75,
      offsetX: 0,
      offsetY: 0,
    });
    for (const point of points) {
      const size = (distance - point.dot(dir)) * 0.39;
      const delta = point.clone().sub(shift);
      assert.ok(Math.abs(delta.dot(right)) < size * aspect * 0.78);
      assert.ok(Math.abs(delta.dot(up)) < size * 0.75);
    }
  }
});
