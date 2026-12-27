import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findRoute } from "../src/data/routing.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import {
  entranceBays,
  entranceColumn,
  withEntranceSteps,
} from "../src/data/entrance-steps.js";
import { nearPortal, toPlan } from "../src/data/standard-stairs.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
import { LIBRARY_PASSAGE_EDGE_ID } from "../src/data/library-passage.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  pickLocationSurface,
  presentLocationOnMap,
} from "../src/map/location-view.js";
import {
  createStaircase,
  mappedStairLayouts,
  getStairWalkingBarriers,
  getStairRoutePaths,
} from "../src/map/stairs.js";
import {
  entranceSection,
  rightStairWindow,
  libraryStairLayoutsForFloor,
} from "../src/map/library-stair.js";
import { rightStairDetails } from "../src/map/v78-foyer.js";
import {
  routeStackOffsets,
  routeStackStages,
  routeStageAt,
} from "../src/map/stack-registration.js";
import { visibleRouteSegments } from "../src/map/route.js";

const { graph, floors, places } = load("v-78");
const [lo, hi] = floors.slice(1, 3);
const sheets = [lo, hi];
const raw = read("public/data/routing/v-78.json");
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const view = (f, b) =>
  mappedStairLayouts(f).find((d) => d.layout?.id === b.ref.layoutId);
const lookup = (p) =>
  typeof p === "string"
    ? places.find((i) => i.id.endsWith("--" + p) || i.id === p)
    : p;
