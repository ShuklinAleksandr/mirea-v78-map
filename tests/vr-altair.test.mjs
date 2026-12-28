import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  withAltairFloor,
  withAltairAccess,
  altairFixtures,
  altairLayouts,
} from "../src/data/altair.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { resolveRoom } from "../src/data/utils.js";
import { altairPlan } from "../src/map/altair.js";
import {
  getMapStairMarkers,
  mappedStairLayouts,
  resolveStairTarget,
  createStaircase,
  getStairDisplayCutouts,
  withStairDisplayCutouts,
  getStairRoutePaths,
} from "../src/map/stairs.js";
const { floors, source, graph, rawFloors, blocked } = load("v-86");
const edge = (n) => "v-86:edge:" + n;
const marker = (level, id) =>
  getMapStairMarkers(floors[level]).find((m) => m.siteId === id);
const route = (back, exclude = 5796) => {
  const ids = ["v-86--floor-3--2ni", "v-86--floor-4--4jx"];
  const r = findNavigationRoute(graph, ...(back ? ids.reverse() : ids), {
    floors: rawFloors,
    walkingFloors: floors,
    blockedEdgeIds: [edge(exclude)],
  });
  assert.ok(r?.segments?.length === 4);
  return r;
};
const path = (r, f, n, stack = false) =>
  getStairRoutePaths(r, floors[f], 3.6, { stack }).find(
    (p) => p.sourceEdgeId === edge(n),
  );
test("86с2 · three voids are actually cut into their polygons. Both upper lips are open and registered at the inner side", () => {
  assert.equal(
    rawFloors[2].walls.length - withAltairFloor(rawFloors[2]).walls.length,
    12,
  );
  for (const d of [180, 183])
    assert.equal(
      floors[2].doors.find((a) => a.id === "v-86-floor2-door-" + d).openSeam,
      true,
    );
  for (const level of [1, 2]) {
    const f = floors[level];
    const cuts = getStairDisplayCutouts(f).filter((c) =>
      c.layoutId.startsWith("v86-altair-"),
    );
    assert.equal(cuts.length, level);
    const applied = new Set();
    for (const c of cuts) {
      const poly = f.polygons.find((p) => p.id === c.sourcePolygonIds[0]);
      assert.notEqual(withStairDisplayCutouts(poly, [c], applied), poly);
      assert.ok(applied.has(c));
    }
    assert.equal(
      mappedStairLayouts(f).filter((d) => d.layout?.altair).length,
      level === 1 ? 3 : 2,
    );
    assert.ok(altairPlan(f).length >= 24 * altairFixtures[level].length);
    for (const id of [5795, 5796, ...(level === 1 ? [5786] : [])]) {
      const m = marker(level, id),
        dst = floors[level + m.stairDirection];
      const next = resolveStairTarget(m, f, dst, m.targets[0]);
      assert.equal(next.siteId, id);
      assert.deepEqual(next.center, m.targets[0].center);
      assert.deepEqual(resolveRoom(rawFloors[level], m.id).center, m.center);
      const g = createStaircase(m, f);
      assert.deepEqual(
        g.userData.visualStepCounts,
        id === 5795 ? [10, 11] : id === 5796 ? [11, 10] : [9],
      );
      assert.equal(
        g.children.some((c) => c.name.endsWith(" · contrast")),
        id !== 5786,
      );
      assert.equal(
        g.children.some((c) => c.name.endsWith(" · overhead")),
        id === 5795 && level === 1,
      );
    }
  }
});
for (const n of [5795, 5796])
  test(
    "86с2 · " +
      n +
      " · the plotted flight, raised to stack elevation on either floor, is the same walk in reverse",
    () => {
      const up = route(false, n === 5795 ? 5796 : 5795),
        down = route(true, n === 5795 ? 5796 : 5795);
      const base = path(up, 1, n).points;
      assert.equal(base.length, 48);
      assert.equal(
        base.filter((p, i) => i && p[1] > base[i - 1][1] + 0.0001).length,
        21,
      );
      assert.ok(Math.abs(base[0][0] - base.at(-1)[0]) > 1.3);
      assert.equal(base[0][0] > base.at(-1)[0], n === 5795);
      assert.ok(Math.min(...base.map((p) => p[2])) < 2.9);
      for (const r of [up, down]) {
        const direction = (n === 5795) === (r === up) ? "right" : "left";
        assert.deepEqual(
          r.steps
            .filter((s) => s.kind === "turn" && s.floorId === floors[2].id)
            .map((s) => s.direction),
          [direction, direction],
        );
        for (const level of [1, 2])
          for (const stack of [true, false]) {
            const step = path(r, level, n, stack);
            assert.equal(step.altair, true);
            assert.equal(step.status, "vr-plan-approximate-height");
            assert.deepEqual(step.sourcePoint, marker(level, n).center);
            assert.equal(step.points.length, base.length);
            const points = r === up ? step.points : step.points.toReversed();
            for (const [i, [x, y, z]] of points.entries())
              assert.ok(
                Math.hypot(
                  x - base[i][0],
                  y + (level - 1) * 3.6 - base[i][1],
                  z - base[i][2],
                ) < 1e-6,
              );
          }
      }
      for (const change of [
        (t) => (t.point[0] += 0.001),
        (t) => (t.targetPoint[1] -= 0.001),
        (t) => (t.siteStep = null),
        (t) => (t.sourceEdgeId = "unexpected"),
      ]) {
        const t = structuredClone(up.transitions.find((t) => t.siteStep === n));
        change(t);
        for (const i of [1, 2])
          assert.deepEqual(
            getStairRoutePaths({ transitions: [t] }, floors[i]),
            [],
          );
      }
    },
  );
