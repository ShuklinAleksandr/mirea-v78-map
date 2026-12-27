import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { throughSportsAisle } from "../scripts/lib/audit-sports-routes.mjs";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  sportA,
  sportB,
  bayObstacles,
  sportsBayMatches,
} from "../src/data/sports-bays.js";
import {
  HALL_STAIR_EDGE,
  isUpperSportsPlace,
  isLowerSportsPlace,
  fitSportsLandings,
} from "../src/data/sports-stair.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import { placeLocation } from "../src/data/place-location.js";
import {
  withSportsComplexGraph,
  lockerPosition,
  sportsDescription,
} from "../src/data/sports-complex.js";
import { findRoute } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { toPlan, toLocal } from "../src/data/standard-stairs.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { geometryEvidence } from "../src/data/utils.js";
import {
  getStairRoutePaths,
  createStaircase,
  mappedStairLayouts,
  presentStairIdentity,
  getStairDisplayCutouts,
} from "../src/map/stairs.js";
import { stairEndpointCandidates } from "../src/data/stair-routing.js";
import { courtWalls, LARGE_HALL } from "../src/map/sports-interior.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const { graph, floors, source, places } = load("v-78");
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const upper = LARGE_HALL,
  d = "v-78--floor-1--6fv",
  locker = "v-78--floor-0--231";
const options = { floors, walkingFloors: floors };
const model = (f, bay) =>
  mappedStairLayouts(f).find(
    ({ layout: l }) =>
      l?.fitAreaId === bay.levels[f.level].area &&
      l.geometrySource !== "sports-gallery",
  );

function eachVertex(group, callback) {
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.geometry) return;
    const p = o.geometry.attributes.position;
    const a = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      assert.ok([a.x, a.y, a.z].every(Number.isFinite));
      callback([a.x, a.z], a);
    }
    o.geometry.dispose();
    for (const material of [].concat(o.material || [])) material.dispose();
  });
}

test("Спорткомплекс · ПМ 7.1/7.2, both bays are paired, all actual vertices and upper cuts fit their own cells", () => {
  for (const bay of [sportA, sportB]) {
    for (const f of floors.slice(0, 2)) {
      assert.ok(sportsBayMatches(f, bay));
      const { layout: l, marker } = model(f, bay);
      const p = f.polygons.find((a) => a.id === l.fitAreaId);
      assert.deepEqual(l.frame, bay.frame);
      assert.deepEqual(l.frame.size, [5.38, 9.22]);
      assert.equal(l.pairedLayoutId, model(floors[1 - f.level], bay).layout.id);
      assert.equal(l.flights.length, 2);
      const [a, b] = l.flights;
      assert.equal(a.widthFraction, 22 / 63);
      assert.equal(a.to[1], 36 / 109);
      assert.equal(b.to[1], 79 / 109);
      assert.equal(a.topFraction, b.baseFraction);
      assert.ok(a.to[1] < a.from[1] && b.from[1] < b.to[1]);
      assert.equal(a.treadCount, null);
      assert.equal(b.treadCount, null);
      assert.ok(
        f.level ? isUpperSportsPlace(marker) : isLowerSportsPlace(marker),
      );
      const cuts = getStairDisplayCutouts(f).filter((c) => c.layoutId === l.id);
      assert.equal(cuts.length, f.level);
      for (const cut of cuts) assert.ok(cut.points.every((q) => inside(q, p)));
      const group = createStaircase(marker, f);
      let count = 0;
      eachVertex(group, (q) => {
        assert.ok(inside(q, p));
        count++;
      });
      assert.ok(count > 1000);
    }
  }
});

test("Спорткомплекс · А is a surveyed location with no assumed stair target or crossing, Б keeps its aliases", () => {
  for (const f of floors.slice(0, 2)) {
    const a = model(f, sportA).marker,
      b = model(f, sportB).marker;
    assert.equal(a.geometrySource, "sports-stair-a");
    const info = placeLocation(a, f);
    assert.equal(info.building, null);
    assert.ok(
      info.summary.includes(f.level ? "большого зала" : "нижнего зала"),
    );
    assert.match(info.landmark, /не проверен/);
    assert.equal(geometryEvidence(a).kind, "bti-plan");
    const p = f.polygons.find((p) => p.id === a.fitAreaId);
    assert.equal(presentStairIdentity(p, f).id, a.id);
    assert.match(a.note, /Проход для посетителей не проверен/);
    assert.deepEqual(a.sourceIds, []);
    assert.deepEqual(a.targets, []);
    assert.equal(stairEndpointCandidates(graph, a).length, 0);
    assert.deepEqual(b.sourceIds, [HALL_STAIR_EDGE]);
    const original = stairEndpointCandidates(source, b);
    assert.equal(original.length, 1);
    const endpoint = stairEndpointCandidates(graph, b);
    assert.equal(endpoint.length, 1);
    assert.equal(endpoint[0].nodeId, original[0].nodeId);
    assert.equal(
      nodes.get(endpoint[0].nodeId).walkingAdjustment,
      "sports-landing",
    );
  }
  for (const [a, b] of [
    [upper, d],
    [d, upper],
    [upper, locker],
    [locker, upper],
  ]) {
    for (const id of [HALL_STAIR_EDGE, "v-78:edge:9162"]) {
      const settings = { ...options, blockedEdgeIds: [id] };
      assert.equal(findRoute(graph, a, b, settings).ok, false);
      assert.equal(findNavigationRoute(graph, a, b, settings).ok, false);
    }
  }
});

