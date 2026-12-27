import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  lectureEnds,
  lectureEndOnPlan,
  lectureUv,
  withLectureSteps,
} from "../src/data/lecture-wing.js";
import { toPlan } from "../src/data/standard-stairs.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { findRoute } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  presentStairIdentity,
  getStairWalkingBarriers,
  mappedStairLayouts,
  createStaircase,
  getStairDisplayCutouts,
} from "../src/map/stairs.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";

const { graph, floors, rawFloors, source, places } = load("v-78");
const [back, left, right] = lectureEnds;
const point = (c, x, z) => toPlan(c.frame, lectureUv(c, x, z));
const model = (c) =>
  mappedStairLayouts(floors[c.level]).find((d) => d.layout?.id === c.layoutId);
const barriers = (c) =>
  getStairWalkingBarriers(floors[c.level]).filter(
    (a) => a.layoutId === c.layoutId,
  );
const key = (x) => "v-78--floor-" + (x.startsWith("c") ? 3 : 1) + "--" + x;
const route = (from, to) => {
  const r = findRoute(graph, key(from), key(to), { walkingFloors: rawFloors });
  assert.ok(r.ok, r.message);
  return withCheckpointCues(r, graph, rawFloors);
};

test("А146 · both selections preserve the sole door between А-144 and А-148 and the other three rooms", () => {
  const { marker, layout } = model(back);
  const stair = presentStairIdentity(marker, floors[1]);
  assert.equal(stair.id, back.polygonId);
  assert.equal(stair.label, "Лестница А-146");
  assert.deepEqual(stair.targets, []);
  assert.equal(layout.landings[0].elevationFraction, 0.5);
  assert.ok(layout.landings[0].points.every(([u, v]) => v > 0.77));
  assert.ok(layout.flights[0].from[1] < 0.3 && layout.flights[0].from[0] > 0.5);
  for (const id of ["66y", "69y", "6ay"]) {
    const room = places.find((r) => r.id === key(id));
    assert.equal(presentStairIdentity(room, floors[1]), room);
    assert.equal(room.kind, "room");
  }
  const arrive = route("67b", "68n"),
    leave = route("68n", "67b");
  assert.equal(arrive.end.label, stair.label);
  assert.equal(leave.start.label, stair.label);
  assert.deepEqual(arrive.end.point, leave.start.point);
  assert.ok(arrive.edges.some((e) => e.sourceId === "5uo"));
  assert.ok(!arrive.transitions.length);
});

