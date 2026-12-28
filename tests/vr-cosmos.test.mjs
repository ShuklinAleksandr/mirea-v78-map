import test from "node:test";
import assert from "node:assert/strict";
import { load, read } from "../scripts/vr-audit/maps.mjs";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import {
  withCosmosAccess,
  withCosmosFloor,
  cosmosLabs,
  cosmosFixtures,
  cosmosPoint,
  cosmosLocal,
  cosmosHall,
} from "../src/data/cosmos.js";
import { cosmosPlan, cosmosDetail, cosmosInterior } from "../src/map/cosmos.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  placeDescription,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { pointInLocationPolygon as inside } from "../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import clipping from "polygon-clipping";
import { readFileSync } from "node:fs";

const { source, graph, rawFloors, floors, places } = load("v-78");
const floor = floors[3],
  raw = rawFloors[3];
const survey = read("src/data/cosmos-portals.json");
function polygon(f, id) {
  return f.polygons.find((p) => p.id === id);
}
const wing = (k) => "v-78--floor-3--" + k;
const viaWest = wing("cs5"),
  viaEast = wing("csx"),
  main = "v-78--floor-2--9yb";
const lab = cosmosLabs.map((a) => a.id);
const edge = (i) => "v-78:edge:" + i;
function route(a, b, closed = [], g = graph, fs = rawFloors) {
  return findNavigationRoute(g, a, b, {
    floors: fs,
    walkingFloors: fs,
    blockedEdgeIds: closed.map(edge),
  });
}
function almost(a, b, eps = 0.0002) {
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < eps, JSON.stringify([a, b]));
}
function key(id) {
  return floor.id + "-door-" + id;
}
test("Б4 · the number over the wavy film is 420. The original, swapped tour titles remain in the register", () => {
  const data = readFileSync(
    new URL("../docs/vr-audit/places.tsv", import.meta.url),
    "utf8",
  )
    .split("\n")
    .map((row) => row.split("\t"));
  for (const [scene, i] of [
    ["mirea-035", 0],
    ["mirea-038", 5],
  ])
    assert.equal(data.find((r) => r[0] === scene)[6], lab[i]);
  const index = places.map((p) => presentPlaceIdentity(p, floors[p.level]));
  for (const query of ["Космоцентр", "Холл Космоцентра", "Холл космоцента"]) {
    const h = findPlaces(index, { query })[0];
    assert.equal(h.id, cosmosHall);
    assert.equal(h.label, "Холл Космоцентра");
    assert.equal(h.building, "Б");
    assert.equal(h.physicalLevel, 4);
  }
  const regex = [/волнами/, /экрана/, /полос/, /ромбов/, /кресел/, /точками/];
  for (const [i, id] of lab.entries()) {
    const item = index.find((q) => q.id === id);
    assert.match(placeDescription(item), regex[i]);
    assert.equal(findPlaces(index, { query: item.label })[0].id, id);
  }
  assert.equal(polygon(raw, cosmosHall).label, "Холл космоцента");
  assert.equal(polygon(floor, cosmosHall).label, graph.rooms[cosmosHall].label);
});
test("Б4 · six doors, two end passages and no doorway through the continuous workbench in Б-423", () => {
  assert.ok(floor.cosmos && graph.cosmos && !raw.cosmos && !source.cosmos);
  assert.equal(getObservedFloorView(floor), floor);
  assert.equal(withCosmosAccess(graph), graph);
  const all = [
    ...lab,
    cosmosHall,
    floor.id + "-area-82",
    floor.id + "-area-107",
  ];
  function union(f) {
    return clipping.union(...all.map((k) => [polygon(f, k).points]));
  }
  assert.deepEqual(clipping.xor(union(raw), union(floor)), []);
  const openings = indoorOpenings(floor.walls, floor.doors, floor.id);
  for (const p of survey.portals) {
    const door = openings.doors.find((d) => d.id === key(p.id));
    const e = graph.edges.find((e) => e.id === edge(p.edge));
    if (p.role === "sealed") {
      assert.ok(!door && !e.eligible);
      assert.ok(
        floor.walls.some(
          (w) => w.source === "cosmos-hall" && w.a[0] === p.before[0][0],
        ),
      );
      continue;
    }
    assert.ok(e.eligible && e.bidirectional);
    for (const [j, end] of ["a", "b"].entries()) {
      almost(door[end], p.after[j]);
      assert.ok(
        openings.walls.some((w) =>
          [w.a, w.b].some(
            (q) =>
              Math.hypot(door[end][0] - q[0], door[end][1] - q[1]) < 0.0002,
          ),
        ),
        JSON.stringify([p.role, end]),
      );
    }
    assert.equal(door.cosmosDoor, p.role);
    const [a, b] = [e.from, e.to].map((id) =>
      graph.nodes.find((n) => n.id === id),
    );
    for (const n of [a, b])
      assert.ok(inside(n.position, polygon(floor, n.areaId)));
    if (p.role !== "open")
      almost(
        a.position.map((x, j) => (x + b.position[j]) / 2),
        door.a.map((x, j) => (x + door.b[j]) / 2),
      );
  }
});
test("Б4 · all ordered paths avoid seats, pillar, braces and the doorless side of 423", () => {
  const endpoints = [...lab, cosmosHall, viaWest, viaEast, main];
  for (const a of endpoints)
    for (const b of endpoints) {
      if (a === b) continue;
      const r = route(a, b);
      assert.ok(r.ok && !r.partial, JSON.stringify([a, b, r.code]));
      assert.ok(!r.edges.some((e) => e.id === edge(19650)));
      for (const [i, k] of lab.entries()) {
        if (a !== k && b !== k) continue;
        assert.ok(r.edges.some((e) => e.id === edge(survey.portals[i].edge)));
      }
      for (const s of r.segments) {
        if (s.floorId !== floor.id) continue;
        for (let i = 1; i < s.points.length; i++)
          for (const z of cosmosFixtures)
            assert.ok(
              !crosses(s.points[i - 1], s.points[i], z.points),
              JSON.stringify([a, b, z.type]),
            );
      }
      if (a === cosmosHall) almost(r.start.point, cosmosPoint([0, 0]));
      if (b === cosmosHall) almost(r.end.point, cosmosPoint([0, 0]));
    }
});
test("Б4 · the closed lab is not entered through a neighbour, including from the raw graph", () => {
  for (const g of [source, graph])
    for (const [i, k] of lab.entries()) {
      const e = survey.portals[i].edge;
      for (const [a, b] of [
        [viaEast, k],
        [k, viaWest],
      ])
        assert.equal(route(a, b, [e], g).code, "no-path");
    }
  const west = route(viaWest, lab[5]),
    east = route(viaEast, lab[3]);
  assert.ok(west.steps.some((s) => s.text.includes("белой колонны")));
  assert.ok(east.steps.some((s) => /тёмную дверь.*налево/.test(s.text)));
  assert.ok(
    route(lab[3], viaEast).steps.some((s) => /Выйдите из холла/.test(s.text)),
  );
  assert.match(east.steps.at(-1).text, /ромбами/);
  assert.ok(east.edges.some((e) => e.id === edge(19652)));
  assert.ok(
    route(viaEast, lab[3], [19652]).edges.some((e) => e.id === edge(19677)),
  );
});