test("Спорткомплекс · Dijkstra and both lower corridors respect treads and both openings, including alternative spurs", () => {
  assert.strictEqual(fitSportsLandings(graph), graph);
  assert.ok(graph.sportsLandings);
  assert.equal(
    graph.edges.filter((e) => e.blockedBy === "sports-landing").length,
    46,
  );
  for (const bay of [sportA, sportB])
    for (const [i, { area }] of bay.levels.entries()) {
      const limits = bayObstacles(bay, i === 1);
      for (const e of graph.edges) {
        if (!e.eligible || e.kind !== "corridor") continue;
        const a = nodes.get(e.from),
          b = nodes.get(e.to);
        if (a.areaId !== area || b.areaId !== area) continue;
        assert.ok(
          !limits.some((p) => crosses(a.position, b.position, p)),
          e.id,
        );
        if (e.preserveShape)
          assert.ok(
            Math.abs(
              e.distanceMeters -
                Math.hypot(...a.position.map((x, j) => x - b.position[j])),
            ) < 1e-6,
          );
      }
    }
  const cases = [
    [d, upper],
    [d, locker],
    [locker, upper],
  ];
  for (const [a, b] of cases)
    for (const [from, to] of [
      [a, b],
      [b, a],
    ])
      for (const closed of [
        [],
        [28611, 28610],
        [21444],
        [28611, 28610, 21444],
      ]) {
        const result = findRoute(graph, from, to, {
          ...options,
          blockedEdgeIds: closed.map((id) => "v-78:edge:" + id),
        });
        assert.ok(result.ok);
        assert.ok(
          !result.edges.some((e) =>
            closed.includes(Number(e.id.split(":").at(-1))),
          ),
        );
        if (a === d && b === locker)
          assert.ok(result.steps.some((s) => s.text.includes("под площадкой")));
        if (from === d && to === upper)
          assert.ok(
            result.steps.some((s) =>
              s.text.includes("налево к лестнице в большой зал"),
            ),
          );
        for (const segment of result.segments) {
          const f = floors.find((f) => f.id === segment.floorId);
          for (const [i, p] of segment.points.entries()) {
            if (!i) continue;
            for (const bay of [sportA, sportB])
              for (const ring of bayObstacles(bay, !!f.level))
                assert.ok(!crosses(segment.points[i - 1], p, ring));
          }
        }
        if (b !== upper) continue;
        for (const f of floors.slice(0, 2)) {
          const path = getStairRoutePaths(result, f).find(
            (p) => p.sourceEdgeId === HALL_STAIR_EDGE,
          );
          const [x, , z] = path.anchorAtEnd
            ? path.points.at(-1)
            : path.points[0];
          assert.ok(
            Math.hypot(x - path.sourcePoint[0], z - path.sourcePoint[1]) < 1e-6,
          );
          const u = toLocal(sportB.frame, [x, z]);
          assert.ok(u[1] > 0.8);
          assert.equal(u[0] < 0.5, !f.level);
        }
      }
});

test("Спорткомплекс · manual locations use the centre aisle only below the landing and refuse to float over a void", () => {
  const points = [
    [0.5, 0.4],
    [0.18, 0.4],
    [0.8, 0.4],
    [0.5, 0.87],
    [0.15, 0.84],
    [0.8, 0.92],
    [0.5, 0.16],
    [0.52, 0.68],
  ];
  for (const bay of [sportA, sportB])
    for (const f of floors.slice(0, 2))
      for (const uv of points) {
        const point = toPlan(bay.frame, uv);
        const from = makeCurrentRouteEndpoint(
          {
            source: "manual",
            campusId: "v-78",
            floorId: f.id,
            floorEvidence: "manual",
            point,
            timestamp: 1000,
          },
          { now: 1000 },
        ).endpoint;
        const r = findNavigationRoute(
          graph,
          from,
          f.level ? locker : upper,
          options,
        );
        const [u, v] = uv;
        if (v < 0.72 && (f.level || u < 0.35 || u > 0.65)) {
          assert.equal(r.code, "location-connector-unavailable");
        } else if (f.level && bay === sportA) {
          // No shortcut through the big hall as an unrelated room.
          assert.equal(r.code, "no-path");
        } else {
          assert.ok(r.ok);
          assert.deepEqual(
            r.transitions.map((t) => t.sourceEdgeId),
            [HALL_STAIR_EDGE],
          );
        }
      }
});

