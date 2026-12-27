import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Matrix4, Vector3 } from "three";
import { pointInLocationPolygon } from "../src/location.js";
import {
  withLectureAccess,
  withLectureEntrances,
} from "../src/data/lecture-entrances.js";
import { findRoute } from "../src/data/routing.js";
import { numberedChoice } from "../src/data/numbered-rooms.js";
import { placeLocation } from "../src/data/place-location.js";
import { resolveRoom } from "../src/data/utils.js";
import {
  withG309Access,
  withG309Room,
  withG309Search,
} from "../src/data/g309.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import {
  classroomFrame,
  classroomKind,
  classroomObstacles,
  classroomPlan,
} from "../src/map/classroom-layout.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { updateClassroomDetails } from "../src/map/classroom-detail.js";
import { fourthFloorWings } from "../src/map/physical-floor.js";

const read = (path) =>
  JSON.parse(readFileSync(new URL("../public/data/" + path, import.meta.url)));
const floors = [0, 1, 2, 3, 4].map((level) =>
  read("campuses/v-78/v-78-floor" + level + ".json"),
);
function displayed(source) {
  const floor = getObservedFloorView(source);
  return { ...floor, ...indoorOpenings(floor.walls, floor.doors, floor.id) };
}
function roomPlan(floor, p) {
  const nearby = classroomObstacles(floor)(p.points);
  return classroomPlan(p, p, nearby, classroomKind(p, floor));
}

test("Г-309 is one continuous room with just the corridor entrance facing Г-326", () => {
  const raw = floors[2],
    snapshot = JSON.stringify(raw);
  const parts = raw.polygons.filter((p) => p.label === "Г-309");
  assert.equal(parts.length, 3);
  const floor = withG309Room(raw);
  assert.equal(withG309Room(floor), floor);
  assert.equal(withG309Room(floors[1]), floors[1]);
  assert.equal(JSON.stringify(raw), snapshot);
  assert.deepEqual(
    floor.polygons.filter((p) => p.label === "Г-309"),
    [floor.g309],
  );
  assert.equal(floor.footprints, raw.footprints);
  for (const p of parts) {
    assert.ok(pointInLocationPolygon(p.center, floor.g309));
    for (const point of p.points) {
      const inset = point.map((x, i) => 0.99 * x + 0.01 * floor.g309.center[i]);
      assert.ok(pointInLocationPolygon(inset, floor.g309));
    }
  }
  const missing = {
    ...raw,
    doors: raw.doors.filter((d) => d.id !== "v-78-floor2-door-226"),
  };
  assert.equal(withG309Room(missing), missing);
  const changed = raw.doors.filter((d) => !floor.doors.includes(d));
  assert.deepEqual(
    changed.map((d) => d.id),
    [212, 234, 248].map((n) => "v-78-floor2-door-" + n),
  );
  const side = changed[1];
  assert.ok(floor.walls.some((w) => w.a === side.a && w.b === side.b));
  // Every remaining wall near the centreline is on or outside the contour.
  for (const { a, b } of floor.walls) {
    const midpoint = a.map((x, i) => (x + b[i]) / 2);
    if (Math.hypot(...midpoint.map((x, i) => x - floor.g309.center[i])) > 9)
      continue;
    const outward = midpoint.map(
      (x, i) => x + 0.01 * (x - floor.g309.center[i]),
    );
    assert.equal(pointInLocationPolygon(outward, floor.g309), false);
  }
  const { frame, teacher, board, desks } = roomPlan(displayed(raw), floor.g309);
  assert.equal(frame.doors.length, 1);
  assert.ok(Math.abs(board.u) < 0.2 && board.width > 3.8);
  assert.ok(Math.abs(teacher.u - board.u) < 0.1);
  assert.equal(new Set(desks.map((d) => d.u)).size, 3);
  assert.ok(desks.length >= 18);
  const search = withG309Search(read("search-index.json"), [floor]);
  assert.deepEqual(
    search.filter((p) => p.label === "Г-309").map((p) => p.id),
    [floor.g309.id],
  );
  for (const p of parts) {
    for (const resolve of [resolveSavedMapPlace, resolveSavedRoutePlace]) {
      const record = resolve(p.id, search, [floor], floor);
      assert.equal(record.id, floor.g309.id);
      assert.deepEqual(record.center, floor.g309.center);
    }
  }
});

