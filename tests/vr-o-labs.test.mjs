import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  o203,
  o204,
  oOpenings,
  oLabs,
  withOLabFloor,
  withOLabAccess,
} from "../src/data/o-labs.js";
import {
  o604,
  o607,
  o608,
  withOUpperAccess,
  withOUpperFloor,
  oUpperRooms,
  oUpperDoors,
} from "../src/data/o-upper.js";
import {
  o101,
  o137,
  physicalRooms,
  physicalDoors,
  withPhysicalAccess,
  withPhysicalFloor,
} from "../src/data/o-physical.js";
import { physicalInterior, physicalPlan } from "../src/map/o-physical.js";
import { updateClassroomDetails } from "../src/map/classroom-detail.js";
import { oUpperInterior, oUpperPlan } from "../src/map/o-upper.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { withContactShadows } from "../src/map/interior-furniture.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";
import {
  t216,
  t228,
  tPairDoors,
  tPairRooms,
  withTPairAccess,
  withTPairFloor,
} from "../src/data/t-pair.js";
import {
  catHall,
  catalysisDoors,
  catalysisRooms,
  catalysisSteps,
  withCatalysisFloor,
  withCatalysisAccess,
} from "../src/data/catalysis.js";
import { catalysisInterior, catalysisPlan } from "../src/map/catalysis.js";
import {
  o511,
  o512,
  computersRooms,
  computersDoors,
  withComputersFloor,
  withComputersAccess,
} from "../src/data/o-computers.js";
import { computersInterior, computersPlan } from "../src/map/o-computers.js";
import {
  o225,
  o225a,
  analysisRooms,
  analysisDoors,
  withAnalysisFloor,
  withAnalysisAccess,
} from "../src/data/o-analysis.js";
import { analysisInterior, analysisPlan } from "../src/map/o-analysis.js";
import { tPairInterior, tPairPlan } from "../src/map/t-pair.js";
import { oLabInterior, oLabPlan } from "../src/map/o-labs.js";

const { source, graph, places, rawFloors, floors } = load("v-86");
const raw = rawFloors[2],
  f = floors[2],
  entry = "v-86--floor-3--2ni";

const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const opts = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point, f = floors[2], building = "О") =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: f.id,
      building,
      physicalLevel: f.level,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const path = (a, b, blocked = []) =>
  withCheckpointCues(
    findNavigationRoute(graph, a, b, {
      ...opts,
      blockedEdgeIds: blocked.length
        ? blocked.map((i) => "v-86:edge:" + i)
        : undefined,
    }),
    graph,
    rawFloors,
  );
const words = (r) => r.steps.map((s) => s.text).join(" ");
const doors = (r) =>
  r.edges
    .filter((e) => e.kind === "door")
    .map((e) => Number(e.id.split(":").at(-1)));
const obs = oLabs.flatMap((q) => q.fixtures);

test("Two chemistry labs, one subject and two distinct entrances in search", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  const find = (query) => findPlaces(items, { query });
  for (const q of [
    "основы химического анализа",
    "Химический анализ",
    "Лаборатория основ химического анализа",
  ]) {
    const matches = find(q);
    const found = matches.slice(0, 2);
    assert.deepEqual(
      matches.slice(2).map((p) => [p.label, p.placeEvidence?.inventoryRows]),
      q === "Химический анализ"
        ? [
            ["О-209", "s89"],
            ["О-227", "s90"],
          ]
        : [],
    );
    assert.deepEqual(
      found.map((p) => p.id),
      [o203, o204],
    );
    assert.deepEqual(
      found.map((p) => p.placeEvidence.scene),
      ["itht-175", "itht-159"],
    );
    assert.ok(found.every((p) => p.entranceLandmark && p.building === "О"));
  }
  assert.match(placeDescription(find("Весы")[0]), /четыре места с весами/);
  assert.match(placeDescription(find("о204")[0]), /Пять столов с мойками/);
});

test("The short route uses the shared door in both directions. Its closure makes travellers use their two outer doors", () => {
  for (const [a, b, x, y, trigger, roomHint] of [
    [o203, o204, 3837, 3841, "начала ряда весов", "огнетушителем"],
    [o204, o203, 3841, 3837, "высоким цилиндром", "белой доски"],
  ]) {
    const direct = path(a, b);
    assert.deepEqual(doors(direct), [3836]);
    assert.ok(words(direct).includes(trigger));
    assert.equal(direct.nodes.length, 2);
    assert.ok(
      direct.nodes.every((n) => n.sourceDoorEdgeId === "v-86:edge:3836"),
    );
    const detour = path(a, b, [3836]);
    assert.deepEqual(doors(detour), [x, y]);
    assert.ok(words(detour).includes(roomHint));
    assert.doesNotMatch(words(detour), /боковую/);
    assert.ok(!path(a, b, [3836, x]).ok);
    for (const [u, v] of [
      [entry, a],
      [a, entry],
    ]) {
      const r = path(u, v);
      assert.ok(r.ok && !r.partial);
      assert.ok(!r.nodes.some((n) => n.areaId === b));
      assert.ok(!path(u, v, [x]).ok);
      assert.ok(
        near(
          (a === u ? r.start : r.end).point,
          oOpenings.find((t) => t.edge === "v-86:edge:" + x).centre,
        ),
      );
    }
  }
});

