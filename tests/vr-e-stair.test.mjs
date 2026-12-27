import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { eStairEnds, withEStairAccess } from "../src/data/e-stair.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import {
  getStairDisplayCutouts,
  mappedStairLayouts,
} from "../src/map/stairs.js";
import { toLocal, toPlan } from "../src/data/standard-stairs.js";

const { graph, floors, source } = load("v-78");
const lower = "v-78--floor-1--6l8",
  upper = "v-78--floor-2--a8g";
const opts = { floors, walkingFloors: floors };
const stair = "v-78:edge:20739",
  door = "v-78:edge:15653";
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const view = (f) =>
  mappedStairLayouts(f).find(({ marker }) => marker.sourceIds?.includes(stair));
const check = (route, up) => {
  assert.ok(route.ok);
  assert.deepEqual(
    route.transitions.map((t) => t.sourceEdgeId),
    [stair],
  );
  assert.match(
    route.transitions[0].label,
    up ? /Поднимитесь на 2 этаж корпуса Е/ : /Спуститесь на 1 этаж корпуса Е/,
  );
  const links = route.edges.map((e) => e.id);
  assert.ok(links.includes(door));
  assert.equal(links.indexOf(door) > links.indexOf(stair), up);
  for (const s of route.segments) {
    const end = eStairEnds.find(({ ref }) => ref.floorId === s.floorId);
    for (const [i, p] of s.points.entries()) {
      if (i) assert.ok(!crosses(s.points[i - 1], p, end.barriers[0]));
    }
  }
  const itinerary = withCheckpointCues(route, graph, floors);
  const marked = itinerary.steps.filter((s) => s.text.includes("через дверь"));
  assert.equal(marked.length, 1);
  assert.equal(marked[0].floorId, "v-78-floor2");
  const [x, z] = marked[0].position;
  assert.ok(Math.hypot(x + 219.4437, z - 24.3159) < 0.26);
  assert.match(marked[0].text, up ? /коридор/ : /лестнице/);
};

test("Е1–Е2 · registered portal points, clear short approaches and a return through door 9xa", () => {
  assert.ok(graph.eStair);
  assert.equal(withEStairAccess(graph), graph);
  const transition = graph.edges.find((e) => e.id === stair);
  assert.deepEqual(
    transition,
    source.edges.find((e) => e.id === stair),
  );
  for (const [i, end] of eStairEnds.entries()) {
    const f = floors[i + 1];
    const { layout, marker } = view(f);
    assert.equal(layout.geometrySource, "e-stair-fragment");
    assert.equal(layout.geometryStatus, "user-authorized-schematic");
    assert.equal(layout.ascentDirectionStatus, "unknown-schematic");
    assert.equal(layout.flights.length, 1);
    assert.deepEqual(layout.walkingBarriers, end.barriers);
    assert.deepEqual(
      layout.planFootprints[0].map((p) => toPlan(layout.frame, p)),
      end.barriers[0],
    );
    assert.deepEqual(marker.position, end.position);
    const key = i ? transition.to : transition.from;
    const n = nodes.get(key);
    assert.equal(n.physicalLevel, i + 1);
    assert.equal(n.building, "Е");
    assert.deepEqual(
      n.position,
      source.nodes.find((m) => m.id === key).position,
    );
    assert.ok(toLocal(layout.frame, n.position)[1] >= 0.999);
    const cuts = getStairDisplayCutouts(f).filter(
      (c) => c.layoutId === layout.id,
    );
    assert.equal(cuts.length, i);
    for (const cut of cuts)
      assert.ok(cut.points.every((p) => toLocal(layout.frame, p)[1] < 0.85));
    for (const e of graph.edges) {
      if (!e.eligible || e.kind !== "corridor") continue;
      const a = nodes.get(e.from),
        b = nodes.get(e.to);
      if (
        a.areaId === end.ref.sourceArea.id ||
        b.areaId === end.ref.sourceArea.id
      )
        assert.ok(!crosses(a.position, b.position, end.barriers[0]), e.id);
    }
  }
  assert.equal(
    graph.edges.filter((e) => e.blockedBy === "e-stair-fragments").length,
    10,
  );
});

