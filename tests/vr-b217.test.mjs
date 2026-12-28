import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { withCampusAccess } from "../src/data/routing.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import {
  withObservedDoors,
  withObservedAccess,
} from "../src/data/observed-doors.js";
import {
  robotRoom,
  diagnosticRoom,
  withGLabFloor,
  withGLabAccess,
} from "../src/data/g-labs.js";
import { gLabPlan, gLabDetail } from "../src/map/g-labs.js";
import { withGeoAccess, withGeoFloor, geoRoom } from "../src/data/b217.js";
import { geoDetail, geoPlan } from "../src/map/b217.js";
import {
  networkRoom,
  radarRoom,
  specialRoom,
  withRadioFloor,
  withAssemblyFloor,
  withAssemblyAccess,
  assemblyRoom,
  withRadioAccess,
} from "../src/data/radio-labs.js";
import { radioPlan, radioDetail } from "../src/map/radio-labs.js";
import { createCampusInterior } from "../src/map/campus-interior.js";

const { graph, source, floors, rawFloors, places } = load("v-78");
const main = "v-78--floor-2--9yb";
const route = (from, to) =>
  findIRouteOptions(graph, from, to, {
    floors: rawFloors,
    walkingFloors: floors,
  });
const pinAt = (floor, point, building) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-78",
      floorId: floor.id,
      building,
      physicalLevel: floor.buildingLevels[building],
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;

