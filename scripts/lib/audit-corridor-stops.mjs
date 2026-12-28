import assert from "node:assert/strict";
import controls from "../../src/data/corridor-controls.json" with { type: "json" };
import { entranceChain } from "../../src/data/plan-entrances.js";

// Recompute each anchor from the source edge independently of the router.
// The only extra parents that can be used are those of this exact corridor.
export function auditCorridorStops(graph, forbidden) {
  const sources = new Map(),
    stops = new Map();
  const plan = controls[graph.campusId];
  if (plan) {
    assert.equal(graph.source.sha256, plan.graph);
    const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
    for (const section of plan.sections) {
      const edge = graph.edges.find((e) => e.id === section.edge);
      assert.ok(
        edge.eligible && edge.bidirectional && edge.kind === "corridor",
      );
      assert.ok(!forbidden.has(edge.id));
      assert.equal(
        plan.geometry[section.floor],
        graph.source.geometrySha256[section.floor],
      );
      const a = nodes.get(edge.from),
        b = nodes.get(edge.to);
      const positions = new Map([
        [a.id, 0],
        [b.id, 1],
      ]);
      sources.set(edge.id, { positions, edge });
      for (const n of [a, b]) {
        assert.equal(n.areaId, section.area);
        assert.equal(n.floorId, section.floor);
      }
      if (section.alignment) {
        const [doorId, point, t] = section.alignment;
        const door = nodes.get(doorId);
        assert.equal(door.areaId, section.area);
        assert.equal(door.kind, "door");
        assert.deepEqual(door.position, point);
        const delta = b.position.map((v, i) => v - a.position[i]);
        const fraction =
          delta.reduce((n, d, i) => n + d * (point[i] - a.position[i]), 0) /
          (delta[0] ** 2 + delta[1] ** 2);
        assert.ok(t > 0 && t < 1 && Math.abs(fraction - t) < 1e-8);
        const id = edge.id + ":alignment";
        positions.set(id, t);
        stops.set(id, {
          section,
          t,
          position: a.position.map((v, i) => v + delta[i] * t),
        });
      }
      for (const [roomId, , , , , t] of section.targets) {
        const id = "corridor:" + roomId + ":stop";
        assert.ok(!nodes.has(id) && t > 0 && t < 1);
        positions.set(id, t);
        stops.set(id, {
          roomId,
          t,
          section,
          position: a.position.map((v, i) => v + (b.position[i] - v) * t),
        });
      }
    }
  }
  function check(node) {
    const stop = stops.get(node.id);
    assert.ok(stop, "Unexpected corridor stop " + node.id);
    assert.equal(node.areaId, stop.section.area);
    assert.equal(node.floorId, stop.section.floor);
    assert.equal(node.sourceEdgeId, stop.section.edge);
    assert.equal(node.sourceFraction, stop.t);
    assert.deepEqual(node.position, stop.position);
    return stop;
  }
  return {
    parents(node, endpoint, request, leg) {
      if (!stops.has(node.id)) return [];
      const { roomId } = check(node);
      assert.ok(roomId, "A bend cannot serve as a route endpoint");
      assert.equal(endpoint.roomId, "corridor:" + roomId);
      assert.equal(endpoint.endpointKind, "corridor");
      assert.equal(leg.geometryAvailable, false);
      // The separate approach to 2.2 ends at the audited stop for 2.3.
      // Keep the original room ID and require the specific landmark.
      if (leg.kind === "unmapped-section") {
        assert.equal(roomId, "s-20--floor-0--109");
        assert.equal(request.roomId, "s-20--floor-0--112");
        assert.equal(leg.viaRoomId, endpoint.roomId);
      } else assert.equal(request.roomId, roomId);
      return entranceChain(graph, node.areaId);
    },
    edge(part, from, to) {
      const entry = sources.get(part.originalSourceEdgeId);
      if (!entry) return;
      assert.ok(part.ephemeral && part.kind === "corridor");
      const { edge, positions } = entry;
      const dt = positions.get(part.to) - positions.get(part.from);
      assert.ok(dt > 0 && dt < 1);
      assert.ok(
        Math.abs(edge.distanceMeters * dt - part.distanceMeters) < 1e-6,
      );
      assert.ok(Math.abs(edge.cost * dt - part.cost) < 1e-6);
      for (const node of [from, to]) if (stops.has(node.id)) check(node);
    },
    check,
  };
}
