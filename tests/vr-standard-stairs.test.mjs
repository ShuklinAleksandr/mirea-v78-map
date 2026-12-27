import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { getFloorMarkers } from "../src/data/utils.js";
import { getStairBlockedEdges } from "../src/data/stair-partition-routing.js";
import {
  getSurveyBlockedEdges,
  segmentCrossesSurveyInterior,
} from "../src/data/survey-routing.js";
import {
  standardShafts,
  walkStart,
  nearPortal,
  cellMatches,
  withStandardAccess,
  toPlan,
  toLocal,
} from "../src/data/standard-stairs.js";
import { standardFoyers } from "../src/map/standard-landings.js";
import {
  standardLandings,
  withStandardLandings,
} from "../src/data/standard-landings.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import {
  getMapStairMarkers,
  stairLayoutFor,
  getStairRoutePaths,
  getStairWalkingBarriers,
  getStairDisplayCutouts,
} from "../src/map/stairs.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { pointInLocationPolygon } from "../src/location.js";

const read = (p) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p + ".json", import.meta.url)),
  );
const original = read("routing/v-78"),
  graph = withCampusAccess(original);
const raw = [0, 1, 2, 3, 4].map((n) => read("campuses/v-78/v-78-floor" + n));
const floors = raw.map(getObservedFloorView),
  nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const blocked = new Set([
  ...getStairBlockedEdges(graph),
  ...getSurveyBlockedEdges(graph),
]);
const projection = ([x, , z]) => [x, z],
  same = (a, b) => Math.abs(a - b) < 1e-6;
const model = (level, id) => {
  const f = floors[level];
  return stairLayoutFor(
    getMapStairMarkers(f).find((m) => m.layoutId === id),
    f,
  );
};
const native = (level, id) =>
  getFloorMarkers(floors[level]).find((m) => m.sourceIds.includes(id));