test("Г-309 shows the corridor entrance from its card, search and old links without a part number", () => {
  const raw = floors[2];
  const floor = withG309Room(raw);
  const original = read("search-index.json");
  const search = withG309Search(original, [floor]);
  const parts = original.filter((p) => p.label === "Г-309");
  assert.equal(parts.length, 3);
  for (const part of parts) {
    const saved = resolveSavedMapPlace(part.id, search, [floor], floor);
    for (const place of [saved, resolveRoom(floor, part), floor.g309]) {
      assert.equal(numberedChoice(place), "");
      const location = placeLocation(place, floor);
      assert.equal(location.summary, "Корпус Г · 3 этаж");
      assert.equal(location.landmark, "Вход из коридора со стороны Г-326");
    }
    // The uncorrected plan must retain its own hints if the merge guards fail.
    assert.match(placeLocation(part, raw).landmark, /из 3 на плане/);
  }
  const neighbours = search.filter((p) => p.label === "Г-310");
  assert.equal(neighbours.length, 2);
  for (const p of neighbours)
    assert.match(placeLocation(p, floor).landmark, /из 2 на плане/);
});

test("Both directions and all saved Г-309 IDs use the same door and respect closures", () => {
  const raw = read("routing/v-78.json"),
    graph = withG309Access(raw);
  assert.equal(withG309Access(graph), graph);
  assert.equal(raw.edges.length - graph.edges.length, 1);
  const ids = floors[2].polygons
    .filter((p) => p.label === "Г-309")
    .map((p) => p.id);
  const entry = "v-78--floor-2--9yb",
    g326 = "v-78--floor-2--a3g",
    g317 = "v-78--floor-2--a4g";
  const door = floors[2].doors.find((d) => d.id.endsWith("-226"));
  const center = door.a.map((x, i) => (x + door.b[i]) / 2);
  for (const id of ids) {
    for (const other of [entry, g326, g317]) {
      for (const [from, to] of [
        [id, other],
        [other, id],
      ]) {
        const path = findRoute(raw, from, to, { walkingFloors: floors });
        assert.ok(path.ok, from + " → " + to);
        const doors = path.edges.filter((e) => e.kind === "door");
        const end = from === id ? 0 : -1;
        assert.equal(doors.at(end).sourceId, "9tt");
        assert.ok(
          !doors.some((e) => ["9tf", "9u1", "9uf"].includes(e.sourceId)),
        );
        const point = path.segments.at(end).points.at(end);
        assert.ok(Math.hypot(...point.map((x, i) => x - center[i])) < 0.001);
      }
    }
    assert.equal(findRoute(raw, id, ids[0]).code, "same-place");
    const closed = findRoute(raw, entry, id, {
      blockedEdgeIds: ["v-78:edge:15536"],
    });
    assert.equal(closed.code, "no-path");
  }
});

test("Three banks fit Г-317 and similar rooms without filling the second doorway", () => {
  const expected = new Set([
    "Г-317",
    "Г-305",
    "Г-214",
    "Б-220",
    "В-111",
    "Д-221",
    "И-128",
    "А-311",
  ]);
  for (const raw of floors) {
    const floor = displayed(raw);
    for (const p of floor.polygons) {
      if (!expected.has(p.label)) continue;
      const { frame, teacher, desks } = roomPlan(floor, p);
      assert.ok(teacher, p.label);
      assert.equal(new Set(desks.map((d) => d.u)).size, 3, p.label);
      if (p.label === "Г-317") {
        assert.equal(frame.doors.length, 2);
        assert.equal(new Set(desks.map((d) => d.v)).size, 3);
        assert.equal(desks.length, 8);
      }
      expected.delete(p.label);
    }
  }
  assert.equal(expected.size, 0);
});

test("A2 keeps exactly one corridor entrance per lecture hall. A3 and internal doors stay intact", () => {
  const floor = floors[2],
    before = JSON.stringify(floor);
  const fixed = withLectureEntrances(floor);
  assert.equal(withLectureEntrances(floors[3]), floors[3]);
  assert.equal(withLectureEntrances(fixed), fixed);
  assert.equal(JSON.stringify(floor), before);
  assert.deepEqual(
    floor.doors.filter((d) => !fixed.doors.includes(d)).map((d) => d.id),
    [21, 54, 66, 67, 75].map((i) => "v-78-floor2-door-" + i),
  );
  assert.equal(fixed.walls.length, floor.walls.length + 5);
  for (const p of fixed.polygons.filter(
    (p) => classroomKind(p, fixed) === "lecture",
  )) {
    const { frame: f } = roomPlan(fixed, p);
    const doors = f.doors.filter(
      (d) => Math.abs(d.x - f.width / 2) < 0.2 && Math.abs(d.nz) > 0.95,
    );
    assert.equal(doors.length, 1, p.label);
    assert.ok(doors[0].z < 0, p.label);
  }
  const changed = structuredClone(floor);
  changed.doors[21].a[0] += 1;
  assert.ok(withLectureEntrances(changed).doors.includes(changed.doors[21]));
});

