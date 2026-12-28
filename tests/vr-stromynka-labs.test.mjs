import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCampusAccess } from "../src/data/routing.js";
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
import { indoorOpenings } from "../src/map/indoor-scale.js";
import { sLabPlan } from "../src/map/stromynka-labs.js";
import {
  sLabRooms,
  sLabDoors,
  westLab,
  middleLab,
  eastLab,
  withSLabFloor,
  withSLabAccess,
  lowStep,
} from "../src/data/stromynka-labs.js";
const { graph, floors, rawFloors, places, source } = load("s-20");
const raw = rawFloors[0],
  f = floors[0],
  before = JSON.stringify(raw);
const main = "s-20--floor-0--11j",
  hall = "s-20--floor-0--12n";
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const opts = { floors: rawFloors, walkingFloors: rawFloors };
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "s-20",
      floorId: f.id,
      building: "Основной",
      physicalLevel: 1,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const path = (a, b) => findNavigationRoute(graph, a, b, opts);
const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
const poly = (k, floor = f) => floor.polygons.find((p) => p.id === k);
const fixtures = sLabRooms.flatMap((r) => r.fixtures);
const area = (p) =>
  Math.abs(
    p.points.reduce((sum, [x, z], i) => {
      const [a, b] = p.points[(i + 1) % p.points.length];
      return sum + x * b - z * a;
    }, 0),
  ) * 0.5;

test("Block 188 · matching the return preserves its envelope and both toilet fronts", () => {
  const view = withSLabFloor(raw);
  assert.ok(f.stromynkaLabs && graph.stromynkaLabs);
  assert.equal(withSLabFloor(view), view);
  assert.equal(withSLabAccess(graph), graph);
  assert.ok(
    Math.abs(
      [westLab, hall].reduce(
        (d, k) => d + area(poly(k)) - area(poly(k, raw)),
        0,
      ),
    ) < 1e-6,
  );
  for (const p of raw.polygons.filter((p) => p.kind === "toilet"))
    assert.deepEqual(poly(p.id), p);
  assert.equal(view.walls.length, raw.walls.length - 1);
  assert.equal(view.doors.length, raw.doors.length);
  assert.equal(view.walls.filter((w) => w.sLabSill).length, 3);
  assert.deepEqual(view.transitions, raw.transitions);
  const recess = [46.88, 59.29];
  assert.ok(
    inside(recess, poly(hall, raw)) &&
      inside(recess, poly(westLab)) &&
      !inside(recess, poly(hall)),
  );
  const result = path(pin(recess), main);
  assert.ok(
    result.ok &&
      !result.partial &&
      result.edges.some((e) => e.id === sLabDoors[0].edge),
  );
  assert.equal(JSON.stringify(raw), before);
});
test("The three door lengths, jambs, source graph sides and arrival positions describe one entrance each", () => {
  const render = indoorOpenings(f.walls, f.doors, f.id);
  for (const [i, t] of sLabDoors.entries()) {
    const d = f.doors.find((d) => d.id === t.id);
    assert.equal(
      d,
      render.doors.find((w) => w.id === d.id),
    );
    assert.deepEqual(d.sourceEndpoints, t.original);
    for (const p of [d.a, d.b])
      assert.equal(
        render.walls.filter((w) => near(w.a, p) || near(w.b, p)).length,
        1,
      );
    const pts = t.ends.map(([k, a, q]) => {
      const n = nodes.get(k);
      assert.equal(n.areaId, a);
      assert.deepEqual(n.sourcePosition, q);
      assert.ok(inside(n.position, poly(a)));
      return n.position;
    });
    assert.ok(
      near(
        t.centre,
        pts[0].map((x, i) => (x + pts[1][i]) / 2),
      ),
    );
    const k = sLabRooms[i].id;
    for (const other of [
      main,
      ...sLabRooms.map((r) => r.id).filter((r) => r !== k),
    ]) {
      const out = path(k, other),
        back = path(other, k);
      assert.ok(out.ok && back.ok && !out.partial && !back.partial);
      assert.ok(
        near(t.centre, out.start.point) && near(t.centre, back.end.point),
      );
      if (other !== main)
        assert.ok(!out.transitions.length && !back.transitions.length);
    }
  }
});
test("Every bench, fixed seat, post and both legs of the indoor stair block manual placement, with clear aisles around them", () => {
  const usable = createRouteTrackingSurfaceGuard(raw);
  assert.equal(fixtures.length, 192);
  for (const r of sLabRooms) {
    const area = poly(r.id);
    assert.ok(area.sLab);
    const connected = new Set([r.walk.prefix + "n0"]);
    const edges = graph.edges.filter(
      (e) =>
        e.eligible &&
        e.kind === "corridor" &&
        nodes.get(e.from).areaId === r.id,
    );
    for (const e of edges) {
      const p = nodes.get(e.from).position,
        q = nodes.get(e.to).position;
      assert.ok(
        Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - e.distanceMeters) <
          0.00001,
      );
      assert.ok(
        r.fixtures.every((o) => !crosses(p, q, o.points)),
        e.id,
      );
    }
    let size;
    do {
      size = connected.size;
      for (const e of edges) {
        if (connected.has(e.from)) connected.add(e.to);
        if (connected.has(e.to)) connected.add(e.from);
      }
    } while (size !== connected.size);
    for (const n of graph.nodes.filter((n) => n.areaId === r.id)) {
      assert.ok(connected.has(n.id), n.id);
      assert.ok(inside(n.position, area), n.id);
    }
    for (const o of r.fixtures) {
      assert.ok(
        o.points.every((p) => inside(p, area)),
        o.type,
      );
      const points =
        o.type === "internal-steps"
          ? [
              lowStep(0.764, 0),
              [4.602, 8.925],
              [4.418, 10.324],
              [4.258, 11.316],
            ]
          : [[(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]];
      for (const local of points) {
        const p = r.point(local);
        assert.equal(usable(p, p, r.id), false);
        assert.equal(path(pin(p), main).code, "location-connector-unavailable");
      }
    }
  }
});

