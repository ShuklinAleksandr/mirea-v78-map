import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { diagnosticRoom } from "../src/data/g-labs.js";
import { entranceHint } from "../src/data/entrance-hints.js";
import { entranceChain } from "../src/data/plan-entrances.js";
import {
  withObservedAccess,
  withObservedDoors,
} from "../src/data/observed-doors.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { indoorOpenings, isFramedDoor } from "../src/map/indoor-scale.js";
import { classroomKind } from "../src/map/classroom-layout.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const read = (p) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p + ".json", import.meta.url)),
  );
const original = read("routing/v-78");
const floors = [0, 1, 2, 3, 4].map((i) => read("campuses/v-78/v-78-floor" + i));
const graph = withCampusAccess(original);
const floor = getObservedFloorView(floors[3]);
const options = { floors, walkingFloors: floors };
const id = (s) => "v-78--floor-3--" + s;
const children = ["cux", "cv0", "cv1", "cvf"].map(id);
const parent = id("cvi"),
  unknown = id("cv6"),
  main = "v-78--floor-2--9yb";
const registered = [id("cut"), id("cv2"), ...children];
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const conditions = new Map(floor.polygons.map((p) => [p.id, p]));
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5;
const mid = (a, b) => a.map((c, i) => (c + b[i]) / 2);
const opening = (room) =>
  floor.doors.find(
    (d) => d.source === "registered-plan-opening" && d.roomId === room,
  );
const sourceEdge = (room) =>
  graph.edges.find(
    (e) => e.kind === "door" && e.sourceId === opening(room)?.id,
  );
const route = (from, to, opts = {}) =>
  findNavigationRoute(graph, from, to, { ...options, ...opts });

test("Г4 · each of the six breaks meets the same wall, two graph endpoints, and two mounted jambs", () => {
  const drawn = indoorOpenings(floor.walls, floor.doors, floor.id);
  const guard = createRouteTrackingSurfaceGuard(floors[3]);
  assert.equal(withObservedDoors(floor), floor);
  assert.equal(withObservedAccess(graph), graph);
  assert.ok(!floors[3].observedDoors);
  assert.ok(!original.observedDoorAccess);
  for (const room of registered) {
    assert.ok(graph.observedDoorAccess.includes(room));
    const d = opening(room),
      e = sourceEdge(room);
    const a = nodes.get(e.from),
      b = nodes.get(e.to);
    assert.equal(e.sourceId, d.id);
    assert.equal(e.bidirectional && e.eligible, true);
    assert.ok(near(mid(d.a, d.b), mid(a.position, b.position)));
    assert.equal(a.areaId, room);
    assert.equal(b.areaId, d.outerAreaId);
    for (const [n, p] of [
      [a, b],
      [b, a],
    ]) {
      assert.ok(inside(n.position, conditions.get(n.areaId)));
      assert.ok(!inside(n.position, conditions.get(p.areaId)));
      // A user position cannot snap through a door into the next room.
      assert.equal(guard(n.position, p.position), false);
    }
    assert.ok(
      floors[3].walls.some((w) => {
        const span = Math.hypot(w.a[0] - w.b[0], w.a[1] - w.b[1]);
        return [d.a, d.b].every(
          (p) =>
            Math.abs(
              Math.hypot(w.a[0] - p[0], w.a[1] - p[1]) +
                Math.hypot(w.b[0] - p[0], w.b[1] - p[1]) -
                span,
            ) < 1e-5,
        );
      }),
    );
    const shown = drawn.doors.find((k) => k.id === d.id);
    assert.ok(isFramedDoor(shown));
    assert.ok(near(mid(d.a, d.b), mid(shown.a, shown.b)));
    for (const p of [shown.a, shown.b])
      assert.equal(
        drawn.walls.filter((w) => near(w.a, p) || near(w.b, p)).length,
        1,
      );
  }
  assert.equal(classroomKind(conditions.get(parent), floor), null);
  assert.ok(!graph.observedDoorAccess.includes(unknown));
});

