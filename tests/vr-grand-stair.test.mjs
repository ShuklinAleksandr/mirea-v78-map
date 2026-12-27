import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import {
  grandBranches,
  grandMatches,
  grandLowerId,
  grandUpperId,
  withGrandAccess,
  withLowerHallAccess,
  lowerHallUnderpass,
} from "../src/data/grand-stair.js";
import { getFloorMarkers } from "../src/data/utils.js";
import { getStairBlockedEdges } from "../src/data/stair-partition-routing.js";
import { getSurveyBlockedEdges } from "../src/data/survey-routing.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
import {
  getMapStairMarkers,
  stairLayoutFor,
  getStairRoutePaths,
  getStairWalkingBarriers,
  getStairDisplayCutouts,
} from "../src/map/stairs.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";
const read = (path) =>
  JSON.parse(readFileSync(new URL("../public/data/" + path, import.meta.url)));
const original = read("routing/v-78.json");
const graph = withCampusAccess(original);
const floors = [1, 2, 3, 4].map((level) =>
  read("campuses/v-78/v-78-floor" + level + ".json"),
);
const [first, lower, upper] = floors;
const vertex = (g, id) => g.nodes.find((n) => n.id === id);
const layout = (floor, id) =>
  stairLayoutFor(
    getMapStairMarkers(floor).find((m) => m.layoutId === id),
    floor,
  );
const native = (f, id) =>
  getFloorMarkers(f).find((m) => m.sourceIds.includes(id));
