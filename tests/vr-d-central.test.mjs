import test from "node:test";
import assert from "node:assert/strict";
import { Vector3, GreaterDepth } from "three";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { getFloorMarkers } from "../src/data/utils.js";
import { findRoute } from "../src/data/routing.js";
import {
  dFirstLink,
  dFirstNode,
  standardShafts,
  dLobby,
  toPlan,
  nearPortal,
  withStandardAccess,
  validDLobbyNode,
} from "../src/data/standard-stairs.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import {
  createStaircase,
  mappedStairLayouts,
  getStairWalkingBarriers,
  getStairRoutePaths,
} from "../src/map/stairs.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";

const { graph, floors, places } = load("v-78");
const shaft = standardShafts.find((s) => s.building === "Д");
const views = floors
  .slice(0, 4)
  .map((f) => mappedStairLayouts(f).find((d) => d.layout?.dCore));
const entry = graph.nodes.find((n) => n.id === dFirstNode);
const label = (id) =>
  Object.keys(graph.rooms).find((n) => n.endsWith("--" + id));
const project = ([x, , z]) => [x, z];
const trip = (a, b, ...closed) =>
  findRoute(graph, label(a), label(b), {
    walkingFloors: floors,
    blockedEdgeIds: new Set(closed.map((i) => "v-78:edge:" + i)),
  });
const footprint = (layout) =>
  layout.planPiers.map((r) => r.map((p) => toPlan(layout.frame, p)));

test("Д1 · two original doorways reach the foot on the left of the pier, and closing either only affects its own approach", () => {
  for (const [a, b, door] of [
    ["22h", "6gi", 2657],
    ["225", "6gi", 2656],
    ["21p", "6gj", 2656],
    ["22h", "cw8", 2657],
  ]) {
    for (const [start, end] of [
      [a, b],
      [b, a],
    ]) {
      const r = trip(start, end, door === 2656 ? 2657 : 2656);
      assert.ok(r.ok, r.message);
      const t = r.transitions.find((k) => k.sourceEdgeId === dFirstLink);
      const goingUp = start === a;
      assert.ok(nearPortal(goingUp ? t.point : t.targetPoint, entry.position));
      assert.match(
        t.label,
        goingUp
          ? /по широким ступеням к левому маршу.+направо/
          : /налево.+по широким ступеням в холл/,
      );
      assert.equal(trip(start, end, door).code, "no-path");
      assert.equal(trip(start, end, 20717).code, "no-path");
    }
  }
});

test("Д1 · through traffic below the full-width steps survives a vertical closure, a point on the raised deck or pier is not flat floor", () => {
  const regions = getStairWalkingBarriers(floors[0]).filter(
    (c) => c.layoutId === views[0].layout.id,
  );
  const solid = (p) => pickLocationSurface(floors[0], p, { cutouts: regions });
  assert.equal(regions.length, 2);
  assert.ok(solid(entry.position));
  for (const p of [
    entry.sourcePosition,
    ...[
      [0.6, 1.42],
      [0.564, 1.56],
      [0.55, 0.36],
    ].map((t) => toPlan(shaft.frame, t)),
  ])
    assert.ok(!solid(p));
  for (const [a, b] of [
    ["226", "225"],
    ["225", "226"],
  ]) {
    const r = trip(a, b, 20717);
    assert.ok(r.ok);
    assert.equal(r.transitions.length, 0);
    const points = r.segments[0].points;
    for (const [i, p] of points.entries())
      if (i)
        for (const region of regions)
          assert.ok(!crosses(points[i - 1], p, region.points));
    for (const door of [2656, 2657])
      assert.equal(trip(a, b, door).code, "no-path");
  }
});

test("Д · the broad landing passes the archived portal, all three journeys round the shaft walls and the pier", () => {
  const r = trip("22h", "cw8");
  assert.deepEqual(
    r.transitions.map((t) => t.sourceEdgeId),
    shaft.links.map((l) => l.id),
  );
  for (const [level, { layout }] of views.entries()) {
    const walls = footprint(layout);
    assert.equal(walls.length, level === 0 ? 3 : 2);
    const paths = getStairRoutePaths(r, floors[level], 3.6, { stack: true });
    assert.equal(paths.length, level === 0 || level === 3 ? 1 : 2);
    for (const { points, sourceEdgeId, status } of paths) {
      for (const [i, p] of points.entries())
        if (i)
          for (const ring of walls)
            assert.ok(
              !crosses(project(points[i - 1]), project(p), ring),
              sourceEdgeId + " crosses a shaft",
            );
      if (sourceEdgeId !== dFirstLink) continue;
      assert.equal(status, "bti-plan-approximate-height");
      const p = points.find((t) =>
        nearPortal(project(t), entry.sourcePosition),
      );
      assert.ok(p);
      assert.ok(Math.abs(p[1] - points[0][1] - 3.6 * dLobby.rise) < 1e-6);
    }
  }
});

