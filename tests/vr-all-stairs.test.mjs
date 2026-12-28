import { test } from "node:test";
import assert from "node:assert/strict";
import { load, campuses } from "../scripts/vr-audit/maps.mjs";
import { inspectStairs } from "../scripts/vr-audit/transitions.mjs";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import {
  getMapStairMarkers,
  resolveStairTarget,
  presentStairIdentity,
} from "../src/map/stairs.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";

const expected = {
  "v-78": [47, 68, 92],
  "v-86": [32, 62, 62],
  "s-20": [12, 21, 23],
  "mp-1": [32, 0, 104],
};

for (const campus of campuses) {
  const [edgeCount, anchors, jumps] = expected[campus];
  test(
    campus +
      " · every real stair edge, both directions, including closure and diversion",
    () => {
      const r = inspectStairs(campus);
      assert.equal(r.length, edgeCount);
      assert.equal(
        r.filter((v) => !v.direct).length,
        campus === "mp-1" ? 1 : 0,
      );
    },
  );
  test(
    campus +
      " · every landing card reaches the other side of the same connection",
    () => {
      const { graph, floors } = load(campus);
      const edges = new Map(graph.edges.map((e) => [e.id, e]));
      let bound = 0,
        checked = 0;
      for (const f of floors)
        for (const m of getMapStairMarkers(f).filter(
          (m) => m.kind === "stairs",
        )) {
          const p = presentPlaceIdentity(presentStairIdentity(m, f), f);
          if (m.sourceIds?.length && campus !== "mp-1") {
            const refs = stairEndpointCandidates(graph, p);
            assert.ok(
              refs?.length && refs.every((n) => n.floorId === f.id),
              m.id,
            );
            for (const id of m.sourceIds) {
              const edge = edges.get(id);
              assert.ok(
                edge &&
                  refs.some((n) => [edge.from, edge.to].includes(n.nodeId)),
                id,
              );
            }
            bound++;
          }
          for (const t of m.targets || []) {
            if (t.floorId === f.id) continue;
            const g = floors.find((q) => q.id === t.floorId);
            const r = resolveStairTarget(p, f, g, t);
            assert.ok(
              r?.targets?.some((q) => q.floorId === f.id),
              m.id,
            );
            if (campus === "mp-1") {
              assert.equal(m.shaftId, r.shaftId);
              assert.equal(t.sourceId, r.id);
            } else {
              assert.ok(
                r.sourceIds?.some((q) => m.sourceIds.includes(q)),
                m.id,
              );
            }
            checked++;
          }
        }
      assert.deepEqual([bound, checked], [anchors, jumps]);
    },
  );
}