const items = places.map((p) => presentPlaceIdentity(p));
for (const [
  r,
  label,
  ref,
  doorNumber,
  edgeNumber,
  area,
  portal,
  counts,
  queries,
  hint,
] of [
  [
    robotRoom,
    "Г-210",
    "202",
    327,
    9045,
    300,
    [6.934475, -30.496435],
    [25, 17, 6, 42, 68, 260, 336],
    ["Мобильная робототехника", "Полигон мобильных роботов"],
    /поле для роботов/,
  ],
  [
    diagnosticRoom,
    "Г-424-1",
    "197",
    "observed-door:" + diagnosticRoom.id,
    "edge:observed-door:" + diagnosticRoom.id,
    "v-78--floor-3--cvi",
    [-30.60098485, -55.66105835],
    [19, 33, 8, 33, 132, 498, 799],
    ["Г-424.1", "Лаборатория испытаний и диагностики"],
    /Г-424-1 слева.*приблизительное/,
  ],
  [
    assemblyRoom,
    "Б-412",
    "066",
    89,
    19684,
    114,
    [167.4483, 0.02215],
    [16, 13, 6, 56, 52, 418, 530],
    ["Сборка РЭС", "Лаборатория сборки и монтажа РЭС", "Монтаж РЭС Б-412"],
    /верстаками с жёлтыми вытяжками/,
  ],
  [
    geoRoom,
    "Б-217",
    "017",
    261,
    8969,
    223,
    [169.6942, -41.7115],
    [31, 41, 8, 39, 164, 707, 1508],
    [
      "ГИС Б-217",
      "Лаборатория геоинформационных систем и технологий",
      "Интерактивные компьютерные кресла",
      "Учебно-научная лаборатория геоинформационных технологий",
    ],
    /стеклянная перегородка/,
  ],
  [
    networkRoom,
    "Б-210",
    "014",
    270,
    8973,
    243,
    [156.2023, -3.61945],
    [28, 36, 8, 40, 144, 518, 506],
    ["Лаборатория сетевых технологий", "Сетевые технологии Б-210"],
    /ряды компьютеров/,
  ],
  [
    radarRoom,
    "Б-202",
    "020",
    274,
    8966,
    221,
    [188.22445, -6.16305],
    [17, 10, 10, 28, 42, 466, 365],
    ["Радиолокация и радионавигация", "TESLA Б-202", "Тесла Б-202"],
    /второй дверью/,
  ],
  [
    specialRoom,
    "Б-215",
    "031",
    286,
    8956,
    217,
    [164.00125, -33.53135],
    [18, 15, 6, 30, 60, 382, 335],
    ["Тесла Б-215", "TESLA Б-215", "Радиоспецтехника Б-215"],
    /три ряда парт/,
  ],
]) {
  const building = label[0],
    observed = r === diagnosticRoom;
  const sheet = r === assemblyRoom || observed ? 3 : 1;
  const previous = observed ? withObservedAccess(source) : source;
  const floor = floors[sheet],
    raw = observed ? withObservedDoors(rawFloors[sheet]) : rawFloors[sheet],
    hall = observed ? area : raw.id + "-area-" + area;
  const pin = (point) => pinAt(floor, point, building),
    guard = createRouteTrackingSurfaceGuard(rawFloors[sheet]);
  const id = r.id,
    room = floor.polygons.find((a) => a.id === id),
    door = observed ? doorNumber : floor.id + "-door-" + doorNumber,
    edge = observed ? edgeNumber : "v-78:edge:" + edgeNumber;
  const [nNodes, nFixtures, blocked, nPaths, outline, strokes, objects] =
    counts;
  const [withFloor, withAccess, plan, detail, flag] =
    building === "Г"
      ? [
          withGLabFloor,
          withGLabAccess,
          gLabPlan,
          gLabDetail,
          observed ? "diagnosticG424" : "robotG210",
        ]
      : r === assemblyRoom
        ? [
            withAssemblyFloor,
            withAssemblyAccess,
            radioPlan,
            radioDetail,
            "assemblyB412",
          ]
        : r === geoRoom
          ? [withGeoFloor, withGeoAccess, geoPlan, geoDetail, "geoLab"]
          : [
              withRadioFloor,
              withRadioAccess,
              radioPlan,
              radioDetail,
              "radioLabs",
            ];
  const nodes = new Map(
    graph.nodes.filter((n) => n.areaId === id).map((n) => [n.id, n]),
  );
  test(
    label +
      " · поиск по описи и по VR приводит к той же единственной двери в корпусе " +
      building,
    () => {
      for (const query of [label, ...queries]) {
        const hit = findPlaces(items, { query }).find((p) => p.id === id);
        assert.equal(hit?.label, label, query);
        assert.equal(hit.physicalLevel, sheet + 1);
        assert.equal(hit.placeEvidence.scene, "mirea-" + ref);
        assert.match(placeDescription(hit), hint);
      }
      assert.equal(graph.rooms[id].building, building);
      assert.deepEqual(
        floor.doors.find((d) => d.id === door),
        raw.doors.find((d) => d.id === door),
      );
      assert.deepEqual(
        graph.edges.find((e) => e.id === edge),
        previous.edges.find((e) => e.id === edge),
      );
      for (const [a, b] of [
        [id, main],
        [main, id],
      ]) {
        const path = route(a, b);
        assert.ok(path.ok && !path.partial);
        if (b === id && building === "Г") {
          const text = path.steps.map((s) => s.text).join(" ");
          assert.match(
            text,
            observed
              ? /войдите в Г-424\. Дверь Г-424-1 слева.*Положение двери приблизительное/i
              : /Г-210 · тёмная дверь в нише/,
          );
        }
        const target = a === main ? path.end : path.start;
        assert.ok(
          Math.hypot(target.point[0] - portal[0], target.point[1] - portal[1]) <
            0.001,
        );
      }
    },
  );

  test(label + " · метки в обоих направлениях обходят столы и приборы", () => {
    assert.equal(nodes.size, nNodes);
    assert.equal(r.fixtures.length, nFixtures);
    assert.equal(
      graph.edges.filter((e) => e.blockedBy === flag && nodes.has(e.from))
        .length,
      blocked,
    );
    const paths = graph.edges.filter(
      (e) => e.eligible && nodes.has(e.from) && nodes.has(e.to),
    );
    assert.equal(paths.length, nPaths);
    function verify(a, b) {
      assert.ok(guard(a, b, id));
      assert.ok(!r.fixtures.some((o) => crosses(a, b, o.points)));
      for (let t = 0; t <= 20; t++)
        assert.ok(
          inside(
            a.map((x, i) => x + ((b[i] - x) * t) / 20),
            room,
          ),
        );
    }
    for (const e of paths) {
      const [a, b] = [e.from, e.to].map((k) => nodes.get(k).position);
      assert.equal(e.kind, "corridor");
      assert.ok(
        Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - e.distanceMeters) <
          0.00001,
      );
      verify(a, b);
    }
    for (const o of r.fixtures) {
      assert.ok(o.points.every((p) => inside(p, room)));
      const q = r.point([(o.x + o.u) * 0.5, (o.z + o.v) * 0.5]);
      assert.ok(!guard(q, q, id));
      assert.equal(
        route(pin(q), id).code,
        "location-connector-unavailable",
        o.type,
      );
    }
    for (const n of nodes.values()) {
      assert.ok(inside(n.position, room));
      for (const p of [
        route(pin(n.position), id),
        route(id, pin(n.position)),
      ]) {
        assert.ok(p.ok && !p.partial && !p.transitions.length, n.id);
        for (const s of p.segments)
          for (let i = 1; i < s.points.length; i++)
            verify(s.points[i - 1], s.points[i]);
      }
    }
  });

  test(label + " · планы и объёмная модель используют одни границы", () => {
    const view = {
      ...floor,
      polygons: [room],
      walls: [],
      doors: [],
      markers: [],
    };
    assert.equal(plan(view).length, outline * 6);
    const fine = detail(view);
    assert.equal(fine.length, strokes * 6);
    if (building === "Г") {
      for (let j = 0; j < fine.length; j += 6)
        assert.ok(
          r.fixtures.some(({ points }) =>
            [j, j + 3].every((k) => inside([fine[k], fine[k + 2]], { points })),
          ),
          label + " · отрезок " + j / 6,
        );
    }
    const group = createCampusInterior(view);
    assert.ok(group.userData.observedRoomIds.includes(id));
    assert.ok(!group.userData.roomIds.includes(id));
    const local = new THREE.Matrix4()
      .makeRotationY(-r.angle)
      .multiply(
        new THREE.Matrix4().makeTranslation(-r.origin[0], 0, -r.origin[1]),
      );
    let solids = 0;
    for (const mesh of group.children) {
      if (!mesh.isInstancedMesh || mesh.name === "Тени у пола") continue;
      mesh.geometry.computeBoundingBox();
      const matrix = new THREE.Matrix4();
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
          mesh.name + " " + i,
        );
      }
    }
    assert.equal(solids, objects);
  });

  test(
    label + " · при изменении комнаты, двери или подхода привязка отключается",
    () => {
      assert.equal(withFloor(floor), floor);
      assert.equal(withAccess(graph), graph);
      for (const altered of [id, hall, door]) {
        const changed = structuredClone(raw);
        if (altered === door)
          changed.doors.find((d) => d.id === door).a[0] += 0.2;
        else changed.polygons.find((p) => p.id === altered).points[1][0] += 0.2;
        assert.equal(withFloor(changed), changed);
        assert.equal(plan(changed), null);
      }
      const portalEdge = previous.edges.find((e) => e.id === edge);
      for (const mutate of [
        (g) => (g.rooms[id].label = "?"),
        (g) => (g.rooms[id].nodeId = g.rooms[main].nodeId),
        (g) => (g.edges.find((e) => e.id === edge).eligible = false),
        (g) =>
          (g.nodes.find((n) => n.id === r.walk.prefix + "n3").position[0] +=
            0.2),
        (g) =>
          (g.nodes.find(
            (n) =>
              n.areaId === hall &&
              [portalEdge.from, portalEdge.to].includes(n.id),
          ).position[0] += 0.2),
      ]) {
        const original = structuredClone(previous);
        mutate(original);
        assert.ok(!withCampusAccess(original)[flag]);
      }
    },
  );
}