test("Д · each rendered vertex stays inside its own floor cell, including the entrance steps and both closed fronts", () => {
  for (const [i, { marker, layout }] of views.entries())
    for (const stack of [false, true]) {
      const floor = floors[i];
      const m = createStaircase(marker, floor, {}, { stack });
      m.updateMatrixWorld(true);
      const cell = floor.polygons.find((p) => p.id === layout.fitAreaId);
      const v = new Vector3();
      let count = 0;
      for (const child of m.children) {
        const attr = child.geometry.getAttribute("position");
        for (let j = 0; j < attr.count; ++j) {
          v.fromBufferAttribute(attr, j).applyMatrix4(child.matrixWorld);
          assert.ok(inside([v.x, v.z], cell), layout.id);
          count++;
        }
      }
      assert.ok(count > 1000);
    }
});

test("Д · stale lobby positions cannot be attached to a scan. A closure preserves the barrier and cannot enable the old link", () => {
  assert.ok(validDLobbyNode(entry));
  assert.deepEqual(
    stairEndpointCandidates(graph, views[0].marker).map((p) => p.nodeId),
    [dFirstNode],
  );
  assert.equal(stairEndpointCandidates(graph, views[1].marker).length, 2);
  const moved = {
    ...graph,
    nodes: graph.nodes.map((n) =>
      n.id === dFirstNode ? { ...n, position: [235, 16] } : n,
    ),
  };
  for (const { marker } of views.slice(0, 2))
    assert.deepEqual(stairEndpointCandidates(moved, marker), []);
  const raw = read("public/data/routing/v-78.json");
  raw.edges.find((e) => e.id === dFirstLink).eligible = false;
  const closed = withStandardAccess(raw);
  assert.ok(validDLobbyNode(closed.nodes.find((n) => n.id === dFirstNode)));
  assert.ok(!closed.edges.find((e) => e.id === dFirstLink).eligible);
  assert.deepEqual(stairEndpointCandidates(closed, views[0].marker), []);
});

test("Д · in the stacked cutaway only the part behind the solid stair shafts receives a dotted stroke", () => {
  const r = trip("22h", "6gi");
  const f = floors[0];
  const paths = getStairRoutePaths(r, f, 3.6, { stack: true });
  for (const overlay of [true, false]) {
    const layer = createRouteLayer(r, f.id, { overlay, stairPaths: paths });
    const lines = layer.group.children.filter(
      (o) => o.userData.sourceEdgeId === dFirstLink,
    );
    assert.equal(lines.length, overlay ? 3 : 2);
    assert.ok(lines.every((o) => o.material.depthTest));
    const dashed = lines.filter((o) => o.material.dashed);
    assert.equal(dashed.length, overlay ? 1 : 0);
    if (overlay) assert.equal(dashed[0].material.depthFunc, GreaterDepth);
    disposeRouteLayer(layer);
  }
});

test("Д · search and archived symbols use the same physical endpoints after the model changes", () => {
  const results = places.filter(
    (p) => p.planEvidence === "building-6-pm-8" && p.kind === "stairs",
  );
  assert.equal(results.length, 4);
  for (const [i, { marker }] of views.entries()) {
    const hit = results.find((p) => p.id === marker.id);
    assert.ok(hit.searchAliases.includes("лестница Д"));
    const expected = stairEndpointCandidates(graph, hit).map((n) => n.nodeId);
    const native = getFloorMarkers(floors[i]).filter((p) =>
      p.sourceIds?.some((id) => hit.sourceIds.includes(id)),
    );
    assert.deepEqual(
      new Set(
        native
          .flatMap((m) => stairEndpointCandidates(graph, m))
          .map((n) => n.nodeId),
      ),
      new Set(expected),
    );
    if (!i) assert.deepEqual(expected, [dFirstNode]);
  }
});
