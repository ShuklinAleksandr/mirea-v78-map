import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { signalPlan } from "../src/map/pirogovskaya-gallery.js";
import {
  lecture502,
  lectureBack,
  museumCases,
} from "../src/data/pirogovskaya-gallery.js";
import { getMapStairMarkers } from "../src/map/stairs.js";
import { withPirogovskayaPlan } from "../src/data/pirogovskaya-navigation.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { getFloorMarkers } from "../src/data/utils.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";

const { graph, floors, rawFloors, places } = load("mp-1");
const raw = rawFloors[5],
  f = floors[5],
  initial = JSON.stringify(raw);
const main = "mp-1-main-entrance",
  museum = "Музей войск связи";
const room = (label) =>
  places.find((p) => p.label === label && p.floorId === f.id);
const options = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "mp-1",
      building: "Б",
      floorId: f.id,
      physicalLevel: 5,
      floorEvidence: "manual",
      timestamp: 1000,
      point,
    },
    { now: 1000 },
  ).endpoint;
const path = (a, b) =>
  withCheckpointCues(
    findRoute(graph, room(a)?.id || a, room(b)?.id || b, options),
    graph,
    floors,
  );
const stops = new Map(graph.nodes.map((n) => [n.id, n]));
const approach = (label) =>
  stops.get(graph.rooms[room(label).id].nodeId).position;

test("The Б5 gallery keeps the archive's building outline, splits only Б-502 and keeps the windows impassable", () => {
  assert.ok(f.signalGallery);
  assert.equal(getObservedFloorView(raw), f);
  assert.equal(withPirogovskayaPlan(f), f);
  assert.ok(
    !withPirogovskayaPlan({
      ...raw,
      source: { ...raw.source, svgSha256: "changed" },
    }).signalGallery,
  );
  const changed = raw.polygons.map((p) =>
    p.id === lecture502 ? { ...p, points: p.points.slice(1) } : p,
  );
  assert.ok(!withPirogovskayaPlan({ ...raw, polygons: changed }).signalGallery);
  const area = ({ points }) =>
    0.5 *
    Math.abs(
      points.reduce((sum, [x, z], i) => {
        const [u, v] = points[(i + 1) % points.length];
        return sum + x * v - z * u;
      }, 0),
    );
  const old = raw.polygons.find((a) => a.id === lecture502);
  const front = f.polygons.find((a) => a.id === lecture502);
  const rear = f.polygons.find((a) => a.id === lecture502 + "-rear");
  assert.ok(Math.abs(area(old) - area(front) - area(rear)) < 1e-6);
  assert.ok(inside(front.center, front) && inside(rear.center, rear));
  assert.ok(
    front.signalClass &&
      rear.kind === "unclassified" &&
      !rear.roomId &&
      !rear.label,
  );
  assert.ok(!graph.rooms[rear.id] && !room("Б-503").hasPolygon);
  assert.deepEqual(
    f.walls.filter((w) => w.source === "signal-gallery").map((w) => [w.a, w.b]),
    [
      [
        [-34.0217, lectureBack],
        [-25.8333, lectureBack],
      ],
    ],
  );
  const sills = f.walls.filter((w) => w.signalSill);
  assert.equal(sills.length, 3);
  for (const w of sills)
    assert.ok(raw.walls.some((x) => x.a === w.a && x.b === w.b));
  const valid = createRouteTrackingSurfaceGuard(raw);
  for (const [a, b] of [
    [
      [-29, 37.5],
      [-29, 38.9],
    ],
    [
      [-36.2, 27.82],
      [-33, 27.82],
    ],
    [
      [-26.5, 26.99],
      [-25.47, 26.99],
    ],
  ])
    assert.equal(valid(a, b), false);
  assert.equal(path(pin([-29, 39]), main).code, "location-area-unavailable");
  assert.equal(JSON.stringify(raw), initial);
});

