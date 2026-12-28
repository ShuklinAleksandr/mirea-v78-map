import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import {
  getFloorMarkers,
  resolveRoom,
  geometryEvidence,
} from "../src/data/utils.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  withParadeAccess,
  withParadeFloor,
  paradeEdge,
  paradeOther,
  paradeProfile as profile,
  paradePoint,
  underParade,
  paradeLayouts,
  paradeTransition,
  paradeApproach,
} from "../src/data/stromynka-main.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import { routeStackOffsets } from "../src/map/stack-registration.js";
import { paradePlan } from "../src/map/stromynka-interior.js";
import {
  createStaircase,
  mappedStairLayouts,
  getStairRoutePaths,
  getStairWalkingBarriers,
  resolveStairTarget,
} from "../src/map/stairs.js";
const { graph, floors, rawFloors, source, places } = load("s-20");
const plans = floors.slice(0, 2);
const views = plans.map((f) =>
  mappedStairLayouts(f).find((d) => d.layout?.parade),
);
const byId = new Map(graph.nodes.map((n) => [n.id, n]));
const place = (id) =>
  typeof id === "string"
    ? places.find((p) => p.id === id || p.id.endsWith("--" + id)) || id
    : id;
const trip = (a, b, blockedEdgeIds = []) => {
  const route = withCheckpointCues(
    findNavigationRoute(graph, place(a), place(b), {
      walkingFloors: rawFloors,
      floors: rawFloors,
      blockedEdgeIds,
    }),
    graph,
    rawFloors,
  );
  assert.ok(route.ok, route.code);
  return route;
};
const distance = ([x, z], [u, v]) => Math.hypot(u - x, v - z);
const close = (p, q) =>
  assert.ok(
    p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 1e-6),
    JSON.stringify([p, q]),
  );