test("Е · all 44 indexed room requests to the opposite level and back pass the physical door, including manual last legs", () => {
  let count = 0,
    exact = 0;
  for (const [id, r] of Object.entries(graph.rooms)) {
    if (r.kind !== "room" || r.building !== "Е") continue;
    const [a, b] = r.physicalLevel === 1 ? [id, upper] : [lower, id];
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const route = findNavigationRoute(graph, from, to, opts);
      check(route, from === a);
      count++;
      if (!route.firstLeg && !route.lastLeg) exact++;
    }
  }
  assert.equal(count, 88);
  assert.ok(exact >= 72);
});
test("Е · cues survive compaction and both closure directions. No jumps to an unconnected ЛК", () => {
  for (const [a, b] of [
    [lower, upper],
    [upper, lower],
  ]) {
    const route = findRoute(graph, a, b, opts);
    check(route, a === lower);
    assert.ok(
      withCheckpointCues(route, graph, floors).steps.some((s) =>
        s.text.includes(
          a === lower
            ? "коридор и поверните направо"
            : "налево и пройдите через дверь",
        ),
      ),
    );
    check(
      findRoute(graph, a, b, { ...opts, blockedEdgeIds: ["v-78:edge:35176"] }),
      a === lower,
    );
    for (const id of [stair, door]) {
      const settings = { ...opts, blockedEdgeIds: [id] };
      assert.equal(findRoute(graph, a, b, settings).ok, false);
      assert.equal(findNavigationRoute(graph, a, b, settings).ok, false);
    }
  }
  assert.equal(
    mappedStairLayouts(floors[1]).filter(
      ({ layout: l }) => l?.building === "Е" && !l.sourceMarkerIds.length,
    ).length,
    4,
  );
});
test("Е · shape, coordinates, transition and doorway must match", () => {
  for (const key of [stair, door]) {
    const different = {
      ...source,
      edges: source.edges.map((e) =>
        e.id === key ? { ...e, sourceId: "stale" } : e,
      ),
    };
    assert.strictEqual(withEStairAccess(different), different);
  }
  const n = source.nodes.find((n) => n.id.endsWith("a9i:portal:ady"));
  const moved = {
    ...source,
    nodes: source.nodes.map((m) => (m === n ? { ...m, position: [0, 0] } : m)),
  };
  assert.strictEqual(withEStairAccess(moved), moved);
  const f = floors[2];
  const noDoor = {
    ...f,
    doors: f.doors.filter((d) => d.id !== "v-78-floor2-door-351"),
  };
  assert.notEqual(view(noDoor)?.layout?.geometrySource, "e-stair-fragment");
});

test("Е · a manual start on either deck works. Marks on the treads or in the opening cannot jump to the neighbouring corridor", () => {
  for (const [i, { ref, frame }] of eStairEnds.entries()) {
    const attempt = (v) => {
      const start = makeCurrentRouteEndpoint(
        {
          source: "manual",
          campusId: "v-78",
          floorId: ref.floorId,
          building: "Е",
          physicalLevel: ref.physicalFloor,
          floorEvidence: "manual",
          point: toPlan(frame, [0.5, v]),
          timestamp: 1000,
        },
        { now: 1000 },
      ).endpoint;
      return findNavigationRoute(graph, start, i ? lower : upper, opts);
    };
    const blocked = attempt(0.4);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.code, "location-connector-unavailable");
    const result = attempt(1.17);
    assert.ok(result.ok);
    assert.deepEqual(
      result.transitions.map((t) => t.sourceEdgeId),
      [stair],
    );
    assert.equal(result.start.endpointKind, "user-location");
  }
});
