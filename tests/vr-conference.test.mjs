import { routePreviewInfo, routeEstimateLabel } from "../src/ui/next-route.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { routeLandmark } from "../src/data/route-landmark.js";
import {
  withConferenceFloor,
  auditorium,
  platform,
} from "../src/data/conference.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import {
  conferenceLayout,
  conferenceInterior,
  conferencePlan,
  tiers,
} from "../src/map/conference.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
const { graph, floors, rawFloors, places, source } = load("v-78");
const floor = floors[1],
  raw = rawFloors[1];
const find = (f, id) => f.polygons.find((p) => p.id === id);
const room = find(floor, auditorium),
  stage = find(floor, platform);
const main = "v-78--floor-2--9yb",
  edge = "v-78:edge:20735";
const route = (from, to, blocked = [], g = graph) =>
  findNavigationRoute(g, from, to, {
    walkingFloors: floors,
    floors,
    blockedEdgeIds: blocked,
  });

test("Черепаха · one continuous raised lip, no synthetic door, preserved audience and stage navigation points", () => {
  assert.ok(floor.conference && !raw.conference);
  assert.equal(getObservedFloorView(floor), floor);
  const applied = withConferenceFloor(raw);
  assert.equal(withConferenceFloor(raw), applied);
  assert.deepEqual(applied.doors, raw.doors);
  assert.deepEqual(room, find(raw, auditorium));
  assert.deepEqual(
    room.points.slice(60, 161),
    stage.points.slice(18, 119).reverse(),
  );
  const lip = floor.walls.filter((w) => w.source === "conference-apron");
  assert.equal(lip.length, 100);
  for (const [i, w] of lip.entries()) {
    assert.deepEqual(w.a, room.points[60 + i]);
    assert.deepEqual(w.b, room.points[61 + i]);
  }
  for (const p of [room, stage])
    for (const n of graph.nodes.filter((n) => n.areaId === p.id))
      assert.ok(inside(n.position, p));
  for (const q of [room, stage]) {
    const f = structuredClone(raw);
    find(f, q.id).points[0][0] += 0.001;
    assert.equal(withConferenceFloor(f), f);
    assert.equal(conferencePlan(f), null);
  }
  const f = structuredClone(raw);
  f.walls.find((w) => w.a[0] === 88.8696 && w.a[1] === 40.9632).b[0] += 0.01;
  assert.equal(withConferenceFloor(f), f);
});
test("Черепаха · row elevations reproject to the opposite views. Schematic scale is fixed by available floor depth", () => {
  const toY = (delta, h) =>
    1023.5 + (4096 / (2 * Math.PI)) * Math.atan2(h, delta);
  const y319 = [
    1235, 1175, 1131, 1100, 1076, 1056, 1041, 1029, 1018, 1009, 1001, 995,
  ];
  const y320 = [1256, 1277, 1306, 1365, 1476];
  assert.equal(tiers.side.length, y319.length);
  for (const [i, y] of y319.entries())
    assert.ok(
      Math.abs(toY(4.608 + tiers.depth * i, 1.562 - tiers.step * i) - y) < 2,
    );
  for (const [i, y] of y320.entries())
    assert.ok(
      Math.abs(toY(6.378 - tiers.depth * i, 2.339 - tiers.step * i) - y) < 4,
    );
  const { blocks, rails, seats } = conferenceLayout();
  assert.ok(seats.length > 400);
  assert.equal(rails.length, 4);
  const stairs = blocks.filter((b) => b.tread);
  for (const side of [-1, 1]) {
    const up = stairs.filter((b) => b.near[0][0] * side > 0);
    for (const [j, b] of up.entries()) {
      if (!j) continue;
      assert.ok(b.height > up[j - 1].height);
      for (const i of [0, 1])
        assert.ok(
          Math.hypot(...b.near[i].map((x, k) => x - up[j - 1].far[i][k])) <
            1e-6,
        );
    }
  }
});

