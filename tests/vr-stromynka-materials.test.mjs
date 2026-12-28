import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { withCampusAccess } from "../src/data/routing.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { createCampusInterior } from "../src/map/campus-interior.js";

import {
  materialsRooms as rooms,
  withMaterialsFloor,
  withMaterialsAccess,
} from "../src/data/stromynka-materials.js";
import { materialsPlan } from "../src/map/stromynka-materials.js";
const { graph, floors, rawFloors, source } = load("s-20");
const opts = { floors: rawFloors, walkingFloors: rawFloors },
  main = "s-20--floor-0--11j";
const path = (a, b) => findNavigationRoute(graph, a, b, opts);
const mid = (a, b) => a.map((v, j) => (v + b[j]) / 2);
const near = (p, q) => Math.hypot(...p.map((x, j) => x - q[j])) < 0.0001;
const pin = (f, point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "s-20",
      building: "Основной",
      floorId: f.id,
      physicalLevel: f.level,
      floorEvidence: "manual",
      timestamp: 1000,
      point,
    },
    { now: 1000 },
  ).endpoint;

for (const [i, r] of rooms.entries()) {
  const { door: d, label: number, id, flag } = r;
  const raw = rawFloors[r.level - 1],
    f = floors[r.level - 1];
  test(
    number +
      " · door and graph share the registered offset on the correct wall",
    () => {
      const door = f.doors.find((a) => a.id === d.id);
      const ends = d.ends.map(
        ([key]) => graph.nodes.find((a) => a.id === key).position,
      );
      assert.ok(
        near(d.centre, mid(door.a, door.b)) && near(d.centre, mid(...ends)),
      );
      assert.ok(
        near(
          d.centre,
          r.point([r.w * [0.206, 0.374, 0.205, 0.496, 0.79][i], 0]),
        ),
      );
      assert.ok(f[flag] && graph[flag] && !raw[flag]);
      assert.equal(withMaterialsFloor(f), f);
      assert.equal(
        f.walls.filter(
          (w) =>
            w.sLabSill && r.windows.every((p) => near(w.a, p) || near(w.b, p)),
        ).length,
        1,
      );
      assert.ok(
        !withMaterialsFloor({
          ...raw,
          doors: raw.doors.filter((a) => a.id !== d.id),
        })[flag],
      );
      assert.ok(
        !withCampusAccess({
          ...source,
          rooms: {
            ...source.rooms,
            [id]: { ...source.rooms[id], label: "100" },
          },
        })[flag],
      );
      for (const target of [
        main,
        ...rooms.map((q) => q.id).filter((k) => k !== id),
      ]) {
        for (const pair of [
          [target, id],
          [id, target],
        ]) {
          const q = path(...pair);
          assert.ok(q.ok && !q.partial);
          assert.equal(q.edges.filter((e) => e.id === d.edge).length, 1);
          const closed = findNavigationRoute(graph, ...pair, {
            ...opts,
            blockedEdgeIds: [d.edge],
          });
          assert.ok(!closed.ok || closed.partial);
          assert.ok(!closed.edges?.some((e) => e.id === d.edge));
        }
      }
    },
  );
  test(
    number + " · furniture and returns protect both pins and tracking",
    () => {
      const guard = createRouteTrackingSurfaceGuard(raw);
      const area = f.polygons.find((a) => a.id === id);
      assert.equal(r.fixtures.length, [50, 36, 46, 38, 26][i]);
      for (const o of r.fixtures) {
        assert.ok(
          o.points.every((p) => inside(p, area)),
          o.type,
        );
        const point = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
        assert.equal(guard(point, point, id), false);
        assert.equal(
          path(pin(f, point), main).code,
          "location-connector-unavailable",
        );
      }
      const local = graph.nodes.filter((n) => n.areaId === id);
      assert.equal(local.length, [45, 24, 22, 22, 19][i]);
      for (const n of local) {
        const q = path(pin(f, n.position), main);
        assert.ok(q.ok && !q.partial, n.id);
        assert.ok(q.edges.some((e) => e.id === d.edge));
        for (const s of q.segments.filter((z) => z.floorId === f.id))
          for (let j = 1; j < s.points.length; j++)
            assert.ok(
              !r.fixtures.some((o) =>
                crosses(s.points[j - 1], s.points[j], o.points),
              ),
            );
      }
    },
  );
}

test("The approach to 418 clears the projection at 420 and remains in the walking line", () => {
  const d = rooms[4].door,
    turn = d.ends[1][0] + ":turn",
    f = floors[3],
    side = "s-20--floor-3--3ct";
  const wall = f.polygons.find((a) => a.id === side).points;
  assert.equal(graph.approach418, true);
  assert.equal(withMaterialsAccess(graph), graph);
  const at = graph.nodes.find((n) => n.id === turn);
  assert.ok(near(at.position, [-29.89609, -55.672]));
  const links = graph.edges.filter((e) => [e.from, e.to].includes(turn));
  assert.equal(links.length, 13);
  for (const e of links) {
    const n = graph.nodes.find(
      (k) => k.id === (e.from === turn ? e.to : e.from),
    );
    assert.equal(n.areaId, at.areaId);
    assert.ok(e.bidirectional && e.preserveShape);
    assert.ok(!crosses(n.position, at.position, wall));
    assert.ok(
      Math.abs(
        e.distanceMeters -
          Math.hypot(
            n.position[0] - at.position[0],
            n.position[1] - at.position[1],
          ),
      ) < 1e-5,
    );
  }
  const id = rooms[4].id;
  for (const pair of [
    [main, id],
    [id, main],
    [side, id],
    [id, side],
  ]) {
    const q = path(...pair);
    assert.ok(
      q.ok && !q.partial && q.edges.some((e) => e.id === turn + ":leg"),
    );
    assert.ok(
      q.segments.some(
        (s) => s.floorId === f.id && s.points.some((p) => near(p, at.position)),
      ),
    );
    if (pair.includes(main))
      assert.ok(
        q.steps.some((s) =>
          s.text.includes(
            "У ректорской лестницы поверните " +
              (pair[0] === main ? "направо" : "налево"),
          ),
        ),
      );
    if (pair[1] === id)
      assert.ok(
        q.steps.some((s) =>
          s.text.includes(
            (pair[0] === side ? "налево" : "направо") + " в нишу к двери 418",
          ),
        ),
      );
  }
});
for (const f of floors.slice(1)) {
  test(f.id + " · one model and one footprint per lab", () => {
    assert.equal(materialsPlan(rawFloors[f.level - 1]), null);
    assert.ok(materialsPlan(f).every(Number.isFinite));
    const model = createCampusInterior(f);
    for (const r of rooms.filter((a) => a.level === f.level)) {
      assert.ok(model.userData.observedRoomIds.includes(r.id));
      assert.ok(!model.userData.roomIds.includes(r.id));
    }
    model.traverse((o) => o.geometry?.dispose());
  });
}
