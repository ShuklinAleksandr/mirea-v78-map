import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { getMapStairMarkers, resolveStairTarget } from "../src/map/stairs.js";
import { getFloorMarkers } from "../src/data/utils.js";
import { towerTransition } from "../src/data/itht-towers.js";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { findPlaces, siteStairQuery } from "../src/data/place-search.js";
import {
  placeLocation,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const { graph, floors, rawFloors, places } = load("v-86");
const ref = (n) => "v-86:edge:" + n;
const room = (s) =>
  typeof s === "string" ? places.find((p) => p.id.endsWith("--" + s)) : s;
const route = (from, to, blocked = []) =>
  withCheckpointCues(
    findNavigationRoute(graph, room(from), room(to), {
      floors: rawFloors,
      walkingFloors: rawFloors,
      blockedEdgeIds: blocked.map(ref),
    }),
    graph,
    rawFloors,
  );
const portals = floors
  .flatMap((f) => getMapStairMarkers(f))
  .filter((m) => m.siteId);
const byFloor = (number, level) =>
  portals.find((m) => m.siteId === number && m.level === level);
const visits = (r) => r.segments.map((s) => s.towerVisit);
const text = (r) => r.steps.map((s) => s.text).join(" / ");
const entrances = (r) => r.transitions.map((t) => t.siteStep);

test("Nine local links have one sign per direction. Each sign opens the correct plan and routes to its own landing", () => {
  assert.equal(portals.length, 18);
  assert.equal(new Set(portals.map((m) => m.shaftId)).size, 8);
  assert.deepEqual(
    [...new Set(portals.map((m) => m.siteId))].sort(),
    [5785, 5786, 5787, 5788, 5789, 5792, 5795, 5796, 5798],
  );
  for (const a of portals) {
    const from = floors[a.level],
      to = floors.find((f) => f.id === a.targetFloorId);
    assert.ok(
      inside(
        a.center,
        from.polygons.find((p) => p.id === a.localLanding),
      ),
    );
    assert.equal(a.stairDirection, to.level - from.level);
    const b = resolveStairTarget(a, from, to, a.targets[0]);
    assert.equal(a.siteId, b.siteId);
    assert.equal(a.sourceId, b.sourceId);
    assert.equal(resolveStairTarget(b, to, from, b.targets[0]).id, a.id);
    assert.equal(placeLocation(a, from).summary, a.siteLocation);
    const r = route(a, b);
    assert.ok(r.ok && !r.partial);
    assert.deepEqual(entrances(r), [a.siteId]);
    assert.equal(r.transitions[0].stairDirection, a.stairDirection);
    assert.match(r.transitions[0].arrivalLabel, /^(С|От |Из )/u);
    assert.ok(
      r.transitions[0].mapLabel.startsWith(a.stairDirection === 1 ? "↑" : "↓"),
    );
    assert.equal(r.end.label, b.siteLocation);
    assert.equal(r.start.label, a.siteLocation);
    assert.doesNotMatch(text(r), /undefined|на уровень \d плана/i);
  }
  assert.equal(
    new Set(
      portals
        .filter((m) => m.localLanding.endsWith("-405"))
        .map((m) => m.localCluster),
    ).size,
    3,
  );
  assert.notEqual(byFloor(5786, 0).localCluster, byFloor(5789, 0).localCluster);
  assert.equal(byFloor(5785, 1).localCluster, byFloor(5798, 1).localCluster);
});

test("The two archived vestibule endpoints still open the split stair models and do not replace their handoffs", () => {
  for (const i of [0, 1]) {
    const a = getFloorMarkers(rawFloors[i]).find((m) => m.siteId === 5784);
    const b = resolveStairTarget(
      a,
      rawFloors[i],
      rawFloors[1 - i],
      a.targets[0],
    );
    assert.equal(b.id, "photo-stair:v86-vestibule-" + (1 - i));
    const r = route(a, b);
    assert.equal(r.transitions[0].geometryStatus, "itht-vestibule");
    assert.equal(r.transitions[0].siteStep, undefined);
  }
});

test("Marker and route registration both reject changed ends. Identical rooms do not license swapping portals", () => {
  for (const m of portals) {
    const f = rawFloors[m.level];
    const changed = {
      ...f,
      transitions: f.transitions.map((t) =>
        t.sourceId === m.sourceId ? { ...t, targetPosition: [0, 0] } : t,
      ),
    };
    assert.ok(!getFloorMarkers(changed).some((t) => t.siteId === m.siteId));
    const edge = graph.edges.find((e) => e.id === ref(m.siteId));
    const from = graph.nodes.find((n) => n.id === edge.from),
      to = graph.nodes.find((n) => n.id === edge.to);
    assert.equal(towerTransition(graph, edge, from, to).siteStep, m.siteId);
    assert.equal(
      towerTransition(
        graph,
        edge,
        { ...from, position: to.position },
        { ...to, position: [0, 0] },
      ),
      null,
    );
    const stale = {
      ...graph,
      source: {
        ...graph.source,
        geometrySha256: { ...graph.source.geometrySha256, [to.floorId]: "old" },
      },
    };
    assert.equal(towerTransition(stale, edge, from, to), null);
  }
});

test("The two visits to floor 1 are distinct. Closing either 200 stair changes the landmark and retains both ends of the passage", () => {
  const journey = ["К·1 → М·1", "Переход", "Стр. 2 · 1", "Стр. 2 · 2"];
  for (const [close, via, name] of [
    [5795, 5796, "104"],
    [5796, 5795, "108"],
  ]) {
    const r = route("2ni", "4jx", [close]),
      back = route("4jx", "2ni", [close]);
    assert.deepEqual(entrances(r), [5789, 5786, via]);
    assert.deepEqual(entrances(back), [via, 5786, 5789]);
    assert.deepEqual(visits(r), journey);
    assert.deepEqual(
      visits(back),
      [...journey].reverse().map((t) => t.split(" → ").reverse().join(" → ")),
    );
    assert.match(
      text(r),
      /М-113.*к строению 2, если проход открыт.*направо к подъёму.*на 1 этаж строения 2/,
    );
    assert.match(
      text(back),
      /в нижний переход к блоку М, если проход открыт.*налево в сторону блока М.*М-113/,
    );
    assert.doesNotMatch(text(r) + text(back), /на уровень \d плана/);
    for (const result of [r, back])
      assert.ok(text(result).includes("со стороны " + name));
    assert.match(text(r), /к двери 200/);
    assert.match(text(back), /к лестнице/);
  }
  assert.match(
    text(route("2ni", "4jx")),
    /направо при выходе с площадки.*направо к двери 200/,
  );
  assert.match(
    text(route("4jx", "2ni")),
    /налево к лестнице.*налево на лестничную площадку/,
  );
  for (const target of ["4k7", "4ka", "4k2"])
    assert.doesNotMatch(text(route("2ni", target)), /к двери 200/);
});

test("The clinic keeps the guide's name and an uncharted last leg. The two Л stairs cannot substitute for each other", () => {
  const r = route("2ni", "hz"),
    back = route("hz", "2ni");
  assert.ok(r.partial && back.partial);
  assert.equal(r.end.label, "Лестница у К-8");
  assert.deepEqual(r.end, back.start);
  assert.deepEqual(entrances(r), [5787]);
  assert.match(
    text(r),
    /к Л-101.*к читальному залу.*перед Л-104.*Л-117.*за Л-116.*Л-021.*по памятке.*Л-036 справа.*не отмечен/,
  );
  assert.match(
    text(back),
    /Л-116.*длинный коридор к Л-104.*к читальному залу.*у Л-101.*к музею/,
  );
  assert.ok(r.segments.at(-1).points.length === 1);
  assert.equal(route("2ni", "hz", [5787]).ok, false);
  const close = route("2ni", "gr");
  assert.deepEqual(entrances(close), [5788]);
  assert.doesNotMatch(text(close), /Л-116|К-8|Л-036/);
  const alternate = route("2ni", "gr", [5788]);
  assert.ok(alternate.ok && !alternate.partial);
  assert.deepEqual(
    alternate.transitions.map((t) => t.geometryStatus),
    ["itht-vestibule"],
  );
  assert.match(text(alternate), /по боковой лестнице.*Л-015/);
  assert.doesNotMatch(text(alternate), /Л-116|К-8|Л-036/);
  assert.equal(route("2ni", "gr", [5788, 5784, 5785]).ok, false);
  const east = route("i8", "4g6"),
    west = route("4g6", "i8");
  assert.deepEqual(entrances(east), [5785, 5798]);
  assert.deepEqual(entrances(west), [5798, 5785]);
  assert.match(text(east), /На той же площадке пройдите к подъёму/);
  assert.match(text(west), /На той же площадке пройдите к спуску/);
});

test("The annex has its own searchable address on two separate levels. Keep public room IDs and no borrowed wing", () => {
  const index = places.map((p) => presentPlaceIdentity(p));
  for (const query of ["строение 2", "86c2", "Вернадского 86с2", "стр. 2"]) {
    const hits = findPlaces(index, { query });
    assert.equal(hits.filter((p) => !p.altairIdentity).length, 16);
    assert.equal(hits.filter((p) => p.altairIdentity).length, 12);
    for (const r of hits) {
      const f = rawFloors[r.level];
      assert.ok(f.polygons.some((p) => p.inset && p.id === r.id));
      assert.ok(!r.building);
      assert.equal(
        placeLocation(r, f).summary,
        "Строение 2 · " + r.level + " этаж",
      );
      assert.deepEqual(presentPlaceIdentity(r, f), r);
    }
  }
  for (const [query, target] of [
    ["Строение 2 200", "4jx"],
    ["108 86с2", "2xe"],
    ["стр. 2 210", "4k7"],
  ])
    assert.deepEqual(
      findPlaces(index, { query }).map((p) => p.id),
      [room(target).id],
    );
  const m = room("4jx");
  for (const stale of [
    { ...m, label: "211" },
    { ...m, floorId: "v-86-floor1" },
    { ...m, building: "К" },
  ])
    assert.equal(presentPlaceIdentity(stale), stale);
  assert.doesNotMatch(placeLocation(m, rawFloors[1]).summary, /Строение 2/);
});

test("The passage and the adjacent К, М and Л stairs can be searched without reclassifying the lecture landings", () => {
  const index = stairSearchRecords(places, rawFloors, "v-86");
  assert.equal(index.length, 62);
  for (const [query, ids] of [
    ["нижний переход", [5786, 5789]],
    ["лестница К-222", [5798]],
    ["лестница Л-116", [5787]],
    ["лестница у Л-101", [5785, 5798]],
    ["лестница у турникетов", [5784]],
    ["лестница строение 2", [5786, 5795, 5796]],
  ]) {
    assert.ok(siteStairQuery(query));
    const hits = findPlaces(index, { query });
    assert.deepEqual([...new Set(hits.map((m) => m.siteId))].sort(), ids);
    assert.equal(hits.length, ids.length * 2);
    for (const m of hits) assert.ok(m.searchSummary.includes(m.siteLocation));
  }
  assert.equal(findPlaces(index, { query: "лестницы корпуса Л" }).length, 4);
  assert.equal(findPlaces(index, { query: "лестница М" }).length, 1);
  assert.equal(findPlaces(index, { query: "лестница К-8" }).length, 4);
});
