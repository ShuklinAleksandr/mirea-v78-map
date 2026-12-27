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
import { getJSON } from "../src/data/client.js";
import {
  withSportsPassageFloors,
  sportsGallery,
  SPORTS_EDGE,
} from "../src/data/sports-passage.js";
import {
  clearance,
  counterI,
  tablesA,
  cafeWaypoint,
} from "../src/data/v78-hall-layout.js";
import { segmentCrossesSurveyInterior } from "../src/data/survey-routing.js";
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

// The worker loads archived JSON on its own. Sending the UI's prepared floor
// directly to previewDestination would conceal missing gallery geometry.
async function workerForTest(t) {
  const savedSelf = globalThis.self;
  const messages = [];
  globalThis.self = {
    postMessage: (msg) => messages.push(structuredClone(msg)),
  };
  t.after(() => {
    if (savedSelf === undefined) delete globalThis.self;
    else globalThis.self = savedSelf;
  });
  t.mock.method(
    globalThis,
    "fetch",
    async (url) =>
      new Response(readFileSync(new URL("../public" + url, import.meta.url))),
  );
  await import(
    "../src/data/route-worker.js?test=" + encodeURIComponent(t.name)
  );
  async function send(data) {
    const id = messages.length + 1;
    await self.onmessage({ data: structuredClone({ ...data, id }) });
    assert.equal(messages.at(-1)?.id, id);
    return messages.at(-1).result;
  }
  return {
    preview(floor, point) {
      const { campusId, floorId, kind, roomId } = selection(floor, point);
      assert.equal(roomId, null);
      return send({ pick: { campusId, floorId, kind, point, roomId } });
    },
    route(from, to) {
      return send({
        from,
        to,
        includeGuidance: true,
        walkingFloorIds: floors.map((f) => f.id),
      });
    },
  };
}

test("the route worker accepts both gallery decks in either direction and rejects the flight", async (t) => {
  const worker = await workerForTest(t);
  const [lower, upper] = withSportsPassageFloors(floors);
  const endpoints = [];
  for (const floor of [lower, upper]) {
    const point = floor.sportsPassage.center;
    const { ok, endpoint } = await worker.preview(floor, point);
    assert.ok(ok);
    assert.equal(endpoint.areaId, floor.sportsPassage.id);
    assert.equal(endpoint.label, "Крытый переход");
    assert.match(
      endpoint.caption,
      floor === lower ? /спорткомплекса/ : /Д, 2 этаж/,
    );
    assert.deepEqual(endpoint.location.point, point);
    endpoints.push(endpoint);
    const blocked = await worker.preview(floor, sportsGallery.first);
    assert.equal(blocked.ok, false);
    assert.match(blocked.message, /Сдвиньте/);
    assert.equal(
      (await getJSON("/data/campuses/v-78/" + floor.id + ".json"))
        .sportsPassage,
      undefined,
    );
  }
  for (const [from, to] of [endpoints, endpoints.slice().reverse()]) {
    const result = await worker.route(from, to);
    assert.ok(result.ok && result.hasCheckpoints);
    assert.deepEqual(result.start.point, from.location.point);
    assert.deepEqual(result.end.point, to.location.point);
    assert.deepEqual(
      result.transitions.map((e) => e.sourceEdgeId),
      [SPORTS_EDGE],
    );
    assert.ok(!result.steps.some((step) => step.kind === "turn"));
  }
});

