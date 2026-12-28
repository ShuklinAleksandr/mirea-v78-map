import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  withTCorridorAccess,
  withTCorridorFloor,
  tHall,
  tHallListing,
} from "../src/data/t-corridor.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  placeLocation,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { resolveRoom } from "../src/data/utils.js";
import { previewDestination } from "../src/data/route-destination.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { roomAisles } from "../src/map/classroom-layout.js";
const { graph, floors, source, rawFloors, places } = load("v-86");
const f = floors[3],
  raw = rawFloors[3];
const id = (k) => "v-86--floor-5--" + k,
  area = (k) => f.polygons.find((p) => p.id === id(k));
const route = (a, b, blockedEdgeIds) =>
  withCheckpointCues(
    findNavigationRoute(graph, a, b, {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds,
    }),
    graph,
    rawFloors,
  );
const near = (p, q, limit = 0.001) =>
  Math.hypot(p[0] - q[0], p[1] - q[1]) < limit;
const side = ([x, z], [a, b], [u, v]) => (a - x) * (v - z) - (b - z) * (u - x);
const crosses = (p, q, { a, b }) =>
  side(p, q, a) * side(p, q, b) < -1e-10 &&
  side(a, b, p) * side(a, b, q) < -1e-10;

test("Т3 requires both Т-316 contours, the actual classroom door and exactly twenty bidirectional corridor thresholds", () => {
  assert.ok(f.tHall && graph.tHall);
  assert.equal(withTCorridorAccess(graph), graph);
  assert.equal(withTCorridorAccess(source), withTCorridorAccess(source));
  assert.equal(withTCorridorFloor(f), f);
  assert.equal(withTCorridorFloor(raw), withTCorridorFloor(raw));
  // Determine the effect of this classification independently of the
  // separate T-310 registration on the same plan.
  assert.deepEqual(withTCorridorFloor(raw).walls, raw.walls);
  assert.deepEqual(withTCorridorFloor(raw).doors, raw.doors);
  assert.deepEqual(
    withTCorridorAccess(source).nodes.filter((n) => n.floorId === f.id),
    source.nodes.filter((n) => n.floorId === f.id),
  );
  for (const k of ["5c0", "5c5"]) {
    const bad = structuredClone(raw);
    bad.polygons.find((p) => p.id === id(k)).points[1][0] += 0.001;
    assert.equal(withTCorridorFloor(bad), bad);
  }
  const changed = structuredClone(raw);
  changed.doors.find((d) => d.id === f.id + "-door-25").a[1] += 0.008;
  assert.equal(withTCorridorFloor(changed), changed);
  for (const change of [
    (e) => (e.eligible = false),
    (e) => (e.to = "wrong"),
    (e) => (e.bidirectional = false),
  ]) {
    const g = structuredClone(source);
    change(g.edges.find((e) => e.id === "v-86:edge:4551"));
    assert.equal(withTCorridorAccess(g), g);
  }
  const changedEdge = structuredClone(source);
  changedEdge.edges.find((e) => e.id === "v-86:edge:4544").eligible = false;
  assert.equal(
    withTCorridorAccess(changedEdge).rooms[id("5c4")].entranceVia,
    undefined,
  );
  assert.ok(!source.rooms[id("5c4")].entranceVia);
});
test("Т-316 and the corridor are separate searchable targets with unchanged legacy IDs and distinct arrivals", () => {
  const results = findPlaces(places, { query: "Т-316" });
  assert.deepEqual(
    results.map((r) => [r.id, r.kind, r.label]),
    [
      [id("5c0"), "room", "Т-316"],
      [tHall, "corridor", "Коридор у Т-316"],
    ],
  );
  const [room, hall] = results;
  assert.equal(placeLocation(room, f).landmark, "");
  assert.equal(hall.sourceLabel, room.label);
  assert.ok(hall.sourceUrl !== room.sourceUrl);
  assert.equal(raw.polygons.find((p) => p.id === tHall).kind, "room");
  assert.equal(area("5c5").roomId, null);
  assert.equal(area("5c0").kind, "room");
  for (const r of results)
    assert.equal(presentPlaceIdentity(resolveRoom(f, r.id), f).label, r.label);
  assert.equal(
    tHallListing({ ...hall, campusId: "s-20", kind: "room", label: "Т-316" })
      .kind,
    "room",
  );
  for (const target of results) {
    const a = route(id("5bi"), target),
      b = route(target, id("5bi"));
    assert.ok(a.ok && b.ok);
    const p = target === room ? [74.291945, 12.943835] : hall.center;
    assert.ok(near(a.end.point, p) && near(b.start.point, p));
    assert.equal(a.nodes.at(-1).kind, target === room ? "door" : "waypoint");
    assert.equal(a.end.roomId, target.id);
  }
});