const walk = (a, b) => {
  const r = findRoute(graph, a, b, { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return r;
};
const projection = ([x, , z]) => [x, z];
const entrance = "v-78--floor-2--9yb",
  ivc = "v-78--floor-1--6az";

test("A2 and A3 share four rising runs on each side, three flared turns and the same centre deck", () => {
  const a = layout(lower, grandLowerId),
    b = layout(upper, grandUpperId);
  assert.deepEqual(a.frame, b.frame);
  assert.deepEqual(a.center, b.center);
  assert.deepEqual(a.planFootprints, b.planFootprints);
  assert.equal(a.planFootprints.length, 15);
  assert.equal(
    getStairDisplayCutouts(upper).filter((h) => h.layoutId === b.id).length,
    2,
  );
  for (const side of grandBranches) {
    const flights = a.flights.filter((f) => f.sourceTransitionId === side.id);
    assert.equal(flights.length, 4);
    assert.equal(a.landings.filter((l) => l.branch === side.name).length, 3);
    assert.deepEqual(
      flights.map((f) => f.treadCount),
      [9, 8, 9, 9],
    );
    const gradients = new Set();
    for (const [i, f] of flights.entries()) {
      assert.ok(f.to[1] < f.from[1]);
      assert.ok((f.from[0] - f.to[0]) * side.sign > 0);
      assert.equal(f.baseFraction, i / 4);
      assert.equal(f.topFraction, (i + 1) / 4);
      gradients.add(((f.to[1] - f.from[1]) / (f.to[0] - f.from[0])).toFixed(2));
    }
    assert.equal(gradients.size, 4);
  }
  assert.equal(a.pairedLayoutId, grandUpperId);
  assert.equal(b.pairedLayoutId, grandLowerId);
});

test("Native IDs still select the correct branch. Forward and reverse walks follow every tread continuously on both floors", () => {
  for (const b of grandBranches) {
    const lo = native(lower, b.id),
      hi = native(upper, b.id);
    const a = walk(lo, hi),
      z = walk(hi, lo);
    assert.deepEqual(vertex(original, b.topId).position, b.top);
    assert.deepEqual(vertex(graph, b.topId).sourcePosition, b.top);
    assert.deepEqual(vertex(graph, b.topId).position, b.landing);
    for (const r of [a, z]) {
      assert.deepEqual(
        r.transitions.map((t) => t.sourceEdgeId),
        [b.id],
      );
      assert.deepEqual(r.edges, [original.edges.find((e) => e.id === b.id)]);
      assert.equal(
        r.steps.some((s) =>
          s.text.includes(
            r === a ? "центральной" : b.sign === -1 ? "левой" : "правой",
          ),
        ),
        true,
      );
    }
    const lines = [lower, upper].map((f) => {
      const [rise] = getStairRoutePaths(a, f),
        [fall] = getStairRoutePaths(z, f);
      assert.deepEqual(fall.points, rise.points.slice().reverse());
      assert.ok(grandMatches(projection(rise.points[0]), b.bottom));
      assert.ok(grandMatches(projection(rise.points.at(-1)), b.landing));
      assert.ok(
        grandMatches(
          rise.sourcePoint,
          projection(rise.anchorAtEnd ? rise.points.at(-1) : rise.points[0]),
        ),
      );
      return rise.points;
    });
    assert.equal(lines[0].length, lines[1].length);
    for (const [i, p] of lines[0].entries()) {
      const q = lines[1][i];
      assert.ok(grandMatches(projection(p), projection(q)));
      assert.ok(Math.abs(p[1] - q[1] - 3.6) < 1e-6);
    }
  }
});

test("No effective same-level graph edge crosses the openings or low stair arms at the hall", () => {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const blocked = new Set([
    ...getStairBlockedEdges(graph),
    ...getSurveyBlockedEdges(graph),
  ]);
  for (const f of [first, lower, upper]) {
    const regions = getStairWalkingBarriers(f).filter((r) =>
      /wide-hall|A154|user-stair-basement/.test(r.layoutId),
    );
    assert.ok(regions.length >= 3);
    let count = 0;
    for (const e of graph.edges) {
      if (!e.eligible || blocked.has(e.id) || e.kind !== "corridor") continue;
      const a = byId.get(e.from),
        b = byId.get(e.to);
      if (
        a.floorId !== f.id ||
        Math.min(a.position[1], b.position[1]) > -15 ||
        Math.min(a.position[0], b.position[0]) > 61 ||
        Math.max(a.position[0], b.position[0]) < 39
      )
        continue;
      for (const q of regions)
        assert.equal(
          segmentCrossesSurveyInterior(a.position, b.position, q.points),
          false,
          e.id + " " + q.layoutId,
        );
      if (a.walkingAdjustment || b.walkingAdjustment)
        assert.ok(
          Math.abs(
            e.distanceMeters -
              Math.hypot(
                a.position[0] - b.position[0],
                a.position[1] - b.position[1],
              ),
          ) < 1e-6,
        );
      count++;
    }
    assert.ok(count > 0);
  }
});

test("The two lower landings keep the short walk below the deck, never assign a branch to 20725 or add a new floor for 20726", () => {
  for (const [s, t] of [
    [entrance, ivc],
    [ivc, entrance],
  ]) {
    const r = walk(s, t);
    assert.deepEqual(r.transitions.map((t) => t.sourceEdgeId).sort(), [
      "v-78:edge:20725",
      "v-78:edge:20726",
    ]);
    const same = r.transitions.find((t) => t.sourceEdgeId.endsWith("20726"));
    assert.equal(same.fromFloorId, first.id);
    assert.equal(same.toFloorId, first.id);
    assert.ok(!same.label.includes("цокол"));
    assert.ok(r.steps.some((s) => s.text.includes("боковой площадке")));
    assert.deepEqual(getStairRoutePaths(r, first), []);
    assert.equal(lowerHallUnderpass(r.segments[1]), 0);
    const layer = createRouteLayer(r, first.id, {
      floor: first,
      showUnderpass: true,
    });
    try {
      assert.ok(
        layer.group.children.some(
          (o) => o.name === "Under landing" && o.material.dashed,
        ),
      );
    } finally {
      disposeRouteLayer(layer);
    }
  }
});

test("The main hall fit is source gated, idempotent and keeps unknown physical levels unknown", () => {
  assert.equal(withCampusAccess(graph), graph);
  assert.ok(graph.grandStair && graph.lowerHallFit);
  assert.equal(
    vertex(graph, "v-78:floor-1:6c8:portal:6oi").physicalLevel,
    null,
  );
  assert.equal(
    original.nodes.some((n) => n.walkingAdjustment),
    false,
  );
  const stale = { ...original, source: {} };
  assert.equal(withGrandAccess(stale), stale);
  assert.equal(withLowerHallAccess(stale), stale);
  const modified = {
    ...original,
    edges: original.edges.map((e) =>
      ["v-78:edge:20744", "v-78:edge:20726"].includes(e.id)
        ? { ...e, sourceId: "changed" }
        : e,
    ),
  };
  assert.equal(withGrandAccess(modified), modified);
  assert.equal(withLowerHallAccess(modified), modified);
  const edited = structuredClone(upper);
  edited.transitions.find((m) => m.id === grandBranches[0].id).position[1] -=
    0.7;
  assert.notEqual(
    layout(edited, grandUpperId).geometrySource,
    "grand-upper-profile",
  );
});