test("Г‑418, Г‑423 and four offices of Г‑424 are direct two-way targets via their actual openings", () => {
  for (const room of registered) {
    for (const start of [
      main,
      "v-78--floor-0--200",
      "v-78--floor-2--a3y",
      id("cul"),
    ]) {
      const up = route(start, room),
        down = route(room, start);
      assert.ok(up.ok && down.ok);
      assert.ok(!up.partial && !down.partial);
      assert.equal(up.end.roomId, room);
      assert.equal(down.start.roomId, room);
      const d = opening(room),
        e = sourceEdge(room);
      assert.ok(
        near(up.end.point, mid(d.a, d.b)) &&
          near(down.start.point, up.end.point),
      );
      assert.deepEqual(up.nodes.at(-1).sourceNodeIds, [e.from, e.to]);
      assert.deepEqual(down.nodes[0].sourceNodeIds, [e.from, e.to]);
      for (const r of [up, down]) {
        assert.ok(r.edges.includes(e));
        assert.ok(
          r.graphNodes.every(
            (n) =>
              !graph.rooms[n.areaId] ||
              [start, room, ...entranceChain(graph, room)].includes(n.areaId) ||
              ["entrance", "circulation", "corridor", "hall"].includes(
                graph.rooms[n.areaId].kind,
              ),
          ),
        );
        assert.equal(r.steps.at(-1).kind, "arrive");
      }
      if (!children.includes(room)) continue;
      assert.deepEqual(entranceChain(graph, room), [room, parent]);
      assert.deepEqual(
        up.edges
          .filter((e) => e.kind === "door")
          .slice(-2)
          .map((e) => e.sourceId),
        ["cn4", d.id],
      );
      assert.deepEqual(
        down.edges
          .filter((e) => e.kind === "door")
          .slice(0, 2)
          .map((e) => e.sourceId),
        [d.id, "cn4"],
      );
      const checked = withCheckpointCues(up, graph, floors);
      assert.ok(
        checked.steps.some((s) =>
          s.text.includes(
            "в Г-424. Дверь " + graph.rooms[room].label + " слева",
          ),
        ),
        graph.rooms[room].label,
      );
    }
  }
});

test("No detour outside the suite between offices. Only the entrance to Г-424.5 remains unresolved", () => {
  for (const a of children) {
    for (const b of children) {
      if (a === b) continue;
      const r = route(a, b);
      assert.ok(r.ok && !r.partial);
      assert.deepEqual(
        r.edges.filter((e) => e.kind === "door").map((e) => e.id),
        [sourceEdge(a).id, sourceEdge(b).id],
      );
      assert.ok(r.graphNodes.every((n) => [parent, a, b].includes(n.areaId)));
      assert.ok(!r.steps.some((s) => /войдите в Г-424/i.test(s.text)));
      assert.ok(r.horizontalDistanceMeters < 20);
    }
    for (const [x, y] of [
      [parent, a],
      [a, parent],
    ]) {
      const r = route(x, y);
      assert.ok(
        !r.partial &&
          r.horizontalDistanceMeters > 4 &&
          r.horizontalDistanceMeters < 22,
      );
      assert.ok(!r.edges.some((e) => e.sourceId === "cn4"));
    }
    const partial = route(a, unknown);
    assert.ok(partial.partial);
    assert.equal(partial.nodes.length, 1);
    assert.equal(partial.start.roomId, a);
    assert.ok(near(partial.end.point, mid(opening(a).a, opening(a).b)));
    assert.equal(partial.requestedDestination.roomId, unknown);
    assert.equal(partial.steps[0].kind, "manual-entry");
    assert.match(partial.steps[0].text, /^Вы в Г-424\./);
    assert.equal(partial.lastLeg.geometryAvailable, false);
    const fromUnknown = route(unknown, a);
    assert.ok(fromUnknown.partial);
    assert.equal(fromUnknown.firstLeg.viaRoomId, parent);
    assert.equal(fromUnknown.end.roomId, a);
    assert.equal(fromUnknown.firstLeg.geometryAvailable, false);
    assert.ok(!fromUnknown.lastLeg);
    assert.match(entranceHint({ id: a }, floor).note, /слева/);
  }
  assert.match(entranceHint({ id: unknown }, floor).note, /уточняется/);
  assert.equal(
    findRoute(graph, main, unknown).reason,
    "target-isolated-source-component",
  );
  const partial = route(main, unknown);
  assert.ok(partial.partial);
  assert.equal(partial.end.roomId, parent);
  assert.equal(partial.lastLeg.geometryAvailable, false);
});

test("An unrelated uncharted origin stays partial, the opposite end now resolves to the actual office", () => {
  const orig = Object.keys(graph.rooms).find(
    (id) => graph.rooms[id].label === "А-177.1",
  );
  for (const room of children) {
    const there = route(orig, room),
      back = route(room, orig);
    assert.equal(there.requestedOrigin.roomId, orig);
    assert.equal(back.requestedDestination.roomId, orig);
    assert.equal(there.end.roomId, room);
    assert.equal(back.start.roomId, room);
    assert.equal(there.firstLeg.geometryAvailable, false);
    assert.equal(back.lastLeg.geometryAvailable, false);
    assert.ok(!there.lastLeg && !back.firstLeg);
  }
});