test("Both directions between the main entrance and all 18 lecture rooms use remaining doors", () => {
  const graph = read("routing/v-78.json"),
    fixed = withLectureAccess(graph);
  const left = new Set(["9p1", "9pm", "9pe", "9pd", "9o4"]);
  const right = ["9no", "9op", "9pc", "9pw", "9pt", "9pn", "9o8", "9o1"];
  assert.equal(graph.edges.length - fixed.edges.length, 5);
  assert.equal(withLectureAccess(fixed), fixed);
  const entrance = "v-78--floor-2--9yb";
  let count = 0;
  for (const floor of floors.slice(2, 4)) {
    for (const p of floor.polygons.filter(
      (p) => classroomKind(p, floor) === "lecture",
    )) {
      for (const [from, to] of [
        [entrance, p.id],
        [p.id, entrance],
      ]) {
        const path = findRoute(graph, from, to);
        assert.ok(path.ok, p.label + " " + path.code);
        const doors = path.edges.filter((e) => e.kind === "door");
        assert.ok(!doors.some((e) => left.has(e.sourceId)));
        const end = from === entrance ? doors.at(-1) : doors[0];
        if (floor.id === "v-78-floor2")
          assert.equal(
            end.sourceId,
            right[Number(p.label.slice(2)) - 1],
            p.label,
          );
      }
      count++;
    }
  }
  assert.equal(count, 18);
});

test("The wall nearest the entrance is used on either side, with three clear desk banks", () => {
  for (const reverse of [false, true])
    for (const doorX of [1.4, 6.6]) {
      const p = {
        id: "test",
        kind: "room",
        label: "А-216",
        points: [
          [0, 0],
          [8, 0],
          [8, 8],
          [0, 8],
        ],
      };
      const corridor = {
        kind: "circulation",
        points: [
          [0, 8],
          [8, 8],
          [8, 10],
          [0, 10],
        ],
      };
      const door = { a: [doorX - 0.44, 8], b: [doorX + 0.44, 8] };
      if (reverse) [door.a, door.b] = [door.b, door.a];
      const floor = {
        polygons: [p, corridor],
        doors: [{ a: [0, 1.3], b: [0, 2.4] }, door],
        walls: [],
      };
      const { frame, board, teacher, desks } = roomPlan(floor, p);
      const [x, z] = frame.world(board.u, board.v);
      assert.ok(doorX < 4 ? x < 0.5 : x > 7.5);
      assert.ok(z > 2 && z < 6);
      assert.ok(board.v < teacher.v);
      assert.equal(new Set(desks.map((d) => d.u)).size, 3);
      assert.ok(desks.every((d) => d.v > teacher.v + 1));
    }
});

test("Raked seating has continuous benches, ascending tiers, a side aisle and an empty rear landing", () => {
  for (const raw of floors.slice(2, 4)) {
    const f = displayed(raw);
    const rooms = f.polygons.filter((p) => classroomKind(p, f) === "lecture");
    assert.equal(rooms.length, f.id === "v-78-floor2" ? 8 : 10);
    for (const p of rooms) {
      const { hall, frame } = roomPlan(f, p);
      assert.ok(hall, p.label);
      const {
        left,
        right,
        aisle,
        rise,
        sign,
        screen,
        desk,
        first,
        count,
        back,
        end,
      } = hall;
      assert.ok(aisle > 1 && end - back > 1 && rise > 0 && count >= 6);
      assert.ok(screen.v < desk.v && desk.v < first && desk.width > 3);
      assert.ok(
        frame.fits(
          (left + right) / 2,
          (sign * (end + first)) / 2,
          right - left,
          end - first,
        ),
      );
      const model = createCampusInterior({ ...f, polygons: [p] });
      const batch = model.getObjectByName("box-stone");
      const seatHeights = [],
        tableHeights = [],
        matrix = new Matrix4(),
        point = new Vector3();
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, matrix);
        const scale = new Vector3().setFromMatrixScale(matrix);
        if (scale.x > right - left - aisle - 0.2) {
          if (Math.abs(scale.z - 0.364) < 0.001)
            seatHeights.push(matrix.elements[13]);
          if (Math.abs(scale.z - 0.524) < 0.001)
            tableHeights.push(matrix.elements[13]);
        }
        for (const x of [-0.5, 0.5])
          for (const z of [-0.5, 0.5]) {
            point.set(x, 0, z).applyMatrix4(matrix);
            assert.ok(pointInLocationPolygon([point.x, point.z], p), p.label);
          }
      }
      for (const heights of [seatHeights, tableHeights]) {
        assert.equal(heights.length, count, p.label);
        assert.ok(
          heights.every(
            (v, i) => !i || Math.abs(v - heights[i - 1] - rise) < 1e-5,
          ),
        );
      }
    }
  }
});

