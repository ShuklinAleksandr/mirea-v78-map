import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withAltairFloor, withAltairAccess } from "../src/data/altair.js";
import {
  altairRooms,
  withAltairCatalog,
  primary101,
  vestibule,
} from "../src/data/altair-rooms.js";
import { altairGround } from "../src/data/altair-fixtures.js";
import { altairLabPlan } from "../src/map/altair-labs.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { findPlaces } from "../src/data/place-search.js";
import { presentPlaceIdentity } from "../src/data/place-location.js";

const { graph, floors, rawFloors, places, source } = load("v-86");
const via = (x, y, closed = []) =>
  findNavigationRoute(graph, x, y, {
    floors: rawFloors,
    walkingFloors: floors,
    blockedEdgeIds: closed,
  });
const west = "v-86--floor-3--2xk",
  east = "v-86--floor-3--2xe";
const gates = ["v-86:altair:101", "v-86:edge:2794", "v-86:edge:2795"];
test("86с2 · choose the near side of 101. Losing a door must never move a stop behind it or open a shortcut", () => {
  for (const [i, p] of [vestibule, east, west].entries()) {
    for (const reverse of [false, true]) {
      const join = (closed) =>
        reverse ? via(primary101, p, closed) : via(p, primary101, closed);
      const check = (r, j) => {
        assert.equal(r.ok, true);
        assert.equal(r.segments[0].towerVisit, "Стр. 2 · 1");
        assert.equal(r.edges[reverse ? 0 : r.edges.length - 1].id, gates[j]);
        assert.equal(
          r.graphNodes.filter((n) => n.areaId === primary101).length,
          1,
        );
        if (!reverse)
          assert.match(
            r.steps.at(-1).text,
            j ? /стеклянная дверь/ : /двойная дверь/,
          );
      };
      check(join([]), i);
      for (let j = 0; j < 3; j++)
        check(join(gates.filter((g, t) => t !== j)), j);
      assert.equal(join(gates).ok, false);
    }
  }
  for (const [a, b] of [
    [east, west],
    [west, east],
  ]) {
    const r = via(a, b);
    assert.ok(r.ok && !r.graphNodes.some((n) => n.areaId === primary101));
    assert.equal(via(a, b, ["v-86:edge:2801"]).ok, false);
  }
});
test("86с2 · 109а and 109б share a recess, not a threshold. Preserve their side in the last instruction", () => {
  for (const [n, g, other, side] of [
    [386, 2810, 2814, /дверь справа/],
    [402, 2814, 2810, /дальняя дверь/],
  ]) {
    const dest = "v-86-floor1-area-" + n;
    const r = via(vestibule, dest, ["v-86:edge:" + other]);
    assert.equal(r.ok, true);
    assert.match(r.steps.at(-1).text, side);
    for (const gate of [2800, g])
      for (const [a, b] of [
        [vestibule, dest],
        [dest, vestibule],
      ])
        assert.equal(via(a, b, ["v-86:edge:" + gate]).ok, false);
  }
});
function walkable(level, rooms, plan) {
  const f = floors[level];
  assert.ok(f.altairRooms);
  const lines = plan(f);
  assert.ok(lines.length % 6 === 0 && lines.every(Number.isFinite));
  assert.equal(plan(rawFloors[level]), null);
  for (const r of rooms) {
    const p = f.polygons.find((a) => a.id === r.id);
    assert.ok(p.altairIdentity);
    for (const fixture of r.fixtures) {
      assert.ok(f.fixedObstacles.includes(fixture));
      assert.ok(
        fixture.points.every((q) => inside(q, p)),
        r.id + " " + fixture.type,
      );
    }
    const nodes = graph.nodes.filter((n) => n.areaId === r.id);
    const net = new Map(nodes.map((n) => [n.id, []]));
    for (const n of nodes) assert.ok(inside(n.position, p), n.id);
    const pts = new Map(nodes.map((n) => [n.id, n.position]));
    for (const e of graph.edges) {
      if (!e.eligible || !net.has(e.from) || !net.has(e.to)) continue;
      const a = pts.get(e.from),
        b = pts.get(e.to);
      assert.ok(e.bidirectional);
      for (const q of r.fixtures)
        assert.equal(crosses(a, b, q.points), false, e.id + " " + q.type);
      net.get(e.from).push(e.to);
      net.get(e.to).push(e.from);
    }
    const reachable = new Set([graph.rooms[p.id].nodeId]);
    for (const id of reachable)
      for (const next of net.get(id)) reachable.add(next);
    assert.equal(reachable.size, nodes.length, p.label);
  }
}
test("86с2 · all 7 laboratory aisles are connected, clear of the chamber inside 101, solid furniture and piers", () => {
  walkable(1, altairGround, altairLabPlan);
  assert.equal(floors[1].walls.filter((w) => w.altairGlass).length, 14);
  const gates = floors[1].doors.filter(
    (d) =>
      d.id.startsWith("v-86-floor1-door-") &&
      [229, 233, 235, 241].includes(+d.id.split("-").at(-1)),
  );
  assert.equal(gates.length, 4);
  for (const d of gates) {
    assert.ok(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) > 1.4);
    for (const [i, x] of d.a.entries())
      assert.ok(
        Math.abs(
          x + d.b[i] - d.sourceEndpoints[0][i] - d.sourceEndpoints[1][i],
        ) < 0.0001,
      );
  }
});
test("86с2 · protect the source identity on both sides. A changed floor cannot silently keep an old alias", () => {
  assert.ok(graph.altairRooms && graph.altairLabs);
  const catalog = places.map((r) => presentPlaceIdentity(r));
  const results = (q) => findPlaces(catalog, { query: q }).map((p) => p.id);
  for (const r of altairRooms)
    assert.ok(results("Альтаир " + r.label).includes(r.id), r.label);
  assert.deepEqual(
    new Set(results("Альтаир 109")),
    new Set(["v-86-floor1-area-386", "v-86-floor1-area-402"]),
  );
  for (const q of [
    "Техстанция радиоволновых систем и комплексов",
    "Биохакинг 109а",
    "Юные исследователи",
  ])
    assert.equal(results(q).length, 1, q);
  for (const change of [
    (f) => (f.polygons.find((p) => p.id === primary101).points[0][0] += 0.01),
    (f) => (f.doors.find((d) => d.id.endsWith("door-241")).b[1] -= 0.01),
    (f) => (f.polygons.find((p) => p.id === east).label = "other"),
  ]) {
    const f = structuredClone(rawFloors[1]);
    change(f);
    const next = withAltairFloor(f);
    assert.ok(!next.altairRooms);
    assert.ok(
      !withAltairCatalog(places, [next]).some((r) => r.id === primary101),
    );
  }
  const g = structuredClone(source);
  g.nodes.find((n) => n.id === "v-86:floor-3:2xw:n0").position[0] += 0.11;
  assert.ok(!withAltairAccess(g).altairRooms);
});