test("Two banks of scales and five sink islands share their visible envelopes with the plan. No ordinary desks enter the rooms", () => {
  const main = createCampusInterior(raw);
  const tags = (key) => obs.filter((o) => o.type === key).length;
  assert.equal(tags("balances"), 2);
  assert.equal(tags("bank"), 5);
  assert.equal(tags("column"), 2);
  assert.equal(tags("hood"), 2);
  for (const id of [o203, o204]) {
    assert.ok(main.userData.observedRoomIds.includes(id));
    assert.ok(!main.userData.roomIds.includes(id));
  }
  assert.equal(oLabPlan(raw), null);
  assert.ok(oLabPlan(f).length > 480 && oLabPlan(f).every(Number.isFinite));
});

const o601 = "v-86--floor-8--6uq",
  o602 = "v-86--floor-8--6ug",
  o603 = "v-86--floor-8--6uk";
const labPlans = [
  {
    level: 2,
    corridor: 66,
    flag: "oAnalysis",
    areaFlag: "oAnalysis",
    building: "О",
    sills: 2,
    reason: "o-analysis",
    ids: [o225, o225a],
    firstDoor: [3840, 3807],
    centres: [
      [-67.32794, 46.50946],
      [-60.29305, 44.91828],
    ],
    removed: 7,
    fixtureCount: 55,
    target: entry,
    minimum: 850,
    renderRoom: analysisInterior,
    rooms: analysisRooms,
    doors: analysisDoors,
    access: withAnalysisAccess,
    plan: withAnalysisFloor,
  },
  {
    level: 5,
    corridor: 31,
    flag: "oComputers",
    areaFlag: "oComputers",
    building: "О",
    sills: 2,
    reason: "o-computers",
    ids: [o511, o512],
    firstDoor: [5385, 5365],
    centres: [
      [-46.783154, 46.489549],
      [-38.07742, 46.649039],
    ],
    removed: 2,
    fixtureCount: 70,
    target: entry,
    minimum: 1500,
    renderRoom: computersInterior,
    rooms: computersRooms,
    doors: computersDoors,
    access: withComputersAccess,
    plan: withComputersFloor,
  },
  {
    level: 2,
    corridor: 187,
    flag: "catalysis",
    areaFlag: "catalysis",
    building: "С",
    sills: 1,
    reason: "catalysis",
    ids: [catHall],
    firstDoor: [3941],
    centres: [[-16.871815, -8.113905]],
    removed: 1,
    fixtureCount: 35,
    target: entry,
    minimum: 779,
    renderRoom: catalysisInterior,
    rooms: catalysisRooms,
    doors: catalysisDoors,
    access: withCatalysisAccess,
    plan: withCatalysisFloor,
    existing: true,
  },
  {
    level: 2,
    corridor: 120,
    flag: "tPair",
    areaFlag: "tPair",
    building: "Т",
    sills: 2,
    reason: "t-pair",
    ids: [t216, t228],
    firstDoor: [3875, 3872],
    centres: [
      [98.94916, 7.54193],
      [99.30476, 10.96412],
    ],
    removed: 3,
    fixtureCount: 38,
    target: entry,
    minimum: 870,
    renderRoom: tPairInterior,
    rooms: tPairRooms,
    doors: tPairDoors,
    access: withTPairAccess,
    plan: withTPairFloor,
  },
  {
    level: 1,
    corridor: 248,
    flag: "oPhysical",
    sills: 2,
    reason: "o-physical",
    ids: [o101, o137],
    firstDoor: [2699, 2698],
    centres: [
      [-38.297, 50.64072],
      [-47.57926, 46.80053],
    ],
    removed: 4,
    fixtureCount: 46,
    target: entry,
    minimum: 1240,
    renderRoom: physicalInterior,
    rooms: physicalRooms,
    doors: physicalDoors,
    access: withPhysicalAccess,
    plan: withPhysicalFloor,
  },
  {
    level: 2,
    corridor: 66,
    flag: "oLabs",
    reason: "o-labs",
    ids: [o203, o204],
    firstDoor: [3837, 3841],
    centres: [
      [-48.47107, 50.25124],
      [-57.21784, 50.1037],
      [-50.36808, 51.4501],
    ],
    removed: 10,
    fixtureCount: 31,
    target: entry,
    minimum: 1400,
    renderRoom: oLabInterior,
    rooms: oLabs,
    doors: oOpenings,
    access: withOLabAccess,
    plan: withOLabFloor,
  },
  {
    level: 6,
    corridor: 3,
    flag: "oUpper",
    reason: "o-upper",
    ids: [o604, o607, o608],
    firstDoor: [5652, 5649],
    centres: [
      [-47.60037, 49.97576],
      [-47.7561, 46.5095],
      [-42.389, 46.01252],
    ],
    removed: 5,
    fixtureCount: 47,
    target: o601,
    minimum: 2100,
    renderRoom: oUpperInterior,
    rooms: oUpperRooms,
    doors: oUpperDoors,
    access: withOUpperAccess,
    plan: withOUpperFloor,
  },
];
for (const {
  level,
  corridor,
  flag,
  building = "О",
  areaFlag = "oLab",
  existing = false,
  sills = 0,
  reason,
  ids,
  firstDoor,
  centres,
  removed,
  fixtureCount,
  target,
  minimum,
  renderRoom,
  rooms: oLabs,
  doors: oOpenings,
  access: withOLabAccess,
  plan: withOLabFloor,
} of labPlans) {
  const raw = rawFloors[level],
    f = floors[level];
  const labs = f.polygons.filter((p) => p[areaFlag]),
    obs = oLabs.flatMap((q) => q.fixtures);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  test(
    building +
      level +
      " " +
      flag +
      " · Openings register together and reject changes to either room, the corridor or a wall stub",
    () => {
      assert.ok(f[flag] && graph[flag]);
      assert.equal(withOLabFloor(f), f);
      assert.equal(withOLabAccess(graph), graph);
      assert.equal(withOLabFloor(raw), withOLabFloor(raw));
      assert.equal(withOLabAccess(source), withOLabAccess(source));
      for (const edit of [
        ...[...ids, f.id + "-area-" + corridor].map(
          (id) => (h) =>
            (h.polygons.find((p) => p.id === id).points[1][1] += 0.001),
        ),
        ...oOpenings.map(
          (t) => (h) => (h.doors.find((d) => d.id === t.id).a[0] += 0.001),
        ),
        ...oOpenings.flatMap((t) => [
          (h) =>
            h.walls.push(
              h.walls.find(
                (w) => near(w.a, t.original[0]) || near(w.b, t.original[0]),
              ),
            ),
          (h) => {
            const w = h.walls.find(
              (w) => near(w.b, t.original[1]) || near(w.a, t.original[1]),
            );
            w[near(w.b, t.original[1]) ? "a" : "b"][1] += 0.001;
          },
        ]),
      ]) {
        const h = structuredClone(raw);
        edit(h);
        assert.equal(withOLabFloor(h), h);
      }
      for (const edit of [
        (g) => (g.source.geometrySha256[f.id] = "other"),
        (g) => (g.rooms[ids.at(-1)].label = "other"),
        (g) =>
          (g.nodes.find((n) => n.id === g.rooms[ids[0]].nodeId).position[1] +=
            0.001),
        ...oOpenings.map(
          (t) => (g) => (g.edges.find((e) => e.id === t.edge).eligible = false),
        ),
        ...oOpenings.map(
          (t) => (g) =>
            (g.nodes.find((n) => n.id === t.ends[1][0]).position[0] += 0.001),
        ),
      ]) {
        const g = structuredClone(source);
        edit(g);
        assert.equal(withOLabAccess(g), g);
      }
    },
  );

  test(
    building +
      level +
      " " +
      flag +
      " · The locations of all doorways agree across the render, tracking surface and graph",
    () => {
      assert.deepEqual(labs.map((p) => p.id).sort(), [...ids].sort());
      const only = withOLabFloor(raw);
      assert.equal(only.walls.length, raw.walls.length);
      // Р removes a wall on 1, Altair 101 splits one on 1. Its two open stairs remove 12 on 2 and two doors plus the partial window of 203 split three.
      assert.equal(f.walls.length, raw.walls.length - (level === 2 ? 9 : 0));
      assert.equal(
        only.walls.filter((w, i) => w !== raw.walls[i]).length,
        existing ? sills : 2 * oOpenings.length + sills,
      );
      assert.equal(
        only.doors.filter((d, i) => d !== raw.doors[i]).length,
        oOpenings.length,
      );
      for (const d of only.doors.filter((d) => d[areaFlag]))
        assert.deepEqual(
          f.doors.find((t) => t.id === d.id),
          d,
        );
      const render = indoorOpenings(f.walls, f.doors, f.id);
      for (const [i, t] of oOpenings.entries()) {
        const d = f.doors.find((d) => d.id === t.id);
        assert.equal(
          d,
          render.doors.find((e) => e.id === t.id),
        );
        if (existing) {
          assert.equal(d.source, "source-svg-door-opening");
          assert.deepEqual([d.a, d.b], t.original);
        } else assert.deepEqual(d.sourceEndpoints, t.original);
        assert.ok(near(t.centre, centres[i]));
        for (const p of [d.a, d.b])
          assert.equal(
            render.walls.filter((w) => near(p, w.a) || near(p, w.b)).length,
            1,
          );
        const pts = t.ends.map(([key, area, original]) => {
          const n = nodes.get(key);
          assert.equal(n.areaId, area);
          assert.deepEqual(n.sourcePosition, original);
          assert.ok(
            inside(
              n.position,
              f.polygons.find((p) => p.id === area),
            ),
          );
          return n.position;
        });
        assert.ok(
          near(
            t.centre,
            pts[0].map((x, i) => (x + pts[1][i]) / 2),
          ),
        );
      }
      const blocked = graph.edges.filter((e) => e.blockedBy === reason);
      assert.equal(blocked.length, removed);
      for (const e of graph.edges) {
        if (e.kind !== "corridor" || !e.eligible) continue;
        const a = nodes.get(e.from),
          b = nodes.get(e.to);
        if (a.walkingAdjustment !== reason && b.walkingAdjustment !== reason)
          continue;
        const [p, q] = [a.position, b.position];
        assert.ok(
          Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - e.distanceMeters) <
            0.00001,
        );
        assert.ok(obs.every((o) => !crosses(p, q, o.points)));
      }
    },
  );

  test(
    building +
      level +
      " " +
      flag +
      " · Every aisle stays connected, including both sides of each column. No pin can start in a workstation",
    () => {
      assert.equal(obs.length, fixtureCount);
      const safe = createRouteTrackingSurfaceGuard(raw);
      for (const r of oLabs) {
        const area = labs.find((a) => a.id === r.id);
        for (const o of r.fixtures) {
          assert.ok(o.points.every((p) => inside(p, area)));
          const p = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
          assert.equal(safe(p, p, r.id), false);
          assert.equal(
            path(pin(p, f, building), target).code,
            "location-connector-unavailable",
            o.type,
          );
        }
        const points = graph.nodes.filter((n) => n.areaId === r.id);
        const component = new Set([graph.rooms[r.id].nodeId]);
        let size;
        do {
          size = component.size;
          for (const e of graph.edges) {
            if (!e.eligible || e.kind !== "corridor" || !e.bidirectional)
              continue;
            if (component.has(e.from)) component.add(e.to);
            if (component.has(e.to)) component.add(e.from);
          }
        } while (component.size > size);
        assert.deepEqual(component, new Set(points.map((n) => n.id)));
        for (const p of r.walk.aisles) {
          const way = path(pin(p, f, building), target);
          assert.ok(way.ok && !way.partial, String(p));
          assert.equal(doors(way)[0], firstDoor[ids.indexOf(r.id)]);
          for (const seg of way.segments.filter((z) => z.floorId === f.id))
            for (let i = 1; i < seg.points.length; i++)
              assert.ok(
                obs.every(
                  (o) => !crosses(seg.points[i - 1], seg.points[i], o.points),
                ),
              );
        }
      }
    },
  );

  test(
    building +
      level +
      " " +
      flag +
      " · All low geometry remains inside fixture outlines. Each opening gets two jambs and one lintel",
    () => {
      const kit = withContactShadows(landmarkKit("O"));
      assert.deepEqual(
        renderRoom(kit, f),
        oLabs.map((q) => q.id),
      );
      const v = new THREE.Vector3(),
        m = new THREE.Matrix4();
      let count = 0,
        jambs = 0;
      kit.finish().traverse((mesh) => {
        if (!mesh.isInstancedMesh || mesh.name === "Тени у пола") return;
        mesh.geometry.computeBoundingBox();
        const { min, max } = mesh.geometry.boundingBox;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          const c = m.elements;
          // Jambs and lintels centred on a shared wall straddle both spaces.
          if (
            oOpenings.some(
              (t) =>
                Math.hypot(t.centre[0] - c[12], t.centre[1] - c[14]) < 0.535 &&
                [0.899, 1.829].some((y) => Math.abs(c[13] - y) < 0.0001),
            )
          ) {
            jambs++;
            continue;
          }
          count++;
          for (const x of [min.x, max.x])
            for (const y of [min.y, max.y])
              for (const z of [min.z, max.z]) {
                v.set(x, y, z).applyMatrix4(m);
                const p = [v.x, v.z];
                assert.ok(
                  labs.some((a) => inside(p, a)),
                  mesh.name + " " + i,
                );
                if (v.y < 0.785)
                  assert.ok(
                    obs.some((a) => inside(p, a)),
                    mesh.name + " " + i,
                  );
              }
        }
      });
      assert.equal(jambs, 3 * oOpenings.length);
      assert.ok(count > minimum);
    },
  );
}

