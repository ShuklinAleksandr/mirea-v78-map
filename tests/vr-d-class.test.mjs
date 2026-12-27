import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import {
  lab313,
  dRows,
  withDClassFloor,
  withDClassAccess,
  dClassFrame as frame,
} from "../src/data/d-class.js";
import { toPlan, toLocal, nearPortal } from "../src/data/standard-stairs.js";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeLocation,
  placeDescription,
} from "../src/data/place-location.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { classroomKind } from "../src/map/classroom-layout.js";
import { dClassPlan, dClassInterior } from "../src/map/d-class.js";
import { createCampusInterior } from "../src/map/campus-interior.js";

const { source, graph, rawFloors, floors, places } = load("v-78");
const floor = floors[2],
  raw = rawFloors[2],
  office = "v-78--floor-2--a5z",
  nearby = "v-78--floor-2--a59";
const find = (f, id) => f.polygons.find((a) => a.id === id);
const room = find(floor, lab313),
  next = find(floor, office);
const doors = (f, i) => f.doors.find((d) => d.id === f.id + "-door-" + i);
const edge = "v-78:edge:15597",
  other = "v-78:edge:15600";
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const point = (p) => toPlan(frame, p);
const barriers = floor.fixedObstacles.filter((w) => w.areaId === lab313);
const mid = (d) => d.a.map((v, i) => (v + d.b[i]) * 0.5);
const close = (v, u, eps = 1e-6) =>
  assert.ok(Math.abs(v - u) < eps, String(v) + " vs " + u);
const area = (p) =>
  Math.abs(
    p.points.reduce((sum, [x, z], i) => {
      const [X, Z] = p.points[(i + 1) % p.points.length];
      return sum + x * Z - z * X;
    }, 0),
  ) * 0.5;
function checkLine(a, b) {
  for (const { points } of [...barriers, next])
    assert.equal(crosses(a, b, points), false);
}

