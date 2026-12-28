import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, OrthographicCamera, Vector3 } from "three";
import { industryDetail, industryPlan } from "../src/map/g201.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { visibleBatches } from "../src/map/view-batches.js";
import { conferenceLayout } from "../src/map/conference.js";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { nearPortal } from "../src/data/standard-stairs.js";
import {
  industryRooms,
  gallery,
  withIndustryAccess,
  withIndustryFloor,
} from "../src/data/g201.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { entranceHint } from "../src/data/entrance-hints.js";
import { findPlaces } from "../src/data/place-search.js";

const { graph, source, places, floors, rawFloors } = load("v-78");
const floor = floors[1],
  raw = rawFloors[1];
const all = places.map((p) => presentPlaceIdentity(p));
const guard = createRouteTrackingSurfaceGuard(raw, { requireSourceArea: true });
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-78",
      floorId: raw.id,
      building: "Г",
      physicalLevel: 2,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const route = (from, to) =>
  findIRouteOptions(graph, from, to, {
    floors: rawFloors,
    walkingFloors: floors,
  });
const main = "v-78--floor-2--9yb";
const bearings = [
  null,
  /прямо до стеклянной двери в торце/,
  /Вторая дверь справа/,
  /первая стеклянная дверь справа/,
];
const numbers = [331, 22, 342, 27],
  edges = [9071, 9081, 9083, 9055];
const portal = (j) => {
  const door = raw.doors.find((d) => d.id === raw.id + "-door-" + numbers[j]);
  return door.a.map((x, i) => (x + door.b[i]) / 2);
};
function valid(a, b, room) {
  assert.ok(guard(a, b, room.id), JSON.stringify([room.id, a, b]));
  assert.ok(
    !room.fixtures.some((o) => crosses(a, b, o.points)),
    JSON.stringify([room.id, a, b]),
  );
}
test("Г-201 · от наружного входа через галерею к каждой двери, в обратном порядке и между помещениями", () => {
  assert.ok(floor.industry201 && graph.industry201);
  const entry = graph.nodes.find(
    (n) => n.id === graph.rooms[gallery.id].nodeId,
  );
  assert.equal(entry.id, "v-78:floor-1:6fs:door:62i");
  assert.equal(entry.kind, "door");
  for (const [j, { id }] of industryRooms.entries()) {
    const edge = "v-78:edge:" + edges[j];
    assert.deepEqual(
      graph.edges.find((e) => e.id === edge),
      source.edges.find((e) => e.id === edge),
    );
    const root = route(main, id),
      back = route(id, main);
    assert.ok(root.ok && back.ok && !root.partial && !back.partial);
    assert.ok(
      nearPortal(root.end.point, portal(j)) &&
        nearPortal(back.start.point, portal(j)),
    );
    if (!j) continue;
    const from = route(gallery.id, id),
      to = route(id, gallery.id);
    for (const path of [from, to]) {
      assert.ok(path.ok && !path.partial && !path.transitions.length);
      const p = path.segments[0].points;
      assert.ok(p.length >= 3);
      for (let i = 1; i < p.length; i++) {
        const [a, b] = path === from ? [p[i - 1], p[i]] : [p[i], p[i - 1]];
        if (!nearPortal(b, portal(j))) valid(a, b, gallery);
        else {
          // The projection guard deliberately rejects the room boundary.
          // Check the whole final half-door against the actual source edge.
          const edge = source.edges.find(
            (e) => e.id === "v-78:edge:" + edges[j],
          );
          const ends = [edge.from, edge.to].map((id) =>
            source.nodes.find((n) => n.id === id),
          );
          assert.ok(
            nearPortal(a, ends.find((n) => n.areaId === gallery.id).position),
          );
          assert.ok(
            nearPortal(
              b,
              ends[0].position.map((x, k) => (x + ends[1].position[k]) / 2),
            ),
          );
          assert.ok(!gallery.fixtures.some((o) => crosses(a, b, o.points)));
          valid(
            a,
            a.map((x, k) => x + 0.99 * (b[k] - x)),
            gallery,
          );
        }
      }
    }
    assert.ok(
      nearPortal(from.start.point, entry.position) &&
        nearPortal(to.end.point, entry.position),
    );
    assert.ok(
      nearPortal(from.end.point, portal(j)) &&
        nearPortal(to.start.point, portal(j)),
    );
    for (const path of [root, from])
      assert.equal(
        path.steps.filter((s) => bearings[j].test(s.text)).length,
        1,
      );
    assert.match(to.steps.at(-1).text, /серой двери/);
    assert.ok(!back.steps.some((s) => bearings[j].test(s.text)));
    for (const [k, target] of industryRooms.entries()) {
      if (!k || k === j) continue;
      const q = route(id, target.id);
      assert.ok(q.ok && !q.partial);
      assert.ok(
        nearPortal(q.start.point, portal(j)) &&
          nearPortal(q.end.point, portal(k)),
      );
      assert.ok(!q.steps.some((s) => bearings[k].test(s.text)));
    }
  }
});