const walk = (a, b) => {
  const r = findRoute(graph, a, b, { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return r;
};
const lines = (r, floor, stack) => {
  const matches = getStairRoutePaths(r, floor, 3.6, { stack });
  assert.equal(matches.length, 1);
  return matches[0];
};

for (const s of standardShafts) {
  test(
    s.building +
      "1–4 · each lower and upper portal meets its flight, including the reverse walk and the stacked view",
    () => {
      for (const l of s.links) {
        const i = l.level,
          u = native(i, l.id),
          v = native(i + 1, l.id),
          forward = walk(u, v),
          back = walk(v, u);
        const partial = s.building === "Б" && i === 0;
        for (const r of [forward, back]) {
          assert.deepEqual(
            r.transitions.map((t) => t.sourceEdgeId),
            [l.id],
          );
          assert.deepEqual(
            r.edges.map((e) => e.id),
            [l.id],
          );
          const [a, b] = r.segments.map((k) => k.nodes[0].physicalLevel);
          assert.deepEqual(
            [a, b],
            r === forward ? [i + 1, i + 2] : [i + 2, i + 1],
          );
          const str = r.transitions[0].label;
          assert.ok(str.includes(b + " этаж корпуса " + s.building));
          assert.ok(
            str.includes(
              partial ? "Сверьтесь" : r === forward ? "направо" : "налево",
            ),
          );
          assert.equal(r.distanceMeters, null);
        }
        for (const stack of [false, true]) {
          const [lo, hi] = [floors[i], floors[i + 1]].map((f) => {
            const rise = lines(forward, f, stack),
              fall = lines(back, f, stack);
            assert.deepEqual(fall.points, rise.points.toReversed());
            for (const path of [rise, fall]) {
              const onFloor = path.points.at(path.anchorAtEnd ? -1 : 0);
              assert.ok(
                nearPortal(projection(onFloor), path.sourcePoint),
                path.layoutId,
              );
              assert.ok(same(onFloor[1], 0.21));
            }
            assert.ok(
              rise.points.every(
                (p, j) =>
                  p.every(Number.isFinite) &&
                  (!j || p[1] >= rise.points[j - 1][1]),
              ),
            );
            return rise;
          });
          assert.ok(nearPortal(projection(lo.points[0]), walkStart(s, l)));
          assert.ok(nearPortal(projection(hi.points.at(-1)), l.top));
          if (!stack) continue;
          if (partial) {
            assert.ok(hi.partialArrival);
            assert.equal(lo.status, "conditional-partial-flight");
            assert.ok(same(lo.points.at(-1)[1] - hi.points[0][1], 3.6));
            assert.ok(
              !nearPortal(
                projection(lo.points.at(-1)),
                projection(hi.points[0]),
              ),
            );
          } else {
            assert.equal(hi.points.length, lo.points.length);
            for (const [j, p] of lo.points.entries()) {
              assert.ok(nearPortal(projection(p), projection(hi.points[j])));
              assert.ok(same(p[1] - hi.points[j][1], 3.6));
            }
            // A horizontal turn lies well back from the two sloping runs.
            const turn = lo.points
              .filter((p) =>
                same(
                  p[1],
                  s.building === "Д" && i === 0 ? 0.21 + 3.6 * 0.58 : 2.01,
                ),
              )
              .map((p) => toLocal(s.frame, projection(p)));
            assert.ok(turn.some(([u, v]) => v < 0.18 && u < 0.2));
            assert.ok(turn.some(([u, v]) => v < 0.18 && u > 0.8));
          }
        }
      }
    },
  );
}
test("No walk, usable door or manual pin crosses a broad cell opening. The front landing and all 24 portals remain on solid floor", () => {
  const byFloor = floors.slice(0, 4).map((f) => ({
    cuts: getStairDisplayCutouts(f),
    walls: getStairWalkingBarriers(f),
  }));
  for (const shaft of standardShafts)
    for (const c of shaft.cells) {
      const { cuts, walls } = byFloor[c.level],
        floor = floors[c.level];
      const regions = walls.filter(
        (d) => d.layoutId === c.id || d.layoutId === c.id + ":incoming",
      );
      assert.ok(regions.length >= 1, c.id);
      for (const l of [c.up, c.down].filter(Boolean)) {
        const pos = l === c.up ? walkStart(shaft, l) : l.top;
        assert.ok(!regions.some((r) => pointInLocationPolygon(pos, r)), l.id);
        assert.ok(pickLocationSurface(floor, pos, { cutouts: walls }), l.id);
      }
      if (c.level) {
        const l = model(c.level, c.id);
        assert.deepEqual(l.frame, shaft.frame);
        assert.ok(l.sourceFrame);
        assert.ok(l.standardProfile);
        assert.equal(Boolean(l.incomingDisplay), Boolean(c.up));
        assert.ok(
          cuts.some((d) =>
            pointInLocationPolygon(toPlan(l.frame, [0.5, 0.436]), d),
          ),
          c.id,
        );
        assert.ok(
          !cuts.some((d) =>
            pointInLocationPolygon(toPlan(l.frame, [0.5, 0.86]), d),
          ),
          c.id,
        );
        assert.ok(
          !pickLocationSurface(floor, toPlan(l.frame, [0.5, 0.436]), {
            cutouts: walls,
          }),
        );
        for (const rail of l.rimGuards)
          for (const p of rail.points)
            assert.ok(
              !cuts.some((d) => pointInLocationPolygon(toPlan(l.frame, p), d)),
              c.id + " rim " + p,
            );
      }
      let live = 0;
      for (const e of graph.edges) {
        if (
          !e.eligible ||
          blocked.has(e.id) ||
          !["door", "corridor"].includes(e.kind)
        )
          continue;
        const a = nodes.get(e.from),
          b = nodes.get(e.to);
        if (a.areaId !== c.area && b.areaId !== c.area) continue;
        for (const d of regions)
          assert.equal(
            segmentCrossesSurveyInterior(a.position, b.position, d.points),
            false,
            e.id + " " + c.id,
          );
        live++;
      }
      assert.ok(live >= 2, c.id);
    }
});
test("Г3 WC from Г-213 and back uses the corridor exit and selects the right green door when descending", () => {
  const a = "v-78--floor-1--6ds",
    b = "v-78--floor-2--a4l";
  const view = floors[2],
    d = (n) => view.id + "-door-" + n;
  assert.ok(raw[2].doors.some((q) => q.id === d(242)));
  assert.ok(!view.doors.some((q) => q.id === d(242)));
  assert.ok(view.walls.some((q) => q.sourceDoor?.id === d(242)));
  assert.ok(view.doors.some((q) => q.id === d(240)));
  const orig = original.edges.find((e) => e.id === "v-78:edge:15534");
  assert.ok(orig.eligible);
  assert.equal(graph.edges.find((e) => e.id === orig.id).eligible, false);
  const reverse = walk(b, a);
  assert.match(reverse.transitions[0].label, /через правую зелёную дверь/);
  for (const r of [walk(a, b), reverse]) {
    assert.ok(
      r.horizontalDistanceMeters > 22 && r.horizontalDistanceMeters < 25,
    );
    const ids = r.edges.filter((e) => e.kind === "door").map((e) => e.sourceId);
    assert.ok(
      ids.includes("9u7") && ids.includes("9te") && !ids.includes("9u9"),
    );
    assert.deepEqual(
      r.transitions.map((t) => t.sourceEdgeId),
      ["v-78:edge:20721"],
    );
  }
});
test("mirea 004, 073 and 132 · all three notice-board columns block pins, smoothing, GPS and straight edges", () => {
  const f = floors[2];
  assert.deepEqual(
    f.observedLandings,
    standardLandings.map((l) => l.areaId),
  );
  const guard = createRouteTrackingSurfaceGuard(raw[2]);
  for (const h of standardLandings) {
    assert.equal(f.walls.filter((w) => w.columnId === h.areaId).length, 4);
    assert.ok(pickLocationSurface(raw[2], h.center));
    assert.equal(pickLocationSurface(f, h.center), null);
    const a = h.point([h.x - 1.6, h.z]),
      b = h.point([h.x + 1.6, h.z]);
    assert.ok(guard(a, a) && guard(b, b));
    assert.ok(!guard(a, b));
    assert.ok(!guard(h.center, h.center));
    const affected = graph.edges.filter(
      (e) => nodes.get(e.from).areaId === h.areaId,
    );
    assert.ok(affected.some((e) => e.blockedBy === "observed-foyer-column"));
    for (const edge of affected.filter((e) => e.eligible && !blocked.has(e.id)))
      assert.equal(
        segmentCrossesSurveyInterior(
          nodes.get(edge.from).position,
          nodes.get(edge.to).position,
          h.clearance,
        ),
        false,
        edge.id,
      );
  }
  assert.deepEqual(
    nodes.get("v-78:floor-2:a3i:n4").sourcePosition,
    [98.996, -26.06957],
  );
});
test("Changed cells, doors, graphs or markers cannot inherit a reviewed registration automatically", () => {
  const s = standardShafts[0],
    c = s.cells[2],
    f = structuredClone(raw[2]);
  assert.ok(cellMatches(f, model(c.level, c.id)));
  f.polygons.find((p) => p.id === c.area).points[1][0] += 0.05;
  assert.ok(!cellMatches(f, model(c.level, c.id)));
  const f2 = structuredClone(raw[2]);
  f2.markers.find((m) => m.id === c.up.id).position[1] += 0.15;
  assert.ok(!cellMatches(f2, model(c.level, c.id)));
  const f3 = structuredClone(raw[2]);
  f3.doors.find((d) => d.id.endsWith("-door-240")).a[1] += 0.3;
  assert.ok(
    withStandardLandings(f3).doors.some((d) => d.id.endsWith("-door-242")),
  );
  assert.equal(withStandardLandings(floors[2]), floors[2]);
  const changed = structuredClone(original);
  changed.edges.find((e) => e.id === c.up.id).eligible = false;
  const out = withStandardAccess(changed);
  assert.equal(out.standardStairs[c.down.id], undefined);
  assert.ok(out.edges.find((e) => e.id === "v-78:edge:15534").eligible);
  assert.equal(withCampusAccess(graph), graph);
});

test("The actual open leaves, plinths, boards and timber returns are clear of the active routes and doorway centres", () => {
  const f = floors[2],
    areas = new Map(f.polygons.map((a) => [a.id, a]));
  const localEdges = graph.edges.filter(
    (e) =>
      e.eligible &&
      !blocked.has(e.id) &&
      ["corridor", "door"].includes(e.kind) &&
      nodes.get(e.from)?.floorId === f.id,
  );
  let count = 0;
  const model = {
    box(x, y, z, w, h, d, color, angle = 0) {
      if (y + h / 2 < 0.07) return;
      const u = Math.cos(angle),
        v = Math.sin(angle);
      const points = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [
        x + ((a * w) / 2) * u + ((b * d) / 2) * v,
        z - ((a * w) / 2) * v + ((b * d) / 2) * u,
      ]);
      count++;
      for (const e of localEdges) {
        const a = nodes.get(e.from).position,
          b = nodes.get(e.to).position;
        if (
          Math.min(a[0], b[0]) > x + 3 ||
          Math.max(a[0], b[0]) < x - 3 ||
          Math.min(a[1], b[1]) > z + 3 ||
          Math.max(a[1], b[1]) < z - 3
        )
          continue;
        assert.ok(
          !segmentCrossesSurveyInterior(a, b, points),
          e.id + " block near " + x + "," + z,
        );
      }
      for (const door of f.doors) {
        if (Math.abs(x - door.a[0]) > 3 || Math.abs(z - door.a[1]) > 3)
          continue;
        const center = door.a.map((a, i) => (a + door.b[i]) / 2);
        assert.equal(
          pointInLocationPolygon(center, { points }),
          false,
          door.id,
        );
      }
    },
    shade() {},
    sign() {},
    dot(x, y, z, r, color, turn = 0, d = 0.022) {
      this.box(x, y, z, 2 * r, 2 * r, d, color, turn);
    },
    sphere(x, y, z, r, color) {
      this.box(x, y, z, 2 * r, 2 * r, 2 * r, color);
    },
    round(x, y, z, r, h, color) {
      this.box(x, y, z, 2 * r, h, 2 * r, color);
    },
    beam([x, y, z], [X, Y, Z], w, color) {
      this.box(
        (x + X) / 2,
        (y + Y) / 2,
        (z + Z) / 2,
        Math.hypot(X - x, Z - z) + w,
        Math.abs(Y - y) + w,
        w,
        color,
        -Math.atan2(Z - z, X - x),
      );
    },
  };
  standardFoyers(model, areas, f, () => {});
  assert.ok(count >= 360);
  count = 0;
  standardFoyers(model, new Map(), f, () => {});
  assert.equal(count, 0);
});

test("Б3 · the model and the railing remain on the protected side. The access path and both stair choices stay available", () => {
  const b = standardLandings.find((h) => h.scene === 4);
  const marker = createRouteTrackingSurfaceGuard(raw[2]);
  const fit = read("../../docs/vr-audit/b-lobby-fit");
  assert.equal(fit.baseLayout, b.layoutId);
  for (const p of [
    ...fit.baseEdges,
    ...fit.handrailPosts,
    ...fit.mirrorFront,
    [5.06, 18.16],
    [6.45, 14],
  ]) {
    const pos = b.point(p);
    assert.ok(!marker(pos, pos));
    assert.equal(pickLocationSurface(floors[2], pos), null);
  }
  for (const p of [
    [2.28, 17.32],
    [2.5, 10.77],
    [5.3, 10.49],
    [3.77, 16.18],
  ]) {
    const pos = b.point(p);
    assert.ok(marker(pos, pos));
    assert.ok(pickLocationSurface(floors[2], pos));
  }
  const main = "v-78--floor-2--9yb",
    room = "v-78--floor-2--a1m";
  for (const r of [walk(main, room), walk(room, main)]) {
    assert.equal(r.transitions.length, 0);
    for (const n of ["9qe", "9z8"])
      assert.ok(
        r.edges.some((e) => e.sourceId === n),
        n,
      );
  }
  for (const [id, pattern, door] of [
    [
      "v-78--floor-1--6ce",
      /правую светлую дверь со стороны Б-312.+Спуститесь/,
      "9re",
    ],
    [
      "v-78--floor-3--csu",
      /левую светлую дверь со стороны Б-313.+Поднимитесь/,
      "9ra",
    ],
  ]) {
    const forward = walk(main, id),
      reverse = walk(id, main);
    assert.match(forward.transitions[0].label, pattern);
    assert.ok(forward.edges.some((e) => e.sourceId === door));
    assert.doesNotMatch(reverse.transitions[0].label, /со стороны Б-3/);
  }
});
test("Б3 · recheck the door group and each intermediate node before moving it", () => {
  const b = standardLandings.find((h) => h.building === "Б");
  assert.equal(
    graph.nodes.filter((n) => n.areaId === b.areaId && n.sourcePosition).length,
    5,
  );
  for (const [id] of b.controls) {
    const changed = structuredClone(raw[2]);
    changed.doors.find((d) => d.id === raw[2].id + "-door-" + id).b[0] += 0.3;
    assert.ok(
      !withStandardLandings(changed).observedLandings.includes(b.areaId),
    );
  }
  const changed = structuredClone(original);
  changed.nodes.find((n) => n.id === "v-78:floor-2:a26:n19").position[1] -= 0.4;
  const view = withCampusAccess(changed);
  assert.ok(!view.landingClearance.includes(b.areaId));
  assert.equal(
    view.nodes.filter((n) => n.areaId === b.areaId && n.sourcePosition).length,
    0,
  );
});