test("Д-313 · the common facade and union area stay fixed. All partition joints are continuous, including the closed glazed leaf", () => {
  assert.ok(floor.dClass && graph.dClass);
  assert.equal(getObservedFloorView(floor), floor);
  assert.equal(withCampusAccess(graph), graph);
  assert.ok(!raw.dClass && !source.dClass);
  close(
    area(room) + area(next),
    area(find(raw, lab313)) + area(find(raw, office)),
  );
  assert.deepEqual(
    room.points.slice(2, 6),
    find(raw, lab313).points.slice(5, 9),
  );
  assert.deepEqual(
    next.points.slice(2, 6),
    find(raw, office).points.slice(4, 8),
  );
  assert.deepEqual(
    find(floor, "v-78-floor2-area-294"),
    find(raw, "v-78-floor2-area-294"),
  );
  const walls = floor.walls.filter((w) => w.dClassGlass);
  assert.equal(walls.length, 4);
  for (const [i, w] of walls.entries()) {
    if (i) assert.deepEqual(w.a, walls[i - 1].b);
    assert.ok(inside(mid(w), next) && inside(mid(w), room));
  }
  assert.equal(walls[2].source, "plan-door-no-public-link");
  assert.deepEqual(
    withDClassFloor(raw).doors.filter((d) => d.id !== doors(floor, 309).id),
    raw.doors.filter((d) => d.id !== doors(floor, 309).id),
  );
  assert.deepEqual(doors(floor, 290), doors(raw, 290));
  assert.equal(classroomKind(next, floor), null);
  assert.equal(classroomKind(room, floor), null);
});
test("Д-313 · the moved threshold is the same in search, both directions, walls and the two ends of the graph edge", () => {
  const fit = read("docs/vr-audit/d313-fit.json"),
    entry = doors(floor, 309),
    center = mid(entry);
  close(toLocal(frame, center)[0], fit.doorCenterX);
  close(toLocal(frame, entry.b)[0] - toLocal(frame, entry.a)[0], fit.doorWidth);
  for (const p of [entry.a, entry.b])
    assert.equal(
      floor.walls.filter((w) => nearPortal(w.a, p) || nearPortal(w.b, p))
        .length,
      1,
    );
  for (const id of [nearby, office, "v-78--floor-2--9yb"]) {
    const to = findRoute(graph, id, lab313, { walkingFloors: rawFloors });
    const from = findRoute(graph, lab313, id, { walkingFloors: floors });
    assert.ok(to.ok && from.ok);
    for (const p of [to.end.point, from.start.point])
      assert.ok(nearPortal(p, center));
    for (const path of [to, from]) {
      assert.equal(path.edges.filter((e) => e.id === edge).length, 1);
      if (id === office)
        assert.equal(path.edges.filter((e) => e.id === other).length, 1);
    }
    assert.ok(!findRoute(graph, id, lab313, { blockedEdgeIds: [edge] }).ok);
    assert.ok(!findRoute(graph, lab313, id, { blockedEdgeIds: [edge] }).ok);
  }
  const index = places.map((p) => presentPlaceIdentity(p));
  for (const query of [
    "Росатом Д-313",
    "Д-313",
    "Атомная энергетика",
    "Кафедра информационных технологий в атомной энергетике",
  ]) {
    const p = findPlaces(index, { query })[0];
    assert.equal(p?.id, lab313, query);
    assert.equal(placeLocation(p, floor).summary, "Корпус Д · 3 этаж");
    assert.match(placeDescription(p), /синяя перегородка/);
  }
  assert.equal(findPlaces(index, { query: "Д-313.1" })[0].id, office);
});
test("Д-313 · each eligible aisle stays in its own room. Cost and length follow the corrected end of every hall approach", () => {
  const chosen = graph.edges.filter((e) => e.eligible);
  let added = 0,
    hall = 0;
  for (const e of chosen) {
    const a = nodes.get(e.from),
      b = nodes.get(e.to);
    if (e.kind !== "corridor") continue;
    if (e.id.startsWith("v-78:d313:")) {
      added++;
      assert.equal(a.areaId, lab313);
      assert.equal(b.areaId, lab313);
    }
    if (a.areaId === lab313) {
      assert.ok(inside(a.position, room) && inside(b.position, room));
      checkLine(a.position, b.position);
    } else if (a.areaId === office) {
      assert.equal(crosses(a.position, b.position, room.points), false);
    } else if ([a, b].some((n) => n.id === "v-78:floor-2:a7h:door:9w4")) hall++;
    else continue;
    if (a.areaId !== office) {
      close(
        e.distanceMeters,
        Math.hypot(
          a.position[0] - b.position[0],
          a.position[1] - b.position[1],
        ),
      );
      close(e.cost, e.distanceMeters);
    }
  }
  assert.equal(added, 15);
  assert.equal(hall, 17);
  assert.equal(
    graph.edges.filter((e) => e.blockedBy === "d313-panorama-registration")
      .length,
    11,
  );
  assert.equal(barriers.length, 8);
});
test("Д-313 · manual starts at windows, glass, instructor, screens and both aisles. A seat is never a route origin", () => {
  const route = (uv) => {
    const { endpoint } = makeCurrentRouteEndpoint(
      {
        source: "manual",
        campusId: "v-78",
        floorId: floor.id,
        building: "Д",
        physicalLevel: 3,
        floorEvidence: "manual",
        point: point(uv),
        timestamp: 1000,
      },
      { now: 1000 },
    );
    return findNavigationRoute(graph, endpoint, nearby, {
      floors: rawFloors,
      walkingFloors: rawFloors,
    });
  };
  for (const v of [
    [5.91, 7.99],
    [6.84, 1.04],
    [10.61, 4.27],
    [1.45, 5.63],
    [2.65, 7.14],
    [6.85, 5.65],
    [5.49, 5.33],
  ]) {
    const path = route(v);
    assert.ok(path.ok, path.message);
    assert.ok(path.edges.some((e) => e.id === edge));
    for (const [i, n] of path.nodes.entries())
      if (i) checkLine(path.nodes[i - 1].position, n.position);
  }
  assert.ok(route([2.5, 2.4]).edges.some((e) => e.id === other));
  for (const v of [
    [9.04, 4.92],
    [7.27, 4.11],
    [4.96, 5.09],
    [1.1, 7.3],
    [11.3, 1.2],
    [11.35, 7.3],
    [8.46, 0.21],
  ]) {
    const res = route(v);
    assert.equal(res.code, "location-connector-unavailable", v.toString());
  }
});