test("Г-201 · по назначению и по номеру открывается тот же лист и вид", () => {
  for (const [j, { id }] of industryRooms.entries()) {
    const p = all.find((p) => p.id === id),
      scene = "mirea-" + [206, 213, 217, 207][j];
    assert.equal(p.physicalLevel, 2);
    assert.equal(p.placeEvidence.scene, scene);
    assert.equal(
      findPlaces(all, { query: p.placeType + " " + p.label })[0].id,
      id,
    );
    const polygon = floor.polygons.find((a) => a.id === id);
    assert.equal(
      presentPlaceIdentity(polygon, floor).placeEvidence.scene,
      scene,
    );
    assert.match(
      placeDescription(p),
      [
        /три группы столов/,
        /стенд с роботом/,
        /коричневые столы/,
        /ограждённые стенды/,
      ][j],
    );
    if (!j) continue;
    for (const sheet of [raw, floor]) {
      const hint = entranceHint(p, sheet);
      assert.equal(hint.viaRoomId, gallery.id);
      assert.match(hint.note, bearings[j]);
    }
    assert.equal(entranceHint({ id }), null);
  }
});
for (const [j, room] of industryRooms.entries()) {
  const { id } = room,
    label = graph.rooms[id].label;
  const polygon = floor.polygons.find((p) => p.id === id);
  const nodes = new Map(
    graph.nodes.filter((n) => n.areaId === id).map((n) => [n.id, n]),
  );
  test(label + " · все метки связаны с дверью и обходят обстановку", () => {
    assert.equal(nodes.size, [28, 37, 34, 29][j]);
    const paths = graph.edges.filter(
      (e) => e.eligible && nodes.has(e.from) && nodes.has(e.to),
    );
    assert.equal(paths.length, [124, 117, 54, 67][j]);
    for (const e of paths) {
      const a = nodes.get(e.from).position,
        b = nodes.get(e.to).position;
      valid(a, b, room);
      assert.ok(
        Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - e.distanceMeters) <
          0.00001,
      );
    }
    for (const o of room.fixtures) {
      assert.ok(o.points.every((p) => inside(p, polygon)));
      const point = room.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
      assert.ok(!guard(point, point, id));
      assert.equal(
        route(pin(point), id).code,
        "location-connector-unavailable",
        o.type,
      );
    }
    for (const n of nodes.values()) {
      const q = pin(n.position);
      for (const p of [route(q, id), route(id, q)]) {
        assert.ok(
          p.ok && !p.partial && !p.transitions.length,
          n.id + " " + p.code,
        );
        for (const s of p.segments)
          for (let k = 1; k < s.points.length; k++)
            valid(s.points[k - 1], s.points[k], room);
      }
    }
  });
}

test("Г-201 · визуальные детали целиком внутри занятых зон, на месте общего класса", () => {
  for (const [j, r] of industryRooms.entries()) {
    const view = {
      ...floor,
      polygons: floor.polygons.filter((p) => p.id === r.id),
      walls: [],
      doors: [],
      markers: [],
    };
    const group = createCampusInterior(view);
    assert.ok(group.userData.observedRoomIds.includes(r.id));
    assert.ok(!group.userData.roomIds.includes(r.id));
    const local = new Matrix4()
      .makeRotationY(-r.angle)
      .multiply(new Matrix4().makeTranslation(-r.origin[0], 0, -r.origin[1]));
    let solids = 0;
    for (const mesh of group.children) {
      if (!mesh.isInstancedMesh || mesh.name === "Тени у пола") continue;
      const matrix = new Matrix4();
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        const { min, max } = mesh.geometry.boundingBox
          .clone()
          .applyMatrix4(matrix.premultiply(local));
        if (min.y > 3) continue;
        solids++;
        assert.ok(
          r.fixtures.some(
            (q) =>
              Math.max(q.x - min.x, max.x - q.u, q.z - min.z, max.z - q.v) <
              0.0001,
          ),
          r.id + " " + mesh.name + " " + i,
        );
      }
    }
    const fine = industryDetail(view);
    for (let i = 0; i < fine.length; i += 6)
      assert.ok(
        r.fixtures.some(({ points }) =>
          [i, i + 3].every((k) => inside([fine[k], fine[k + 2]], { points })),
        ),
        r.id + " " + i,
      );
    assert.equal(industryPlan(view).length / 6, 4 * r.fixtures.length);
    assert.equal(fine.length / 6, [66, 404, 366, 221][j]);
    assert.equal(solids, [119, 527, 441, 277][j]);
  }
});

