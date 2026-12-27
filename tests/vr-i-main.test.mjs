import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import {
  iMainCells,
  iStairUnderpass,
  withIMainAccess,
} from "../src/data/i-main-stair.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
import { nearPortal, toPlan, toLocal } from "../src/data/standard-stairs.js";
import { iStackSection } from "../src/map/i-main-stair.js";
import {
  mappedStairLayouts,
  getStairWalkingBarriers,
  getStairRoutePaths,
  createStaircase,
} from "../src/map/stairs.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import {
  routeStackStages,
  routeStageAt,
} from "../src/map/stack-registration.js";

const { graph, floors, places } = load("v-78");
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const view = (i) =>
  mappedStairLayouts(floors[i]).find((d) => d.layout?.iMainProfile);
const get = (p) =>
  typeof p === "string"
    ? places.find((r) => r.id.endsWith("--" + p) || r.id === p)
    : p;
const trip = (a, b) => {
  const r = findRoute(graph, get(a), get(b), { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return r;
};
const ui = (a, b) => withCheckpointCues(trip(a, b), graph, floors);
const near = (a, b) =>
  a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-5);
const visits = (r) =>
  floors.filter((f) => r.segments.some((s) => f.id === s.floorId));
const cases = [
  ["a6x", "9wl", "left"],
  ["a6r", "9wk", "right"],
  ["cyf", "cpw", "left"],
  ["cxv", "cq4", "right"],
  ["a6y", "9wl", "left"],
  ["cy7", "cq4", "right"],
];
test("И1–И3 · six retained doors, both complete widths on every sheet and the shared middle deck", () => {
  assert.equal(graph.iMainStair, true);
  for (const { ref, frame, barriers } of iMainCells) {
    const i = ref.physicalFloor,
      f = floors[i],
      { marker, layout } = view(i);
    const cutouts = getStairWalkingBarriers(f);
    const selected = [...nodes.values()].filter(
      (n) => n.areaId === ref.sourceArea.id,
    );
    const doors = selected.filter((n) => n.kind === "door");
    assert.equal(doors.length, 2);
    const passages = f.doors.filter((d) =>
      [d.a, d.b].every((p) => {
        const [u, v] = toLocal(frame, p);
        return u > 0.3 && u < 0.7 && v > -0.1 && v < 1.1;
      }),
    );
    assert.equal(passages.length, 2);
    for (const d of passages)
      for (const p of [d.a, d.b]) {
        const [u] = toLocal(frame, p);
        assert.ok(u > 0.36 && u < 0.64);
      }
    const ends = stairEndpointCandidates(graph, marker);
    assert.equal(ends.length, i === 2 ? 2 : 1);
    for (const { nodeId } of ends) {
      const n = nodes.get(nodeId);
      assert.equal(n.physicalLevel, i);
      assert.equal(n.building, "И");
      assert.ok(
        ref.portals.some((p) => nearPortal(p.position, n.sourcePosition)),
      );
      assert.ok(pickLocationSurface(f, n.position, { cutouts }));
    }
    assert.ok(pickLocationSurface(f, marker.center, { cutouts }));
    for (const u of [0.1, 0.24, 0.8, 0.93])
      assert.equal(
        pickLocationSurface(f, toPlan(frame, [u, 0.5]), { cutouts }),
        null,
      );
    const edges = graph.edges.filter(
      (e) =>
        e.eligible &&
        e.kind === "corridor" &&
        nodes.get(e.from).areaId === ref.sourceArea.id,
    );
    for (const e of edges) {
      const a = nodes.get(e.from),
        b = nodes.get(e.to);
      for (const bnd of barriers)
        assert.ok(
          !segmentCrossesSurveyInterior(a.position, b.position, bnd),
          e.id,
        );
    }
    for (const d of doors)
      for (const { nodeId } of ends)
        assert.ok(
          edges.some(
            (e) =>
              [e.from, e.to].includes(d.id) &&
              [e.from, e.to].includes(nodeId) &&
              e.bidirectional,
          ),
        );
    assert.equal(layout.planFootprints.length, 2);
    assert.equal(layout.flights.length, 4);
    assert.equal(
      layout.rimGuards.some((g) => g.elevationFraction === 0),
      i !== 1,
    );
  }
});

test("И · both branches meet the high door side, reverse exactly and have the same 3D treads in the two adjacent views", () => {
  for (const [target, door, branch] of cases) {
    const up = trip("6h2", target),
      down = trip(target, "6h2");
    assert.ok(
      Math.abs(up.horizontalDistanceMeters - down.horizontalDistanceMeters) <
        1e-5,
    );
    for (const r of [up, down]) {
      assert.ok(r.edges.some((e) => e.sourceId === door));
      assert.ok(r.transitions.every((t) => t.iBranch === branch));
      assert.ok(
        r.transitions.every(
          (t) =>
            t.geometryStatus === "schematic-i-main" &&
            t.label.includes("боковой площадке"),
        ),
      );
      assert.ok(
        !r.steps.some((s) => s.kind === "stairs" && s.text.includes("уровень")),
      );
      assert.equal(
        r.steps.some((s) =>
          s.text.includes("центральной площадке к следующему"),
        ),
        r.transitions.length === 2,
      );
      for (const f of visits(r))
        for (const p of getStairRoutePaths(r, f)) {
          assert.equal(p.status, "schematic-i-main");
          const { frame } = view(f.level).layout;
          const uv = p.points.map(([x, , z]) => toLocal(frame, [x, z]));
          assert.ok(
            uv.every(([u]) => (branch === "right" ? u >= 0.499 : u <= 0.501)),
          );
          if (f.level === 2)
            assert.ok(p.points.every((a) => Math.abs(a[1] - 0.21) <= 1.8001));
        }
    }
    const fit = routeStackStages(visits(up), up);
    assert.deepEqual(fit.offsets, routeStackStages(visits(down), down).offsets);
    for (const t of up.transitions) {
      assert.ok(fit.registered.has(t.sourceEdgeId));
      const path = (r, f) =>
        getStairRoutePaths(r, f, 3.6, {
          stack: true,
          registered: fit.registered,
        }).find((p) => p.sourceEdgeId === t.sourceEdgeId).points;
      const halves = [
        [t.fromFloorId, t.point],
        [t.toFloorId, t.targetPoint],
      ].map(([id, p], i) => {
        const s = routeStageAt(fit.views, id, p),
          f = s.floor;
        const asc = path(up, f),
          desc = path(down, f);
        assert.deepEqual(asc, desc.toReversed());
        assert.ok(asc.every((v, k) => !k || v[1] >= asc[k - 1][1]));
        const pin = asc.at(i ? -1 : 0);
        assert.ok(nearPortal(p, [pin[0], pin[2]]));
        const [dx, dz] = fit.offsets.get(s.key);
        return asc.map(([x, y, z]) => [x + dx, y + i * 3.6, z + dz]);
      });
      const [a, b] = halves;
      assert.equal(a.length, b.length);
      assert.ok(a.length > 48);
      assert.ok(a.every((p, i) => near(p, b[i])));
      const side = a.filter((p) => Math.abs(p[1] - 2.01) < 0.001);
      assert.ok(side.length >= 4);
      assert.ok(
        side.some((p) => Math.hypot(p[0] - a[0][0], p[2] - a[0][2]) > 6),
      );
    }
  }
});

test("И1 · across the landing and through the library with no vertical switch at the two facing doors", () => {
  for (const [a, b, text] of [
    ["9yb", "6h2", "к входу в Киберзону"],
    ["6h2", "9yb", "в холл корпуса И"],
  ]) {
    const r = ui(a, b),
      s = r.segments.find((s) => s.floorId === floors[1].id);
    assert.deepEqual(
      r.transitions.map((t) => t.sourceEdgeId),
      ["v-78:edge:20734"],
    );
    const i = iStairUnderpass(s);
    assert.ok(i >= 0);
    assert.deepEqual(
      new Set(s.nodes.slice(i, i + 2).map((n) => n.id.slice(-3))),
      new Set(["64v", "64x"]),
    );
    const hint = r.steps.find((step) =>
      step.text.includes("под лестничной площадкой"),
    );
    assert.ok(hint.text.includes(text));
    assert.ok(
      Math.hypot(...hint.position.map((x, j) => x - s.points[i][j])) < 0.3,
    );
    assert.ok(
      r.steps.some((t) =>
        t.text.includes(
          a === "9yb" ? "к проходу под лестницей" : "в коридор библиотеки",
        ),
      ),
    );
  }
  for (const [target] of cases) {
    const r = trip("6h2", target);
    assert.ok(r.segments.every((s) => iStairUnderpass(s) < 0));
    assert.ok(
      !r.steps.some((s) => s.text.includes("под лестничной площадкой в холл")),
    );
  }
});

test("И · disjoint upper outlines on the library route have exactly one registered stair per physical interval", () => {
  for (const r of [
    trip("9yb", "a7o"),
    trip("9yb", "cxv"),
    trip("cxv", "9yb"),
  ]) {
    const fit = routeStackStages(visits(r), r);
    assert.ok(fit.registered.has("v-78:edge:20734"));
    assert.deepEqual(
      fit.registered,
      new Set(r.transitions.map((t) => t.sourceEdgeId)),
    );
    const second = view(2),
      profile = iStackSection(second.layout, fit.registered);
    const third = fit.registered.has("v-78:edge:20753");
    assert.equal(profile.flights.length, third ? 4 : 0);
    const stairs = createStaircase(
      second.marker,
      floors[2],
      {},
      { layout: second.layout, stack: true, registered: fit.registered },
    );
    assert.equal(stairs.userData.visualStepCounts.length, third ? 4 : 0);
    for (const child of stairs.children) {
      child.geometry.computeBoundingBox();
      if (!third) assert.ok(child.geometry.boundingBox.max.y < 1.6);
      child.geometry.dispose();
      child.material.dispose();
    }
  }
});

test("И · changing any source portal or the archived edge direction invalidates the combined fit", () => {
  const raw = read("public/data/routing/v-78.json");
  const before = structuredClone(raw);
  assert.equal(withIMainAccess(raw), withIMainAccess(raw));
  assert.equal(withIMainAccess(graph), graph);
  for (const id of ["v-78:edge:20736", "v-78:edge:20753"]) {
    for (const action of ["from", "to", "closed", "reverse", "duplicate"]) {
      const g = structuredClone(raw),
        e = g.edges.find((e) => e.id === id);
      if (["from", "to"].includes(action))
        g.nodes.find((n) => n.id === e[action]).position[1] -= 0.1;
      if (action === "closed") e.eligible = false;
      if (action === "reverse") [e.from, e.to] = [e.to, e.from];
      if (action === "duplicate") g.edges.push({ ...e });
      assert.equal(withIMainAccess(g), g);
    }
  }
  assert.deepEqual(raw, before);
});
