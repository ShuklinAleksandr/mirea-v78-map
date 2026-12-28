import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { routeLandmark } from "../src/data/route-landmark.js";
import { findRoute } from "../src/data/routing.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import {
  iCorridorApproach,
  iCorridorEndpoint,
} from "../src/data/i-corridor-landmarks.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { routePreviewInfo } from "../src/ui/next-route.js";

const { graph, floors, rawFloors } = load("v-78");
const floor = floors[1];
const main = "v-78--floor-2--9yb",
  key = (id) => "v-78--floor-1--" + id;
const rooms = [
  "6hn",
  "6hy",
  "6hl",
  "6ie",
  "6hq",
  "6hg",
  "6h1",
  "6hs",
  "6i6",
  "6gr",
  "6gt",
  "6hc",
].map(key);
const route = (a, b, blockedEdgeIds = []) =>
  findIRouteOptions(graph, a, b, {
    floors: rawFloors,
    walkingFloors: floors,
    blockedEdgeIds,
  });
const shape = (id) => floor.polygons.find((p) => p.id === id);
function separation([x, z], p) {
  return Math.min(
    ...p.points.map(([u, v], i) => {
      const [a, b] = p.points[(i + 1) % p.points.length];
      const dx = a - u,
        dz = b - v,
        t = Math.max(
          0,
          Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)),
        );
      return Math.hypot(u + dx * t - x, v + dz * t - z);
    }),
  );
}

test("И1 · twelve separate destinations keep both approaches and stop at the closer public corridor, in either direction", () => {
  for (const id of rooms) {
    const landmark = routeLandmark(graph, id);
    assert.ok(landmark.meters < landmark.previous.meters);
    assert.equal(findRoute(graph, main, id).ok, false);
    for (const leaving of [true, false]) {
      const r = leaving ? route(id, main) : route(main, id);
      assert.deepEqual(
        r.routeOptions.map((o) => o.id),
        ["library", "street"],
      );
      for (const opt of r.routeOptions) {
        const path = opt.route;
        const end = leaving ? path.start : path.end;
        const node = leaving ? path.nodes[0] : path.nodes.at(-1);
        const leg = leaving ? path.firstLeg : path.lastLeg;
        assert.ok(path.partial && !leg.geometryAvailable);
        assert.equal(end.endpointKind, "corridor");
        assert.equal(end.roomId, landmark.via);
        assert.equal(node.kind, "waypoint");
        assert.equal(node.id, landmark.corridor.nodeId);
        assert.deepEqual(end.point, node.position);
        assert.ok(inside(end.point, shape(node.areaId)));
        assert.ok(!inside(end.point, shape(id)));
        assert.ok(
          Math.abs(separation(end.point, shape(id)) - leg.proximityMeters) <=
            0.051,
        );
        assert.equal(
          (leaving ? path.requestedOrigin : path.requestedDestination).roomId,
          id,
        );
        assert.ok(path.nodes.every((n) => n.areaId !== id));
        if (!leaving) assert.equal(path.steps.at(-1).kind, "manual-entry");
        if (landmark.adjacent && !leaving) {
          assert.match(
            leg.directions,
            opt.id === "library" ? /слева/ : /справа/,
          );
          assert.match(leg.directions, /место двери неизвестно/);
        } else assert.doesNotMatch(leg.directions, /слева|справа/);
      }
    }
  }
});

test("И1 · retain the earlier landmark if the corridor is closed, never override a block or accept substituted waypoint data", () => {
  for (const id of [key("6hn"), key("6gr"), key("6ie"), key("6hc")]) {
    const { corridor, previous } = routeLandmark(graph, id);
    const blocked = graph.edges
      .filter((e) => [e.from, e.to].includes(corridor.nodeId))
      .map((e) => e.id);
    for (const [a, b] of [
      [main, id],
      [id, main],
    ]) {
      const r = route(a, b, blocked);
      assert.ok(r.ok && r.partial);
      assert.equal((b === id ? r.end : r.start).roomId, previous.via);
      assert.ok(!r.edges.some((e) => blocked.includes(e.id)));
      const closed = route(a, b, [...blocked, previous.edge]);
      assert.ok(!closed.ok);
    }
    for (const change of [
      { nodeId: graph.rooms[id].nodeId },
      { position: [0, 0] },
      { floorId: "other" },
    ]) {
      const value = { ...corridor, ...change };
      assert.deepEqual(iCorridorEndpoint(graph, value), []);
      assert.equal(findRoute(graph, main, value).code, "endpoint-unavailable");
    }
    assert.equal(iCorridorApproach({ ...graph, source: {} }, id), null);
    const other = {
      ...graph,
      nodes: graph.nodes.map((n) =>
        n.id === corridor.nodeId ? { ...n, position: [0, 0] } : n,
      ),
    };
    assert.equal(iCorridorApproach(other, id), null);
  }
});

test("И1 · a shared stop has no fictitious length or arrival. Different corridor stops preserve their two gaps", () => {
  for (const [a, b] of [
    ["6ie", "6hg"],
    ["6gr", "6gt"],
    ["6h1", "6hs"],
    ["6hn", "6gt"],
    ["6hl", "6hy"],
  ]) {
    const r = route(key(a), key(b));
    assert.ok(r.ok && r.partial && r.firstLeg && r.lastLeg);
    assert.equal(r.requestedOrigin.roomId, key(a));
    assert.equal(r.requestedDestination.roomId, key(b));
    if (r.start.roomId === r.end.roomId) {
      assert.ok(r.sharedApproach);
      assert.equal(r.distanceMeters, null);
      assert.equal(r.durationMinutes, null);
      assert.equal(r.edges.length, 0);
      assert.match(routePreviewInfo(r).note, /не подтверждён/);
    } else assert.ok(r.edges.length > 0 && r.distanceMeters > 0);
    assert.ok(r.steps.every((s) => s.kind !== "arrive"));
  }
});