test("V-78 furniture fits the real cutaway and leaves small connecting spaces, services and stair cells empty", () => {
  const tooSmall = [];
  for (const raw of floors) {
    const f = displayed(raw),
      obstacles = classroomObstacles(f);
    const model = createCampusInterior(f);
    const furnished = new Set(model.userData.roomIds);
    for (const p of f.polygons) {
      const kind = classroomKind(p, f);
      if (!kind) {
        assert.ok(!furnished.has(p.id), p.label);
        continue;
      }
      const layout = classroomPlan(p, p, obstacles(p.points), kind);
      if (!layout) {
        tooSmall.push(p.id);
        continue;
      }
      assert.ok(furnished.has(p.id), p.label);
      const { frame, teacher, board, desks } = layout;
      if (teacher) {
        assert.ok(teacher.v > board.v);
        assert.ok(
          frame.fits(teacher.u, teacher.v, teacher.span, teacher.depth),
        );
        assert.ok(frame.fits(teacher.u, teacher.v - teacher.chair, 0.46, 0.46));
      }
      if (board) assert.ok(frame.fits(board.u, board.v, board.width, 0.188));
      for (const d of desks || []) {
        assert.ok(
          frame.fits(d.u, d.v, d.span, d.short ? 0.86 : d.seats ? 1.08 : 0.49),
          p.label,
        );
        if (teacher) assert.ok(d.v - 0.43 > teacher.v + teacher.depth / 2);
        for (const other of desks) {
          if (d === other) continue;
          if (d.u === other.u)
            assert.ok(
              Math.abs(d.v - other.v) >= (d.short ? 1.03 : 1.12),
              p.label,
            );
          else
            assert.ok(
              Math.abs(d.u - other.u) >= (d.span + other.span) / 2 + 0.45,
              p.label,
            );
        }
      }
    }
    for (const id of [
      "v-78--floor-1--68n",
      "v-78--floor-0--1xb",
      "v-78--floor-1--6je",
      "v-78--floor-1--6kk",
      "v-78--floor-2--9z2",
    ])
      assert.ok(!furnished.has(id));
  }
  assert.deepEqual(
    tooSmall.sort(),
    [
      "v-78--floor-1--66r",
      "v-78--floor-1--67r",
      // Keep every mapped door-to-door aisle in the 13-door А-101-1
      // passage and the smaller vestibules В-201 and Г-215 clear.
      "v-78--floor-1--6ak",
      "v-78--floor-1--6de",
      "v-78--floor-1--6es",
      // The 1.8 × 1.6 m entry section of И-125 now has a corridor door.
      "v-78--floor-1--6h6",
      "v-78--floor-2--a6r",
    ].sort(),
  );
  const hole = {
    kind: "room",
    points: [
      [0, 0],
      [8, 0],
      [8, 8],
      [0, 8],
    ],
    holes: [
      [
        [3, 3],
        [5, 3],
        [5, 5],
        [3, 5],
      ],
    ],
  };
  assert.equal(classroomFrame(hole).fits(0, 0, 4, 4), false);
});

test("Detailed chairs follow the camera without moving desktops, including fourth-floor wings", () => {
  const f = displayed(floors[4]),
    peers = fourthFloorWings(f, floors);
  const all = { ...f };
  for (const key of ["doors", "walls", "polygons"])
    all[key] = [...f[key], ...peers[key]];
  const group = createCampusInterior(all);
  const parent = { visible: true, children: [group] };
  const batch = group.getObjectByName("box-stone");
  const seats = group.getObjectByName("classroom-seats");
  assert.equal(seats.geometry, batch.geometry);
  assert.equal(seats.material, batch.material);
  assert.ok(seats.count <= seats.instanceMatrix.count);
  const fixedVersion = batch.instanceMatrix.version;
  let prev;
  assert.ok(
    group.userData.roomIds.some((id) =>
      peers.polygons.some((p) => p.id === id),
    ),
  );
  const first = batch.instanceMatrix.array.slice(0, 16);
  for (const name of ["А", "Д", "А"]) {
    const p = all.polygons.find(
      (r) => r.building === name && group.userData.roomIds.includes(r.id),
    );
    const [x, z] = p.center;
    updateClassroomDetails(parent, { x, z });
    const version = seats.instanceMatrix.version;
    assert.ok(seats.count > 0 && seats.count <= seats.instanceMatrix.count);
    if (prev != null) assert.ok(version > prev, "switch wings");
    prev = version;
    updateClassroomDetails(parent, { x: x + 0.5, z });
    assert.equal(seats.instanceMatrix.version, version);
    assert.equal(batch.instanceMatrix.version, fixedVersion);
    assert.deepEqual(batch.instanceMatrix.array.slice(0, 16), first);
    assert.ok(batch.count <= batch.instanceMatrix.count);
    let triangles = 0;
    group.traverse((o) => {
      if (o.isInstancedMesh)
        triangles +=
          (o.count *
            (o.geometry.index?.count || o.geometry.attributes.position.count)) /
          3;
    });
    assert.ok(triangles < 120000);
  }
});