test("Спорткомплекс · closed and stale data do not create or reopen an approach", () => {
  const lower = floors[0];
  for (const bay of [sportA, sportB]) {
    const { doorId, area } = bay.levels[0];
    const changedDoor = {
      ...lower,
      doors: lower.doors.map((d) =>
        d.id === doorId ? { ...d, a: [0, 0] } : d,
      ),
    };
    assert.ok(!sportsBayMatches(changedDoor, bay));
    const resized = {
      ...lower,
      polygons: lower.polygons.map((p) =>
        p.id === area ? { ...p, points: p.points.slice(1) } : p,
      ),
    };
    assert.ok(!sportsBayMatches(resized, bay));
    assert.ok(!sportsBayMatches({ ...lower, sportsPassage: null }, bay));
  }
  const stairs = (e) => e.id === HALL_STAIR_EDGE;
  for (const altered of [
    {
      ...source,
      nodes: source.nodes.map((n) =>
        n.id === "v-78:floor-0:240:n0" ? { ...n, position: [0, 0] } : n,
      ),
    },
    {
      ...source,
      edges: source.edges.map((e) =>
        stairs(e) ? { ...e, sourceId: "other" } : e,
      ),
    },
    { ...source, edges: source.edges.concat(source.edges.find(stairs)) },
    { ...source, edges: source.edges.filter((e) => !stairs(e)) },
  ])
    assert.ok(!withSportsComplexGraph(altered).sportsLandings);
  const closed = withSportsComplexGraph({
    ...source,
    edges: source.edges.map((e) => (stairs(e) ? { ...e, eligible: false } : e)),
  });
  assert.equal(closed.edges.find(stairs).eligible, false);
  assert.equal(closed.sportsLandings, true);
  assert.equal(
    closed.edges.filter((e) => e.blockedBy === "sports-landing").length,
    46,
  );
  assert.ok(!findRoute(closed, locker, upper, options).ok);
  assert.ok(findRoute(closed, locker, d, options).ok);
  assert.ok(source.edges.find(stairs).eligible);
});

test("Спорткомплекс · court wall details stay in the hall, clear both doors and disappear at distance", () => {
  const hall = floors[1].polygons.find((p) => p.id === upper);
  const group = courtWalls(hall);
  assert.ok(!courtWalls({ ...hall, points: hall.points.slice(1) }));
  assert.ok(!courtWalls({ ...hall, id: locker }));
  group.updateMatrixWorld(true);
  assert.ok(group.isLOD);
  assert.equal(group.levels.length, 2);
  assert.equal(group.levels[1].object.children.length, 0);
  const mesh = group.levels[0].object;
  assert.ok(mesh.isMesh && mesh.geometry.index.count < 4500);
  // Test the whole portal, not just its centre. Transform the real floor
  // doors into mesh space so the ray meets infills, trim and raised signs.
  const ray = new THREE.Raycaster();
  for (const bay of [sportA, sportB]) {
    const { doorId } = bay.levels[1],
      d = floors[1].doors.find((d) => d.id === doorId);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const [x, z] = d.a.map((v, i) => v + (d.b[i] - v) * t);
      for (const y of [0.14, 0.25, 1.3, 1.9, 2.25, 2.9]) {
        const w = new THREE.Vector3(x, y, z);
        const dir = new THREE.Vector3(0, 0, 1)
          .applyQuaternion(mesh.quaternion)
          .applyQuaternion(group.quaternion);
        ray.set(w.addScaledVector(dir, -0.93), dir);
        ray.far = 1.3;
        const hits = ray.intersectObject(mesh, false);
        assert.equal(
          hits.length > 0,
          y === 2.9,
          "opening at " + [doorId, t, y],
        );
      }
    }
  }
  let count = 0;
  eachVertex(group, (q) => {
    assert.ok(inside(q, hall));
    count++;
  });
  assert.ok(count > 1000);
});

