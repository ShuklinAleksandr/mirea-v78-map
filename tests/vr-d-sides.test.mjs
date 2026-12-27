import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import {
  dSideCells,
  dSideOnPlan,
  dSideGraphBarriers,
} from "../src/data/d-side-cells.js";
import { toPlan } from "../src/data/standard-stairs.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import {
  createStaircase,
  getStairWalkingBarriers,
  getStairDisplayCutouts,
  mappedStairLayouts,
  getStairRoutePaths,
} from "../src/map/stairs.js";

const { graph, floors, places } = load("v-78");
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const view = (c) =>
  mappedStairLayouts(floors[c.level]).find((d) => d.layout?.id === c.id);
const manifest = read("public/data/manifest.json");

test("Д · two distinct upper cells on each plan, only a fragment at ground level. Neither a room nor a missing entrance can become a new route", () => {
  assert.deepEqual(
    floors.map((f) => dSideOnPlan(f).length),
    [1, 2, 2, 2, 0],
  );
  const id = "v-78--floor-0--220";
  assert.equal(graph.rooms[id].label, "№ 5");
  assert.ok(
    !mappedStairLayouts(floors[0]).some((d) => d.layout?.fitAreaId === id),
  );
  for (const c of dSideCells) {
    const f = floors[c.level],
      { marker, layout } = view(c);
    assert.equal(marker.routingStatus, "display-only-no-source-transition");
    assert.deepEqual(marker.sourceIds, []);
    assert.deepEqual(marker.targets, []);
    assert.deepEqual(stairEndpointCandidates(graph, marker), []);
    assert.deepEqual(stairEndpointCandidates(graph, marker.id), []);
    assert.equal(
      layout.planFlights?.length || layout.flights.length,
      c.level ? 2 : 1,
    );
    assert.equal(
      Boolean(layout.incomingDisplay),
      c.level === 1 || c.level === 2,
    );
    if (c.level) assert.ok(layout.flights[1].to[1] < layout.flights[0].from[1]);
    const fake = {
      fromFloorId: f.id,
      toFloorId: "v-78-floor4",
      point: layout.center,
      sourceEdgeId: "unknown",
    };
    assert.deepEqual(getStairRoutePaths({ transitions: [fake] }, f), []);
  }
});

test("Д · the central landing on the active level precedes the side stair directions in discovery", () => {
  for (const f of floors.slice(0, 4)) {
    const opts = {
      campusId: f.campusId,
      building: "Д",
      floorId: f.id,
      manifest,
    };
    const hits = findNextPlaces(places, { ...opts, query: "лестница Д" });
    assert.equal(hits[0].floorId, f.id);
    assert.ok(hits[0].sourceIds.length);
    assert.ok(stairEndpointCandidates(graph, hits[0]).length);
    const sides = findNextPlaces(places, {
      ...opts,
      query: "боковая лестница Д",
    });
    assert.equal(sides.length, 7);
    assert.equal(sides[0].floorId, f.id);
    for (const p of sides) assert.match(p.searchSummary, /проход не проверен/);
  }
});

test("Д · all six vestibule doors have floor and a walkable approach, no passage across either nose or the turn", () => {
  const guards = floors.map((f) => createRouteTrackingSurfaceGuard(f));
  const barriers = floors.map((f) => getStairWalkingBarriers(f));
  const openings = floors.map((f) => getStairDisplayCutouts(f));
  let removed = 0;
  for (const c of dSideCells) {
    const f = floors[c.level],
      cutouts = barriers[c.level],
      guard = guards[c.level];
    const here = cutouts.filter((z) =>
      [c.id, c.id + ":incoming"].includes(z.layoutId),
    );
    const lower = here.filter((z) => !z.walkingOnly);
    assert.equal(lower.length, c.level ? 1 : 0, c.id);
    assert.ok(lower.every((z) => z.geometryEvidence === "building-6-pm-8"));
    const point = (uv) => toPlan(c.frame, uv);
    const blocked = point([0.25, c.level ? 0.478 : 0.72]);
    assert.equal(pickLocationSurface(f, blocked, { cutouts }), null, c.id);
    assert.equal(guard(blocked, blocked), false, c.id);
    if (c.level) {
      const landing = point([0.5, 0.87]);
      assert.ok(pickLocationSurface(f, landing, { cutouts }));
      assert.ok(guard(landing, landing));
      assert.ok(!guard(landing, point([0.515, 0.16])));
      assert.ok(!openings[c.level].some((z) => inside(landing, z)));
      assert.ok(pickLocationSurface(f, c.door.node, { cutouts }));
    }
    let doors = 0,
      usable = 0;
    for (const edge of graph.edges) {
      const a = nodes.get(edge.from),
        b = nodes.get(edge.to);
      if (a.areaId !== c.area && b.areaId !== c.area) continue;
      if (!edge.eligible) {
        assert.equal(edge.blockedBy, "side-stair-runs");
        removed++;
        continue;
      }
      if (edge.kind === "door") doors++;
      if (edge.kind === "corridor") usable++;
      for (const z of here)
        assert.ok(!crosses(a.position, b.position, z.points), edge.id);
    }
    assert.equal(doors, c.level ? 1 : 0);
    assert.ok(usable > 0);
  }
  assert.equal(removed, 59);
});

test("Д · rendered stair surfaces fit every native room. The two sides face one another and the top floor does not continue upwards", () => {
  const dirs = new Map();
  for (const c of dSideCells) {
    const f = floors[c.level],
      { marker, layout } = view(c);
    const p = f.polygons.find((a) => a.id === c.area);
    if (c.level) {
      if (!dirs.has(c.side)) dirs.set(c.side, layout.frame);
      assert.deepEqual(layout.frame, dirs.get(c.side));
    }
    if (c.level === 3)
      assert.ok(layout.flights.every((k) => k.topFraction <= 0));
    for (const stack of [false, true]) {
      const group = createStaircase(marker, f, {}, { stack });
      group.updateMatrixWorld(true);
      const v = new Vector3();
      let count = 0;
      for (const child of group.children) {
        const attr = child.geometry.getAttribute("position");
        for (let i = 0; i < attr.count; ++i) {
          v.fromBufferAttribute(attr, i).applyMatrix4(child.matrixWorld);
          assert.ok(inside([v.x, v.z], p), c.id + " " + child.name);
          count++;
        }
      }
      assert.ok(count > 400);
    }
  }
  assert.ok(dirs.get("east").axisV[0] < -0.9);
  assert.ok(dirs.get("west").axisV[0] > 0.9);
});

test("Д · changing a vestibule opening, registering an additional door or assigning the area to a room disables that fit", () => {
  const f = structuredClone(floors[2]);
  const c = dSideOnPlan(f)[0];
  assert.ok(mappedStairLayouts(f).some((d) => d.layout?.id === c.id));
  f.doors.find((d) => d.id === c.door.id).a[0] += 0.09;
  assert.ok(!mappedStairLayouts(f).some((d) => d.layout?.id === c.id));
  const renamed = {
    ...floors[2],
    polygons: floors[2].polygons.map((p) =>
      p.id === c.area ? { ...p, kind: "room", roomId: "assigned" } : p,
    ),
  };
  assert.ok(!dSideOnPlan(renamed).some((d) => d.id === c.id));
  const door = graph.nodes.find(
    (n) => n.areaId === c.area && n.kind === "door",
  );
  const extra = {
    ...graph,
    nodes: [...graph.nodes, { ...door, id: door.id + ":other" }],
  };
  assert.ok(!dSideGraphBarriers(extra).has(c.area));
});
