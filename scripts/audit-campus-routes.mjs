import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { routeLandmark } from "../src/data/route-landmark.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";
import { publicStops } from "../src/data/hall-stops.js";

// Additional campus catalog audit. For V-78, use audit-all-routes.mjs,
// which also verifies the alternative paths through И and the library.
const read = (path) =>
  JSON.parse(
    readFileSync(
      new URL("../public/data/" + path + ".json", import.meta.url),
      "utf8",
    ),
  );
const index = [...read("search-index"), ...publicStops];
const all = ["v-86", "s-20"];
const selected = process.argv.length > 2 ? process.argv.slice(2) : all;
for (const campus of selected) {
  assert.ok(all.includes(campus), "Expected v-86 or s-20");
  const graph = read("routing/" + campus);
  const floors = Object.keys(graph.floors).map((id) =>
    read(`campuses/${campus}/${id}`),
  );
  const places = index
    .filter((p) => p.campusId === campus)
    .map((p) =>
      presentPlaceIdentity(
        p,
        floors.find((f) => f.id === p.floorId),
      ),
    );
  assert.equal(places.filter((p) => p.kind === "entrance").length, 1);
  const summary = {
    campus,
    places: places.length,
    pairs: 0,
    results: {},
    fromEntrance: {},
    vendingPairs: 0,
    steps: 0,
    doorCues: 0,
  };
  const count = (object, key) => (object[key] = (object[key] || 0) + 1);
  for (const [i, from] of places.entries()) {
    for (const to of places) {
      if (from.id === to.id) continue;
      const result = withCheckpointCues(
        findIRouteOptions(graph, from, to, { floors, walkingFloors: floors }),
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
      if (from.kind === "entrance") count(summary.fromEntrance, status);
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
        if (!marker.landing) {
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
