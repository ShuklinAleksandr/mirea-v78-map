// Exercise each landing even where no public room would ever select the
// stair as a shortest route. Add test endpoints only: never invent edges,
// disable the access policy, change costs or reconnect isolated components.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load, campuses, cache } from "./maps.mjs";
import { findRoute } from "../../src/data/routing.js";
import { withCheckpointCues } from "../../src/data/checkpoint-cues.js";

export function probes(campus) {
  const {
    graph,
    rawFloors: floors,
    floors: walkingFloors,
    blocked,
  } = load(campus);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const table = { ...graph, rooms: { ...graph.rooms } };
  const ids = new Map();
  function endpoint(id) {
    if (ids.has(id)) return ids.get(id);
    const n = nodes.get(id),
      key = "audit:" + id;
    assert.ok(n && !table.rooms[key], id);
    table.rooms[key] = {
      kind: "circulation",
      roomId: key,
      label: "Площадка",
      anchorKind: "circulation",
      nodeId: id,
      floorId: n.floorId,
      point: n.position,
      building: n.building,
      physicalLevel: n.physicalLevel,
      originAreaId: n.areaId,
    };
    ids.set(id, key);
    return key;
  }
  // Populate before any graph is prepared. The room record references
  // the real node and area. Its label is only used to test the instructions.
  for (const n of graph.nodes) endpoint(n.id);
  const options = { floors, walkingFloors, preferStaircase: false };
  function route(a, b, closed = []) {
    const r = findRoute(table, ids.get(a), ids.get(b), {
      ...options,
      blockedEdgeIds: closed,
    });
    if (!r.ok) return r;
    assert.equal(r.graphNodes[0].id, a);
    assert.equal(r.graphNodes.at(-1).id, b);
    for (const e of r.edges)
      assert.ok(
        e.eligible && !blocked.has(e.id) && !closed.includes(e.id),
        e.id,
      );
    return r;
  }
  return { graph, nodes, floors, walkingFloors, blocked, route };
}

export function inspectStairs(campus) {
  const { graph, nodes, floors, blocked, route } = probes(campus),
    report = [];
  for (const e of graph.edges.filter((e) => e.kind === "stairs")) {
    const direct = e.eligible && !blocked.has(e.id);
    const results = [];
    for (const [a, b] of [
      [e.from, e.to],
      [e.to, e.from],
    ]) {
      const result = route(a, b);
      assert.ok(result.ok, e.id + " " + result.reason);
      const t = result.transitions[0];
      assert.equal(result.transitions.length, 1, e.id);
      assert.equal(result.segments.length, 2, e.id);
      assert.equal(t.fromFloorId, nodes.get(a).floorId, e.id);
      assert.equal(t.toFloorId, nodes.get(b).floorId, e.id);
      assert.deepEqual(t.point, result.segments[0].points.at(-1), e.id);
      assert.deepEqual(t.targetPoint, result.segments[1].points[0], e.id);
      if (direct) {
        assert.deepEqual(
          result.edges.map((r) => r.id),
          [e.id],
        );
        assert.equal(t.sourceEdgeId, e.id);
      } else {
        // Do not open the locked door by substituting a duplicate symbol.
        assert.equal(e.id, "mp-1:e468");
        assert.equal(t.sourceEdgeId, "mp-1:e467");
      }
      const change = nodes.get(b).sourceLevel - nodes.get(a).sourceLevel;
      if (!change) {
        assert.equal(e.id, "v-78:edge:20726");
        assert.match(t.label, /ИВЦ|холл/);
      } else {
        assert.match(
          t.label,
          change > 0 ? /подним|подъ[её]м/i : /спуст|спуск/i,
          e.id,
        );
      }
      const cues = withCheckpointCues(result, graph, floors);
      assert.ok(
        cues.steps.every(
          (s) =>
            s.text &&
            !/undefined|NaN|\[object Object\]/.test(s.text) &&
            graph.floors[s.floorId],
        ),
        e.id,
      );
      const closure = route(a, b, [e.id]);
      results.push({
        from: a,
        to: b,
        via: t.sourceEdgeId,
        direction: change > 0 ? "up" : change < 0 ? "down" : "same-sheet",
        departure: t.point,
        arrival: t.targetPoint,
        label: t.label,
        otherSide: t.arrivalLabel || null,
        closed: closure.ok
          ? closure.transitions.map((p) => p.sourceEdgeId)
          : closure.reason || closure.code || "no-path",
      });
    }
    const [one, two] = results;
    assert.deepEqual(one.departure, two.arrival, e.id);
    assert.deepEqual(one.arrival, two.departure, e.id);
    report.push({ id: e.id, direct, results });
  }
  return report;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = campuses.flatMap((campus) => inspectStairs(campus));
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(
    path.join(cache, "landing-check.json"),
    JSON.stringify(rows, null, 2) + "\n",
  );
  console.log(
    rows.length,
    "stair edges,",
    rows.filter((r) => r.direct).length * 2,
    "direct journeys,",
    rows.filter((r) => !r.direct).length * 2,
    "protected diversions,",
    rows.length * 2,
    "closure checks",
  );
}