function trip(a, b) {
  const r = findRoute(graph, lookup(a), lookup(b), { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return r;
}
const ends = (bay) => [view(lo, bay.lower).marker, view(hi, bay.upper).marker];
const almost = (a, b) =>
  a.length === b.length && a.every((n, i) => Math.abs(n - b[i]) < 1e-6);
const visits = (r) =>
  floors.filter((f) => r.segments.some((s) => s.floorId === f.id));

test("Вход · lower walking endpoints on open floor with the archived symbols still resolving in both directions", () => {
  assert.equal(Object.keys(graph.entranceSteps).length, 2);
  for (const bay of entranceBays) {
    const archived = raw.edges.find((e) => e.id === bay.edgeId);
    for (const [f, v] of [
      [lo, bay.lower],
      [hi, bay.upper],
    ]) {
      const { marker, layout } = view(f, v);
      const old = {
        kind: "stairs",
        floorId: f.id,
        position: v.ref.position,
        sourceIds: [bay.edgeId],
      };
      const choices = stairEndpointCandidates(graph, marker);
      assert.equal(choices.length, 1);
      const node = nodes.get(choices[0].nodeId);
      assert.equal(node.areaId, v.area);
      assert.equal(stairEndpointCandidates(graph, old)[0].nodeId, node.id);
      assert.ok(
        nearPortal(node.sourcePosition || node.position, v.ref.position),
      );
      assert.ok(nearPortal(node.position, marker.center));
      assert.ok(nearPortal(node.position, toPlan(layout.frame, v.anchor)));
      const cutouts = getStairWalkingBarriers(f);
      assert.ok(pickLocationSurface(f, node.position, { cutouts }));
      assert.equal(layout.physicalFloor, f === hi ? 2 : undefined);
      if (f === lo)
        assert.equal(node.walkingAdjustment, "entrance-return-landing");
      const area = f.polygons.find((a) => a.id === v.area);
      assert.ok(
        layout.footprint.every((p) => inside(toPlan(layout.frame, p), area)),
      );
      for (const edge of graph.edges) {
        if (!edge.eligible || edge.kind === "stairs") continue;
        const a = nodes.get(edge.from),
          b = nodes.get(edge.to);
        if (a.areaId !== v.area && b.areaId !== v.area) continue;
        for (const h of v.barriers)
          assert.ok(
            !segmentCrossesSurveyInterior(a.position, b.position, h),
            edge.id,
          );
      }
    }
    const [a, b] = ends(bay);
    for (const r of [
      trip(a, b),
      trip(b, a),
      trip(a.id, b.id),
      trip(b.id, a.id),
    ])
      assert.deepEqual(r.edges, [archived]);
  }
});

test("Вход · the centre lines meet at the same landing, climb toward the facade and return, also in reverse", () => {
  for (const bay of entranceBays) {
    const [a, b] = ends(bay),
      up = trip(a, b),
      down = trip(b, a);
    const offsets = routeStackOffsets(sheets, up);
    assert.deepEqual(offsets, routeStackOffsets(sheets.toReversed(), down));
    assert.equal(offsets.size, 2);
    for (const r of [up, down]) {
      const t = r.transitions[0];
      assert.match(t.label, /На площадке развернитесь/);
      assert.equal(t.geometryStatus, "schematic-entrance-return");
      assert.ok(!/цокол|подвал|уровень 1/.test(t.label));
    }
    const [lower, upper] = sheets.map((f, i) => {
      const params = { stack: true, registered: new Set([bay.edgeId]) };
      const [p] = getStairRoutePaths(up, f, 3.6, params);
      const [q] = getStairRoutePaths(down, f, 3.6, params);
      assert.deepEqual(p.points, q.points.toReversed());
      assert.equal(p.status, "schematic-entrance-return");
      assert.ok(p.points.every((v, k) => !k || v[1] >= p.points[k - 1][1]));
      const [dx, dz] = offsets.get(f.id);
      return p.points.map(([x, y, z]) => [x + dx, y + i * 3.6, z + dz]);
    });
    assert.equal(lower.length, upper.length);
    assert.ok(lower.length >= 40);
    assert.ok(lower.every((point, i) => almost(point, upper[i])));
    const depth = ([x, , z]) =>
      bay.lower.frame.axisV[0] * x + bay.lower.frame.axisV[1] * z;
    const turn = lower.filter((p) => Math.abs(p[1] - lower[0][1] - 1.8) < 1e-6);
    assert.ok(turn.length >= 4);
    assert.ok(depth(turn[1]) > depth(lower[0]) + 2);
    assert.ok(depth(turn.at(-1)) > depth(lower.at(-1)) + 2);
    assert.ok(Math.abs(depth(lower.at(-1)) - depth(lower[0])) < 1e-5);
  }
});

test("Вход · right walls open toward the hall, left landing stays open, conflicts leave two halves at mid-height", () => {
  for (const bay of entranceBays) {
    const [a, b] = ends(bay),
      up = trip(a, b),
      down = trip(b, a);
    const base = routeStackOffsets(sheets, {
      transitions: [
        ...up.transitions,
        ...trip(...ends(entranceBays[Number(!bay.right)])).transitions,
      ],
    });
    assert.equal(base.size, 0);
    for (const [i, f] of sheets.entries()) {
      const { marker, layout } = view(f, i ? bay.upper : bay.lower);
      const registered = new Set(),
        section = entranceSection(layout, registered);
      assert.equal(layout.enclosureWalls.length, i || bay.right ? 4 : 0);
      if (!i && bay.right)
        assert.ok(layout.enclosureWalls[0].to[0] < bay.lower.anchor[0]);
      assert.equal(section.flights.length, 1);
      assert.equal(section.enclosureWalls.length, layout.enclosureWalls.length);
      const opt = { stack: true, registered };
      const [p] = getStairRoutePaths(up, f, 3.6, opt),
        [q] = getStairRoutePaths(down, f, 3.6, opt);
      assert.deepEqual(p.points, q.points.toReversed());
      assert.ok(p.sectionAtLanding);
      const mid = p.points.at(i ? 0 : -1);
      assert.ok(
        nearPortal([mid[0], mid[2]], toPlan(layout.frame, [0.5, 0.88])),
      );
      assert.ok(Math.abs(mid[1] + i * 3.6 - 2.01) < 1e-5);
      const stair = createStaircase(marker, f, {}, { ...opt, layout });
      assert.equal(stair.userData.visualStepCounts.length, 1);
      assert.ok(stair.children.length <= 5);
    }
  }
});

test("Вход · the return by the tables has its own rail screen, column and facade, outside the usable approach", () => {
  const facade = rightStairWindow(hi, hi.walls),
    bay = entranceBays[1];
  assert.deepEqual([facade.a, facade.b], bay.wall);
  const old = structuredClone(hi);
  old.markers.find((m) => m.id === bay.edgeId).position[0] += 0.01;
  assert.equal(rightStairWindow(old, old.walls), undefined);
  assert.equal(rightStairWindow(hi, [facade, facade]), undefined);
  assert.equal(rightStairWindow(lo, lo.walls), undefined);
  const { marker, layout } = view(hi, bay.upper);
  assert.equal(layout.interiorReference, "mirea-317");
  assert.ok(layout.rimGuards[0].screen);
  assert.ok(!view(hi, entranceBays[0].upper).layout.rimGuards[0].screen);
  assert.equal(layout.planPiers.length, 1);
  const pier = toPlan(layout.frame, entranceColumn.center);
  assert.ok(
    inside(pier, {
      points: layout.planPiers[0].map((p) => toPlan(layout.frame, p)),
    }),
  );
  assert.equal(
    pickLocationSurface(hi, pier, { cutouts: getStairWalkingBarriers(hi) }),
    null,
  );
  const boxes = [];
  rightStairDetails({ box: (...args) => boxes.push(args), shade: () => {} });
  assert.ok(
    boxes.some(
      ([x, , z, w, h]) =>
        nearPortal([x, z], pier) && w === entranceColumn.width && h > 2,
    ),
  );
  assert.ok(boxes.filter((b) => b[8] === "glass").length > 3);
  const group = createStaircase(marker, hi, {}, { layout });
  assert.equal(group.userData.materialBatches, 5);
  assert.equal(
    group.children.filter((m) => m.name.endsWith(" · railing")).length,
    1,
  );
});

test("Вход · a changed portal, ineligible edge or different plan fails independently for each link", () => {
  assert.equal(withEntranceSteps(graph), graph);
  const original = structuredClone(raw);
  assert.equal(withEntranceSteps(original), withEntranceSteps(original));
  assert.deepEqual(original, raw);
  for (const bay of entranceBays) {
    const partner = entranceBays.find((b) => b !== bay);
    for (const mode of ["missing", "closed", "changed", "duplicated"]) {
      const g = structuredClone(raw),
        e = g.edges.find((e) => e.id === bay.edgeId);
      if (mode === "closed") e.eligible = false;
      if (mode === "missing") g.edges = g.edges.filter((t) => t !== e);
      if (mode === "duplicated") g.edges.push({ ...e });
      if (mode === "changed")
        g.nodes.find((n) => n.id === e.from).position[1] -= 0.1;
      const next = withEntranceSteps(g);
      assert.deepEqual(Object.keys(next.entranceSteps), [partner.edgeId]);
    }
    const f = structuredClone(lo);
    f.transitions.find((t) => t.id === bay.edgeId).targetPosition[0] -= 0.2;
    assert.deepEqual(
      libraryStairLayoutsForFloor(f).map((l) => l.id),
      [partner.lower.ref.layoutId],
    );
    f.source.svgSha256 = "different";
    assert.deepEqual(libraryStairLayoutsForFloor(f), []);
  }
});

test("Вход · the cloakroom and right stair remain distinct, including on the way back from the cyber zone and А-128", () => {
  for (const [i, target] of ["6h2", "6je"].entries()) {
    const expected = entranceBays[i];
    for (const r of [trip("9yb", target), trip(target, "9yb")]) {
      assert.deepEqual(
        r.transitions.map((t) => t.sourceEdgeId),
        [expected.edgeId],
      );
      assert.equal(
        r.nodes.some((n) => n.areaId === expected.lower.area),
        true,
      );
      assert.equal(
        r.nodes.some((n) => n.areaId === entranceBays[1 - i].lower.area),
        false,
      );
      assert.ok(r.edges.some((e) => e.sourceId === (i ? "66m" : "66k")));
      assert.equal(
        r.edges.some((e) => e.id === LIBRARY_PASSAGE_EDGE_ID),
        !i,
      );
    }
  }
});

test("А2 → library → И2 and the street variant · independent source outlines survive repeated floor IDs, user pins and reversed paths", () => {
  for (const [a, b, link] of [
    ["9yb", "a7o", "20734"],
    ["cry", "cxr", "20734"],
    ["a3y", "cxr", "20728"],
  ]) {
    const directions = [trip(a, b), trip(b, a)];
    const sets = directions.map((r) => {
      const all = visits(r);
      const { views, offsets, registered } = routeStackStages(all, r);
      assert.equal(views.filter((s) => s.floorId === hi.id).length, 2);
      assert.equal(offsets.size, views.length);
      assert.ok(registered.has("v-78:edge:" + link));
      const stages = views.map((s) => ({
        ...s,
        offset: offsets.get(s.key),
        y: 3.6 * (s.floor.level - 1),
      }));
      const displayed = stages.flatMap((s) =>
        visibleRouteSegments(r, s.floorId, s.exclude),
      );
      assert.deepEqual(
        displayed.map((s) => s.sourceSegmentIndex).sort(),
        r.segments.map((_, i) => i),
      );
      for (const s of r.segments) {
        for (const point of s.points) {
          const stage = routeStageAt(stages, s.floorId, point);
          assert.ok(stage);
          const mark = presentLocationOnMap(
            { campusId: "v-78", source: "manual", point, floorId: s.floorId },
            { campusId: "v-78", mode: "route-overview", floor: lo, stages },
          );
          assert.deepEqual(mark.stageOffset, stage.offset);
        }
      }
      const top = stages.filter((s) => s.floorId === hi.id);
      assert.ok(!nearPortal(top[0].offset, top[1].offset));
      const rooms = top.flatMap((s) => s.floor.polygons.map((p) => p.id));
      assert.equal(rooms.length, new Set(rooms).size);
      return offsets;
    });
    assert.deepEqual(...sets);
  }
  const tripI = trip("9yb", "a7o");
  const broken = structuredClone(hi);
  broken.source.svgSha256 = "new";
  const { views, registered } = routeStackStages([lo, broken], tripI);
  assert.equal(views.length, 2);
  assert.ok(!registered.has(entranceBays[0].edgeId));
});

test("Вход · two distinct right turns keep their true distance and order in the mobile instructions", () => {
  const guided = (a, b) => withCheckpointCues(trip(a, b), graph, floors);
  const turns = guided("9yb", "6je").steps.filter((s) => s.kind === "turn");
  assert.deepEqual(
    turns.map((t) => t.direction),
    ["right", "right"],
  );
  assert.match(turns[0].text, /после турникетов/);
  assert.match(turns[1].text, /к лестнице у столиков/);
  assert.ok(
    Math.abs(
      turns[1].checkpoint.distance - turns[0].checkpoint.distance - 17.85,
    ) < 0.05,
  );
  assert.ok(
    guided("9yb", "6h2").steps.some(
      (s) => s.direction === "left" && /к гардеробу/.test(s.text),
    ),
  );
  assert.ok(
    guided("6je", "9yb").steps.some(
      (s) => s.direction === "left" && /к турникетам/.test(s.text),
    ),
  );
});