test("Seven archived numbers and three new sign locations are searchable, selectable and distinct from stairs", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  const markers = getFloorMarkers(f);
  const stairs = getMapStairMarkers(f);
  const signs = places.filter((p) => p.corridorSign);
  assert.equal(signs.length, 10);
  for (const p of signs) {
    const { id, label } = p;
    assert.equal(findPlaces(items, { query: label })[0].id, id, label);
    assert.ok(placeDescription(presentPlaceIdentity(p)).length > 20, label);
    const marker = markers.find((m) => m.id === id);
    assert.ok(marker?.corridorSign && !stairs.some((s) => s.id === id));
    assert.deepEqual(marker.center, p.center);
    assert.ok(
      !p.hasPolygon && !f.polygons.some((a) => a.id === id || a.roomId === id),
    );
    for (const resolve of [resolveSavedMapPlace, resolveSavedRoutePlace]) {
      assert.equal(resolve(id, items, rawFloors, raw).id, id);
      assert.equal(resolve(id, items, floors, f).label, label);
    }
    assert.equal(resolveSavedMapPlace(id, [], rawFloors, raw).label, label);
    assert.ok(graph.rooms[id]?.floorId === f.id);
    if (!id.includes("--room--")) continue;
    const original = raw.polygons.find((a) => a.id === id);
    const archived = f.polygons.find((a) => a.sourceRoomId === id);
    assert.equal(archived.label, null);
    assert.equal(archived.roomId, null);
    assert.deepEqual(archived.points, original.points);
  }
  assert.equal(
    findPlaces(items, { query: "Музей связи" })[0].id,
    room(museum).id,
  );
  assert.equal(findPlaces(items, { query: "Б 512" })[0].id, room("Б-512").id);
  assert.ok(
    markers.filter((p) => p.kind === "stairs").every((p) => !p.corridorSign),
  );
});
test("Both walking directions use the observed signs. Doors without a clear approach remain partial", () => {
  const ordered = [
    [511, 8.3],
    [512, 8.3],
    [510, 10.3],
    [501, 17.84],
    [509, 23.14],
    [508, 26.71],
    [502, 27.82],
    [507, 30.28],
    [506, 39.63],
    [503, 39.63],
    [505, 44.3],
    ["504а", 44.3],
    [504, 46.25],
  ];
  for (const [number, z] of ordered) {
    const label = "Б-" + number;
    assert.deepEqual(approach(label), [-36.2, z], label);
    const a = path(label, main),
      b = path(main, label);
    for (const r of [a, b]) {
      assert.ok(r.ok && r.schematic && r.distanceMeters === null);
      assert.equal(!!r.partial, [503, "504а"].includes(number));
      assert.ok(
        r.edges.some((e) => e.id === "mp-1:e467") &&
          !r.edges.some((e) => e.id === "mp-1:e468"),
      );
    }
    assert.ok(a.steps[0].text.includes(label), label);
    assert.ok(b.steps.at(-1).text.includes(label), label);
  }
  assert.deepEqual(approach(museum), [-32.4, 10.3]);
  assert.match(
    path(main, museum).steps.at(-1).text,
    /музей войск связи.*режим/i,
  );
  assert.match(path(museum, "Б-509").steps[0].text, /входа в музей/);
  assert.match(path("Б-501", "Б-505").steps.at(-1).text, /напротив белой/);
  assert.match(path("Б-505", "Б-502").steps.at(-1).text, /между двумя рядами/);
  for (const [a, b, pattern] of [
    ["Б-511", "Б-512", /Б-511 слева, Б-512 справа/],
    ["Б-503", "Б-506", /Б-503.*витриной/],
    ["Б-504а", "Б-505", /Б-504а.*не подтверждён/],
  ]) {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const r = path(from, to);
      assert.ok(
        r.ok && r.sharedApproach && !r.edges.length && r.steps.length === 1,
      );
      assert.equal(r.steps[0].text, r.approachNote);
      assert.match(r.approachNote, pattern);
      if (a !== "Б-511")
        assert.match((r.firstLeg || r.lastLeg).message, pattern);
    }
  }
});

test("The vitrines, plinths, lintel piers and glazed stair partitions stop both point selection and straight connectors", () => {
  const guard = createRouteTrackingSurfaceGuard(raw);
  const surface = graph.floors[f.id].walkAreas[1];
  assert.equal(museumCases.length, 26);
  assert.deepEqual(f.fixedObstacles, museumCases);
  assert.ok(signalPlan(f).every(Number.isFinite));
  assert.equal(signalPlan(raw), null);
  for (const o of museumCases) {
    const p = [(o.x + o.u) * 0.5, (o.z + o.v) * 0.5];
    assert.equal(guard(p, p), false, o.type);
    if (o.type === "return") continue;
    assert.equal(o.areaId, surface.id);
    assert.ok(inside(p, surface));
    assert.equal(
      path(pin(p), main).code,
      "location-connector-unavailable",
      o.type,
    );
  }
  for (const p of [
    [-36.2, 12.93],
    [-32.4, 10.3],
    [-32.4, 44.3],
    [-36.2, 27.82],
    [-35.8, 46.21],
    [-33.11, 9.12],
    [-33.3, 12.3],
    [-35.88, 8.7],
    [-34.908, 17.75],
    [-37.01, 30.28],
  ]) {
    for (const dest of [main, "Б-504"]) {
      const r = path(pin(p), dest);
      assert.ok(r.ok, JSON.stringify(p));
      for (const s of r.segments.filter((z) => z.floorId === f.id))
        for (let j = 1; j < s.points.length; j++)
          assert.ok(
            !museumCases.some((o) =>
              crosses(s.points[j - 1], s.points[j], o.points),
            ),
            JSON.stringify(p),
          );
    }
  }
  const model = createCampusInterior(f);
  assert.ok(
    model.userData.observedRoomIds.includes(lecture502) &&
      !model.userData.roomIds.includes(lecture502),
  );
  assert.equal(JSON.stringify(raw), initial);
});
