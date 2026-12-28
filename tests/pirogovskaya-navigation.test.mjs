import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  withPirogovskayaPlan,
  withPirogovskayaPlaces,
} from "../src/data/pirogovskaya-navigation.js";
import { findRoute } from "../src/data/routing.js";
import { findPlaces } from "../src/data/place-search.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { getFloorMarkers } from "../src/data/utils.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon } from "../src/location.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";
import { withRouteCheckpoints } from "../src/map/route-guidance.js";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const sha = (path) => createHash("sha256").update(read(path)).digest("hex");
const g = JSON.parse(read("public/data/routing/mp-1.json"));
const path = (id) => "public/data/campuses/mp-1/" + id + ".json";
const original = Object.keys(g.floors).map((id) => JSON.parse(read(path(id))));
const floors = original.map(withPirogovskayaPlan);
const byFloor = new Map(floors.map((f) => [f.id, f]));
const nodes = new Map(g.nodes.map((n) => [n.id, n]));
const source = JSON.parse(read("public/data/search-index.json"));
const places = withPirogovskayaPlaces(
  (source.rooms || source).filter((r) => r.campusId === "mp-1"),
);
const room = (label) => places.find((r) => r.label === label).id;
const entry = "mp-1-main-entrance";
const route = (from, to) =>
  withRouteCheckpoints(findRoute(g, from, to, { floors }));

test("the supplements match all six immutable MP-1 plans and work identically in a worker", () => {
  assert.equal(g.status, "schematic");
  assert.equal(g.units, "map-units");
  assert.equal(sha(g.source.indoorReference), g.source.indoorSha256);
  assert.equal(sha("scripts/mp1-approaches.json"), g.source.approachesSha256);
  assert.equal(floors.length, 6);
  for (const plan of original) {
    const floor = byFloor.get(plan.id);
    assert.equal(sha(path(plan.id)), g.source.geometrySha256[plan.id]);
    assert.ok(floor.hasPirogovskayaPassages);
    assert.equal(withPirogovskayaPlan(floor), floor);
    assert.deepEqual(withPirogovskayaPlan(structuredClone(plan)), floor);
    assert.equal(
      withPirogovskayaPlan({ ...plan, source: { svgSha256: "changed" } })
        .hasPirogovskayaPassages,
      undefined,
    );
    assert.ok(!plan.hasPirogovskayaPassages);
  }
  assert.equal(
    original[1].markers.filter((m) => m.kind === "entrance").length,
    0,
  );
  assert.equal(
    floors[1].markers.filter((m) => m.kind === "entrance").length,
    6,
  );
});

test("old place IDs, neighbouring signs and both Б-005 rooms remain distinct in lookup", () => {
  // Original catalogue, six entrance markers and three distinct signs.
  assert.equal(places.length, 488 + 6 + 3);
  assert.deepEqual(
    new Set(places.map((p) => p.id)),
    new Set(Object.keys(g.rooms)),
  );
  for (const p of places) {
    const entry = g.rooms[p.id];
    assert.equal(p.floorId, entry.floorId);
    assert.equal(p.label, entry.label);
    assert.equal(nodes.get(entry.nodeId).floorId, p.floorId);
    assert.equal(entry.building, p.building, p.label);
  }
  const lookup = (q) => findPlaces(places, { query: q }).map((p) => p.label);
  assert.deepEqual(lookup("А-005"), ["А-005"]);
  assert.deepEqual(lookup("Б-005").slice(0, 2), [
    "Б-005 (у Б-003)",
    "Б-005 (у Б-006)",
  ]);
  assert.deepEqual(lookup("главный вход"), ["Главный вход"]);
  assert.deepEqual(lookup("Ка-311"), ["Ка-311", "Лестница у Ка-311"]);
  assert.equal(
    findNextPlaces(places, { query: "Ка-311", campusId: g.campusId }).length,
    2,
  );
});