test("The photographed door is О-608. Two classes with the same subject are searchable separately", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  const find = (query) => findPlaces(items, { query });
  for (const query of [
    "наноразмерных систем",
    "поверхностные явления",
    "лаборатория наноразмерных систем и поверхностных явлений",
  ]) {
    const matches = find(query);
    const found = matches.slice(0, 2);
    assert.deepEqual(
      matches.slice(2).map((p) => [p.label, p.placeEvidence?.inventoryRows]),
      query === "поверхностные явления" ? [["О-606", "s119"]] : [],
    );
    assert.deepEqual(
      found.map((p) => p.id),
      [o604, o607],
    );
    assert.deepEqual(
      found.map((p) => p.placeEvidence.scene),
      ["itht-102", "itht-104"],
    );
  }
  assert.equal(find("о607")[0].id, o607);
  const [p] = find("О-608");
  assert.equal(p.id, o608);
  assert.equal(p.label, "О-608");
  assert.equal(p.placeEvidence.scene, "itht-105");
  assert.match(placeDescription(p), /Войдите из коридора в О-607/);
  assert.equal(source.rooms[o608].label, "О-607, О-608");
  assert.deepEqual(
    find("О-602").map((p) => p.entranceLandmark),
    ["Через О-603"],
  );
  const main = createCampusInterior(rawFloors[6]);
  assert.deepEqual(main.userData.observedRoomIds, [o604, o607]);
  for (const id of [o604, o607, o608])
    assert.ok(!main.userData.roomIds.includes(id));
  assert.equal(oUpperPlan(rawFloors[6]), null);
  const lines = oUpperPlan(floors[6]);
  assert.ok(lines.length > 620 && lines.every(Number.isFinite));
  const count = (i, tag) =>
    oUpperRooms[i].fixtures.filter((t) => t.type === tag).length;
  assert.deepEqual(
    ["desk", "teacher", "hood", "board"].map((k) => count(0, k)),
    [11, 1, 1, 1],
  );
  assert.deepEqual(
    ["bank", "column", "hood", "bench"].map((k) => count(1, k)),
    [3, 2, 1, 2],
  );
});

