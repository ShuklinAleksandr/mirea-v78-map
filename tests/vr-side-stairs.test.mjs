import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { getFloorMarkers } from "../src/data/utils.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
import { nearPortal, toPlan, toLocal } from "../src/data/standard-stairs.js";
import {
  sideShafts,
  sideCell,
  withSideAccess,
} from "../src/data/side-stairs.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import {
  mappedStairLayouts,
  getStairRoutePaths,
  getStairWalkingBarriers,
  getStairDisplayCutouts,
} from "../src/map/stairs.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
const read = (p) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p + ".json", import.meta.url)),
  );
const original = read("routing/v-78"),
  graph = withCampusAccess(original);
const floors = [0, 1, 2, 3].map((i) =>
  getObservedFloorView(read("campuses/v-78/v-78-floor" + i)),
);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const cells = floors.map((f) => mappedStairLayouts(f));
const hazards = floors.map((f) => getStairWalkingBarriers(f));
const holes = floors.map((f) => getStairDisplayCutouts(f));
const model = (c) => cells[c.level].find((d) => d.layout?.id === c.id);
const projection = ([x, , z]) => [x, z];
const route = (a, b) => {
  const r = findRoute(graph, a, b, { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return r;
};
const markers = (link) =>
  [link.level, link.level + 1].map((i) =>
    getFloorMarkers(floors[i]).find((m) => m.sourceIds.includes(link.id)),
  );
const clear = (p, i) =>
  pickLocationSurface(floors[i], p, { cutouts: hazards[i] });
const name = (id) => "v-78:edge:" + id;

test("Г – all five side links keep their native IDs, costs and floor labels. Both representations end on the same step, also in reverse", () => {
  assert.deepEqual(
    Object.keys(graph.sideStairs).sort(),
    [20720, 20737, 20738, 20754, 20755].map(name),
  );
  for (const shaft of sideShafts)
    for (const l of shaft.links) {
      const e = graph.edges.find((e) => e.id === l.id);
      assert.deepEqual(
        e,
        original.edges.find((e) => e.id === l.id),
      );
      const [a, b] = markers(l);
      const climb = route(a, b),
        fall = route(b, a);
      assert.deepEqual(climb.edges, [e]);
      assert.deepEqual(fall.edges, [e]);
      assert.match(
        climb.transitions[0].label,
        new RegExp(shaft.name + " на " + (l.level + 2) + " этаж корпуса Г"),
      );
      assert.match(
        fall.transitions[0].label,
        new RegExp(shaft.name + " на " + (l.level + 1) + " этаж корпуса Г"),
      );
      const [lo, hi] = [l.level, l.level + 1].map((i, j) => {
        const f = floors[i],
          node = climb.graphNodes[j];
        assert.deepEqual(node.sourcePosition, j ? l.top : l.bottom);
        assert.equal(node.walkingAdjustment, "side-stair-runs");
        assert.ok(clear(node.position, i), node.id);
        for (const stack of [false, true]) {
          const [p] = getStairRoutePaths(climb, f, 3.6, { stack });
          const [q] = getStairRoutePaths(fall, f, 3.6, { stack });
          assert.deepEqual(p.points, q.points.toReversed());
          assert.ok(
            nearPortal(projection(p.points.at(j ? -1 : 0)), node.position),
          );
          assert.ok(
            p.points.every(
              (v, k) =>
                v.every(Number.isFinite) && (!k || v[1] >= p.points[k - 1][1]),
            ),
          );
          const [u, v] = toLocal(shaft.frame, node.position);
          assert.ok(
            Math.abs(u - (j ? 0.75 : 0.25)) < 1e-5 && v > 0.8 && v < 0.92,
          );
          if (stack) return p.points;
        }
      });
      assert.equal(lo.length, hi.length);
      for (const [i, p] of lo.entries()) {
        assert.ok(nearPortal(projection(p), projection(hi[i])));
        assert.ok(Math.abs(p[1] - hi[i][1] - 3.6) < 1e-5);
      }
      const turn = lo
        .filter((p) => Math.abs(p[1] - 2.01) < 1e-5)
        .map((p) => toLocal(shaft.frame, projection(p)));
      assert.ok(turn.some(([u, v]) => v < 0.31 && u < 0.26));
      assert.ok(turn.some(([u, v]) => v < 0.31 && u > 0.74));
    }
});
test("Г side stairs serve nearby rooms in both directions. The normal ЛК2 preference is still active", () => {
  for (const [a, b, edge] of [
    ["0--20p", "1--6e5", 20720],
    ["1--6e5", "2--a3y", 20737],
    ["2--a3y", "3--cvx", 20754],
    ["1--6ey", "2--a3z", 20738],
    ["2--a4k", "3--cw1", 20755],
  ]) {
    const [x, y] = [a, b].map((n) => "v-78--floor-" + n);
    const up = route(x, y),
      down = route(y, x);
    for (const r of [up, down]) {
      assert.deepEqual(
        r.transitions.map((t) => t.sourceEdgeId),
        [name(edge)],
      );
      assert.equal(r.diagnostics.stairPreferencePenalty, 60);
      assert.equal(r.edges.filter((e) => e.kind === "door").length >= 4, true);
      assert.equal(
        r.graphNodes.filter(
          (n) =>
            n.walkingAdjustment === "side-stair-runs" && n.kind === "stairs",
        ).length,
        2,
      );
    }
    assert.ok(
      Math.abs(up.horizontalDistanceMeters - down.horizontalDistanceMeters) <
        1e-5,
    );
  }
});
test("The 21 enclosures stay on their plans. The 14 display-only models in В and Б gain no target", () => {
  let orphans = 0,
    all = 0;
  for (const shaft of sideShafts)
    for (const c of shaft.cells) {
      all++;
      const { layout: l, marker } = model(c);
      assert.deepEqual(l.frame, shaft.frame);
      assert.ok(l.sourceFrame);
      assert.ok(l.sideProfile);
      assert.equal(Boolean(l.incomingDisplay), Boolean(c.up && c.down));
      assert.equal(Boolean(l.displayOnlyArrival), c.level === 3);
      const p = floors[c.level].polygons.find((p) => p.id === c.area);
      for (const xy of l.footprint)
        assert.ok(inside(toPlan(l.frame, xy), p), l.id);
      for (const f of l.planFlights) {
        assert.ok(f.treadCount === null);
        assert.ok(f.baseFraction < f.topFraction);
      }
      if (!shaft.links.length) {
        orphans++;
        assert.deepEqual(marker.targets, []);
        assert.deepEqual(stairEndpointCandidates(graph, marker), []);
        assert.match(marker.note, /не подтверждён/);
      } else
        assert.equal(
          stairEndpointCandidates(graph, marker).length,
          Number(!!c.up) + Number(!!c.down),
        );
      if (c.level === 3) {
        const cuts = holes[c.level].filter((q) => q.layoutId === l.id);
        assert.equal(cuts.length, 1, l.id);
        for (const u of [0.25, 0.5, 0.75])
          assert.ok(inside(toPlan(l.frame, [u, 0.48]), cuts[0]));
        assert.ok(!inside(toPlan(l.frame, [0.75, 0.84]), cuts[0]));
      }
    }
  assert.equal(orphans, 14);
  assert.equal(all, 21);
});
test("No side cell has a walk through a low flight or opening and the three ground-level door pairs stay connected around the first run", () => {
  let pairs = 0;
  for (const shaft of sideShafts)
    for (const cell of shaft.cells) {
      const { level, area } = cell;
      const guarded = hazards[level].filter(
        (h) => h.layoutId === cell.id || h.layoutId === cell.id + ":incoming",
      );
      const doors = [...nodes.values()].filter(
        (n) => n.areaId === area && n.kind === "door",
      );
      assert.ok(guarded.length >= 1);
      const linked = new Map();
      for (const e of graph.edges) {
        if (!e.eligible || e.kind === "stairs") continue;
        const a = nodes.get(e.from),
          b = nodes.get(e.to);
        if (a.areaId !== area && b.areaId !== area) continue;
        for (const r of guarded)
          assert.ok(
            !segmentCrossesSurveyInterior(a.position, b.position, r.points),
            cell.id + " " + e.id,
          );
        if (e.kind !== "corridor") continue;
        for (const [x, y] of [
          [a, b],
          [b, a],
        ])
          linked.set(x.id, [...(linked.get(x.id) || []), y.id]);
      }
      assert.ok(doors.length > 0, cell.id);
      assert.ok(!clear(toPlan(shaft.frame, [0.25, 0.57]), level), cell.id);
      if (level === 0) {
        pairs++;
        assert.equal(doors.length, 2);
        const reached = new Set([doors[0].id]);
        for (const v of reached)
          for (const w of linked.get(v) || []) reached.add(w);
        assert.ok(reached.has(doors[1].id), cell.id);
        assert.ok(clear(toPlan(shaft.frame, [0.75, 0.57]), level), cell.id);
        assert.equal(model(cell).layout.planFlights.length, 1);
      }
    }
  assert.equal(pairs, 3);
});
test("The walking margins for both broad and compact stair cells end at the actual room boundary", () => {
  let n = 0;
  for (const [i, list] of cells.entries())
    for (const { layout: l } of list) {
      if (!(l?.sideProfile || l?.standardProfile || l?.partialDeparture))
        continue;
      const cell = floors[i].polygons.find((p) => p.id === l.fitAreaId);
      for (const r of l.walkingBarriers)
        for (const p of r) assert.ok(inside(p, cell), l.id);
      n++;
    }
  assert.equal(n, 37);
});
test("An altered source floor, polygon, stair marker or portal cannot inherit a side stair by ID alone", () => {
  const c = sideShafts[0].cells[1],
    l = model(c).layout;
  for (const mutate of [
    (f) => (f.source.svgSha256 = "different"),
    (f) => (f.polygons.find((p) => p.id === c.area).points[0][0] += 0.01),
    (f) => (f.markers.find((m) => m.id === c.up.id).position[1] -= 0.1),
    (f) => (f.transitions.find((m) => m.id === c.down.id).sourceId = "wrong"),
  ]) {
    const f = structuredClone(floors[1]);
    mutate(f);
    assert.ok(!sideCell(l, f));
  }
  const g = structuredClone(original);
  g.nodes.find((n) => n.id.endsWith(":portal:6ov")).position[0] += 0.2;
  const adapted = withSideAccess(g);
  assert.ok(!adapted.sideStairs[c.down.id]);
  assert.ok(adapted.sideStairs[name(20738)]);
  assert.equal(withSideAccess(adapted), adapted);
});