test("A3 · distinct ends with paired relief, a clear walking band and no spurious destination above or below", () => {
  for (const c of lectureEnds) {
    const { marker, layout } = model(c);
    assert.equal(marker.routingStatus, "display-only-no-source-transition");
    assert.equal(marker.sourceIds.length, 0);
    assert.equal(layout.planFootprints.length, c === back ? 1 : 2);
    assert.ok(marker.sourcePhotoIds.includes("photo-" + c.photo));
    const f = floors[c.level],
      a = f.polygons.find((a) => a.id === c.polygonId);
    assert.ok(
      !getStairDisplayCutouts(f).some((o) => o.layoutId === c.layoutId),
    );
    for (const p of layout.planFootprints.flat())
      assert.ok(inside(toPlan(c.frame, p), a));
    for (const stack of [false, true]) {
      const group = createStaircase(marker, f, {}, { stack });
      assert.equal(group.userData.layoutId, c.layoutId);
      assert.equal(group.userData.visualStepCounts.length, 2);
      let y = -Infinity;
      group.traverse((o) => {
        if (!o.isMesh) return;
        const p = o.geometry.getAttribute("position");
        for (let i = 0; i < p.count; i++) {
          const q = [
            p.getX(i) + group.position.x,
            p.getZ(i) + group.position.z,
          ];
          assert.ok(inside(q, a), c.layoutId + " " + q);
          y = Math.max(y, p.getY(i));
        }
      });
      assert.ok(c === back ? y > 3.5 : y > 0.7 && y < 1.5);
    }
  }
});
test("A1 + A3 · active edges clear every rail and corner of the long concave corridor", () => {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const c of lectureEnds) {
    const b = barriers(c);
    assert.equal(b.length, 2);
    const area = floors[c.level].polygons.find((a) => a.id === c.polygonId);
    let clear = 0,
      blocked = 0;
    for (const e of graph.edges) {
      const from = byId.get(e.from),
        to = byId.get(e.to);
      if (from.areaId !== c.polygonId || to.areaId !== c.polygonId) continue;
      if (!e.eligible) {
        if (e.blockedBy === "a-lecture-steps") blocked++;
        continue;
      }
      const p = from.position,
        q = to.position;
      assert.ok(!b.some((r) => crosses(p, q, r.points)), e.id);
      for (let i = 0; i <= 100; i++)
        assert.ok(
          inside(
            p.map((x, j) => x + ((q[j] - x) * i) / 100),
            area,
          ),
          e.id,
        );
      clear++;
    }
    assert.deepEqual(
      [clear, blocked],
      c === back ? [3, 9] : c === left ? [34, 12] : [36, 10],
    );
  }
});
test("A3 · door order and a warning on the approach in each direction without interpreting evacuation arrows as ascent", () => {
  for (const [a, b, c] of [
    ["cqv", "cq5", left],
    ["cqu", "cr6", left],
    ["cqp", "crw", right],
    ["crg", "crv", right],
  ]) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const r = route(x, y);
      assert.equal(r.transitions.length, 0);
      const s = r.steps.filter((s) => s.text.includes("есть ступени"));
      assert.equal(s.length, 1);
      assert.ok(s[0].text.includes(c.room));
      assert.ok(!/Подним|Спуст/i.test(s[0].text));
      assert.ok(r.edges.some((e) => e.sourceId === c.portals[0][0]));
      assert.ok(
        !barriers(c).some((o) =>
          r.nodes.some(
            (n, i) =>
              i > 0 && crosses(n.position, r.nodes[i - 1].position, o.points),
          ),
        ),
      );
    }
  }
  for (const [x, y] of [
    ["cqv", "cqu"],
    ["cqp", "crg"],
    ["cqv", "cqp"],
  ])
    assert.ok(!route(x, y).steps.some((s) => s.text.includes("есть ступени")));
  for (const [x, y, order] of [
    ["cr6", "crw", [left, right]],
    ["crw", "cr6", [right, left]],
  ]) {
    const cues = route(x, y).steps.filter((s) =>
      s.text.includes("есть ступени"),
    );
    assert.equal(cues.length, 2);
    for (const [i, c] of order.entries()) {
      assert.ok(cues[i].text.includes(c.room));
      assert.ok(
        Math.hypot(...cues[i].position.map((x, j) => x - c.portals[0][2][j])) <
          7.6,
      );
    }
  }
});
test("A1 + A3 · changed doors, positions, outlines and source versions disable just the relevant local fit", () => {
  assert.equal(withLectureSteps(graph), graph);
  assert.deepEqual(
    graph.lectureSteps,
    lectureEnds.map((c) => c.polygonId),
  );
  for (const c of lectureEnds) {
    const f = structuredClone(rawFloors[c.level]);
    assert.ok(lectureEndOnPlan(c, f));
    const a = f.polygons.find((a) => a.id === c.polygonId);
    a.points[0][1] += 0.01;
    assert.equal(lectureEndOnPlan(c, f), false);
    a.points = rawFloors[c.level].polygons.find(
      (p) => p.id === c.polygonId,
    ).points;
    f.doors = f.doors.filter((d) => d.id !== f.id + "-door-" + c.portals[0][1]);
    assert.equal(lectureEndOnPlan(c, f), false);
    const altered = {
      ...source,
      nodes: source.nodes.map((n) =>
        n.id.endsWith(":door:" + c.portals[0][0])
          ? { ...n, position: [0, 0] }
          : n,
      ),
    };
    assert.deepEqual(
      withLectureSteps(altered).lectureSteps,
      lectureEnds.filter((r) => r !== c).map((r) => r.polygonId),
    );
  }
  const wrong = { ...source, source: { ...source.source, geometrySha256: {} } };
  assert.equal(withLectureSteps(wrong), wrong);
});

test("A1 + A3 · a manual start uses open approaches and never the centre rail or the unconnected run", () => {
  for (const c of lectureEnds) {
    const approach = (x, z) => {
      const { endpoint } = makeCurrentRouteEndpoint(
        {
          source: "manual",
          campusId: "v-78",
          floorId: floors[c.level].id,
          building: "А",
          physicalLevel: c.level,
          floorEvidence: "manual",
          point: point(c, x, z),
          timestamp: 1000,
        },
        { now: 1000 },
      );
      return findNavigationRoute(
        graph,
        endpoint,
        key(c === back ? "67b" : c === left ? "cq5" : "crw"),
        { walkingFloors: rawFloors, floors: rawFloors },
      );
    };
    for (const p of c === back
      ? [
          [3, 3],
          [1, 0.91],
        ]
      : [
          [3, c.lane + 1.05],
          [3, c.lane + 2.1],
        ])
      assert.equal(approach(...p).code, "location-connector-unavailable");
    const r = approach(...(c === back ? [2.87, 0.75] : [1.13, c.lane]));
    assert.ok(r.ok, r.message);
    assert.ok(!r.transitions.length);
  }
});
