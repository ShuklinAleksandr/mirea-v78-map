import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { adjacentDoors } from "../src/data/adjacent-doors.js";
import { withAdjacentDoorOptions } from "../src/data/adjacent-routes.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { nextRouteReadout } from "../src/ui/next-route.js";
import { isDisplayPassage } from "../src/map/room-labels.js";

const data = {};
function campus(id) {
  return (data[id] ??= load(id));
}
function paths(g, floors, a, b, blockedEdgeIds = []) {
  const options = { floors: [], walkingFloors: floors, blockedEdgeIds };
  const direct = findIRouteOptions(g, a, b, options);
  const result = withAdjacentDoorOptions(g, a, b, options, direct);
  return { direct, result, options };
}
const doorIds = (route) =>
  route.edges.filter((e) => e.kind === "door").map((e) => e.id);

for (const [id, count] of [
  ["v-78", 22],
  ["v-86", 6],
  ["s-20", 1],
]) {
  test(
    id +
      " · все пары соседних помещений в обе стороны, включая разные двери при одинаковом номере",
    () => {
      const { graph, rawFloors, places, blocked } = campus(id);
      const pairs = adjacentDoors.filter(([fid]) =>
        fid.startsWith(id + "-floor"),
      );
      assert.equal(pairs.length, count);
      assert.equal(
        new Set(pairs.map(([, a, b]) => [a, b].sort().join("|"))).size,
        count,
      );
      for (const [fid, a, b, al, bl, mid, ids] of pairs) {
        const hallway = fid + "-area-" + mid;
        const floor = rawFloors.find((f) => f.id === fid);
        const area = floor.polygons.find((p) => p.id === hallway);
        assert.equal(isDisplayPassage(area), true);
        assert.notEqual(graph.rooms[hallway]?.kind, "room");
        const [inside, left, right] = ids.map((n) => id + ":edge:" + n);
        for (const [x, y, via] of [
          [a, b, [left, right]],
          [b, a, [right, left]],
        ]) {
          const [from, to] = [x, y].map((k) => places.find((p) => p.id === k));
          const { direct, result } = paths(graph, rawFloors, from, to);
          assert.equal(result.adjacentDoor, true, al + " → " + bl);
          assert.deepEqual(
            result.routeOptions.map((o) => o.id),
            ["corridor", "shared-door"],
          );
          assert.equal(result.routeOptionId, "corridor");
          assert.deepEqual(doorIds(result), via);
          const prepared = withCheckpointCues(result, graph, rawFloors);
          const [{ route: outside }, { route: shared }] = prepared.routeOptions;
          assert.deepEqual(doorIds(outside), via);
          assert.deepEqual(doorIds(shared), [inside]);
          assert.equal(shared.segments, direct.segments);
          assert.equal(shared.edges, direct.edges);
          assert.ok(!direct.adjacentDoor && !direct.routeOptions);
          assert.ok(outside.distanceMeters > shared.distanceMeters);
          assert.deepEqual(
            [...new Set(outside.graphNodes.map((n) => n.areaId))],
            [x, hallway, y],
          );
          for (const route of [outside, shared]) {
            assert.ok(!route.partial && route.ok && !route.transitions.length);
            assert.equal(route.segments.length, 1);
            assert.equal(route.start.roomId, x);
            assert.equal(route.end.roomId, y);
            assert.ok(route.steps.every((s) => s.checkpoint));
            assert.ok(
              route.edges.every((e) => e.eligible && !blocked.has(e.id)),
            );
            const view = nextRouteReadout({
              route,
              to,
              guiding: false,
              stepIndex: 0,
            });
            assert.equal(view.note, route.adjacentNote);
            assert.doesNotMatch(view.meta, /мин/);
            assert.match(view.meta, /м$/);
            if (route === shared) assert.match(view.meta, /менее 1 м/);
          }
          if (inside === "v-78:edge:19664") {
            assert.match(shared.steps[0].text, /Проход не подтверждён/);
            assert.match(shared.adjacentNote, /Проход не подтверждён/);
            assert.doesNotMatch(outside.steps[0].text, /не подтверждён/);
            assert.match(
              result.routeOptions[1].description,
              /уточните на месте/,
            );
          } else if (inside === "v-86:edge:3836") {
            assert.match(outside.steps[0].text, /огнетушителем|белой доски/);
            assert.match(shared.steps[0].text, /весов|высоким цилиндром/);
          } else if (inside === "v-86:edge:3961") {
            assert.match(shared.steps[0].text, /синяя перегородка/);
            assert.match(outside.steps[0].text, /холл у лестницы/);
          }
        }
      }
    },
  );
}