test("The О-604 door faces О-607 directly. Announce the right turn only once the visitor is inside", () => {
  const there = path(o604, o608),
    back = path(o608, o604);
  assert.deepEqual(doors(there), [5652, 5649, 5653]);
  assert.deepEqual(doors(back), [5653, 5649, 5652]);
  assert.match(
    words(there),
    /дверь у экрана.*Войдите в О-607. Внутри поверните направо/,
  );
  assert.doesNotMatch(words(there), /Поверните направо и войдите/);
  assert.match(words(back), /О-608.*серую дверь.*через О-607.*у огнетушителя/);
  assert.equal(there.end.label, "О-608");
  assert.ok(near(there.end.point, oUpperDoors[2].centre));
  assert.ok(near(back.end.point, oUpperDoors[0].centre));
  assert.ok(Math.abs(there.distanceMeters - back.distanceMeters) < 0.00001);
  for (const [a, b] of [
    [o604, o607],
    [o607, o604],
  ]) {
    const r = path(a, b);
    assert.ok(r.ok && !r.partial);
    assert.ok(r.distanceMeters < 3.51 && r.distanceMeters > 3.44);
    assert.doesNotMatch(words(r), /О-608|Поверните/);
  }
});

test("The two sixth-floor suites work in both directions. No inferred entry from the stairs or bypass through another lab", () => {
  for (const [outer, inner, edge, door] of [
    [o607, o608, 5649, 5653],
    [o603, o602, 5648, 5654],
  ]) {
    for (const reverse of [false, true]) {
      const dir = (a, b) => (reverse ? [b, a] : [a, b]);
      const local = path(...dir(outer, inner), [edge]);
      assert.deepEqual(doors(local), [door]);
      assert.equal(
        path(...dir(outer, inner), [door]).reason,
        "only-unmapped-leg",
      );
      const full = path(...dir(o601, inner));
      assert.ok(full.ok && !full.partial);
      assert.deepEqual(
        doors(full),
        reverse ? [door, edge, 5651] : [5651, edge, door],
      );
      if (!reverse && outer === o603)
        assert.match(words(full), /войдите в О-603. Внутренняя дверь слева/i);
      for (const k of [edge, door])
        assert.ok(!path(...dir(o601, inner), [k]).ok);
      const r = path(...dir(entry, inner));
      assert.equal(r.ok, false);
      assert.match(r.message, /6 этажа корпуса О не отмечен выход с лестницы/);
      if (inner === o608) assert.match(r.message, /«О-608»/);
    }
  }
  for (const [a, b] of [
    [o608, o602],
    [o602, o608],
  ]) {
    const r = path(a, b);
    assert.deepEqual(
      doors(r),
      a === o608 ? [5653, 5649, 5648, 5654] : [5654, 5648, 5649, 5653],
    );
    assert.equal(new Set(r.nodes.map((p) => p.floorId)).size, 1);
  }
});