test("every MP-1 stair arrow changes to the adjacent floor in its own shaft, or has no action", () => {
  const results = stairSearchRecords(places, floors, g.campusId);
  const links = new Set();
  for (const floor of floors) {
    for (const m of getFloorMarkers(floor)) {
      if (m.kind !== "stairs") continue;
      const origin = g.rooms[m.id];
      if (!origin.shaftId) {
        assert.equal(m.targets.length, 0);
        assert.equal(origin.endpointKind, "schematic-landmark");
        continue;
      }
      if (origin.shaftId === "Б2" && floor.level === 5) {
        assert.equal(m.targets.length, 0);
        assert.equal(m.restrictedExit, 5);
      } else assert.ok(m.targets.length);
      for (const t of m.targets) {
        const target = g.rooms[t.sourceId];
        assert.equal(target.shaftId, origin.shaftId);
        assert.equal(t.floorId, target.floorId);
        assert.equal(
          Math.abs(
            floors.indexOf(floor) - floors.indexOf(byFloor.get(t.floorId)),
          ),
          1,
        );
        links.add(origin.nodeId + "/" + target.nodeId);
      }
    }
  }
  assert.equal(results.length, 43);
  assert.equal(results.filter((s) => s.shaftId).length, 40);
  const stairs = g.edges.filter((e) => e.kind === "stairs");
  assert.equal(stairs.length, 32);
  assert.deepEqual(
    stairs.filter((e) => !e.eligible).map((e) => e.id),
    ["mp-1:e468"],
  );
  assert.equal(links.size, 62);
  for (const e of stairs.filter((e) => e.eligible)) {
    assert.ok(links.has(e.from + "/" + e.to));
    assert.ok(links.has(e.to + "/" + e.from));
  }
});

function crosses(a, b, c, d) {
  const orientation = (u, v, p) =>
    (v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]);
  if (
    Math.max(a[0], b[0]) < Math.min(c[0], d[0]) ||
    Math.max(c[0], d[0]) < Math.min(a[0], b[0]) ||
    Math.max(a[1], b[1]) < Math.min(c[1], d[1]) ||
    Math.max(c[1], d[1]) < Math.min(a[1], b[1])
  )
    return false;
  return (
    orientation(a, b, c) * orientation(a, b, d) <= 0 &&
    orientation(c, d, a) * orientation(c, d, b) <= 0
  );
}

test("the 437 original lines and all new approaches stay inside walking areas and clear of walls and gallery openings", () => {
  const lines = g.edges.filter((e) => e.kind === "corridor");
  assert.equal(lines.length, 682);
  assert.equal(
    new Set(
      lines
        .filter((e) => !e.printedApproach)
        .map((e) => e.originalSourceEdgeId || e.id),
    ).size,
    437,
  );
  for (const e of lines) {
    const a = nodes.get(e.from),
      b = nodes.get(e.to);
    assert.equal(a.floorId, b.floorId);
    assert.equal(a.areaId, b.areaId);
    assert.equal(e.distanceMeters, null);
    const floor = byFloor.get(a.floorId);
    const surface = g.floors[floor.id].walkAreas.find(
      (area) => area.id === a.areaId,
    );
    const [u, v] = [a.position, b.position];
    for (const p of [u, v]) assert.ok(pointInLocationPolygon(p, surface), e.id);
    for (const ring of [surface.points, ...surface.holes]) {
      assert.ok(
        !ring.some((q, i) => crosses(u, v, q, ring[(i + 1) % ring.length])),
        e.id,
      );
    }
    assert.ok(!floor.walls.some((w) => crosses(u, v, w.a, w.b)), e.id);
  }
  assert.ok(
    !g.floors[floors[2].id].walkAreas.some((area) =>
      pointInLocationPolygon([0, -30], area),
    ),
  );
});

test("Б-410 uses the basement in both directions. Closing it cannot route walkers across the yard", () => {
  for (const [a, b, wing] of [
    [entry, room("Б-410"), "Б"],
    [room("Б-410"), entry, "А"],
  ]) {
    const r = route(a, b);
    assert.ok(r.ok && r.schematic && r.hasCheckpoints);
    assert.equal(r.distanceMeters, null);
    assert.equal(r.durationMinutes, null);
    assert.equal(r.horizontalDistanceMeters, null);
    assert.equal(r.edges.filter((e) => e.passage).length, 3);
    const directions = r.steps.filter((s) => s.kind === "passage");
    assert.equal(directions.length, 1);
    assert.ok(directions[0].text.includes("корпус " + wing));
    assert.equal(directions[0].floorId, floors[0].id);
    assert.match(r.accessNote, /открыт/);
    assert.equal(r.transitions.length, 5);
    assert.equal(r.steps.filter((s) => s.targetFloorId).length, 5);
    for (const floor of floors) {
      const layer = createRouteLayer(r, floor.id);
      assert.equal(
        new Set(layer.labels.map((label) => label.point.join(","))).size,
        layer.labels.length,
      );
      disposeRouteLayer(layer);
    }
    const blockedEdgeIds = [r.edges.find((e) => e.passage).id];
    assert.equal(findRoute(g, a, b, { blockedEdgeIds }).code, "no-path");
    assert.equal(
      findRoute(g, a, b, { accessible: true }).code,
      "accessibility-unverified",
    );
    assert.equal(
      findRoute(g, a, b, { withoutStairs: true }).code,
      "accessibility-unverified",
    );
  }
  assert.ok(!route(entry, room("А-61")).passage);
});

