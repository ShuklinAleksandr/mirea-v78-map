import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withG309Access } from "../src/data/g309.js";
import { withLectureAccess } from "../src/data/lecture-entrances.js";
import { withRouteCheckpoints } from "../src/map/route-guidance.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { nextRouteReadout } from "../src/ui/next-route.js";
import { previewDestination } from "../src/data/route-destination.js";
import { pickLocationSurface } from "../src/map/location-view.js";
import { passageAreas } from "../scripts/classify-passages.mjs";
import { isDisplayPassage } from "../src/map/room-labels.js";

const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + file + ".json", import.meta.url)),
  );
const graph = withG309Access(withLectureAccess(read("routing/v-78")));
const floors = [0, 1, 2, 3, 4].map((level) =>
  read("campuses/v-78/v-78-floor" + level),
);
const plan = floors[2];
const route = (from, to) =>
  findIRouteOptions(graph, from, to, { floors, walkingFloors: floors });
const entrance = "v-78--floor-2--9yb";
const selection = (floor, point) => ({
  floorId: floor.id,
  campusId: floor.campusId,
  point,
  ...pickLocationSurface(floor, point),
});
const preview = (point) =>
  previewDestination(graph, plan, selection(plan, point), floors);

test("Д-203 → Г-213 groups the three straight cues to А-210, preserving both stair confirmations, doors, turns and all progress anchors", () => {
  const base = route("v-78--floor-1--6fo", "v-78--floor-1--6ds");
  const steps = withRouteCheckpoints(base).steps;
  const result = withCheckpointCues(base, graph, floors);
  assert.equal(steps.length, 21);
  assert.equal(result.segments, base.segments);
  assert.deepEqual(
    result.steps.map((s) => s.checkpoint),
    steps.map((s) => s.checkpoint),
  );
  assert.deepEqual(
    result.steps.map((s) => s.position),
    steps.map((s) => s.position),
  );
  assert.deepEqual(
    result.steps.filter((s) => s.walkGroup).map((s) => s.kind),
    Array(3).fill("checkpoint"),
  );
  for (const [i, s] of result.steps.entries()) {
    if (i < 6 || i > 8) {
      assert.equal(s.walkGroup, undefined);
      continue;
    }
    assert.equal(s.walkGroup.first, 6);
    assert.equal(s.walkGroup.last, 8);
    assert.match(s.text, /около 29 м/);
    const opts = {
      route: result,
      to: result.end,
      guiding: true,
      automatic: true,
      stepIndex: i,
    };
    const manual = nextRouteReadout(opts);
    assert.equal(manual.walk, "По коридору около 90 м");
    assert.equal(manual.distance, "До А-210, мимо лектория А-1");
    assert.equal(
      nextRouteReadout({
        ...opts,
        liveProgress: { status: "tracking", distance: 89 },
      }).walk,
      "По коридору ещё 28 м",
    );
    assert.equal(nextRouteReadout({ ...opts, previewing: true }).walk, null);
  }
  assert.equal(result.steps.filter((s) => s.targetFloorId).length, 2);
  assert.equal(
    steps.some((s) => s.walkGroup),
    false,
  );
  // A junction or a change of wing breaks even an apparently straight edge.
  const changed = structuredClone(base);
  changed.segments[1].nodes[7].building = "Д";
  assert.ok(
    withCheckpointCues(changed, graph, floors).steps.every((s) => !s.walkGroup),
  );
});