test("Closed doors, stale markers and changes in the room outline cannot create a shortcut", () => {
  const outer = "v-78:edge:19768";
  for (const target of registered) {
    const door = sourceEdge(target);
    for (const edge of [
      door.id,
      ...(children.includes(target) ? [outer] : []),
    ]) {
      for (const [a, b] of [
        [main, target],
        [target, main],
      ]) {
        const result = findRoute(graph, a, b, { blockedEdgeIds: [edge] });
        assert.equal(result.ok, false);
        const hint = route(a, b, { blockedEdgeIds: [edge] });
        assert.ok(!hint.ok || hint.partial);
        assert.ok(!hint.edges?.some((e) => e.id === edge));
      }
    }
    const f = structuredClone(floors[3]);
    f.polygons.find((p) => p.id === target).points[0][0] += 0.01;
    assert.ok(!withObservedDoors(f).observedDoors.includes(target));
  }
  const g = structuredClone(original);
  g.nodes.find((n) => n.id === g.rooms[children[0]].nodeId).position[1] += 0.15;
  assert.ok(!withObservedAccess(g).observedDoorAccess.includes(children[0]));
  assert.ok(withObservedAccess(g).observedDoorAccess.includes(children[1]));
  assert.ok(!graph.rooms[unknown].entranceVia);
});

test("Manual positions in the suite never go back to the public door for Г-424.5", () => {
  const pin = (room, point = conditions.get(room).center) => {
    const { ok, endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: graph.campusId,
        floorId: floor.id,
        building: "Г",
        physicalLevel: 4,
        floorEvidence: "manual",
        point,
        timestamp: 1000,
      },
      { now: 1000 },
    );
    assert.ok(ok);
    return endpoint;
  };
  const hall = pin(parent);
  const local = route(hall, unknown);
  assert.equal(local.start.endpointKind, "user-location");
  assert.ok(local.partial && local.distanceMeters === 0);
  assert.ok(near(local.end.point, conditions.get(parent).center));
  assert.equal(local.steps.length, 1);
  assert.match(local.steps[0].text, /^Вы в Г-424\./);
  for (const room of children) {
    // Г-424-1's label sits on a seat. A manual pin there must be refused.
    // Use the aisle between the window row and the central benches instead.
    let interior = pin(room);
    if (room === diagnosticRoom.id) {
      assert.ok(
        diagnosticRoom.fixtures.some(
          (o) =>
            o.type === "orange-seat" &&
            inside(conditions.get(room).center, { points: o.points }),
        ),
      );
      assert.equal(
        route(interior, unknown).code,
        "location-connector-unavailable",
      );
      interior = pin(room, diagnosticRoom.point([2.14, 5.75]));
    }
    const partial = route(interior, unknown);
    assert.ok(partial.partial && partial.lastLeg.kind === "inside-parent");
    const { a, b } = opening(room);
    assert.ok(near(partial.end.point, mid(a, b)));
    for (const [from, to] of [
      [hall, room],
      [room, hall],
      [parent, interior],
      [interior, parent],
    ]) {
      const r = route(from, to);
      assert.ok(r.ok && !r.partial);
      assert.deepEqual(
        r.edges.filter((e) => e.kind === "door").map((e) => e.id),
        [sourceEdge(room).id],
      );
      assert.ok(r.nodes.every((n) => [room, parent].includes(n.areaId)));
      assert.ok(!r.steps.some((s) => /войдите в Г-424/i.test(s.text)));
    }
  }
});

test("Independently updated plans and temporary closures preserve native landmarks", () => {
  for (const room of registered) {
    const e = sourceEdge(room);
    const changed = structuredClone(floors[3]);
    changed.polygons.find((p) => p.id === room).points[0][1] += 0.1;
    for (const opts of [
      { floors: [changed] },
      { walkingFloors: [changed] },
      { blockedEdgeIds: [e.id] },
    ]) {
      for (const [from, to] of [
        [main, room],
        [room, main],
      ]) {
        const r = route(from, to, opts);
        assert.ok(r.ok && r.partial, room);
        assert.ok(!r.edges.some((edge) => edge.id === e.id));
        const unresolved = from === main ? r.lastLeg : r.firstLeg;
        assert.equal(unresolved.geometryAvailable, false);
        assert.notEqual(unresolved.viaRoomId, room);
        if (children.includes(room)) assert.equal(unresolved.viaRoomId, parent);
      }
    }
  }
});
