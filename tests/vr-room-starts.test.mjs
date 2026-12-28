import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  manualPlaceLocation,
  manualMapLocation,
  describeUserLocation,
} from "../src/data/user-location.js";
import {
  makeCurrentRouteEndpoint,
  attachCurrentRouteEndpoint,
} from "../src/data/current-route-origin.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import starts from "../src/data/room-starts.json" with { type: "json" };

for (const [campus, count] of [
  ["v-78", 16],
  ["v-86", 18],
  ["s-20", 12],
]) {
  test(
    campus +
      " · выбор комнаты ставит метку на узел её прохода и сохраняет точки ручного ввода",
    () => {
      const { graph, places, floors, rawFloors, blocked } = load(campus);
      const chosen = places.filter((p) => starts[p.id]);
      assert.equal(chosen.length, count);
      for (const [index, raw] of rawFloors.entries()) {
        const floor = floors[index],
          guard = createRouteTrackingSurfaceGuard(raw, {
            requireSourceArea: true,
          });
        for (const p of chosen.filter((x) => x.floorId === floor.id)) {
          const id = p.id;
          const [name, center, , point, nodeId] = starts[id];
          const node = graph.nodes.find((n) => n.id === nodeId);
          assert.equal(node.areaId, id);
          assert.equal(node.kind, "waypoint");
          assert.deepEqual(node.position, point);
          assert.equal(node.floorId, floor.id);
          assert.ok(
            graph.edges.some(
              (e) =>
                e.eligible &&
                e.bidirectional &&
                !blocked.has(e.id) &&
                (e.from === node.id || e.to === node.id),
            ),
          );
          assert.equal(p.label, name);
          assert.deepEqual(p.center, center);
          assert.equal(guard(center, center, id), false);
          assert.ok(guard(point, point, id));
          const loc = manualPlaceLocation(p, raw, campus, 1000);
          const snapshot = makeCurrentRouteEndpoint(loc, {
            now: 1000,
          }).endpoint;
          assert.ok(
            attachCurrentRouteEndpoint(
              graph,
              snapshot,
              raw,
              "from",
              [...blocked],
              floors,
            ).ok,
            id,
          );
          assert.equal(loc.placeId, id);
          assert.ok(loc.roomAisle);
          assert.match(describeUserLocation(loc, [raw]), /проход в комнате/);
          assert.deepEqual(loc.point, point);
          assert.notEqual(loc.point, point);
          const actual = manualPlaceLocation(
            presentPlaceIdentity(p),
            floor,
            campus,
            1000,
          );
          assert.deepEqual(actual.point, point, id);
          const crosshair = manualMapLocation(
            {
              point: center,
              campusId: campus,
              floorId: floor.id,
              roomId: id,
              kind: "room",
            },
            floor,
            [p],
            1000,
          );
          const calibration = manualPlaceLocation(p, floor, campus, 1000, {
            forCalibration: true,
          });
          for (const exact of [crosshair, calibration]) {
            assert.deepEqual(exact.point, center);
            assert.equal(exact.roomAisle, undefined);
            assert.notEqual(exact.point, center);
          }
          // No other point can use this room's replacement.
          assert.deepEqual(
            manualPlaceLocation({ ...p, label: "?" }, raw, campus, 1000).point,
            center,
          );
          assert.deepEqual(
            manualPlaceLocation({ ...p, center: [0, 0] }, raw, campus, 1000)
              .point,
            [0, 0],
          );
          assert.deepEqual(
            manualPlaceLocation(p, raw, "other", 1000).point,
            center,
          );
        }
      }
    },
  );
}
test("Изменение контура или новое препятствие на месте метки отключает перенос", () => {
  const id = "v-78--floor-3--cux";
  const { floors, places } = load("v-78");
  const floor = floors[3],
    p = places.find((t) => t.id === id);
  const [x, z] = starts[id][3];
  const shape = {
    ...floor,
    polygons: floor.polygons.map((a) =>
      a.id !== id
        ? a
        : { ...a, points: a.points.map(([x, z]) => [x + 0.1, z]) },
    ),
  };
  const collision = {
    ...floor,
    fixedObstacles: [
      ...floor.fixedObstacles,
      {
        areaId: id,
        points: [
          [x - 0.2, z - 0.2],
          [x + 0.2, z - 0.2],
          [x + 0.2, z + 0.2],
          [x - 0.2, z + 0.2],
        ],
      },
    ],
  };
  for (const f of [shape, collision])
    assert.deepEqual(manualPlaceLocation(p, f, "v-78").point, p.center);
});
