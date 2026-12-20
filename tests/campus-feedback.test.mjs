import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Matrix4, Box3 } from "three";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withRouteCheckpoints } from "../src/map/route-guidance.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  placeDescription,
  placeLocation,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { fourthFloorWings, planWings } from "../src/map/physical-floor.js";
import { groupPlacePins, placeBounds } from "../src/map/place-pins.js";
import { createV86Exterior } from "../src/map/vernadsky86.js";
import { createV86Interior } from "../src/map/vernadsky86-interior.js";

const read = (file) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + file + ".json", import.meta.url)),
  );
const plan = (campus, level) =>
  read(`campuses/${campus}/${campus}-floor${level}`);
const index = read("search-index");
const records = index.filter((room) => room.campusId === "v-86");
const display = records.map((room) => presentPlaceIdentity(room));

test("photographed signs add searchable V-86 aliases and descriptions without remapping a door", () => {
  const cases = [
    ["k119", "2np", "К-119 · Туалет М", /Мужской/],
    ["к-120", "2mm", "К-120 · Туалет Ж", /Женский/],
    ["профком", "2nu", "Л-117", /Профсоюзная/],
    ["главный вход", "2ni", "Главный вход", /лестниц/],
  ];
  const floor = plan("v-86", 1);
  for (const [query, suffix, label, text] of cases) {
    const original = records.find((r) => r.id.endsWith("--" + suffix));
    const [room] = findPlaces(display, { query });
    assert.equal(room.id, original.id);
    assert.deepEqual(room.center, original.center);
    assert.equal(room.label, label);
    assert.match(placeDescription(room), text);
    const location = placeLocation(room, floor);
    assert.equal(location.physicalLevel, 1);
    assert.equal(location.locationEvidence.type, "campus-photo");
    assert.deepEqual(presentPlaceIdentity(room, floor), room);
    assert.equal(presentPlaceIdentity(original, plan("v-86", 2)), original);
    const other = { ...original, campusId: "v-78" };
    assert.equal(presentPlaceIdentity(other), other);
  }
  assert.equal(records.find((r) => r.id.endsWith("--2np")).label, "Туалет М");
  assert.equal(findPlaces(display, { query: "туалет" }).length, 14);
});

test("whole-plan buttons use the correct physical storey of every wing, including mixed plans", () => {
  for (const campus of read("manifest").campuses) {
    for (const meta of campus.floors) {
      const source = read(`campuses/${campus.id}/${meta.id}`);
      const levels = meta.buildingLevels;
      const wings = planWings({ ...source, ...meta });
      const names = Object.keys(levels);
      assert.deepEqual(
        wings.map((item) => item.sourceWing).sort(),
        names.length > 1 ? names.sort() : [],
        meta.id,
      );
      for (const { sourcePlanId, sourceWing, center, level } of wings) {
        assert.equal(sourcePlanId, meta.id);
        assert.equal(level, levels[sourceWing]);
        const areas = source.polygons.filter((p) => p.building === sourceWing);
        for (const axis of [0, 1]) {
          const coords = areas.map((p) => p.center[axis]);
          assert.ok(center[axis] >= Math.min(...coords));
          assert.ok(center[axis] <= Math.max(...coords));
        }
      }
    }
  }
});

test("V-78 fourth floor displays only exclusive fourth-floor wings and keeps the original routing plans intact", () => {
  const source = plan("v-78", 3),
    target = plan("v-78", 4);
  const before = JSON.stringify([source, target]);
  const wings = fourthFloorWings(target, [source, target]);
  assert.deepEqual(
    wings.centers.map((c) => c.sourceWing),
    ["Б", "В", "Г", "Д"],
  );
  assert.ok(
    wings.walls.length && wings.doors.length && wings.footprints.length,
  );
  assert.ok(wings.polygons.length >= 100);
  assert.equal(
    new Set(wings.polygons.map((p) => p.id)).size,
    wings.polygons.length,
  );
  for (const p of wings.polygons) {
    assert.equal(p.sourcePlanId, source.id);
    assert.equal(source.buildingLevels[p.sourceWing], 4);
    if (p.building) assert.equal(p.building, p.sourceWing);
    assert.ok(source.polygons.some((q) => q.id === p.id));
    assert.ok(!target.polygons.some((q) => q.id === p.id));
  }
  assert.equal(JSON.stringify([source, target]), before);
  assert.equal(fourthFloorWings(source, [source, target]), null);
  assert.equal(fourthFloorWings(target, []), null);
  assert.equal(fourthFloorWings(plan("v-86", 1), [source]), null);
});

test("pins preserve every place across overlapping plans and reject occluded anchors", () => {
  const items = index.filter(
    (r) => r.campusId === "v-78" && r.kind === "toilet",
  );
  const grouped = groupPlacePins(
    items.map((item, i) => ({ x: 80 + (i % 3), y: 111, item })),
    [],
    250,
    250,
  );
  assert.equal(grouped.length, 1);
  assert.deepEqual(grouped[0].items, items);
  const positions = [
    [23, 60],
    [50, 130],
    [NaN, 40],
    [100, 39],
    [130, 42],
    [159, 40],
    [210, 190],
    [245, 200],
    [67, 236],
  ];
  const groups = groupPlacePins(
    positions.map(([x, y], item) => ({ x, y, item })),
    [{ x: 20, y: 117, w: 20, h: 44 }],
    250,
    250,
  );
  assert.deepEqual(
    groups.map((g) => g.items),
    [[3, 4], [5], [6]],
  );
  assert.equal(placeBounds([]), null);
  assert.deepEqual(placeBounds([{ center: [1, -2] }]), [-6, -9, 8, 5]);
  const [x, z, X, Z] = placeBounds(items);
  assert.ok(
    items.every(
      (r) =>
        x < r.center[0] &&
        X > r.center[0] &&
        z < r.center[1] &&
        Z > r.center[1],
    ),
  );
});