test("A second path must stay in the reviewed hall, with all three openings and original labels intact", () => {
  const { graph, rawFloors } = campus("v-78");
  const [fid, a, b, , , mid, edges, openings] = adjacentDoors[0];
  const floor = rawFloors.find((f) => f.id === fid);
  const { direct, options } = paths(graph, [floor], a, b);
  const unchanged = (g, source, route = direct, from = a, to = b) => {
    assert.equal(
      withAdjacentDoorOptions(g, from, to, { walkingFloors: [source] }, route),
      route,
    );
  };
  unchanged(graph, null);
  unchanged({ ...graph, source: { sha256: "other" } }, floor);
  unchanged(
    {
      ...graph,
      rooms: { ...graph.rooms, [a]: { ...graph.rooms[a], label: "Б-413" } },
    },
    floor,
  );
  unchanged(graph, { ...floor, source: { svgSha256: "other" } });
  for (const id of [a, b, fid + "-area-" + mid]) {
    const polygons = floor.polygons.map((p) =>
      p.id === id ? { ...p, points: p.points.slice(1) } : p,
    );
    unchanged(graph, { ...floor, polygons });
  }
  for (const n of openings) {
    const id = fid + "-door-" + n;
    unchanged(graph, {
      ...floor,
      doors: floor.doors.filter((d) => d.id !== id),
    });
    unchanged(graph, {
      ...floor,
      doors: floor.doors.map((d) =>
        d.id === id ? { ...d, a: [d.a[0] + 0.05, d.a[1]] } : d,
      ),
    });
  }
  unchanged(graph, floor, { ...direct, partial: true });
  unchanged(graph, floor, { ...direct, routeSection: { id: "between" } });
  unchanged(graph, floor, { ...direct, routeOptions: [{}, {}] });
  unchanged(graph, floor, { ...direct, ok: false });
  unchanged(graph, floor, direct, { kind: "user-location", roomId: a });
  unchanged(graph, floor, direct, a, { kind: "user-location", roomId: b });
  for (const n of edges) {
    const closed = "v-78:edge:" + n;
    const { direct: r, result } = paths(graph, [floor], a, b, [closed]);
    assert.equal(result, r);
    assert.ok(!result.edges.some((e) => e.id === closed));
    assert.ok(!result.routeOptions);
  }
  const moved = structuredClone(direct);
  moved.graphNodes.find((n) => n.kind === "door").position[0] += 0.12;
  unchanged(graph, floor, moved);
  const { result } = paths(graph, [floor], a, b);
  const [p, q] = result.segments[0].points.slice(1, 3);
  const centre = p.map((v, i) => (v + q[i]) / 2);
  const wall = {
    id: "temporary",
    width: 0.2,
    a: [centre[0] - 0.45, centre[1]],
    b: [centre[0] + 0.45, centre[1]],
  };
  unchanged(graph, { ...floor, walls: [...floor.walls, wall] });
  assert.equal(options.walkingFloors[0], floor);
});

test("Б-222 → Б-223 через Б-225 не предлагается как обход. Предупреждение у Б-414 сохраняется без плана", () => {
  const { graph, rawFloors } = campus("v-78");
  for (const [x, y] of [
    ["6bg", "6bh"],
    ["6bh", "6bg"],
  ]) {
    const { direct, result } = paths(
      graph,
      rawFloors,
      "v-78--floor-1--" + x,
      "v-78--floor-1--" + y,
    );
    assert.deepEqual(doorIds(direct), ["v-78:edge:8961"]);
    assert.equal(result, direct);
  }
  const { direct, result } = paths(
    graph,
    [],
    "v-78--floor-3--csi",
    "v-78--floor-3--csl",
  );
  assert.equal(result.segments, direct.segments);
  assert.match(result.steps[0].text, /Проход не подтверждён/);
  assert.ok(!result.routeOptions);
});