test("unmapped door approaches are explicitly partial on both ends, even at a shared sign", () => {
  for (const [id, p] of Object.entries(g.rooms)) {
    if (p.endpointKind !== "schematic-landmark") continue;
    const r = route(entry, id),
      reverse = route(id, entry);
    assert.ok(r.partial && reverse.partial);
    for (const [leg, stop] of [
      [r.lastLeg, r.graphNodes.at(-1)],
      [reverse.firstLeg, reverse.graphNodes[0]],
    ]) {
      const selected = p.suiteOptions?.find((t) => t.nodeId === stop.id) || p;
      assert.equal(leg.viaLabel, selected.viaLabel);
      assert.equal(leg.viaRoomId, selected.viaRoomId);
    }
    assert.equal(r.lastLeg.geometryAvailable, false);
    assert.equal(reverse.firstLeg.geometryAvailable, false);
    assert.equal(r.steps.at(-1).kind, "manual-entry");
    if (p.viaRoomId) {
      const pair = route(p.viaRoomId, id);
      assert.ok(pair.sharedApproach && pair.partial);
      assert.equal(pair.steps.length, 1);
      assert.equal(pair.edges.length, 0);
    }
  }
  assert.equal(route(entry, entry).code, "same-place");
});

function pin(floor, point, source = "manual") {
  return makeCurrentRouteEndpoint({
    source,
    floorEvidence: "manual",
    campusId: g.campusId,
    floorId: floor.id,
    physicalLevel: floor.level,
    point,
    timestamp: Date.now(),
  }).endpoint;
}
test("manual location uses corridor geometry, including the passage. GPS cannot snap to the schematic", () => {
  const atGate = nodes.get(g.rooms[entry].nodeId);
  const same = route(pin(floors[1], atGate.position), entry);
  assert.ok(same.sharedApproach);
  assert.equal(same.steps.length, 1);
  assert.equal(same.commonLabel, "Главный вход");
  assert.equal(
    route(pin(floors[1], atGate.position, "gps"), entry).code,
    "location-schematic",
  );
  assert.equal(
    route(pin(floors[2], [0, -30]), entry).code,
    "location-area-unavailable",
  );
  const inTunnel = pin(floors[0], [-19.11, 8.83]);
  for (const target of [entry, room("Б-410")]) {
    const r = route(inTunnel, target);
    assert.ok(r.ok && r.passage && r.hasCheckpoints);
    // At zero distance guidance combines departure and passage into one cue.
    assert.ok(
      r.steps[0].text.includes("Переход в корпус " + g.rooms[target].building),
    );
  }
});

test("Б2 keeps its other four flights but no arrow or route uses the padlocked door opposite Б-505", () => {
  const blocked = "mp-1:e468",
    open = "mp-1:e467";
  const padlock = g.edges.find((e) => e.id === blocked);
  assert.equal(padlock.shaftId, "Б2");
  assert.equal(padlock.eligible, false);
  assert.equal(padlock.reason, "unconfirmed-access-at-b504");
  assert.equal(
    g.edges.filter((e) => e.eligible && e.shaftId === "Б2").length,
    4,
  );
  for (const level of [4, 5]) {
    const m = getFloorMarkers(floors[level]).find((r) => r.shaftId === "Б2");
    assert.deepEqual(
      m.targets.map((t) => t.floorId),
      level === 4 ? ["mp-1-floor3"] : [],
    );
    assert.match(m.entranceLandmark, /Б-41[2]|Б-511/);
    const rec = stairSearchRecords(places, floors, "mp-1").find(
      (r) => r.id === m.id,
    );
    assert.match(rec.searchSummary, /заперт/);
  }
  for (const target of ["Б-504", "Б-505", "Лестница у Б-504"]) {
    for (const [a, b] of [
      [room("Б-404"), room(target)],
      [room(target), room("Б-404")],
    ]) {
      const q = route(a, b);
      assert.ok(q.ok && !q.partial);
      assert.match(q.accessNote, /Б-504.*заперта/);
      assert.deepEqual(
        q.transitions.map((t) => t.sourceEdgeId),
        [open],
      );
      assert.ok(q.steps.some((s) => s.text.includes("остеклённ")));
      assert.equal(
        findRoute(g, a, b, { floors, blockedEdgeIds: [open] }).code,
        "no-path",
      );
    }
  }
  const local = route(room("Б-504"), room("Лестница у Б-504"));
  assert.equal(local.transitions.length, 0);
  assert.match(local.steps.at(-1).text, /белой.*заперта/);
});