test("86с2 · the arrival from the lower passage is below the return. The tour never shows its basement entrance", () => {
  const up = route(false),
    down = route(true);
  assert.equal(path(up, 0, 5786), undefined);
  assert.equal(path(down, 0, 5786), undefined);
  assert.ok(!marker(0, 5786).layoutId);
  const p = path(up, 1, 5786);
  assert.equal(p.status, "conditional-partial-flight");
  assert.deepEqual(p.points, path(down, 1, 5786).points.toReversed());
  assert.ok(p.points[0][1] > -2 && p.points.at(-1)[1] > 0.19);
  assert.equal(p.points[0][0], marker(2, 5795).center[0]);
  assert.ok(p.points[0][0] < marker(1, 5795).center[0]);
});
test("86с2 · every eligible lobby edge clears the actual controls, columns, benches, sofa and both tables", () => {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const i of [1, 2]) {
    const rows = altairFixtures[i];
    let count = 0;
    for (const e of graph.edges) {
      if (!e.eligible || blocked.has(e.id) || e.kind === "stairs") continue;
      const a = byId.get(e.from),
        b = byId.get(e.to);
      if (a.areaId !== rows[0].areaId && b.areaId !== rows[0].areaId) continue;
      count++;
      for (const { points, type } of rows)
        assert.ok(!crosses(a.position, b.position, points), e.id + " " + type);
    }
    assert.ok(count > 24);
  }
});
test("86с2 · source movement, a different edge or a stale copy disables the fitting without mutating Pulse", () => {
  for (const level of [1, 2]) {
    for (const field of ["markers", "transitions"])
      for (const key of ["position", "targetPosition"]) {
        const f = structuredClone(rawFloors[level]);
        f[field].find((q) => q.id === edge(5795))[key][1] += 0.001;
        assert.equal(withAltairFloor(f), f);
        assert.deepEqual(altairLayouts(f), []);
      }
    const f = structuredClone(rawFloors[level]);
    f.polygons.find(
      (p) =>
        p.id ===
        (level === 1 ? "v-86-floor1-area-405" : "v-86-floor2-area-223"),
    ).points[1][1] += 0.001;
    assert.deepEqual(altairLayouts(f), []);
  }
  const g = structuredClone(source);
  g.edges.find((e) => e.id === edge(5786)).sourceId = "unrelated";
  assert.equal(withAltairAccess(g), g);
  assert.equal(
    withAltairAccess(withAltairAccess(source)),
    withAltairAccess(source),
  );
  assert.equal(withAltairFloor(floors[2]), floors[2]);
});