test("Б4 · the overlay fails closed if any number, outline, doorway, boundary or graph binding changes", () => {
  const clone = (patch) => ({ ...raw, ...patch });
  const id = lab[3];
  const altered = [
    clone({
      polygons: raw.polygons.map((p) =>
        p.id === id ? { ...p, label: "Б-421" } : p,
      ),
    }),
    clone({
      polygons: raw.polygons.map((p) =>
        p.id === id ? { ...p, points: p.points.slice(1) } : p,
      ),
    }),
    clone({ doors: raw.doors.filter((d) => d.id !== key(111)) }),
    clone({
      doors: raw.doors.map((d) =>
        d.id === key(103) ? { ...d, b: [0, 0] } : d,
      ),
    }),
    clone({ walls: raw.walls.filter((_, i) => i !== 653) }),
    clone({ source: { ...raw.source, svgSha256: "" } }),
  ];
  for (const item of altered) {
    assert.equal(withCosmosFloor(item), item);
    const fs = rawFloors.map((f) => (f === raw ? item : f));
    assert.equal(route(viaEast, id, [], graph, fs).code, "no-path");
  }
  const changed = {
    ...source,
    nodes: source.nodes.map((n) =>
      n.id === "v-78:floor-3:cu2:door:cll" ? { ...n, position: [0, 0] } : n,
    ),
  };
  assert.equal(withCosmosAccess(changed), changed);
});
test("Б4 · 2D and 3D use the same positions, internal doors, four glass patterns and two pairs of sloping braces", () => {
  const label = [],
    beams = [],
    seat = [],
    benches = [];
  const kit = {
    box(x, y, z, w, h, d) {
      if (y === 0.731 && h === 0.491) seat.push([x, z]);
      if (y === 0.738 && h === 0.052) benches.push([x, z]);
    },
    beam(a, b) {
      beams.push([a, b]);
    },
    shade() {},
    sphere() {},
    dot() {},
    dome() {},
    round() {},
    sign(...args) {
      label.push(args);
    },
  };
  assert.equal(cosmosPlan(raw), null);
  assert.ok(cosmosPlan(floor).length > 600);
  const seen = cosmosInterior(kit, floor, () => {});
  assert.equal(seen.length, 5);
  assert.equal(seat.length, 27);
  assert.equal(benches.length, 19);
  for (const p of seat.concat(benches))
    assert.ok(cosmosFixtures.some((z) => inside(p, z)));
  for (const item of cosmosFixtures) {
    for (const p of item.points)
      assert.ok(
        inside(p, polygon(floor, item.areaId)),
        JSON.stringify([item.type, cosmosLocal(p)]),
      );
  }
  assert.equal(beams.length, 4);
  for (const [a, b] of beams) {
    const t = (1.74 - a[1]) / (b[1] - a[1]);
    for (const v of [0, 0.5 * t, t]) {
      const p = [a[0] + v * (b[0] - a[0]), a[2] + v * (b[2] - a[2])];
      assert.ok(
        cosmosFixtures.some(
          (r) => ["base", "buttress"].includes(r.type) && inside(p, r),
        ),
        JSON.stringify(cosmosLocal(p)),
      );
    }
  }
  const glass = label.filter((r) => r[6].doubleSided);
  assert.equal(new Set(glass.map((r) => r[5][0])).size, 4);
  assert.equal(glass.length, 8);
  for (const { label: name } of cosmosLabs)
    assert.ok(label.find((r) => r[5][0] === name));
  const group = createCampusInterior(floor);
  for (const k of seen) {
    assert.ok(group.userData.observedRoomIds.includes(k));
    assert.ok(!group.userData.roomIds.includes(k));
  }
});