test("The model preserves the separate paired rows, side equipment, window counts, stair landing and 2D plan", () => {
  const group = createCampusInterior(f);
  assert.ok(group.getObjectByName("188.2 · Поворотная площадка"));
  assert.ok(sLabPlan(f).every(Number.isFinite));
  assert.equal(sLabPlan(raw), null);
  assert.equal(sLabPlan({ ...f, polygons: [] }), null);
  for (const [i, r] of sLabRooms.entries()) {
    assert.ok(group.userData.observedRoomIds.includes(r.id));
    assert.ok(!group.userData.roomIds.includes(r.id));
    const count = (type) => r.fixtures.filter((o) => o.type === type).length;
    assert.equal(count("bench"), [14, 0, 14][i]);
    assert.equal(count("trainer"), [0, 10, 0][i]);
    assert.equal(count("pair"), [8, 0, 7][i]);
    assert.equal(count("internal-steps"), i === 1 ? 1 : 0);
  }
  const panes = group.getObjectByName("box-glass");
  // Count this block only. The glazed shelves in 185 use the same material.
  const behind = Array.from(
    { length: panes.count },
    (_, i) => panes.instanceMatrix.array[16 * i + 14],
  ).filter((z) => z > 58.26);
  assert.equal(behind.length, 5);
});
test("A classroom step cannot be used as an inter-floor link. Both contested room numbers retain a warning.", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  const [hit] = findPlaces(items, { query: "Управляющие системы" });
  assert.equal(hit.id, middleLab);
  assert.match(placeDescription(hit), /Куда ведёт верхняя дверь/);
  assert.match(
    path(main, middleLab).steps.at(-1).text,
    /белая дверь.+поворотная лестница/,
  );
  assert.match(
    path(middleLab, main).steps[0].text,
    /через белую дверь у доски/,
  );
  for (const r of [westLab, eastLab]) {
    assert.match(
      path(main, r).steps.at(-1).text,
      /по плану.*Если номер другой/,
    );
    assert.match(path(r, main).steps[0].text, /Сверьте номер/);
  }
  assert.ok(
    !graph.edges.some(
      (e) =>
        e.kind === "stairs" &&
        [e.from, e.to].some((k) => nodes.get(k).areaId === middleLab),
    ),
  );
});
test("The classroom registration is atomic for a stale joint, a lost approach or a changed corridor", () => {
  for (const change of [
    (f) => {
      poly(westLab, f).points[0][0] += 0.1;
    },
    (f) => {
      f.walls.splice(
        f.walls.findIndex((w) => near(w.a, [45.9, 60.328])),
        1,
      );
    },
    (f) => {
      f.doors.find((d) => d.id === sLabDoors[1].id).a[0] += 0.03;
    },
  ]) {
    const copy = structuredClone(raw);
    change(copy);
    assert.equal(withSLabFloor(copy), copy);
  }
  for (const change of [
    (g) => {
      g.nodes.find((n) => n.id === "s-20:floor-0:12n:n7").position[0] -= 0.03;
    },
    (g) => {
      g.edges.find((e) => e.id === sLabDoors[1].edge).eligible = false;
    },
    (g) => {
      g.rooms[westLab].label = "188.3";
    },
  ]) {
    const copy = structuredClone(source);
    change(copy);
    assert.ok(!withCampusAccess(copy).stromynkaLabs);
  }
});

test("The right turn is after the two washrooms in both directions. The intermediate node stays away from door 50", () => {
  for (const r of [path(main, westLab), path(westLab, main)]) {
    assert.ok(r.edges.some((e) => e.id === "s-20:stromynka-labs:hall"));
    assert.ok(!r.nodes.some((n) => n.id === "s-20:floor-0:12n:door:ym"));
    const step = r.steps.find(
      (s) => s.position && near(s.position, [51.356, 59.206]),
    );
    assert.match(
      step.text,
      r.start.roomId === main
        ? /После двух дверей поверните направо/
        : /налево/,
    );
  }
});
