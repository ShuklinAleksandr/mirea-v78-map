import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import {
  iitEdge,
  iitLower,
  iitUpper,
  iitProfile as p,
  withIitAccess,
} from "../src/data/iit-stair.js";
import {
  getMapStairMarkers,
  getStairRoutePaths,
  stairLayoutFor,
  withConfirmedStairSearch,
  getStairDisplayCutouts,
} from "../src/map/stairs.js";
import { createRouteLayer, disposeRouteLayer } from "../src/map/route.js";
import { withRouteCheckpoints } from "../src/map/route-guidance.js";

const read = (path) =>
  JSON.parse(readFileSync(new URL("../public/data/" + path, import.meta.url)));
const source = read("routing/v-78.json");
const floors = [2, 3, 4].map((level) =>
  read("campuses/v-78/v-78-floor" + level + ".json"),
);
const [, lower, upper] = floors;
const graph = withCampusAccess(source);
const hall = "v-78--floor-2--9yb",
  a340 = "v-78--floor-3--crj",
  a341 = "v-78--floor-3--cqy",
  a422 = "v-78--floor-4--dfg",
  a423 = "v-78--floor-4--dgz";
function path(from, to) {
  const r = findRoute(graph, from, to, { walkingFloors: floors });
  assert.ok(r.ok, r.message);
  return withRouteCheckpoints(r);
}
const marker = (floor) =>
  getMapStairMarkers(floor).find((m) => m.sourceIds.includes(iitEdge));
const flight = (route, floor) =>
  getStairRoutePaths(route, floor).find((q) => q.sourceEdgeId === iitEdge);
const near = (x, y) =>
  assert.ok(Math.abs(x - y) < 1e-6, String(x) + " vs " + y);
function same([x, z], [a, b]) {
  near(x, a);
  near(z, b);
}
const xz = ([x, , z]) => [x, z];

test("IIT geometry is tied to exact source portals, keeps both identities and falls back on a new plan", () => {
  const a = marker(lower),
    b = marker(upper);
  assert.equal(a.layoutId, "v-78-floor3-photo-stair-small-straight");
  assert.equal(b.layoutId, "v78-source-floor4-schematic-20756");
  const ascent = stairLayoutFor(a, lower),
    descent = stairLayoutFor(b, upper);
  assert.equal(ascent.pairedLayoutId, descent.id);
  assert.equal(descent.pairedLayoutId, ascent.id);
  assert.deepEqual(descent.frame, ascent.frame);
  assert.equal(ascent.flights.filter((f) => f.branch === "side").length, 2);
  assert.equal(descent.flights.length, 2);
  assert.equal(descent.flights.at(-1).topFraction, 0);
  assert.equal(
    getStairDisplayCutouts(lower).filter((c) => c.layoutId === ascent.id)
      .length,
    0,
  );
  const index = withConfirmedStairSearch([], floors);
  for (const m of [a, b]) {
    assert.equal(m.targets.length, 1);
    assert.equal(m.source, "official-vr-and-plan");
    const selected = index.filter((item) => item.id === m.id);
    assert.equal(selected.length, 1);
    assert.match(selected[0].label, /Стеклянная лестница ИИТ/);
    assert.ok(path(hall, selected[0]).ok);
  }
  const edited = structuredClone(lower);
  edited.transitions.find((m) => m.id === iitEdge).position[1] -= 0.5;
  assert.notEqual(stairLayoutFor(a, edited)?.geometrySource, "iit-glass-stair");
  assert.equal(graph.iitStair, true);
  assert.equal(withCampusAccess(graph), graph);
  const stale = { ...source, source: { ...source.source, geometrySha256: {} } };
  assert.equal(withIitAccess(stale), stale);
  assert.ok(!source.iitStair && !source.nodes.some((n) => n.iitPart));
});

