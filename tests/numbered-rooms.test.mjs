import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { findPlaces } from "../src/data/place-search.js";
import { findNextPlaces } from "../src/data/next-place-search.js";
import {
  buildPlaceLandmarks,
  placeLocation,
} from "../src/data/place-location.js";
import choices from "../src/data/numbered-room-hints.json" with { type: "json" };
import {
  detailedNumberIds,
  entryForPart,
  hasUnmarkedDoor,
  numberedChoice,
  numberedCaption,
  otherNumberedPlaces,
  routeMarkOptions,
  numberedDestinations,
  secondaryRoomIds,
} from "../src/data/numbered-rooms.js";
import {
  resolveSavedMapPlace,
  resolveSavedRoutePlace,
} from "../src/data/saved-map-place.js";
import pairs from "../src/data/numbered-room-parts.json" with { type: "json" };
const read = (path) =>
  JSON.parse(
    readFileSync(
      new URL("../public/data/" + path + ".json", import.meta.url),
      "utf8",
    ),
  );
const all = read("search-index");
const byId = new Map(all.map((r) => [r.id, r]));
test("401 keeps every separate room and puts the two mapped doors first", () => {
  const rooms = all.filter((r) => r.campusId === "s-20" && r.label === "401");
  assert.equal(rooms.length, 7);
  for (const find of [findPlaces, findNextPlaces]) {
    const matches = find(rooms, { query: "401" });
    assert.deepEqual(matches.map(hasUnmarkedDoor), [
      false,
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
    assert.deepEqual(new Set(matches), new Set(rooms));
  }
  const detailed = detailedNumberIds(rooms);
  assert.deepEqual(
    detailed,
    new Set(rooms.filter(hasUnmarkedDoor).map((r) => r.id)),
  );
  assert.equal(detailedNumberIds(rooms.filter(hasUnmarkedDoor)).size, 0);
  assert.equal(detailedNumberIds(rooms.slice(0, 2)).size, 0);
  for (const changed of [
    { center: [160, 240] },
    { floorId: "other" },
    { building: "Б" },
    { label: "402" },
  ]) {
    assert.equal(
      detailedNumberIds([{ ...rooms[0], ...changed }, ...rooms.slice(1)]).has(
        rooms[0].id,
      ),
      false,
    );
  }
});
test("Numbered choices remain distinct and only describe the matched plan records", () => {
  const groups = new Map();
  for (const [
    id,
    [label, index, total, hasDoor, near, distance],
  ] of Object.entries(choices)) {
    const room = byId.get(id);
    assert.equal(room.kind, "room");
    assert.equal(room.label, label);
    assert.ok(total > 1 && index >= 1 && index <= total);
    const key = [room.floorId, room.building, label].join("|");
    if (!groups.has(key)) groups.set(key, new Set());
    const text = numberedChoice(room);
    assert.ok(text.startsWith(index + " из " + total + " на плане"));
    assert.ok(!groups.get(key).has(text));
    groups.get(key).add(text);
    assert.equal(numberedChoice({ ...room, kind: "entrance" }), "");
    assert.equal(numberedChoice({ ...room, label: "другой номер" }), "");
    assert.equal(text.includes("дверь не отмечена"), !hasDoor);
    if (near) {
      assert.ok(hasDoor && near !== label);
      assert.ok(distance > 0 && distance <= 15);
      assert.ok(text.endsWith("около " + distance + " м от " + near));
    } else assert.ok(!text.includes("около"));
  }
  // Т-316 is one classroom. The second area is its access corridor.
  // The two pieces of 399а have a single accessible entrance beyond 383.
  assert.equal(choices["s-20--floor-2--2uv"], undefined);
  assert.equal(Object.keys(choices).length, 301);
  assert.equal(choices["v-86--floor-5--5c0"], undefined);
  assert.equal(choices["v-86--floor-5--5c5"], undefined);
  assert.deepEqual(choices["v-86--floor-5--5b8"].slice(-2), ["Т-313а", 5]);
  assert.equal(numberedChoice({ kind: "room", id: "constructor" }), "");
});

test("Both Д-201 choices use a corridor walk from the actual door to Д-203", () => {
  const graph = read("routing/v-78");
  const pair = ["v-78--floor-1--6fv", "v-78--floor-1--6gc"];
  const numberedDoorIds = new Set(pair);
  const hints = buildPlaceLandmarks(graph, all, {
    numberedDoorIds,
    maxDistance: 15,
  });
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const edges = new Map(graph.edges.map((e) => [e.id, e]));
  for (const [i, id] of pair.entries()) {
    const room = byId.get(id);
    const hint = hints.get(id);
    assert.equal(hint.label, "Д-203");
    assert.equal(hint.building, room.building);
    assert.equal(hint.floorId, room.floorId);
    assert.equal(Math.round(hint.distanceMeters), [9, 5][i]);
    assert.equal(
      placeLocation(room, graph.floors[room.floorId]).landmark,
      numberedChoice(room),
    );
    let node;
    let length = 0;
    for (const edgeId of hint.edgeIds) {
      const e = edges.get(edgeId);
      assert.ok(e.eligible && ["door", "corridor"].includes(e.kind));
      if (!node) {
        node = nodes.get(e.from).areaId === id ? e.from : e.to;
        assert.equal(nodes.get(node).kind, "door");
        assert.equal(nodes.get(node).areaId, id);
      }
      assert.ok(e.from === node || (e.bidirectional && e.to === node));
      node = e.from === node ? e.to : e.from;
      assert.equal(nodes.get(node).floorId, room.floorId);
      length += e.distanceMeters;
    }
    assert.equal(nodes.get(node).areaId, hint.roomId);
    assert.equal(nodes.get(node).kind, "door");
    assert.equal(length, hint.distanceMeters);
  }
  assert.equal(
    buildPlaceLandmarks(graph, all, { numberedDoorIds, maxDistance: 2 }).size,
    0,
  );
});
test("All secondary pieces have an adjacent numbered entry with an exact route ending at a real door", () => {
  const text = execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("../scripts/build-numbered-room-parts.mjs", import.meta.url),
      ),
      "--check",
    ],
    { encoding: "utf8" },
  );
  assert.match(text, /57 door-bearing destinations, 78 other parts/);
  const hidden = secondaryRoomIds(all);
  assert.equal(hidden.size, 81);
  assert.ok(hidden.has("s-20--floor-1--209"));
  // Two pieces of 99 still share an approach but no verified door.
  for (const id of ["11c", "14a"]) {
    const alias = "s-20--floor-0--" + id;
    assert.ok(hidden.has(alias));
    assert.equal(entryForPart(byId.get(alias), all), null);
    assert.ok(hasUnmarkedDoor(byId.get(alias)));
  }
  for (const [label, entrance, ...others] of pairs) {
    const place = byId.get(entrance);
    const floor = read("campuses/" + place.campusId + "/" + place.floorId);
    const hiddenLabels = secondaryRoomIds(floor.polygons);
    const matches = findPlaces(all, { query: label });
    assert.ok(matches.includes(place));
    for (const id of others) {
      const room = byId.get(id);
      assert.equal(entryForPart(room, all), place);
      assert.equal(entryForPart(room, [room]), null);
      assert.equal(entryForPart({ ...room, label: "Changed" }, all), null);
      assert.ok(hidden.has(id) && hiddenLabels.has(id));
      assert.ok(!matches.includes(room));
      assert.deepEqual(numberedDestinations([room]), [room]);
      assert.equal(resolveSavedMapPlace(id, all, [floor], floor).id, id);
      assert.equal(resolveSavedRoutePlace(id, all, [floor], floor).id, id);
    }
  }
});
test("A search for 109 on Stromynka offers the connected door just once, without merging lookalikes", () => {
  const local = all.filter((r) => r.campusId === "s-20");
  const matches = findNextPlaces(local, { query: "109" }).filter(
    (r) => r.label === "109",
  );
  assert.deepEqual(
    matches.map((r) => r.id),
    ["s-20--floor-0--11h"],
  );
  const other = { ...matches[0], id: "elsewhere", building: "Б" };
  assert.deepEqual(numberedDestinations([...matches, other]), [
    ...matches,
    other,
  ]);
  assert.equal(
    secondaryRoomIds([
      { ...matches[0], label: "117" },
      byId.get("s-20--floor-0--11u"),
    ]).size,
    0,
  );
});