test("Б4 · приборы и кресла видны на плане только в границах проверенных препятствий", () => {
  assert.deepEqual(cosmosDetail(raw), []);
  assert.deepEqual(
    cosmosDetail({
      ...floor,
      polygons: floor.polygons.filter((p) => p.id !== cosmosHall),
    }),
    [],
  );
  const lines = cosmosDetail(floor),
    counts = {};
  for (let i = 0; i < lines.length; i += 6) {
    const [x, y, z, X, Y, Z] = lines.slice(i, i + 6);
    assert.equal(y, 0.146);
    assert.equal(Y, y);
    assert.ok(Math.hypot(X - x, Z - z) > 0.01);
    const owners = cosmosFixtures.filter(
      (q) => inside([x, z], q) && inside([X, Z], q),
    );
    assert.equal(owners.length, 1, [x, z, X, Z].join(" "));
    const key = owners[0].cell;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  assert.deepEqual(counts, {
    cu2: 140,
    ctg: 148,
    cu5: 210,
    cto: 267,
    cub: 256,
    ctw: 147,
  });
  const hall = polygon(floor, cosmosHall);
  assert.equal(
    cosmosDetail({ ...floor, polygons: [hall, polygon(floor, lab[1])] }).length,
    counts.cu2 * 6,
  );
});

test("Б4 · mirea-041…047. Колпак только в Б-422, телефоны в Б-423, стойка и ящики в Б-424", () => {
  const owners = {};
  function record(key, x, z) {
    const fixture = cosmosFixtures.find((q) => inside([x, z], q));
    assert.ok(fixture, key);
    (owners[key] ??= new Set()).add(fixture.areaId);
  }
  cosmosInterior(
    {
      box(x, y, z, w, h, d, c) {
        if (y === 0.865 && c === 0x151d27) record("phone", x, z);
        if (y === 0.553 && h === 0.308) record("drawer", x, z);
        if (y === 1.575 && c === 0x4bb39f) record("server", x, z);
      },
      dome(x, y, z, r) {
        for (const [u, v] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r],
        ])
          record("dome", x + u, z + v);
      },
      dot(x, y, z) {
        record("dish", x, z);
      },
      round() {},
      shade() {},
      beam() {},
      sign() {},
    },
    floor,
    () => {},
  );
  assert.deepEqual(owners, {
    phone: new Set([lab[3]]),
    drawer: new Set([lab[4]]),
    server: new Set([lab[4]]),
    dome: new Set([lab[2]]),
    dish: new Set([lab[2]]),
  });
});