test("Г-201 · изменение подписей, створок или опорных узлов отключает уточнение", () => {
  const plan = withIndustryFloor(raw);
  assert.ok(plan.industry201);
  assert.equal(withIndustryFloor(plan), plan);
  assert.equal(plan.doors, raw.doors);
  assert.deepEqual(
    plan.walls.map(({ industryPanel, ...w }) => w),
    raw.walls,
  );
  for (const [style, n] of [
    ["windows", 5],
    ["glass", 7],
  ]) {
    const spans = plan.walls.filter((w) => w.industryPanel === style);
    assert.equal(spans.length, n);
    const changed = {
      ...raw,
      walls: raw.walls.map((w) =>
        w.id === spans[0].id ? { ...w, source: "other" } : w,
      ),
    };
    assert.ok(!withIndustryFloor(changed).walls.some((w) => w.industryPanel));
  }
  assert.ok(withIndustryAccess(source).industry201);
  for (const [j, { id }] of industryRooms.entries()) {
    const altered = {
      ...raw,
      polygons: raw.polygons.map((p) =>
        p.id === id ? { ...p, label: "?" } : p,
      ),
    };
    const closed = {
      ...raw,
      doors: raw.doors.map((d) =>
        d.id === raw.id + "-door-" + numbers[j] ? { ...d, a: [0, 0] } : d,
      ),
    };
    for (const f of [altered, closed]) {
      assert.equal(withIndustryFloor(f), f);
      assert.equal(
        entranceHint(
          places.find((p) => p.id === industryRooms[1].id),
          f,
        )?.note?.includes("стеклянной двери в торце") || false,
        false,
      );
    }
    const detached = {
      ...source,
      rooms: {
        ...source.rooms,
        [id]: { ...source.rooms[id], nodeId: "other" },
      },
    };
    const blocked = {
      ...source,
      edges: source.edges.map((e) =>
        e.id === "v-78:edge:" + edges[j] ? { ...e, eligible: false } : e,
      ),
    };
    for (const g of [blocked, detached]) assert.equal(withIndustryAccess(g), g);
  }
});

test("Г-201 и Черепаха · лимит полного этажа с уточнениями и все кресла при приближении", () => {
  const group = createCampusInterior(floor);
  const count = () => {
    let triangles = 0;
    group.traverse((mesh) => {
      if (mesh.isInstancedMesh)
        triangles +=
          (mesh.count *
            (mesh.geometry.index?.count ??
              mesh.geometry.attributes.position.count)) /
          3;
    });
    assert.ok(triangles > 0 && triangles < 120000, String(triangles));
  };
  count();
  const seats = conferenceLayout().seats.length;
  function parts(w, h, d) {
    let n = 0;
    const m = new Matrix4(),
      v = new Vector3(),
      size = new Vector3(w, h, d);
    group.traverse((mesh) => {
      if (!mesh.isInstancedMesh) return;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        if (v.setFromMatrixScale(m).distanceTo(size) < 0.00001) n++;
      }
    });
    return n;
  }
  const full = () => {
    assert.equal(parts(0.389, 0.12, 0.43), seats);
    assert.equal(parts(0.389, 0.506, 0.122), seats);
  };
  full();
  const select = visibleBatches(group);
  for (const [x, z] of [
    [95.794, 53.618],
    [-7.969, -66.931],
    [95.794, 53.618],
  ]) {
    const camera = new OrthographicCamera(-19, 19, 19, -19, 0.1, 80);
    camera.up.set(0, 0, -1);
    camera.position.set(x, 35, z);
    const target = new Vector3(x, 0, z);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    select(camera, target, true);
    count();
    if (x > 0) {
      full();
      assert.equal(parts(0.053, 0.58, 0.364), seats);
      assert.equal(parts(0.059, 0.055, 0.45), seats);
    }
  }
});
