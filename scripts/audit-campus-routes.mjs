import { auditCorridorStops } from "./lib/audit-corridor-stops.mjs";
import assert from "node:assert/strict";
import { load } from "./vr-audit/maps.mjs";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { routeLandmark } from "../src/data/route-landmark.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { tHall } from "../src/data/t-corridor.js";
import { publicStops } from "../src/data/hall-stops.js";

// Additional campus catalog audit. For V-78, use audit-all-routes.mjs,
// which also verifies the alternative paths through И and the library.
const all = ["v-86", "s-20"];
const selected = process.argv.length > 2 ? process.argv.slice(2) : all;
for (const campus of selected) {
  assert.ok(all.includes(campus), "Expected v-86 or s-20");
  const {
    graph,
    rawFloors: floors,
    floors: walkingFloors,
    places: locations,
    blocked,
  } = load(campus);
  const corridorStops = auditCorridorStops(graph, blocked);
  const index = [...locations, ...publicStops];
  const places = index
    .filter((p) => p.campusId === campus)
    .map((p) =>
      presentPlaceIdentity(
        p,
        walkingFloors.find((f) => f.id === p.floorId),
      ),
    );
  assert.equal(new Set(places.map((p) => p.id)).size, places.length);
  const entrances = places.filter((p) => p.kind === "entrance");
  const main = entrances.filter((p) => /^(Главный вход|Вход)$/.test(p.label));
  assert.equal(main.length, 1);
  assert.equal(entrances.length, campus === "v-86" ? 2 : 1);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const summary = {
    campus,
    places: places.length,
    pairs: 0,
    results: {},
    fromEntrance: {},
    secondary: {},
    vendingPairs: 0,
    steps: 0,
    doorCues: 0,
  };
  const count = (object, key) => (object[key] = (object[key] || 0) + 1);
  for (const [i, from] of places.entries()) {
    for (const to of places) {
      if (from.id === to.id) continue;
      const result = withCheckpointCues(
        findIRouteOptions(graph, from, to, { floors, walkingFloors }),
        graph,
        floors,
      );
      summary.pairs++;
      const status = result.ok
        ? result.partial
          ? "partial"
          : "full"
        : result.code;
      count(summary.results, status);
      if (from === main[0]) count(summary.fromEntrance, status);
      else if (from.kind === "entrance") count(summary.secondary, status);
      if (from.kind === "vending" || to.kind === "vending") {
        summary.vendingPairs++;
        if (from.kind === "entrance" || to.kind === "entrance")
          assert.equal(status, "full", `${from.label} → ${to.label}`);
      }
      if (!result.ok) {
        assert.ok(
          ["no-path", "endpoint-unavailable", "same-place"].includes(status),
          JSON.stringify({ from: from.id, to: to.id, status }),
        );
        assert.ok(result.message?.trim());
        assert.ok(!result.segments?.length);
        continue;
      }
      for (const [requested, endpoint, label, leg] of [
        [from, result.start, result.requestedOrigin, result.firstLeg],
        [to, result.end, result.requestedDestination, result.lastLeg],
      ]) {
        if (!leg) {
          assert.equal(endpoint.roomId, requested.id);
          continue;
        }

        assert.equal(result.partial, true);
        assert.equal(leg.geometryAvailable, false);
        assert.equal(leg.scope, "same-floor");
        assert.equal(label.roomId, requested.id);
        if (leg.kind === "hall-landmark") {
          const waypoint = graph.nodes.find(
            (n) => n.id === requested.approach.node,
          );
          assert.equal(endpoint.roomId, requested.id);
          assert.equal(waypoint.areaId, requested.approach.area);
          assert.deepEqual(endpoint.point, waypoint.position);
          assert.deepEqual(endpoint.point, requested.center);
          continue;
        }
        const marker = routeLandmark(graph, requested.id);
        assert.equal(endpoint.roomId, marker.via);
        assert.ok(result.nodes.every((n) => n.areaId !== requested.id));
        if (marker.corridor) {
          // Either a freestanding waypoint or a verified position along an
          // existing corridor edge. Neither is the door of the requested room.
          const n =
            endpoint === result.start
              ? result.graphNodes[0]
              : result.graphNodes.at(-1);
          assert.equal(n.id, marker.corridor.nodeId);
          if (!nodes.has(n.id))
            assert.equal(corridorStops.check(n).roomId, requested.id);
          else assert.deepEqual(n.position, nodes.get(n.id).position);
          assert.equal(n.kind, "waypoint");
          assert.equal(n.roomId, null);
          assert.equal(n.floorId, requested.floorId);
          if (n.areaId === tHall) {
            assert.ok(graph.tHall && graph.rooms[tHall].kind === "corridor");
            assert.equal(marker.corridor.originAreaId, tHall);
            assert.equal(n.floorId, "v-86-floor3");
          } else assert.ok(!graph.rooms[n.areaId]);
          assert.equal(endpoint.endpointKind, "corridor");
          assert.deepEqual(endpoint.point, n.position);
          assert.deepEqual(n.position, marker.corridor.position);
        } else if (!marker.landing) {
          assert.ok(marker.meters <= 10);
          assert.equal(graph.rooms[marker.via]?.floorId, requested.floorId);
        } else {
          assert.equal(endpoint.endpointKind, "stairs");
        }
      }
      assert.equal(result.start.floorId, from.floorId);
      assert.equal(result.end.floorId, to.floorId);
      assert.ok(result.steps?.length);
      assert.ok(result.segments?.length);
      for (const step of result.steps) {
        summary.steps++;
        assert.ok(
          step.text?.trim() &&
            !/undefined|NaN|\[object Object\]/.test(step.text),
        );
        assert.ok(graph.floors[step.floorId]);
        if (step.landmarkRoomId) {
          const anchor = graph.rooms[step.landmarkRoomId];
          assert.equal(step.floorId, anchor.floorId);
          assert.ok(step.text.includes(anchor.label));
          summary.doorCues++;
        }
      }
    }
    if ((i + 1) % 100 === 0)
      console.error(`${campus} ${i + 1} / ${places.length}`);
  }
  assert.equal(summary.pairs, places.length * (places.length - 1));
  assert.ok(summary.results.full > 0 && summary.doorCues > 0);
  console.log(JSON.stringify(summary));
}