test("Physical chemistry search shows both numbered labs with opposite approaches from the О landing", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of [
    "физхимия",
    "физическая химия",
    "лаборатория физической химии",
  ]) {
    const hits = findPlaces(items, { query });
    assert.deepEqual(
      hits.map((p) => p.id),
      [o101, o137],
    );
    assert.deepEqual(
      hits.map((p) => p.placeEvidence.scene),
      ["itht-021", "itht-028"],
    );
    assert.match(placeDescription(hits[0]), /сразу слева.*бежевые/);
    assert.match(placeDescription(hits[1]), /Справа перед О-136.*голубые/);
  }
  for (const [id, index, out, back, hint] of [
    [o101, 0, "налево", "направо", "белый шкаф"],
    [o137, 1, "направо", "налево", "голубые стены"],
  ]) {
    const t = physicalDoors[index],
      r = path(entry, id),
      rev = path(id, entry);
    assert.ok(near(r.end.point, t.centre) && near(rev.start.point, t.centre));
    assert.ok(words(r).includes(hint));
    assert.ok(r.steps.slice(-2).some((s) => s.text.includes(out)));
    assert.ok(rev.steps.slice(0, 2).some((s) => s.text.includes(back)));
    assert.ok(
      [r, rev].every((q) => q.ok && !q.partial && q.segments.length === 1),
    );
    for (const pair of [
      [entry, id],
      [id, entry],
      [id, index ? o101 : o137],
    ]) {
      const cut = path(...pair, [index ? 2698 : 2699]);
      assert.ok(!cut.ok);
    }
    const next = path(id, index ? o101 : o137);
    assert.deepEqual(doors(next), index ? [2698, 2699] : [2699, 2698]);
    assert.ok(
      next.nodes.every(
        (n) =>
          n.areaId === id ||
          n.areaId === physicalRooms[1 - index].id ||
          n.areaId === "v-86-floor1-area-248" ||
          n.kind === "doorway",
      ),
    );
  }
});
test("The two sides of the physical chemistry corridor keep their distinct window returns, workstations and loose seats", () => {
  const f = floors[1];
  assert.equal(physicalPlan(rawFloors[1]), null);
  assert.ok(physicalPlan(f).every(Number.isFinite));
  assert.equal(f.walls.filter((w) => w.labSill).length, 2);
  const edit = structuredClone(rawFloors[1]);
  const sill = f.walls.find((w) => w.labSill);
  edit.walls.find((w) => near(w.a, sill.a) && near(w.b, sill.b)).b[0] += 0.001;
  assert.equal(withPhysicalFloor(edit), edit);
  const main = createCampusInterior(rawFloors[1]);
  for (const [n, r] of physicalRooms.entries()) {
    const num = (t) => r.fixtures.filter((o) => o.type === t).length;
    assert.equal(num("island"), 4);
    assert.equal(num("hood"), 2);
    assert.equal(num("column"), n ? 2 : 3);
    assert.equal(num("seat"), n ? 2 : 4);
    assert.equal(num("stools"), 6);
    assert.ok(main.userData.observedRoomIds.includes(r.id));
    assert.ok(!main.userData.roomIds.includes(r.id));
  }
  const models = { visible: true, children: [main] };
  for (const [x, z] of [
    [-43, 53],
    [-41, 44],
    [75, 2],
    [8, 56],
  ]) {
    updateClassroomDetails(models, { x, z });
    let triangles = 0,
      batches = 0;
    main.traverse((m) => {
      if (!m.isInstancedMesh) return;
      batches++;
      triangles +=
        (m.count *
          (m.geometry.index?.count || m.geometry.attributes.position.count)) /
        3;
    });
    assert.ok(triangles <= 116000 && batches <= 12);
  }
});
test("At the end window recess in О-101, none of five formerly trapped starts cuts through a return wall", () => {
  for (let z = 54.8835; z < 55.37; z += 0.12) {
    const start = [-37.7699, z];
    const r = path(pin(start, floors[1]), entry);
    assert.ok(r.ok && !r.partial);
    for (const segment of r.segments)
      for (let i = 1; i < segment.points.length; i++) {
        assert.ok(
          physicalRooms[0].fixtures.every(
            (o) => !crosses(segment.points[i - 1], segment.points[i], o.points),
          ),
        );
      }
    assert.equal(doors(r)[0], 2699);
  }
});

