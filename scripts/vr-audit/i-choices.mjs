// Bidirectional inventory for the indoor and outdoor crossings, including
// unlinked rooms. Keep the requested place separate from a fallback landmark.
import assert from "node:assert/strict";
import { load, cache } from "./maps.mjs";
import { writeFileSync } from "node:fs";
import { findIRouteOptions } from "../../src/data/i-route-options.js";
import { withCheckpointCues } from "../../src/data/checkpoint-cues.js";
import { AI_OUTDOOR_PASSAGE } from "../../src/data/outdoor-passage.js";
import { LIBRARY_PASSAGE_EDGE_ID } from "../../src/data/library-passage.js";

const { graph, rawFloors, blocked } = load("v-78");
const options = { floors: rawFloors, walkingFloors: rawFloors };
const rows = [],
  totals = {};
const list = Object.entries(graph.rooms).filter(([, r]) => r.building === "И");
const gate = "v-78:edge:9144";
const street = AI_OUTDOOR_PASSAGE.portals.map((p) => p.edgeId);
for (const outer of ["Главный вход", "А-177.1", "Г-209", "Д-204"]) {
  const other = Object.keys(graph.rooms).find(
    (key) => graph.rooms[key].label === outer,
  );
  assert.ok(other);
  const counts = (totals[outer] = {});
  for (const [key, room] of list) {
    for (const leaving of [false, true]) {
      const [a, b] = leaving ? [key, other] : [other, key];
      const result = withCheckpointCues(
        findIRouteOptions(graph, a, b, options),
        graph,
        rawFloors,
      );
      const status = !result.ok
        ? result.code
        : result.partial
          ? "partial"
          : "exact";
      const code =
        status + "-" + (result.routeOptions?.length ?? (result.ok ? 1 : 0));
      counts[code] = (counts[code] || 0) + 1;
      const row = {
        key,
        label: room.label,
        outer,
        leaving,
        status,
        variants: [],
      };
      rows.push(row);
      if (!result.ok) continue;
      for (const { id, route } of result.routeOptions || [
        { id: result.routeOptionId, route: result },
      ]) {
        assert.equal(route.requestedOrigin?.roomId || route.start.roomId, a);
        assert.equal(route.requestedDestination?.roomId || route.end.roomId, b);
        assert.equal(route.start.roomId, result.start.roomId);
        assert.equal(route.end.roomId, result.end.roomId);
        assert.equal(!!route.partial, !!result.partial);
        assert.equal(route.leavingI, leaving);
        const ids = route.edges.map((e) => e.id);
        const atCorridor = ["6h3", "6gs"].includes(
          (leaving ? route.start : route.end).roomId.split("--").at(-1),
        );
        const outside = id === "street";
        assert.equal(ids.includes(gate), !outside);
        assert.equal(
          ids.includes(LIBRARY_PASSAGE_EDGE_ID),
          outside === atCorridor,
        );
        assert.deepEqual(
          ids.filter((id) => street.includes(id)),
          outside ? (leaving ? street.toReversed() : street) : [],
        );
        assert.equal(
          route.graphNodes.some((n) => n.areaId === AI_OUTDOOR_PASSAGE.id),
          outside,
        );
        assert.equal(
          route.steps.some((s) => s.environment === "outdoor"),
          outside,
        );
        assert.equal(
          route.steps.some((s) => s.text.includes("за второй дверью")),
          outside && atCorridor && !leaving,
        );
        assert.ok(!ids.some((id) => blocked.has(id)));
        assert.ok(route.steps.every((s) => s.checkpoint && s.text));
        row.variants.push({
          id,
          start: route.start.roomId,
          end: route.end.roomId,
          stairs: route.transitions.map((t) => t.sourceEdgeId),
          horizontal: +route.horizontalDistanceMeters.toFixed(2),
          steps: route.steps.length,
        });
      }
    }
  }
  console.log(outer, counts);
}
writeFileSync(cache + "/i-choices.json", JSON.stringify({ totals, rows }));
