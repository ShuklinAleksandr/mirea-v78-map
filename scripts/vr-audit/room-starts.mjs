// Recompute the room-card markers from the audited graph. Read-only.
// No GPS observation, crosshair pin or room used as a route destination
// participates in the correction. Review any discrepancy before saving it.
import assert from "node:assert/strict";
import { campuses, load } from "./maps.mjs";
import { findIRouteOptions } from "../../src/data/i-route-options.js";
import {
  makeCurrentRouteEndpoint,
  attachCurrentRouteEndpoint,
} from "../../src/data/current-route-origin.js";
import { createRouteTrackingSurfaceGuard } from "../../src/data/route-tracking-surface.js";
import { manualPlaceLocation } from "../../src/data/user-location.js";
import { planOutlineKey } from "../../src/data/plan-guard.js";
import starts from "../../src/data/room-starts.json" with { type: "json" };

const computed = {};
for (const campus of campuses) {
  const { graph, places, rawFloors, floors, blocked } = load(campus);
  const closed = [...blocked],
    disabled = new Set(closed);
  const candidates = new Map();
  const linked = new Set(
    graph.edges
      .filter((e) => e.eligible && e.bidirectional && !disabled.has(e.id))
      .flatMap((e) => [e.from, e.to]),
  );
  for (const n of graph.nodes) {
    if (n.kind !== "waypoint" || !linked.has(n.id)) continue;
    if (!candidates.has(n.areaId)) candidates.set(n.areaId, []);
    candidates.get(n.areaId).push(n);
  }
  let total = 0,
    moved = 0;
  const noAisle = [];
  for (const [j, raw] of rawFloors.entries()) {
    const floor = floors[j],
      clear = createRouteTrackingSurfaceGuard(raw, { requireSourceArea: true });
    const byId = new Map(floor.polygons.map((a) => [a.id, a]));
    for (const place of places) {
      const id = place.id;
      if (
        place.kind !== "room" ||
        place.floorId !== floor.id ||
        !graph.rooms[id]?.nodeId
      )
        continue;
      // Use the uncorrected label centre, even when re-running the audit.
      const rawChoice = manualPlaceLocation(place, raw, campus, 1000, {
        forCalibration: true,
      });
      if (!rawChoice) continue;
      total++;
      const center = rawChoice.point;
      assert.deepEqual(center, place.center);
      if (clear(center, center, id)) continue;
      const pin = (point) =>
        makeCurrentRouteEndpoint({ ...rawChoice, point }, { now: 1000 })
          .endpoint;
      const accepts = (q) =>
        attachCurrentRouteEndpoint(graph, q, raw, "from", closed, floors).ok;
      if (accepts(pin(center))) continue;
      const shape = byId.get(id);
      const d = (n) =>
        Math.hypot(n.position[0] - center[0], n.position[1] - center[1]);
      const nodes = (candidates.get(id) || [])
        .filter(
          (n) => n.floorId === floor.id && clear(n.position, n.position, id),
        )
        .sort((a, b) => d(a) - d(b));
      const direct = (a, b) =>
        findIRouteOptions(graph, a, b, {
          floors: rawFloors,
          walkingFloors: floors,
        });
      for (const n of nodes) {
        if (
          !shape ||
          shape.kind !== "room" ||
          shape.label !== place.label ||
          floor.units !== "meters"
        )
          continue;
        const q = pin(n.position);
        if (!accepts(q)) continue;
        const paths = [direct(q, id), direct(id, q)];
        if (
          !paths.every(
            (r) =>
              r.ok &&
              !r.partial &&
              !r.transitions.length &&
              r.nodes.every((p) => p.areaId === id),
          )
        )
          continue;
        computed[id] = [
          place.label,
          center,
          planOutlineKey(shape),
          n.position,
          n.id,
        ];
        moved++;
        break;
      }
      if (!computed[id]) noAisle.push([id, place.label]);
    }
  }
  console.log(campus, { total, moved, noAisle });
}
if (process.argv.includes("--print"))
  console.log(JSON.stringify(computed, null, 2));
assert.deepEqual(computed, starts);
console.log("Verified room positions", Object.keys(computed).length);