test("Спорткомплекс · individual locker results match the direction along each hall, three have only a landmark", () => {
  const found = findNextPlaces(places, {
    query: "раздевалки спорткомплекса",
    campusId: "v-78",
    floorId: floors[0].id,
  });
  assert.equal(found.length, 15);
  assert.equal(
    new Set(found.map((r) => placeLocation(r, floors[0]).landmark)).size,
    15,
  );
  assert.deepEqual(
    found.map((r) => r.lockerOrder),
    Array.from({ length: 15 }, (_, i) => i + 1),
  );
  const lobby = "v-78-floor0-area-40";
  let last;
  for (const [i, p] of found.entries()) {
    const hint = lockerPosition(p);
    assert.ok(hint);
    assert.ok(!lockerPosition({ ...p, label: "Кабинет" }));
    assert.equal(sportsDescription(p), hint.description);
    const a = findNavigationRoute(graph, lobby, p.id, options);
    const b = findNavigationRoute(graph, p.id, lobby, options);
    assert.ok(a.ok && b.ok);
    if (i >= 12) {
      assert.ok(hint.uncertain);
      assert.ok(a.partial && b.partial);
      assert.ok(
        !findRoute(graph, lobby, p.id, options).ok &&
          !findRoute(graph, p.id, lobby, options).ok,
      );
      for (const leg of [a.lastLeg, b.firstLeg]) {
        assert.equal(leg.viaRoomId, "v-78--floor-0--24d");
        assert.equal(leg.directions, hint.description);
        assert.match(leg.message, /физкультурного зала/);
        assert.equal(leg.geometryAvailable, false);
      }
      continue;
    }
    assert.ok(!a.partial && !b.partial);
    assert.deepEqual(a.end.point, b.start.point);
    const [u, v] = toLocal(sportA.frame, a.end.point).map(
      (x, k) => x * sportA.frame.size[k],
    );
    if (i === 11) {
      assert.ok(v < 15 && u < 0);
      assert.match(hint.landmark, /лестницы А/);
      continue;
    }
    const far = i >= 7;
    assert.ok(Math.abs((far ? 30.3 : 21) - v) < 0.2);
    assert.ok(hint.landmark.startsWith(far ? "Дальний" : "Ближний"));
    assert.ok(
      hint.landmark.endsWith((far ? i - 6 : i + 1) + "-я из " + (far ? 4 : 7)),
    );
    if (i && i !== 7) assert.ok(last > u);
    last = u;
  }
});

test("Спорткомплекс · the gallery and the paired turns at Б have different evidence and instructions", () => {
  for (const [from, to, down] of [
    [d, upper, true],
    [upper, d, false],
  ]) {
    const r = findNavigationRoute(graph, from, to, options);
    assert.ok(r.ok);
    const gallery = r.transitions.find(
      (t) => t.sourceEdgeId === "v-78:edge:20718",
    );
    const hall = r.transitions.find((t) => t.sourceEdgeId === HALL_STAIR_EDGE);
    assert.match(
      gallery.label,
      down ? /Спуститесь.*к спорткомплексу/ : /Поднимитесь.*к корпусу Д/,
    );
    assert.doesNotMatch(gallery.label, /налево|направо/);
    assert.match(
      hall.label,
      down ? /дважды поверните налево/ : /дважды поверните направо/,
    );
    assert.ok(r.steps.some((s) => s.text.includes(gallery.label)));
  }
});

test("mass route audit checks the geometry under the landing in each direction and rejects a fake label in a flight", () => {
  for (const entering of [true, false]) {
    const r = findRoute(
      graph,
      entering ? d : locker,
      entering ? locker : d,
      options,
    );
    const s = r.segments.find((t) =>
      t.nodes.some(
        (n) => n.sportsPassage && n.areaId === "v-78-floor0-area-40",
      ),
    );
    assert.ok(s && throughSportsAisle(s, entering));
    assert.equal(throughSportsAisle(s, !entering), false);
    const renamed = {
      ...s,
      nodes: s.nodes.map((n) => ({ ...n, id: "legacy:aisle" })),
    };
    const cuts = (xs) => xs.map((p) => toPlan(sportB.frame, p));
    for (const points of [
      [
        [0.2, 0.1],
        [0.2, 0.85],
      ],
      [
        [0.5, 0.1],
        [0.5, 0.58],
      ],
      [
        [0.5, 0.4],
        [0.5, 0.97],
      ],
      [
        [0.5, 0.15],
        [0.18, 0.55],
        [0.5, 0.93],
      ],
    ]) {
      const path = cuts(entering ? points : points.toReversed());
      assert.equal(
        throughSportsAisle({ ...renamed, points: path }, entering),
        false,
      );
    }
    const good = cuts([
      [0.51, 0.19],
      [0.51, 0.86],
    ]);
    assert.ok(
      throughSportsAisle(
        { ...renamed, points: entering ? good : good.toReversed() },
        entering,
      ),
    );
  }
});