test("Д-313 · the 24 photographed screens and the separate instructor station are inside the same bounds as the plan strokes and no-walk rings", () => {
  const fit = read("docs/vr-audit/d313-fit.json"),
    boxes = [],
    model = createCampusInterior(floor);
  assert.deepEqual(model.userData.observedRoomIds, [lab313]);
  assert.ok(!model.userData.roomIds.includes(office));
  const kit = {
    box(...args) {
      boxes.push(args);
    },
    shade() {},
    sign() {},
    round() {},
    beam() {},
  };
  assert.equal(
    dClassInterior(kit, floor, () => {}),
    lab313,
  );
  const screens = boxes.filter(([, y, , w]) => w === 0.523 && y === 1.076);
  assert.equal(screens.length, 25);
  const originals = fit.rows.flatMap((row) => row.points);
  for (const [i, [x, , z]] of screens.slice(0, 24).entries()) {
    const [u, v] = toLocal(frame, [x, z]),
      [a, b] = originals[i];
    assert.ok(Math.hypot(u - a, v - b) < 0.16);
  }
  assert.equal(dRows.length, 3);
  const furniture = boxes.filter(
    ([, y, , w]) =>
      [0.73, 0.756, 1.076, 0.447, 0.682].includes(y) && w !== 0.048,
  );
  for (const [x, y, z, w, , d, , turn] of furniture) {
    const c = Math.cos(turn),
      s = Math.sin(turn);
    for (const a of [-w / 2, w / 2])
      for (const b of [-d / 2, d / 2]) {
        const p = [x + c * a + s * b, z - s * a + c * b];
        assert.ok(inside(p, room));
        assert.ok(
          barriers.slice(0, 4).some((o) => inside(p, o)),
          JSON.stringify([x, y, z, w, d, p]),
        );
      }
  }
  const v = dClassPlan(floor);
  assert.equal(v.length, 52 * 6);
  for (let i = 0; i < v.length; i += 3) {
    const p = [v[i], v[i + 2]];
    assert.ok(inside(p, room));
    assert.ok(barriers.some((o) => inside(p, o)));
  }
  const filtered = {
    ...floor,
    polygons: floor.polygons.filter((p) => p.id !== lab313),
  };
  assert.equal(dClassPlan(filtered), null);
  assert.equal(
    dClassInterior(kit, filtered, () => {}),
    null,
  );
});
test("Д-313 · no implicit opening if another map version, wall, point or graph replaces a control", () => {
  assert.equal(withDClassFloor(floor), floor);
  const applied = withDClassFloor(raw);
  assert.equal(applied.dClass, true);
  assert.equal(withDClassFloor(raw), applied);
  for (const patch of [
    { campusId: "v-86" },
    { source: {} },
    { doors: raw.doors.filter((d) => d !== doors(raw, 309)) },
    { walls: raw.walls.filter((w) => !nearPortal(w.a, [219.115, 15.2434])) },
    { polygons: raw.polygons.filter((p) => p.id !== office) },
  ]) {
    const f = { ...raw, ...patch };
    assert.equal(withDClassFloor(f), f);
  }
  for (const patch of [
    { source: {} },
    { edges: source.edges.filter((e) => e.id !== edge) },
    {
      nodes: source.nodes.map((n) =>
        n.id === "v-78:floor-2:a72:n1" ? { ...n, position: [0, 0] } : n,
      ),
    },
  ]) {
    const g = { ...source, ...patch };
    assert.equal(withDClassAccess(g), g);
  }
  const closed = withDClassAccess({
    ...source,
    edges: source.edges.map((e) =>
      e.id === edge ? { ...e, eligible: false } : e,
    ),
  });
  assert.equal(closed.dClass, true);
  assert.equal(closed.edges.find((e) => e.id === edge).eligible, false);
  assert.equal(findRoute(closed, lab313, office).ok, false);
});