test("Черепаха · every seat, truss, screen, riser and rail stays inside the two source areas, including the rear lobes", () => {
  const kit = landmarkKit("conference");
  const mesh = conferenceInterior(kit, floor);
  const group = kit.finish();
  group.add(mesh);
  group.updateMatrixWorld(true);
  let n = 0;
  const check = ([x, , z]) =>
    assert.ok(inside([x, z], room) || inside([x, z], stage), [x, z].join(","));
  group.traverse((m) => {
    if (!m.geometry) return;
    const geo = m.geometry.attributes.position;
    const corners = new Map();
    for (let i = 0; i < geo.count; i++) {
      const p = new Vector3().fromBufferAttribute(geo, i);
      corners.set(p.toArray().join(), p);
    }
    for (let i = 0; i < (m.count ?? 1); i++) {
      const t = new Matrix4();
      if (m.isInstancedMesh) m.getMatrixAt(i, t);
      t.premultiply(m.matrixWorld);
      for (const p of corners.values())
        check(p.clone().applyMatrix4(t).toArray());
      n++;
    }
  });
  assert.ok(n > 1900 && n < 2700);
  const outline = conferencePlan(floor);
  for (let i = 0; i < outline.length; i += 3) check(outline.slice(i, i + 3));
  assert.equal(conferenceInterior(kit, { ...floor, stacked: true }), null);
});
test("Черепаха · the main entrance reaches the lower landing only, both ways, even from the unadapted graph", () => {
  for (const g of [source, graph]) {
    assert.equal(findRoute(g, main, auditorium).code, "no-path");
    const r = route(main, auditorium, [], g),
      back = route(auditorium, main, [], g);
    assert.ok(r.ok && r.partial && back.ok && back.partial);
    assert.equal(r.requestedDestination.roomId, auditorium);
    assert.equal(back.requestedOrigin.roomId, auditorium);
    assert.deepEqual(r.end, back.start);
    assert.equal(r.end.floorId, floor.id);
    assert.equal(r.end.endpointKind, "stairs");
    assert.equal(r.nodes.at(-1).areaId, "v-78-floor1-area-480");
    assert.deepEqual(r.end.point, r.transitions.at(-1).targetPoint);
    assert.equal(r.lastLeg.geometryAvailable, false);
    assert.equal(r.steps.at(-1).kind, "manual-entry");
    assert.match(back.firstLeg.directions, /не подтверждён/);
    for (const d of [r, back]) {
      assert.ok(d.edges.some((p) => p.id === edge));
      assert.ok(
        d.nodes.every(
          (p) =>
            ![auditorium, platform, "v-78--floor-1--6je"].includes(p.areaId),
        ),
      );
    }
  }
  const detour = route(main, auditorium, [edge]);
  assert.ok(
    detour.ok && detour.partial && !detour.edges.some((e) => e.id === edge),
  );
  assert.equal(
    routeLandmark(
      { ...graph, source: { ...graph.source, geometrySha256: {} } },
      auditorium,
    ),
    null,
  );
  const both = route("v-78--floor-0--203", auditorium);
  assert.ok(both.partial && both.firstLeg && both.lastLeg);
  const index = places.map((p) => presentPlaceIdentity(p));
  for (const query of [
    "конгресс-центр",
    "Черепаха",
    "купольный зал",
    "иммерсивный зал",
  ]) {
    const p = findPlaces(index, { query })[0];
    assert.equal(p?.id, auditorium);
    assert.match(placeDescription(p), /Проход из холла в зал не подтверждён/);
  }
});

test("Directions for a locker, a clinic on Stromynka or the conference hall must not point to Л-036", () => {
  for (const [to, expected] of [
    [auditorium, /Черепаха/],
    ["v-78--floor-0--22k", /Физкультурный зал/],
    ["v-78--floor-0--23t", /Физкультурный зал/],
  ]) {
    const r = route(main, to);
    const card = routePreviewInfo(r);
    assert.match(card.summary, expected);
    assert.doesNotMatch(
      JSON.stringify(card) + routeEstimateLabel(r),
      /Л-036|К-8/,
    );
    assert.equal(card.note, r.lastLeg.directions);
  }
  const s = load("s-20");
  const other = findNavigationRoute(
    s.graph,
    "s-20--floor-0--11j",
    "s-20--floor-0--11l",
    { floors: s.floors },
  );
  const card = routePreviewInfo(other);
  assert.match(card.summary, /Медпункт 103/);
  assert.doesNotMatch(
    JSON.stringify(card) + routeEstimateLabel(other),
    /Л-036|К-8/,
  );
});

test("The sole unmapped leg is not a successful walk between aliases of the same portal", () => {
  const right = "photo-stair:v-78-floor1-user-stair-entrance-right";
  const via = routeLandmark(graph, auditorium).landing;
  for (const from of [right, via]) {
    for (const [a, b, pattern] of [
      [from, auditorium, /до зала «Черепаха»/],
      [auditorium, from, /От зала «Черепаха»/],
    ]) {
      const r = route(a, b);
      assert.equal(r.ok, false);
      assert.equal(r.code, "no-path");
      assert.equal(r.reason, "only-unmapped-leg");
      assert.match(r.message, pattern);
      assert.equal(r.segments, undefined);
      assert.equal(r.distanceMeters, undefined);
    }
  }
  assert.equal(route(right, right).code, "same-place");
  assert.notEqual(route(main, auditorium).reason, "only-unmapped-leg");
});

test("The short link to Л-036 is uncharted only when it is the entire walk. No fabricated arrival or opening", () => {
  const { graph: g, rawFloors: plans } = load("v-86");
  const hz = "v-86--floor-0--hz";
  const { landing } = routeLandmark(g, hz);
  const trip = (a, b) =>
    findNavigationRoute(g, a, b, { floors: plans, walkingFloors: plans });
  const direct = trip(landing, hz),
    reverse = trip(hz, landing);
  for (const result of [direct, reverse]) {
    assert.equal(result.code, "no-path");
    assert.equal(result.reason, "only-unmapped-leg");
    assert.equal(result.segments, undefined);
    assert.match(result.message, /Л-036/);
  }
  assert.match(direct.message, /справа/);
  assert.doesNotMatch(reverse.message, /справа/);
  assert.equal(trip("v-86--floor-3--2ni", hz).partial, true);
});