test("Стромынка · only the two registered plans and the authenticated original door get a new landing", () => {
  for (const [i, f] of rawFloors.slice(0, 2).entries()) {
    const snapshot = JSON.stringify(f);
    const v = withParadeFloor(f);
    assert.ok(v.stromynkaMain);
    assert.equal(withParadeFloor(v), v);
    assert.equal(JSON.stringify(f), snapshot);
    for (const edit of [
      (q) => (q.source.svgSha256 = "different"),
      (q) => (q.buildingLevels.Основной = 4),
      (q) =>
        (q.polygons.find(
          (a) => a.id === views[i].layout.fitAreaId,
        ).points[1][1] += 0.001),
      (q) =>
        (q.doors.find((d) => d.id.endsWith(i ? "-door-5" : "-door-83")).b[1] +=
          0.001),
      (q) => q.transitions.push({ id: paradeEdge }),
    ]) {
      const x = structuredClone(f);
      edit(x);
      assert.equal(withParadeFloor(x), x);
      assert.deepEqual(paradeLayouts(x), []);
    }
    const wrong = structuredClone(v);
    wrong.transitions.find((t) => t.id === paradeEdge).targetPosition[0] +=
      0.001;
    assert.deepEqual(paradeLayouts(wrong), []);
  }
  assert.equal(withParadeAccess(graph), graph);
  for (const edit of [
    (g) => (g.source.geometrySha256[plans[1].id] = "new"),
    (g) => (g.edges.find((e) => e.id === "s-20:edge:932").sourceId = "new"),
    (g) =>
      (g.nodes.find((n) => n.id === "s-20:floor-0:131:n1").position[0] += 0.01),
    (g) => (g.rooms[underParade[0]].label = "100"),
  ]) {
    const g = structuredClone(source);
    edit(g);
    assert.equal(withParadeAccess(g), g);
  }
  const e = graph.edges.find((e) => e.id === paradeEdge);
  assert.deepEqual(
    paradeTransition(graph, { ...e, sourceId: "x" }, byId.get(e.from)),
    {},
  );
  assert.deepEqual(
    paradeTransition(graph, e, byId.get("s-20:floor-0:131:n1")),
    {},
  );
});
test("A single result per storey preserves the two return choices and both directions, including old and freshly loaded plans", () => {
  const available = stairSearchRecords(places, rawFloors, "s-20");
  const expected = views.map((d) => d.marker.id);
  for (const query of [
    "главная лестница у зеркала",
    "лестница с зеркалом",
    "парадная лестница",
    "лестница у турникетов",
  ]) {
    for (const index of [available, places])
      assert.deepEqual(
        findNextPlaces(index, { query, campusId: "s-20" })
          .map((p) => p.id)
          .sort(),
        expected,
      );
  }
  for (const [i, { marker: m, layout: l }] of views.entries()) {
    assert.equal(geometryEvidence(m).kind, "vr-plan");
    assert.equal(l.shape, "bifurcated-return");
    assert.ok(m.note.includes("Размеры приблизительные"));
    assert.deepEqual([...m.sourceIds].sort(), [paradeEdge, paradeOther]);
    assert.equal(m.graphAnchors.length, i + 1);
    assert.equal(m.targets.length, 2 - i);
    const nodes = stairEndpointCandidates(graph, m).map((c) =>
      byId.get(c.nodeId),
    );
    assert.deepEqual(
      nodes.map((n) => n.position),
      m.graphAnchors.map((a) => a.position),
    );
    assert.equal(
      getFloorMarkers(rawFloors[i]).filter((p) => p.id === m.id).length,
      1,
    );
    for (const q of [m.id, paradeEdge, paradeOther]) {
      const saved = resolveRoom(rawFloors[i], q);
      assert.equal(saved.id, m.id);
      assert.deepEqual(saved.targets, m.targets);
    }
    for (const f of [rawFloors, plans])
      for (const t of m.targets) {
        const get = (target) => resolveStairTarget(m, f[i], f[1 - i], target);
        assert.equal(get(t)?.id, expected[1 - i]);
        assert.equal(get({ ...t, sourceId: "bad" }), null);
        assert.equal(get({ ...t, center: m.center }), null);
      }
    for (const q of [m.id, m]) {
      assert.ok(!trip("11j", q).partial);
      assert.ok(!trip(q, "11j").partial);
    }
  }
});
test("Both sides of the first floor and both upper portals have clear thresholds, with no route through seating, columns or well", () => {
  for (const [i, f] of plans.entries()) {
    const matched = f.doors.filter((d) => d.paradeEntry);
    assert.deepEqual(
      matched.map((d) => Number(d.id.split("-").pop())).sort((a, b) => a - b),
      i ? [5, 121] : [55, 79],
    );
    for (const d of matched) {
      assert.ok(distance(d.a, d.b) > 1.1);
      for (const p of [d.a, d.b])
        assert.ok(
          f.walls.some(
            (w) => distance(w.a, p) < 1e-6 || distance(w.b, p) < 1e-6,
          ),
        );
    }
    const cutouts = getStairWalkingBarriers(f).filter(
      (c) => c.layoutId === views[i].layout.id,
    );
    assert.equal(cutouts.length, i);
    for (const a of views[i].marker.graphAnchors)
      assert.ok(pickLocationSurface(f, a.center, { cutouts }));
    for (const [x, z] of i
      ? [
          [-60.961, 5.18],
          [-57.405, 6.52],
        ]
      : [
          [-49.21, 11.28],
          [-50.968, 7.237],
          [-45.658, 6.722],
          [-49.67, 15.46],
          [-53.02, 10.06],
        ]) {
      assert.equal(pickLocationSurface(f, [x, z], { cutouts }), null);
    }
    const ids = new Set([
      views[i].layout.fitAreaId,
      place("11j").id,
      ...underParade,
    ]);
    const barriers = [
      ...cutouts,
      ...f.fixedObstacles.filter((o) => ids.has(o.areaId)),
    ];
    function clear(a, b) {
      for (const rim of barriers)
        assert.ok(!crosses(a, b, rim.points), JSON.stringify([a, b, rim.id]));
    }
    for (const e of graph.edges) {
      if (!e.eligible || e.kind === "stairs") continue;
      const a = byId.get(e.from),
        b = byId.get(e.to);
      if (a.floorId === f.id && (ids.has(a.areaId) || ids.has(b.areaId)))
        clear(a.position, b.position);
    }
    for (const a of ["1yu", "13p", "11j", "1zi", "10m"])
      for (const b of ["1yu", "13p", "11j", "1zi", "10m"]) {
        if (a === b) continue;
        const route = trip(a, b);
        for (const seg of route.segments.filter((s) => s.floorId === f.id)) {
          for (let j = 1; j < seg.points.length; j++)
            clear(seg.points[j - 1], seg.points[j]);
        }
      }
  }
  const plan = paradePlan(plans[0]);
  assert.ok(plan.length > 6 * 4 * 18 && plan.every(Number.isFinite));
  assert.equal(paradePlan(plans[1]), null);
});