test("All 342 directed pairs on Т3 retain their doors and stay within the corridor, with two unconnected Т-303 areas", () => {
  const records = places.filter(
    (p) => p.floorId === f.id && p.building === "Т",
  );
  const guard = createRouteTrackingSurfaceGuard(raw, {
    requireSourceArea: true,
  });
  const missing = [id("5c3"), id("5bw")];
  const summary = { reached: 0, aisle: 0, missing: 0 };
  assert.equal(records.length, 19);
  for (const a of records)
    for (const b of records) {
      if (a === b) continue;
      const r = route(a, b);
      if ([a, b].some((r) => missing.includes(r.id))) {
        assert.ok(r.ok && r.partial);
        for (const [request, point, leg] of [
          [a, r.start, r.firstLeg],
          [b, r.end, r.lastLeg],
        ]) {
          if (!missing.includes(request.id)) {
            assert.equal(point.roomId, request.id);
            continue;
          }
          assert.equal(point.roomId, "corridor:" + request.id);
          assert.equal(leg.geometryAvailable, false);
          assert.ok(!r.nodes.some((n) => n.areaId === request.id));
        }
        assert.ok(!route(a, b, ["v-86:edge:4436"]).ok);
        summary.missing++;
      } else {
        assert.ok(r.ok && !r.partial, a.label + " to " + b.label);
        summary.reached++;
      }
      assert.equal(r.transitions.length, 0);
      assert.equal(r.segments.length, 1);
      const s = r.segments[0];
      const pivots = s.nodes.filter((n) => n.tAisle);
      if (s.tAisle) {
        assert.equal(pivots.length, 2);
        assert.ok(
          pivots.every(
            (n) => n.position[1] === 9.48 && inside(n.position, area("5c5")),
          ),
        );
        if (!r.partial) summary.aisle++;
      }
      for (const [i, n] of s.nodes.entries()) {
        if (!i) continue;
        const prev = s.nodes[i - 1];
        const p = prev.position,
          q = n.position;
        assert.ok(!f.walls.some((w) => crosses(p, q, w)));
        if (n.areaId === tHall && prev.areaId === tHall)
          assert.ok(guard(p, q, tHall));
      }
      if (a.id !== id("5c4") && b.id !== id("5c4"))
        assert.ok(!r.edges.some((e) => e.id === "v-86:edge:4544"));
    }
  assert.deepEqual(summary, { reached: 272, aisle: 254, missing: 70 });
  const example = route(id("5bi"), id("5b5"));
  assert.ok(example.steps.some((s) => s.text.includes("дверь Т-304")));
  const back = route(id("5b5"), id("5bi"));
  assert.deepEqual(
    example.segments[0].points,
    back.segments[0].points.slice().reverse(),
  );
});

test("Only a trip to or from Т-306 uses the internal door of Т-305. Both thresholds are independently closable", () => {
  const a = id("5bi"),
    b = id("5c4"),
    parent = id("5bq");
  assert.equal(graph.rooms[b].entranceVia, parent);
  const doors = [85, 86].map((n) =>
    f.doors.find((d) => d.id === f.id + "-door-" + n),
  );
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const [i, n] of [4545, 4544].entries()) {
    const key = "v-86:edge:" + n;
    const edge = graph.edges.find((e) => e.id === key);
    const p = nodes.get(edge.from).position,
      q = nodes.get(edge.to).position;
    assert.ok(crosses(p, q, doors[i]));
    assert.equal(f.doors.filter((d) => crosses(p, q, d)).length, 1);
    assert.ok(!route(a, b, [key]).ok && !route(b, a, [key]).ok);
    assert.ok(route(a, id("5c0"), [key]).ok);
  }
  const path = route(a, b);
  assert.deepEqual(
    path.edges.filter((e) => e.kind === "door").map((e) => e.id),
    [4542, 4545, 4544].map((n) => "v-86:edge:" + n),
  );
  assert.ok(
    path.steps.some(
      (s) =>
        s.text.includes("доступ в Т-305") &&
        s.text.includes("справа дверь в Т-306"),
    ),
  );
  assert.ok(
    route(b, a).steps.some((s) => s.text.includes("Т-305 и поверните налево")),
  );
  assert.equal(roomAisles(area("5bq")).length, 1);
  assert.ok(route(parent, b, ["v-86:edge:4545"]).ok);
  assert.ok(!route(parent, b, ["v-86:edge:4544"]).ok);
  assert.ok(!route("v-86--floor-3--2ni", b).ok);
  assert.ok(!route(a, "v-86--floor-6--5xq").ok);
});
test("A meeting point can attach to the reviewed corridor, never to the classroom or through a closed end", () => {
  const preview = (point) =>
    previewDestination(
      graph,
      raw,
      { campusId: "v-86", floorId: f.id, point, kind: "corridor" },
      rawFloors,
    );
  for (const point of [
    [44, 8.36],
    [56.1, 9.48],
    [74.2, 10.5],
    [84.3, 9.5],
    [88, 10.64],
  ]) {
    const pin = preview(point);
    assert.ok(pin.ok);
    assert.equal(pin.endpoint.areaId, tHall);
    assert.ok(inside(pin.endpoint.location.point, area("5c5")));
    const way = route(pin.endpoint, id("5bi"));
    assert.ok(way.ok && route(id("5bi"), pin.endpoint).ok);
    assert.ok(!way.nodes.some((n) => n.areaId === id("5c0")));
  }
  assert.ok(!preview([74.2, 14.4]).ok);
  assert.ok(!preview([73.2, 5.22]).ok);
});