test("Т-216 and Т-228 have different sides of approach. Neither closed door can be bypassed from the other room", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const [i, id, number, scene, turn, insideHint] of [
    [0, t216, "Т-216", "itht-191", "налево", "двойная мойка"],
    [1, t228, "Т-228", "itht-193", "направо", "срезан"],
  ]) {
    const other = tPairRooms[1 - i].id,
      edge = i ? 3872 : 3875;
    const [hit] = findPlaces(items, { query: number });
    assert.equal(hit.id, id);
    assert.equal(hit.placeEvidence.scene, scene);
    assert.ok(placeDescription(hit).includes(i ? "монитор" : "двойная мойка"));
    const a = path(entry, id),
      b = path(id, entry),
      c = path(id, other);
    assert.ok([a, b, c].every((r) => r.ok && !r.partial));
    assert.ok(
      near(a.end.point, tPairDoors[i].centre) &&
        near(b.start.point, tPairDoors[i].centre),
    );
    assert.ok(
      a.steps.at(-1).text.includes(turn) &&
        a.steps.at(-1).text.includes(insideHint),
    );
    assert.ok(words(a).includes("почти напротив"));
    assert.ok(words(b).includes("коричневую дверь"));
    assert.ok(a.edges.some((e) => e.id === "v-86:edge:5800"));
    assert.equal(c.segments.length, 1);
    assert.deepEqual(doors(c), i ? [3872, 3875] : [3875, 3872]);
    assert.ok(
      c.nodes.every(
        (n) =>
          [t216, t228, "v-86-floor2-area-120"].includes(n.areaId) ||
          n.kind === "doorway",
      ),
    );
    for (const endpoints of [
      [entry, id],
      [id, entry],
      [id, other],
      [other, id],
    ])
      assert.ok(!path(...endpoints, [edge]).ok);
    assert.ok(path(entry, other, [edge]).ok);
  }
});
test("Т-216 keeps the two basins beside the island. Т-228 has the cut front and a sink on the return", () => {
  const group = createCampusInterior(raw);
  assert.equal(tPairPlan(raw), null);
  assert.ok(tPairPlan(f).length > 540 && tPairPlan(f).every(Number.isFinite));
  assert.equal(f.walls.filter((w) => w.tPairSill).length, 2);
  for (const [i, r] of tPairRooms.entries()) {
    assert.ok(group.userData.observedRoomIds.includes(r.id));
    assert.ok(!group.userData.roomIds.includes(r.id));
    const types = r.fixtures.map((a) => a.type);
    assert.equal(types.filter((x) => x === "chair").length, 5);
    assert.equal(types.filter((x) => x === "wheel").length, i ? 0 : 2);
    assert.equal(types.includes("bevel"), !!i);
    assert.equal(types.includes("sink"), !i);
    assert.equal(types.includes("wash"), !!i);
    const a = r.fixtures.find((o) => o.type === "island"),
      b = r.fixtures.find((o) => o.type === (i ? "bevel" : "sink"));
    assert.ok(
      Math.abs(a.z - b.v) < 0.01 && Math.abs(a.x + a.u - b.x - b.u) < 0.01,
    );
  }
});