test("Сравнение отметок по номеру остаётся на одном этаже и не превращает их в общий вход", () => {
  const similar = all.filter((p) => otherNumberedPlaces(p, all).length);
  assert.ok(similar.length >= 298);
  for (const p of similar) {
    const peers = otherNumberedPlaces(p, all);
    assert.ok(numberedCaption(p));
    assert.equal(new Set(peers.map((r) => r.id)).size, peers.length);
    for (const peer of peers) {
      assert.notEqual(p.id, peer.id);
      for (const field of ["campusId", "floorId", "building", "kind", "label"])
        assert.equal(peer[field], p[field]);
      assert.ok(numberedCaption(peer));
      assert.ok(otherNumberedPlaces(peer, [p, peer]).includes(p));
    }
  }
  const a = byId.get("s-20--floor-0--143"),
    b = byId.get("s-20--floor-0--10v");
  assert.deepEqual(otherNumberedPlaces(a, [a, b, b]), [b]);
  assert.match(numberedCaption(a), /Напротив комнаты 3/);
  assert.match(numberedCaption(b), /У 151/);
  for (const change of [
    { campusId: "x" },
    { floorId: "other" },
    { building: "Б" },
    { label: "3" },
    { kind: "passage" },
    { geometryStatus: "user-confirmed-single-classroom" },
  ]) {
    assert.deepEqual(otherNumberedPlaces(a, [{ ...b, ...change }]), []);
    assert.deepEqual(otherNumberedPlaces({ ...a, ...change }, [b]), []);
  }
  assert.equal(entryForPart(a, all), null);
  assert.equal(entryForPart(b, all), null);
});
test("Другую точку маршрута можно предложить только для проверенных мест и неизменённых координат", () => {
  const marks = all.filter((p) => routeMarkOptions(p, all).length);
  assert.equal(marks.length, 9);
  for (const room of marks) {
    const options = routeMarkOptions(room, all);
    assert.deepEqual(routeMarkOptions({ ...room, center: [0, 0] }, all), []);
    assert.deepEqual(routeMarkOptions(room, []), []);
    for (const peer of options) {
      assert.deepEqual(
        routeMarkOptions(room, [{ ...peer, center: [0, 0] }]),
        [],
      );
      assert.deepEqual(routeMarkOptions(peer, all), []);
      assert.ok(!hasUnmarkedDoor(peer));
      assert.equal(peer.label, room.label);
      assert.equal(peer.floorId, room.floorId);
    }
    if (room.label === "188")
      assert.deepEqual(
        options.map((x) => x.id.slice(-3)),
        ["12q", "12n", "14s"],
      );
    else assert.equal(options.length, 1);
  }
});