function checkModel(object) {
  let draws = 0,
    instances = 0;
  object.traverse((mesh) => {
    if (!mesh.isMesh) return;
    draws++;
    if (!mesh.isInstancedMesh) return;
    const pose = new Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, pose);
      assert.ok(pose.elements.every(Number.isFinite));
      assert.ok(pose.determinant() > 0);
      instances++;
    }
  });
  assert.ok(draws <= 18, "keep authored landmarks batched");
  assert.ok(instances > 0);
  return { instances, box: new Box3().setFromObject(object) };
}

test("V-86 exterior includes the gate and front stairs with bounded geometry at both quality levels", () => {
  const high = checkModel(createV86Exterior());
  const low = checkModel(createV86Exterior({ detail: false, facades: false }));
  assert.ok(low.instances < high.instances);
  for (const { box } of [low, high]) {
    assert.ok(box.max.z > 110 && box.max.z < 116);
    assert.ok(box.max.y > 25 && box.max.y < 26);
    assert.ok(box.min.x <= -110);
  }
});

test("V-86 furnishings respect the selected floor and remain separate from navigable surfaces", () => {
  for (const level of [0, 1, 2]) {
    const floor = plan("v-86", level);
    const before = JSON.stringify(floor);
    const group = createV86Interior(floor);
    checkModel(group);
    assert.equal(
      Boolean(group.getObjectByName("В-86 · внутренний двор")),
      level === 1,
    );
    const winter = group.getObjectByName("Новогоднее оформление холла");
    if (level <= 1) {
      assert.equal(winter.userData.groundsSeason, "winter");
      assert.equal(winter.visible, false);
      assert.equal(
        winter.getObjectByName("cone-stone").count,
        level === 1 ? 10 : 5,
      );
      assert.ok(group.getObjectByName("Тени у пола").count > 0);
    } else assert.equal(winter, undefined);
    assert.equal(JSON.stringify(floor), before);
  }
  assert.equal(createV86Interior(plan("v-78", 1)), null);
});

test("the V-86 entrance, WC markers and instructions use the same names as the place cards", () => {
  const graph = read("routing/v-86");
  const floors = [plan("v-86", 1)];
  const entrance = records.find((r) => r.kind === "entrance");
  for (const [suffix, code] of [
    ["2np", "К-119"],
    ["2mm", "К-120"],
  ]) {
    const wc = records.find((r) => r.id.endsWith("--" + suffix));
    const trip = (a, b) =>
      withCheckpointCues(
        findIRouteOptions(graph, a, b, { floors, walkingFloors: floors }),
        graph,
        floors,
      );
    const outbound = trip(entrance, wc);
    assert.ok(outbound.ok);
    assert.match(outbound.steps[0].text, /^Начните у главного входа/);
    assert.ok(outbound.end.label.startsWith(code));
    assert.ok(outbound.steps.at(-1).text.includes(code));
    const inbound = trip(wc, entrance);
    assert.equal(inbound.start.label, outbound.end.label);
    assert.ok(inbound.steps[0].text.startsWith(code));
    assert.equal(graph.rooms[wc.id].label, wc.label);
  }
});

test("walking prompts use nearby corridor-side doors, preserving the original itinerary and route alternatives", () => {
  const graph = read("routing/v-86");
  const dest = records.find((r) => r.label === "Л-113");
  const entrance = records.find((r) => r.id.endsWith("--2ni"));
  const floors = [plan("v-86", 1)];
  const trip = findIRouteOptions(graph, entrance, dest, {
    floors,
    walkingFloors: floors,
  });
  assert.equal(trip.ok, true);
  const baseline = withRouteCheckpoints(trip);
  const original = structuredClone(trip.steps);
  const result = withCheckpointCues(
    { ...trip, routeOptions: [{ title: "Основной", route: trip }] },
    graph,
    floors,
  );
  assert.deepEqual(trip.steps, original);
  assert.equal(result.segments, trip.segments);
  assert.deepEqual(result.routeOptions[0].route.steps, result.steps);
  assert.deepEqual(
    result.steps.map((s) => s.position),
    baseline.steps.map((s) => s.position),
  );
  assert.deepEqual(
    result.steps.filter((s) => s.kind !== "checkpoint"),
    baseline.steps.filter((s) => s.kind !== "checkpoint"),
  );
  const cue = result.steps.find((s) => s.landmarkRoomId);
  assert.equal(graph.rooms[cue.landmarkRoomId].label, "Л-107");
  assert.match(cue.text, /около 18 м.*дверь Л-107/);
  const offPlan = withCheckpointCues(trip, graph, [plan("v-86", 2)]);
  assert.ok(offPlan.steps.every((s) => !s.landmarkRoomId));
  assert.match(
    offPlan.steps.find((s) => s.kind === "checkpoint").text,
    /около \d+ м/,
  );
  const noUnits = withCheckpointCues(
    trip,
    { ...graph, units: "pixels" },
    floors,
  );
  assert.deepEqual(noUnits.steps, baseline.steps);
  const none = { ok: false, code: "no-path" };
  assert.equal(withCheckpointCues(none, graph, floors), none);
});