test("The two full renderings differ by exactly one storey and ascent reverses continuously", () => {
  for (const room of [a422, a423]) {
    const up = path(hall, room),
      down = path(room, hall);
    const ascent = flight(up, lower).points,
      arrival = flight(up, upper).points;
    same(xz(ascent[0]), iitLower);
    same(xz(ascent.at(-1)), iitUpper);
    assert.equal(
      !!up.transitions.find((t) => t.sourceEdgeId === iitEdge).iitPartial,
      false,
    );
    assert.deepEqual(flight(down, lower).points, [...ascent].reverse());
    assert.deepEqual(flight(down, upper).points, [...arrival].reverse());
    assert.equal(ascent.length, arrival.length);
    for (const [i, [x, y, z]] of ascent.entries()) {
      same([x, z], xz(arrival[i]));
      near(y - arrival[i][1], 3.6);
      if (i) assert.ok(y >= ascent[i - 1][1] - 1e-7);
    }
    assert.ok(
      ascent.some(
        ([x, , z]) => x === p.centre[0] && Math.abs(z - p.centre[1]) < 1e-6,
      ),
    );
    assert.ok(up.steps.some((s) => /ИИТ.*налево/.test(s.text)));
    assert.ok(down.steps.some((s) => /ИИТ.*направо/.test(s.text)));
  }
});

test("A-340 and A-341 branch under the screen in both directions. No descent to the bottom and back", () => {
  for (const [side, direction] of [
    [a340, "налево"],
    [a341, "направо"],
  ]) {
    const door = side === a341 ? p.entry341 : p.entry340;
    for (const other of [hall, a422, a423]) {
      const to = path(other, side),
        back = path(side, other);
      const leg = (r) => r.segments.find((s) => s.floorId === lower.id);
      const half = other !== hall;
      const nearDoor = leg(to).points;
      same(nearDoor.at(-2), door);
      same(leg(back).points[1], door);
      assert.ok(
        to.steps.some((s) => s.text.includes(direction + " и спуститесь")),
      );
      assert.ok(back.steps.some((s) => s.text.includes("боковым ступеням")));
      for (const r of [to, back]) {
        const points = leg(r).points;
        for (const point of [
          p.aisle,
          p.centre,
          side === a341 ? p.west : p.east,
        ])
          assert.ok(points.some((v) => v[0] === point[0] && v[1] === point[1]));
        assert.equal(
          points.some((v) => v[0] === p.foot[0] && v[1] === p.foot[1]),
          !half,
        );
        const t = r.transitions.find((t) => t.sourceEdgeId === iitEdge);
        assert.equal(t?.iitPartial === true, half);
        if (!half) continue;
        const turn = r === to ? t.targetPoint : t.point;
        same(turn, p.centre);
        const stairs = flight(r, lower).points;
        same(xz(r === to ? stairs.at(-1) : stairs[0]), p.centre);
        assert.ok(stairs.every(([x, y]) => x >= p.centre[0] && y > 1.6));
      }
    }
  }
});

test("Side stairs stay above the slab in 3D, flat in plan and still follow route progress", () => {
  for (const r of [path(a340, a341), path(a341, a340)]) {
    assert.equal(r.transitions.length, 0);
    assert.deepEqual(
      r.segments[0].nodes.filter((n) => n.stairFraction).map((n) => n.iitPart),
      r.start.roomId === a340
        ? ["east", "aisle", "west"]
        : ["west", "aisle", "east"],
    );
    for (const rise of [0, 3.6]) {
      const layer = createRouteLayer(r, lower.id, {
        floorRise: rise,
        floor: lower,
      });
      try {
        const positions = () =>
          layer.group.getObjectByName("Route path").geometry.attributes
            .instanceStart;
        const before = positions();
        const high = rise * p.fraction + 0.31 + (rise ? 0.1 : 0);
        near(
          Math.max(
            ...Array.from({ length: before.count }, (_, i) => before.getY(i)),
          ),
          high,
        );
        layer.setProgress({
          sourceSegmentIndex: 0,
          distance: 2.55,
          length: r.horizontalDistanceMeters,
          position: p.aisle,
        });
        near(positions().getY(0), high);
      } finally {
        disposeRouteLayer(layer);
      }
    }
  }
});