test("meeting pins at А-6, in the main hall and slightly off the walking line route both ways without moving their exact approved point", () => {
  const count = [
    graph.nodes.length,
    graph.edges.length,
    Object.keys(graph.rooms).length,
  ];
  const a = preview([-34, 6.8]),
    b = preview([49, 15]),
    c = preview([-32, 4]);
  assert.equal(a.endpoint.label, "У лектория А-6");
  assert.equal(a.endpoint.caption, "Точка на карте · А, 2 этаж");
  assert.equal(b.endpoint.label, "Главный холл");
  assert.equal(c.adjusted, true);
  assert.equal(c.endpoint.areaId, a.endpoint.areaId);
  assert.ok(
    Math.hypot(
      c.endpoint.location.point[0] + 32,
      c.endpoint.location.point[1] - 4,
    ) <= 1.5,
  );
  for (const { endpoint } of [a, b, c]) {
    const result = route(entrance, endpoint);
    assert.equal(result.ok, true);
    assert.equal(result.end.roomId, null);
    assert.deepEqual(result.end.point, endpoint.location.point);
    assert.equal(result.end.label, endpoint.label);
    assert.equal(result.end.floorId, plan.id);
    assert.equal(result.end.endpointKind, "user-location");
    const back = route(endpoint, entrance);
    assert.equal(back.ok, true);
    assert.deepEqual(back.start.point, result.end.point);
  }
  const both = route(a.endpoint, b.endpoint);
  assert.equal(both.ok, true);
  assert.deepEqual(both.start.point, a.endpoint.location.point);
  assert.deepEqual(both.end.point, b.endpoint.location.point);
  assert.deepEqual(
    [graph.nodes.length, graph.edges.length, Object.keys(graph.rooms).length],
    count,
  );
});

test("a pin cannot jump to the other side of a wall, into a room, to a different campus or another source level", () => {
  const room = selection(plan, [-31.8, 12.3]);
  assert.equal(room.room.label, "А-6");
  const p = selection(plan, [-34, 6.8]);
  for (const invalid of [
    null,
    room,
    { ...p, kind: "stairs" },
    { ...p, point: room.point },
    { ...p, point: [NaN, 0] },
    { ...p, point: [5000, 0] },
    { ...p, floorId: floors[1].id },
    { ...p, campusId: "s-20" },
  ])
    assert.equal(previewDestination(graph, plan, invalid, floors).ok, false);
  const x = -34;
  const y = 7.3 + (x + 25.7) * (-5.2 / 14.2);
  assert.equal(preview([x, y + 0.28]).ok, false);
  assert.equal(preview([x, y - 0.55]).ok, true);
  const valid = preview(p.point).endpoint;
  const changed = {
    ...valid,
    location: { ...valid.location, point: room.point },
  };
  assert.equal(route(entrance, changed).ok, false);
  assert.equal(route(entrance, { ...valid, areaId: "other" }).ok, false);
});

test("other campuses accept confirmed walkable points, including a landing on Stromynka and a schematic corridor", () => {
  for (const [campus, point, label] of [
    ["v-86", [26.9315, 29.4725], "У Л-116"],
    ["s-20", [-46.17, -51.273], "У лестницы"],
    ["mp-1", [-59.46, -45.35], "Точка в коридоре"],
  ]) {
    const f = read("campuses/" + campus + "/" + campus + "-floor1");
    const g = read("routing/" + campus);
    const { ok, endpoint } = previewDestination(g, f, selection(f, point), [f]);
    assert.ok(ok, campus);
    assert.equal(endpoint.label, label);
    assert.equal(endpoint.floorId, f.id);
    if (g.units !== "meters") assert.deepEqual(endpoint.location.point, point);
  }
});

test("the corridor tint comes from reproducible through passages, and excludes rooms, closed spaces and the main hall", () => {
  assert.deepEqual(
    passageAreas(),
    JSON.parse(
      readFileSync(new URL("../src/data/passage-areas.json", import.meta.url)),
    ),
  );
  assert.ok(
    isDisplayPassage(plan.polygons.find((a) => a.id === "v-78-floor2-area-56")),
  );
  assert.ok(
    !isDisplayPassage(plan.polygons.find((a) => a.id === "v-78-floor2-area-6")),
  );
  for (const floor of floors)
    for (const room of floor.polygons.filter((p) => p.roomId))
      assert.ok(!isDisplayPassage(room));
});