test("Walking from the gates uses the correct branch and the signed turn beyond it, in both directions", () => {
  for (const [to, edge, side, turn, way] of [
    ["1zi", paradeEdge, -1, "направо", "налево"],
    ["1yu", paradeOther, 1, "налево", "направо"],
  ]) {
    const up = trip("11j", to),
      down = trip(to, "11j");
    assert.ok(up.horizontalDistanceMeters < (side === 1 ? 6 : 10));
    assert.match(up.steps[0].text, /турникетами поверните налево/);
    assert.ok(up.steps.find((s) => s.kind === "walk").text.includes(way));
    assert.ok(
      down.steps
        .find((s) => s.kind === "walk")
        .text.includes("направо к турникетам"),
    );
    for (const [r, word] of [
      [up, turn],
      [down, way],
    ]) {
      assert.ok(!r.partial);
      assert.equal(r.transitions.length, 1);
      const [t] = r.transitions;
      assert.equal(t.sourceEdgeId, edge);
      assert.equal(t.paradeSide, side);
      assert.ok(t.label.includes(word) && t.label.includes("к зеркалу"));
    }
    const a = routeStackOffsets(plans, up);
    assert.deepEqual(a, routeStackOffsets(plans.toReversed(), down));
    close(a.get(plans[1].id), [3.4195, 3.617]);
    const combined = (route, i, stack) => {
      const paths = getStairRoutePaths(route, plans[i], 3.6, { stack });
      assert.equal(paths.length, 1);
      assert.equal(paths[0].sourceEdgeId, edge);
      assert.equal(paths[0].anchorAtEnd, route === up ? !!i : !i);
      const [dx, dz] = a.get(plans[i].id);
      return paths[0].points.map(([x, y, z]) => [x + dx, y + i * 3.6, z + dz]);
    };
    const full = combined(up, 0, false);
    assert.equal(full.length, 8);
    for (const [r, i] of [
      [up, 1],
      [down, 0],
      [down, 1],
    ]) {
      const entire = combined(r, i, false);
      (r === up ? entire : entire.toReversed()).forEach((p, k) =>
        close(p, full[k]),
      );
    }
    assert.ok(full[0][0] > full[2][0] && full[5][0] < full[7][0]);
    assert.ok(full[1][1] < full[2][1] && full[5][1] < full[6][1]);
    close(
      full[3].filter((_, j) => j !== 1),
      paradePoint(0, -profile.turn, 0),
    );
    close(
      full[4].filter((_, j) => j !== 1),
      paradePoint(0, -profile.turn, profile.side * side),
    );
    for (const [r, i] of [
      [up, 0],
      [down, 1],
    ]) {
      const f = combined(r, i, true),
        s = combined(r, 1 - i, true);
      close(f.at(-1), s[0]);
      const all = [...f, ...s.slice(1)];
      assert.equal(all.length, 8);
      (r === up ? all : all.reverse()).forEach((p, k) => close(p, full[k]));
    }
    const altered = structuredClone(up);
    altered.transitions[0].targetPoint[1] += 1;
    assert.deepEqual(getStairRoutePaths(altered, plans[1]), []);
  }
});
test("A common closure removes both routes. A return-only closure uses the other branch and crosses the hall on foot", () => {
  for (const [a, b] of [
    ["11j", "1zi"],
    ["1yu", "11j"],
  ]) {
    const r = trip(a, b, [paradeEdge]);
    assert.ok(!r.transitions.some((t) => t.paradeSide));
    assert.ok(r.horizontalDistanceMeters > 90);
  }
  const alternate = trip("11j", "1yu", [paradeOther]);
  assert.equal(alternate.transitions[0].sourceEdgeId, paradeEdge);
  assert.ok(alternate.steps.some((s) => s.text.includes("пересеките холл")));
  assert.equal(trip("1yu", "1zi").transitions.length, 0);
  assert.equal(trip("1zi", "1yu").transitions.length, 0);
});
test("Cabinet beside the first flight stays a wall. None of the three outlines gets a false entry or a turn to the wrong side", () => {
  assert.ok(rawFloors[0].doors.some((d) => d.id === "s-20-floor1-door-83"));
  assert.ok(!plans[0].doors.some((d) => d.id === "s-20-floor1-door-83"));
  assert.equal(
    graph.edges.find((e) => e.id === "s-20:edge:932").eligible,
    false,
  );
  assert.equal(
    findNextPlaces(places, { query: "99", campusId: "s-20" }).filter((p) =>
      underParade.includes(p.id),
    ).length,
    1,
  );
  for (const id of underParade) {
    const landing = paradeApproach(graph, id);
    for (const [from, to] of [
      ["11j", id],
      [id, "11j"],
      ["1yu", id],
      [id, "1zi"],
    ]) {
      const r = trip(from, to);
      assert.ok(r.partial);
      const start = from === id;
      const end = start ? r.start : r.end;
      assert.equal(end.roomId, landing.via);
      assert.equal(end.endpointKind, "corridor");
      close(end.point, [-49.588, 7.807]);
      assert.ok(!r.nodes.some((n) => underParade.includes(n.areaId)));
      if (from === "11j") {
        assert.ok(r.steps[0].text.includes("будет слева"));
        assert.ok(r.steps.at(-1).text.includes("не подтверждён"));
        assert.ok(r.steps.every((s) => !s.text.includes("направо")));
      }
    }
  }
});
test("One colour batch contains the central flight, two mirrored returns and the shared landing at the registered height", () => {
  for (const [i, { marker, layout }] of views.entries()) {
    assert.equal(layout.landings.length, 1);
    assert.deepEqual(
      layout.flights.map((f) => f.treadCount),
      [13, 13, 13],
    );
    for (const stack of [false, true]) {
      const group = createStaircase(
        marker,
        plans[i],
        { floorRise: 3.6 },
        { stack },
      );
      assert.equal(group.children.length, 1);
      assert.equal(group.userData.visualGeometrySource, "stromynka-main");
      const [mesh] = group.children;
      assert.ok(mesh.material.vertexColors);
      const { position, color } = mesh.geometry.attributes;
      assert.equal(position.count, color.count);
      assert.ok(position.count / 3 <= 20000);
      assert.ok(position.array.every(Number.isFinite));
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});
