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
import { oLabInterior, oLabPlan } from "../src/map/o-labs.js";

const { source, graph, places, rawFloors, floors } = load("v-86");
const raw = rawFloors[2],
  f = floors[2],
  entry = "v-86--floor-3--2ni";

const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const opts = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point, f = floors[2]) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: f.id,
      building: "О",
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
    const found = find(q);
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
  const labs = f.polygons.filter((p) => p.oLab),
    obs = oLabs.flatMap((q) => q.fixtures);
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  test(
    level +
      " · The three openings register together and reject changes to either room, the corridor or a wall stub",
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
        (h) =>
          h.walls.push(
            h.walls.find((w) => near(w.a, oOpenings[2].original[0])),
          ),
        (h) =>
          (h.walls.find((w) => near(w.b, oOpenings[2].original[1])).a[1] +=
            0.001),
      ]) {
        const h = structuredClone(raw);
        edit(h);
        assert.equal(withOLabFloor(h), h);
      }
      for (const edit of [
        (g) => (g.source.geometrySha256[f.id] = "other"),
        (g) => (g.rooms[ids[1]].label = "other"),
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
    level +
      " · Two outer doors and one common doorway agree across the render, tracking surface and graph",
    () => {
      assert.deepEqual(labs.map((p) => p.id).sort(), [...ids].sort());
      assert.equal(f.walls.length, raw.walls.length);
      assert.equal(f.walls.filter((w, i) => w !== raw.walls[i]).length, 6);
      assert.equal(f.doors.filter((d, i) => d !== raw.doors[i]).length, 3);
      const render = indoorOpenings(f.walls, f.doors, f.id);
      for (const [i, t] of oOpenings.entries()) {
        const d = f.doors.find((d) => d.id === t.id);
        assert.equal(
          d,
          render.doors.find((e) => e.id === t.id),
        );
        assert.deepEqual(d.sourceEndpoints, t.original);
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
    level +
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
            path(pin(p, f), target).code,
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
          const way = path(pin(p, f), target);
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
    level +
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
      assert.equal(jambs, 9);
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
    const found = find(query);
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