test("the route worker checks the endpoint and the whole connector against Unifood furniture", async (t) => {
  const worker = await workerForTest(t);
  const origin = { campusId: "v-78", id: entrance };
  const floor = floors[1];
  const counter = [counterI.x, counterI.z];
  for (const point of [counter, ...tablesA]) {
    const blocked = await worker.preview(floor, point);
    assert.equal(blocked.ok, false);
    assert.match(blocked.message, /Сдвиньте/);
  }
  const front = await worker.preview(floor, cafeWaypoint.position);
  assert.ok(front.ok);
  const moved = {
    ...front.endpoint,
    location: { ...front.endpoint.location, point: counter },
  };
  for (const [from, to] of [
    [origin, moved],
    [moved, origin],
  ]) {
    const rejected = await worker.route(from, to);
    assert.equal(rejected.code, "location-connector-unavailable");
  }
  const point = [-56.720315, 52.957676];
  const behind = await worker.preview(floor, point);
  assert.ok(behind.ok);
  const footprint = clearance(counterI).points;
  assert.ok(
    segmentCrossesSurveyInterior([-57.356829, 50.390162], point, footprint),
  );
  for (const [from, to] of [
    [origin, behind.endpoint],
    [behind.endpoint, origin],
  ]) {
    const result = await worker.route(from, to);
    assert.ok(result.ok);
    assert.deepEqual(
      (from === origin ? result.end : result.start).point,
      point,
    );
    for (const { floorId, points } of result.segments) {
      if (floorId !== floor.id) continue;
      for (let i = 1; i < points.length; i++)
        assert.ok(
          !segmentCrossesSurveyInterior(points[i - 1], points[i], footprint),
        );
    }
  }
});

test("Д-203 → Г-213 uses the open hall aisle and groups straight cues up to А-209, preserving both stair confirmations, doors, turns and all progress anchors", () => {
  const base = route("v-78--floor-1--6fo", "v-78--floor-1--6ds");
  const steps = withRouteCheckpoints(base).steps;
  const result = withCheckpointCues(base, graph, floors);
  assert.equal(steps.length, 20);
  assert.match(steps[5].text, /2-й этаж корпуса А/);
  assert.match(steps[14].text, /3-й этаж корпуса Г/);
  assert.deepEqual(
    steps.filter((s) => s.wingPassage).map((s) => s.wingPassage.to),
    ["А", "Г"],
  );
  assert.ok(
    base.horizontalDistanceMeters < 380,
    "no detour to the side of the main stair",
  );
  assert.ok(
    !base.segments[1].nodes.some(
      (n) => n.areaId === "v-78-floor2-area-24" && n.kind === "stairs",
    ),
  );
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
    Array(2).fill("checkpoint"),
  );
  for (const [i, s] of result.steps.entries()) {
    if (i < 7 || i > 8) {
      assert.equal(s.walkGroup, undefined);
      continue;
    }
    assert.equal(s.walkGroup.first, 7);
    assert.equal(s.walkGroup.last, 8);
    assert.match(s.text, /около 31 м/);
    const opts = {
      route: result,
      to: result.end,
      guiding: true,
      automatic: true,
      stepIndex: i,
    };
    const manual = nextRouteReadout(opts);
    assert.equal(manual.walk, "По коридору около 60 м");
    assert.equal(manual.distance, "До А-209");
    assert.equal(
      nextRouteReadout({
        ...opts,
        liveProgress: { status: "tracking", distance: 59 },
      }).walk,
      "По коридору ещё 32 м",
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
    c = preview([-31, 4]),
    d = preview([-32, 4]);
  // The old projection on 30042 followed a diagonal through a bench.
  // The closest valid edge at this point is 1.70 m away. Do not move
  // a meeting point more than the allowed 1.5 m.
  assert.equal(d.adjusted, false);
  assert.deepEqual(d.endpoint.location.point, [-32, 4]);
  assert.equal(a.endpoint.label, "У лектория А-6");
  assert.equal(a.endpoint.caption, "Точка на карте · А, 2 этаж");
  assert.equal(b.endpoint.label, "Главный холл");
  assert.equal(c.adjusted, true);
  assert.equal(c.endpoint.areaId, a.endpoint.areaId);
  assert.ok(
    Math.hypot(
      c.endpoint.location.point[0] + 31,
      c.endpoint.location.point[1] - 4,
    ) <= 1.5,
  );
  for (const { endpoint } of [a, b, c, d]) {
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

test("The long А gallery still groups three cues with a lecture hall on the way to А-228", () => {
  const result = withCheckpointCues(
    route("v-78--floor-1--6fo", "v-78--floor-2--9yk"),
    graph,
    floors,
  );
  const cues = result.steps.filter((s) =>
    s.walkGroup?.detail?.includes("лектория А-6"),
  );
  assert.equal(cues.length, 3);
  for (const s of cues) {
    assert.equal(s.walkGroup.meters, 90);
    assert.equal(s.walkGroup.detail, "До А-235, мимо лектория А-6");
    assert.equal(s.kind, "checkpoint");
  }
});