test("The inventory number С-227 and the long hall retain separate doors. The inspection platforms never substitute for the С stair", () => {
  const small = "v-86--floor-4--4j4",
    upper = "v-86--floor-5--59w";
  const items = places.map((p) => presentPlaceIdentity(p));
  const find = (query) => findPlaces(items, { query });
  assert.equal(find("УНЦ катализа")[0].id, small);
  assert.equal(find("С227")[0].id, small);
  assert.equal(find("С227а")[0].id, catHall);
  assert.equal(find("зал с мостками")[0].id, catHall);
  assert.match(
    placeDescription(find("центр катализа")[0]),
    /отдельный вход С-227/,
  );
  for (const id of [entry, small, upper]) {
    for (const [a, b] of [
      [id, catHall],
      [catHall, id],
    ]) {
      const r = path(a, b);
      assert.ok(r.ok && !r.partial);
      assert.match(
        words(r),
        a === catHall
          ? /нишу у рабочего стола/
          : /голубые металлические мостки/,
      );
      if (id === small)
        assert.deepEqual(doors(r), a === small ? [3939, 3941] : [3941, 3939]);
      if (id === upper) assert.match(words(r), /лестнице корпуса С/);
      assert.ok(!path(a, b, [3941]).ok);
    }
  }
  assert.equal(catalysisPlan(raw), null);
  assert.ok(
    catalysisPlan(f).length > 715 && catalysisPlan(f).every(Number.isFinite),
  );
  assert.equal(withCatalysisFloor(floors[3]), floors[3]);
});
test("The return flight turns toward the corridor. Both ends are supported, and the tilted rails fit within the storey", () => {
  const { flights, mid, top, decks } = catalysisSteps;
  assert.ok(Math.abs(mid / top - 0.486) < 0.001);
  const [first, second] = flights;
  assert.deepEqual(
    flights.map((k) => k.risers),
    [9, 10],
  );
  assert.ok(first.end[0] > first.start[0] && first.start[2] === first.end[2]);
  assert.ok(
    second.end[2] < second.start[2] && second.start[0] === second.end[0],
  );
  assert.ok(first.end[2] > second.start[2] && first.end[1] === second.start[1]);
  for (const [x, y, z] of [first.end, second.start, second.end]) {
    assert.ok(
      decks.some(
        ([a, b, c, d, h]) => a <= x && x <= c && b <= z && z <= d && y === h,
      ),
    );
  }
  const group = createCampusInterior(raw);
  assert.ok(group.userData.observedRoomIds.includes(catHall));
  assert.ok(!group.userData.roomIds.includes(catHall));
  const kit = withContactShadows(landmarkKit("С-227а"));
  catalysisInterior(kit, f);
  const models = kit.finish();
  const bounds = new THREE.Box3().setFromObject(models);
  assert.ok(bounds.max.y > 3.32 && bounds.max.y < 3.46);
});

