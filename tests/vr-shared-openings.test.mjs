import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import {
  sharedOpenings,
  sharedDoorClosures,
  sharedDoorFrames,
} from "../src/data/shared-openings.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";

const stats = new Map(["v-78", "v-86"].map((c) => [c, load(c)]));
const pairs = [
  ["9yb", "a0h"],
  ["9yb", "a69"],
  ["9yb", "cws"],
  ["4dx", "2wr"],
];
for (const [i, g] of sharedOpenings.entries()) {
  const { graph, rawFloors, floors } = stats.get(g.floor.split("-floor")[0]);
  const plan = floors.find((f) => f.id === g.floor);
  const keys = pairs[i].map((k) =>
    Object.keys(graph.rooms).find((s) => s.endsWith("--" + k)),
  );
  test(
    "Single uninterrupted opening between original jambs · " +
      g.doors.join(" + "),
    () => {
      const before = JSON.stringify(plan.doors);
      const original = plan.doors.filter((d) => g.doors.includes(d.id));
      assert.equal(original.length, 2);
      for (const doors of [plan.doors, plan.doors.toReversed()]) {
        const view = indoorOpenings(plan.walls, doors, g.floor);
        const merged = view.doors.filter((d) => g.doors.includes(d.id));
        assert.equal(merged.length, 1);
        assert.deepEqual(merged[0].sharedOpeningIds, g.doors);
        const { a, b } = merged[0];
        for (const p of [a, b]) {
          assert.ok(
            view.walls.some((w) =>
              [w.a, w.b].some(
                (q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0002,
              ),
            ),
          );
          assert.ok(
            original.some((d) =>
              [d.a, d.b].some((q) => p[0] === q[0] && p[1] === q[1]),
            ),
          );
        }
      }
      const stale = structuredClone(original);
      stale[0].a[0] += 1.53;
      assert.equal(sharedDoorFrames(plan.walls, stale), stale);
      assert.equal(sharedDoorFrames([], original), original);
      assert.equal(sharedDoorFrames(plan.walls, [original[0]]).length, 1);
      assert.equal(JSON.stringify(plan.doors), before);
    },
  );
  test(
    "Closing either representation excludes both crossings · " +
      g.edges.join(" + "),
    () => {
      const index = {
        nodes: new Map(graph.nodes.map((n) => [n.id, n])),
        edgesById: new Map(graph.edges.map((e) => [e.id, e])),
      };
      const options = { floors: rawFloors, walkingFloors: rawFloors };
      for (const [a, b] of [keys, keys.toReversed()]) {
        const normal = findRoute(graph, a, b, options);
        assert.ok(normal.ok);
        assert.equal(
          normal.edges.filter((e) => g.edges.includes(e.id)).length,
          1,
        );
        for (const id of g.edges) {
          const blockedEdgeIds = [id];
          const blocked = findRoute(graph, a, b, {
            ...options,
            blockedEdgeIds,
          });
          assert.ok(
            !blocked.ok || blocked.edges.every((e) => !g.edges.includes(e.id)),
          );
          assert.deepEqual(blockedEdgeIds, [id]);
          assert.equal(sharedDoorClosures(index, new Set([id])).size, 2);
        }
      }
      const edge = index.edgesById.get(g.edges[1]);
      index.edgesById.set(edge.id, { ...edge, sourceId: "different" });
      assert.equal(sharedDoorClosures(index, new Set([g.edges[0]])).size, 1);
    },
  );
}
