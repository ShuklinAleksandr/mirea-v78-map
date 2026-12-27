import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pointInLocationPolygon as inside } from "../src/location.js";
import {
  corridorFixtures,
  interiorClearances,
} from "../src/data/v78-hall-layout.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { hallWalkingNodes } from "../src/data/v78-hall-clearance.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { vernadsky78Interior } from "../src/map/vernadsky78-interior.js";

const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + file + ".json", import.meta.url)),
  );
const original = read("routing/v-78");
const floors = [0, 1, 2, 3, 4].map((level) =>
  read("campuses/v-78/v-78-floor" + level),
);
const floor = getObservedFloorView(floors[2]);
const graph = withCampusAccess(original);
const areas = new Map(floor.polygons.map((p) => [p.id, p]));
const fixtures = corridorFixtures(floor);
const areaId = (n) => floor.id + "-area-" + n;
const center = ({ x, z }) => [x, z];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const toLine = ([x, z], a, b) =>
  Math.abs((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) /
  dist(a, b);

test("A gallery recesses have backless benches, with two more on the left of each outgoing link", () => {
  assert.equal(fixtures.length, 71);
  assert.equal(corridorFixtures(floor), fixtures);
  assert.deepEqual(corridorFixtures({ ...floor, source: {} }), []);
  assert.deepEqual(corridorFixtures(floors[1]), []);
  for (const [key, count] of [
    [56, 18],
    [24, 11],
    [29, 26],
  ]) {
    const row = fixtures.filter((f) => f.areaId === areaId(key));
    assert.equal(row.length, count);
    assert.ok(row.every((f) => f.kind === "bench"));
  }
  for (const key of [27, 41, 63, 35]) {
    const id = areaId(key);
    const [, right, left, nearLeft] = areas.get(id).points;
    const link = fixtures.filter((f) => f.areaId === id);
    const seats = link.filter((f) => f.kind === "bench");
    const glass = link.filter((f) => f.kind === "sidelight");
    assert.equal(seats.length, 2);
    assert.equal(glass.length, 2);
    for (const seat of seats)
      assert.ok(toLine(center(seat), left, nearLeft) < 0.36);
    for (const pane of glass)
      assert.ok(toLine(center(pane), left, right) < 0.3);
    const gap =
      dist(center(glass[0]), center(glass[1])) -
      (glass[0].width + glass[1].width) / 2;
    assert.ok(gap > 2.08 && gap < 2.2, id + " opening " + gap);
  }
  for (const { x, z, turn, width, depth, areaId } of fixtures) {
    for (const u of [-width / 2, width / 2])
      for (const v of [-depth / 2, depth / 2]) {
        const corner = [
          x + u * Math.cos(turn) + v * Math.sin(turn),
          z - u * Math.sin(turn) + v * Math.cos(turn),
        ];
        assert.ok(inside(corner, areas.get(areaId)), areaId);
      }
  }
});

test("Seats are low, and only the wing side of the open links gets fixed glazing", () => {
  const boxes = [];
  const noop = () => {};
  const kit = {
    box: (...args) => boxes.push(args),
    shade: noop,
    beam: noop,
    dot: noop,
    sign: noop,
  };
  vernadsky78Interior(kit, new Set([24, 29, 56].map(areaId)), floor, noop);
  assert.ok(boxes.length >= 55);
  assert.ok(boxes.every(([, y, , , height]) => y + height / 2 < 0.5));
  boxes.length = 0;
  vernadsky78Interior(kit, new Set([27, 35, 41, 63].map(areaId)), floor, noop);
  const panes = boxes.filter((args) => args[8] === "glass");
  // Four pairs of short sidelights, plus eight longitudinal ribbons.
  assert.equal(panes.filter((args) => args[3] < 0.75).length, 8);
  assert.equal(panes.filter((args) => args[3] > 8).length, 8);
  assert.equal(panes.length, 16);
});

const obstacles = interiorClearances(floor).map(({ points }) => ({
  points,
  minX: Math.min(...points.map((p) => p[0])),
  maxX: Math.max(...points.map((p) => p[0])),
}));
function clear(p, q) {
  for (const { points, minX, maxX } of obstacles) {
    if (Math.max(p[0], q[0]) < minX || Math.min(p[0], q[0]) > maxX) continue;
    assert.ok(!crosses(p, q, points), p + " to " + q);
  }
}

test("A2 walking lines clear seats and glass while crossing the original door openings", () => {
  const nodes = graph.nodes.filter((n) => n.floorId === floor.id);
  const byId = new Map(hallWalkingNodes(graph, nodes).map((n) => [n.id, n]));
  assert.equal(hallWalkingNodes({ ...graph, source: {} }, nodes), nodes);
  const originalNodes = new Map(nodes.map((n) => [n.id, n]));
  let doors = 0;
  for (const e of graph.edges) {
    if (!e.eligible) continue;
    const a = byId.get(e.from),
      b = byId.get(e.to);
    if (!a || !b) continue;
    clear(a.position, b.position);
    if (e.kind !== "door" || (!a.hallInset && !b.hallInset)) continue;
    doors++;
    for (const n of [a, b]) {
      const p = originalNodes.get(n.id).position;
      assert.ok(toLine(p, a.position, b.position) < 0.001);
      assert.ok(
        dist(p, a.position) + dist(p, b.position) <
          dist(a.position, b.position) + 0.001,
      );
    }
  }
  assert.equal(doors, 4);
});

test("The final simplified walks through Г, В, Б and Д stay clear in both directions", () => {
  const entry = "v-78--floor-2--9yb";
  for (const key of ["a3d", "a1v", "a1m", "a5a"]) {
    const room = "v-78--floor-2--" + key;
    for (const [from, to] of [
      [entry, room],
      [room, entry],
    ]) {
      const route = findNavigationRoute(graph, from, to, {
        floors,
        walkingFloors: floors,
      });
      assert.ok(route.ok && !route.partial, from + " to " + to);
      const walk = route.segments.find((s) => s.floorId === floor.id);
      assert.ok(walk.nodes.some((n) => n.hallInset));
      for (let i = 1; i < walk.points.length; i++)
        clear(walk.points[i - 1], walk.points[i]);
    }
  }
});

test("The long А2 diagonal clears the buffet corner for pins on the path and behind the opposite door", () => {
  const id = "v-78:edge:29571",
    bend = "v-78:floor-2:9zz:buffet-corner",
    room = "v-78--floor-2--a1v";
  const old = original.edges.find((e) => e.id === id);
  assert.ok(old.eligible);
  assert.equal(graph.edges.find((e) => e.id === id).eligible, false);
  assert.equal(
    graph.edges.filter((e) => e.originalSourceEdgeId === id && e.eligible)
      .length,
    2,
  );
  const vertex = graph.nodes.find((n) => n.id === bend);
  assert.ok(inside(vertex.position, areas.get(areaId(24))));
  for (const point of [
    [37.5, -8.2],
    [55, -10.07],
    [63, -11.28],
  ]) {
    const { endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-78",
        floorId: floor.id,
        floorEvidence: "manual",
        point,
        timestamp: 123,
      },
      { now: 123 },
    );
    for (const [a, b] of [
      [endpoint, room],
      [room, endpoint],
    ]) {
      const checked = findNavigationRoute(graph, a, b, {
        floors,
        walkingFloors: floors,
      });
      assert.ok(checked.ok && !checked.partial);
      assert.ok(checked.nodes.some((n) => n.id === bend));
      for (const s of checked.segments) {
        for (const [i, p] of s.points.entries()) {
          if (!i) continue;
          const q = s.points[i - 1];
          clear(p, q);
          if (
            s.nodes[i - 1].areaId === areaId(24) &&
            s.nodes[i].areaId === areaId(24)
          )
            for (let j = 0; j <= 300; j++)
              assert.ok(
                inside(
                  q.map((v, k) => v + ((p[k] - v) * j) / 300),
                  areas.get(areaId(24)),
                ),
              );
        }
      }
      const closed = findNavigationRoute(graph, a, b, {
        floors,
        walkingFloors: floors,
        blockedEdgeIds: [id],
      });
      assert.ok(closed.ok);
      assert.ok(
        !closed.nodes.some(
          (n) => n.id === bend || n.sourceEdgeId?.startsWith(id + ":"),
        ),
      );
    }
  }
});