test("The doors to О-511 and О-512 are at opposite ends of their room fronts. Closing either preserves its neighbour only", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  const find = (query) => findPlaces(items, { query });
  assert.deepEqual(
    find("моделирования химико-технологических процессов").map((p) => p.id),
    [o511, o512],
  );
  for (const [i, id, number, scene, side, tint] of [
    [0, o511, 511, "itht-086", "справа", "синими"],
    [1, o512, 512, "itht-090", "слева", "оранжевыми"],
  ]) {
    const other = computersRooms[1 - i].id,
      edge = i ? 5365 : 5385;
    const [hit] = find("компьютерный класс " + number);
    assert.equal(hit.id, id);
    assert.equal(hit.placeEvidence.scene, scene);
    assert.ok(placeDescription(hit).includes(side + " от неё"));
    assert.equal(find(tint + " сиденьями")[0].id, id);
    const a = path(entry, id),
      b = path(id, entry),
      c = path(id, other);
    assert.ok([a, b, c].every((r) => r.ok && !r.partial));
    assert.ok(
      near(a.end.point, computersDoors[i].centre) &&
        near(b.start.point, computersDoors[i].centre),
    );
    assert.ok(words(a).includes("направо") && words(a).includes(tint));
    assert.ok(words(b).includes(side + " от доски"));
    assert.equal(c.segments.length, 1);
    assert.deepEqual(doors(c), i ? [5365, 5385] : [5385, 5365]);
    assert.ok(
      c.nodes.every(
        (n) =>
          [o511, o512, "v-86-floor5-area-31"].includes(n.areaId) ||
          n.kind === "doorway",
      ),
    );
    const q = c.segments[0].points;
    assert.ok(Math.hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) > 8.7);
    for (const pair of [
      [entry, id],
      [id, entry],
      [id, other],
      [other, id],
    ])
      assert.ok(!path(...pair, [edge]).ok);
    assert.ok(path(entry, other, [edge]).ok);
  }
});
test("Each ITHT computer lab has two working aisles and 27 seats. Only the orange room has a pier and an offset pair", () => {
  const group = createCampusInterior(rawFloors[5]);
  assert.equal(computersPlan(rawFloors[5]), null);
  const lines = computersPlan(floors[5]);
  assert.ok(lines.length > 240 && lines.every(Number.isFinite));
  assert.equal(floors[5].walls.filter((w) => w.computerSill).length, 2);
  for (const [i, r] of computersRooms.entries()) {
    assert.ok(group.userData.observedRoomIds.includes(r.id));
    assert.ok(!group.userData.roomIds.includes(r.id));
    const get = (type) => r.fixtures.filter((o) => o.type === type);
    assert.equal(get("seat").length, 27);
    assert.equal(get("spare").length, 1);
    assert.equal(get("seat").filter((s) => !s.index).length, 1);
    assert.equal(get("island").length, 1);
    assert.equal(get("front").length, 1);
    assert.deepEqual(
      get("row").map((o) => o.index.count),
      i ? [6, 6, 2] : [8, 6],
    );
    assert.equal(get("pier").length, i);
    const stack = get("spare")[0];
    assert.ok(i ? stack.v < 1 : stack.z > 4.4);
    if (i)
      assert.ok(Math.abs(get("row")[1].u - get("row")[2].u - 0.233) < 0.001);
  }
});

test("The О-225а approach stays between the hoods and the island. Both ways and both closures use the registered thresholds", () => {
  const hits = places.map((p) => presentPlaceIdentity(p));
  for (const [query, id, scene] of [
    ["физико-химические методы", o225, "itht-167"],
    ["хроматография О225а", o225a, "itht-172"],
  ]) {
    const [p] = findPlaces(hits, { query });
    assert.equal(p.id, id);
    assert.equal(p.placeEvidence.scene, scene);
    assert.equal(p.placeEvidence.confidence, "B");
  }
  const other = o203;
  const a = path(other, o225a),
    b = path(o225a, other);
  assert.deepEqual(doors(a), [3837, 3840, 3807]);
  assert.deepEqual(doors(b), [3807, 3840, 3837]);
  assert.ok(Math.abs(a.distanceMeters - b.distanceMeters) < 0.00001);
  assert.ok(near(a.end.point, analysisDoors[1].centre));
  assert.match(
    words(a),
    /войдите в О-225.*Внутренняя дверь справа.*вытяжных шкафов.*дверь со стеклом/,
  );
  assert.match(words(b), /со стеклом.*вдоль вытяжных шкафов.*серой двери/);
  for (const r of [a, b]) {
    const [segment] = r.segments;
    for (let i = 1; i < segment.points.length; i++)
      for (const room of analysisRooms)
        for (const obj of room.fixtures)
          assert.ok(
            !crosses(segment.points[i - 1], segment.points[i], obj.points),
            obj.type,
          );
    assert.ok(r.nodes.filter((n) => n.areaId === o225).length >= 5);
  }
  for (const [from, to] of [
    [o225, o225a],
    [o225a, o225],
  ]) {
    assert.deepEqual(doors(path(from, to, [3840])), [3807]);
    assert.equal(path(from, to, [3807]).reason, "only-unmapped-leg");
  }
  for (const [from, to] of [
    [entry, o225a],
    [o225a, entry],
  ]) {
    const q = path(from, to, [3807]);
    assert.ok(q.ok && q.partial);
    const p = from === entry ? q.end : q.start;
    assert.equal(p.roomId, o225);
    assert.ok(near(p.point, analysisDoors[0].centre));
    assert.equal(path(from, to, [3840]).code, "no-path");
  }
});
test("The small room at О-225 has its own sink, bookcase and instrument. The long bench in the main room has a cut end", () => {
  const group = createCampusInterior(f);
  assert.equal(analysisPlan(raw), null);
  const lines = analysisPlan(f);
  assert.ok(lines.length > 550 && lines.every(Number.isFinite));
  assert.equal(f.walls.filter((w) => w.analysisSill).length, 2);
  for (const [i, r] of analysisRooms.entries()) {
    assert.ok(group.userData.observedRoomIds.includes(r.id));
    assert.ok(!group.userData.roomIds.includes(r.id));
    const count = (k) => r.fixtures.filter((o) => o.type === k).length;
    assert.equal(count("hood"), i ? 1 : 4);
    assert.equal(count("pier"), i ? 0 : 2);
    assert.equal(count("basin"), 1);
    assert.equal(count("island"), 1 - i);
    assert.equal(count("sinkEnd"), 1 - i);
    assert.equal(count("instrument"), i);
    assert.equal(count("book"), i);
  }
});
