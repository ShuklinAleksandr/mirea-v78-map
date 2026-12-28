import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  buildPlaceLandmarks,
  placeBuilding,
  placeDescription,
  placeLocation,
  presentPlaceIdentity,
} from "../src/data/place-location.js";
import { suggestionSubject } from "../src/data/room-subjects.js";
import { derivePlaceLandmarkData } from "../scripts/build-place-landmarks.mjs";
import { stairSearchRecords } from "../src/data/stair-search.js";
import { areaSurvey } from "../src/ui/area-surveys.js";
import { areaGuide } from "../src/data/area-guides.js";
import * as placeSearch from "../src/data/place-search.js";
import {
  rankNearbyPlaces,
  nearbyDistanceLabel,
  canRankNearbyRoutes,
} from "../src/data/nearby-places.js";
import { escape } from "../src/ui/dom.js";
import { getFloorMarkers } from "../src/data/utils.js";

const read = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const generated = read("../src/data/place-landmarks.json");
const manifest = read("../public/data/manifest.json");
const sourceSearch = read("../public/data/search-index.json");
const records = (
  Array.isArray(sourceSearch) ? sourceSearch : sourceSearch.rooms
).filter((room) => room.campusId === "v-78");
const campus = manifest.campuses.find((item) => item.id === "v-78");
const floor = (id) => campus.floors.find((item) => item.id === id);

test("a numbered medical label supplies its own building and physical floor", () => {
  const room = records.find((item) => item.kind === "medical");
  assert.equal(room.building, null);
  const location = placeLocation(room, floor(room.floorId), generated.hints);
  assert.equal(location.building, "А");
  assert.equal(location.physicalLevel, 1);
  assert.equal(location.summary, "Корпус А · 1 этаж");
  assert.equal(location.landmark, "");
  assert.equal(
    placeBuilding({ label: "Гардеробная" }, floor(room.floorId)),
    null,
  );
});

test("a landmark does not assign its building or physical floor to a facility", () => {
  const room = records.find((item) => item.id === "v-78--floor-2--a0j");
  const location = placeLocation(room, floor(room.floorId), generated.hints);
  assert.equal(location.building, null);
  assert.equal(location.physicalLevel, null);
  assert.equal(location.landmark, "Ориентир: Б-312 · корпус Б · 3 этаж");
  assert.match(location.summary, /Корпус и этаж уточняются/);
  assert.match(location.summary, /уровень 2 плана/);
});

test("unknown source level zero never becomes a physical ground floor or basement", () => {
  const room = records.find((item) => item.id === "v-78--floor-0--204");
  const location = placeLocation(room, floor(room.floorId), generated.hints);
  assert.equal(location.physicalLevel, null);
  assert.equal(location.landmark, "");
  assert.equal(location.summary, "Корпус и этаж уточняются · уровень 0 плана");
  assert.doesNotMatch(location.summary, /цоколь|0 этаж/i);
});

test("facility notes describe the source category without classroom occupancy text", () => {
  for (const kind of ["cafeteria", "cloakroom", "medical", "entrance"]) {
    const note = placeDescription({ kind, label: "Объект" });
    assert.match(note, /план/);
    assert.doesNotMatch(note, /Занятость|аудитор/);
  }
  assert.match(
    placeDescription({ kind: "toilet", label: "Туалет Ж" }),
    /Женский санузел/,
  );
  assert.match(
    placeDescription({ kind: "toilet", label: "Туалет М" }),
    /Мужской санузел/,
  );
  assert.match(
    placeDescription({ kind: "toilet", label: "Туалет" }),
    /Тип санузла в подписи не указан/,
  );
});

test("the entrance, its hall and the two open buffets have confirmed floor 2 without borrowing building A", () => {
  for (const id of [
    "v-78--floor-2--9yb",
    "v-78--floor-2--9yc",
    "v-78--floor-2--9z2",
    "v-78--floor-2--a05",
  ]) {
    const room = records.find((entry) => entry.id === id);
    const original = JSON.stringify(room);
    const display = presentPlaceIdentity(room);
    const location = placeLocation(
      display,
      floor(room.floorId),
      generated.hints,
    );
    assert.equal(location.building, null);
    assert.equal(location.physicalLevel, 2);
    assert.equal(
      location.summary,
      room.kind === "cafeteria"
        ? "У главной лестницы · 2 этаж"
        : "Главный холл · 2 этаж",
    );
    assert.equal(location.locationEvidence.type, "user-confirmed");
    assert.equal(display.placeEvidence.date, "2026-10-25");
    if (room.kind === "cafeteria") {
      assert.equal(display.label, "Буфет");
      assert.match(placeDescription(display), /без стен/);
    }
    assert.equal(JSON.stringify(room), original);
  }
  const entrance = records.find((entry) => entry.id === "v-78--floor-2--9yb");
  assert.match(placeDescription(entrance), /соединяется с корпусом А/);
  const wardrobe = records.find((entry) => entry.id === "v-78--floor-2--9yc");
  assert.match(
    placeDescription(wardrobe),
    /библиотекой и соединением с корпусом И/,
  );
  assert.doesNotMatch(placeDescription(wardrobe), /корпусом ИВЦ/);
  assert.match(placeDescription(wardrobe), /длинной стойкой/);
  assert.equal(
    presentPlaceIdentity({ ...entrance, floorId: "v-78-floor1" }).placeEvidence,
    undefined,
  );
});

test("the cafe opposite the tables is in the main hall, separate from both stair buffets", () => {
  const island = records.find((entry) => entry.id === "v-78--floor-2--9y7");
  const display = presentPlaceIdentity(island);
  const location = placeLocation(display, floor(island.floorId));
  assert.equal(display.label, "Столовая");
  assert.equal(location.building, null);
  assert.equal(location.physicalLevel, 2);
  assert.equal(location.summary, "Главный холл · 2 этаж");
  assert.equal(display.placeEvidence.date, "2026-12-25");
  assert.match(placeDescription(display), /синий экран/);
  assert.match(placeDescription(display), /Справа от главного входа/);
  const otherFloor = { ...island, floorId: "v-78-floor1" };
  assert.equal(presentPlaceIdentity(otherFloor), otherFloor);
});

test("the user-identified descent at the wardrobe labels only the existing source point without assigning the destination's building or floor", () => {
  const sourceFloor = read("../public/data/campuses/v-78/v-78-floor2.json");
  const sourceId = "v-78:edge:20734";
  const source = sourceFloor.markers.find((marker) => marker.id === sourceId);
  const normalized = getFloorMarkers(sourceFloor).find((marker) =>
    marker.sourceIds.includes(sourceId),
  );
  assert.ok(source);
  assert.ok(normalized.id.startsWith(`${sourceId}@`));
  for (const marker of [source, normalized]) {
    const before = JSON.stringify(marker);
    const display = presentPlaceIdentity(marker, sourceFloor);
    assert.equal(display.label, "Спуск к библиотеке · корпус И");
    assert.equal(display.building, null);
    assert.equal(placeLocation(display, sourceFloor).physicalLevel, 2);
    assert.match(display.note, /площадка и разворот на 180°/);
    assert.match(display.note, /И и ИВЦ — разные корпуса/);
    assert.match(
      display.note,
      /физический этаж и точная привязка нижнего выхода ещё не подтверждены/,
    );
    assert.equal(display.layoutId, undefined);
    assert.equal(JSON.stringify(marker), before);
    assert.deepEqual(presentPlaceIdentity(display, sourceFloor), display);
    assert.equal(placeDescription(display), display.note);
  }
  for (const marker of [
    { ...source, id: "v-78:edge:207340" },
    { ...source, position: [31.523, 33.1784] },
    { ...source, kind: "room" },
    { ...source, targetFloorId: "v-78-floor0" },
    { ...source, targetPosition: [0, 0] },
    { ...normalized, position: [0, 0] },
    { ...normalized, id: "different-source", sourceIds: [] },
  ])
    assert.equal(presentPlaceIdentity(marker, sourceFloor), marker);
  assert.equal(
    presentPlaceIdentity(normalized, { ...sourceFloor, id: "v-78-floor1" }),
    normalized,
  );
  const hall = sourceFloor.polygons.find(
    (polygon) => polygon.id === "v-78-floor2-area-6",
  );
  const displayedHall = presentPlaceIdentity(hall, sourceFloor);
  assert.equal(displayedHall.kind, "hall");
  assert.deepEqual(
    presentPlaceIdentity(displayedHall, sourceFloor),
    displayedHall,
  );
  assert.equal(placeLocation(displayedHall, sourceFloor).physicalLevel, 2);
  assert.match(placeDescription(displayedHall), /соединённый с корпусом А/);
});

function graphFixture() {
  const room = (id, kind, building = null) => ({
    id,
    label: id,
    kind,
    campusId: "v-78",
    floorId: "source-1",
    building,
  });
  const records = [
    room("facility", "cafeteria"),
    room("А-101", "room", "А"),
    room("Б-201", "room", "Б"),
    room("private", "room"),
  ];
  const node = (id, areaId = id) => ({
    id,
    areaId,
    floorId: "source-1",
    position: [0, 0],
  });
  const edge = (from, to, distanceMeters, extra = {}) => ({
    id: `${from}:${to}`,
    from,
    to,
    kind: "corridor",
    eligible: true,
    bidirectional: true,
    distanceMeters,
    ...extra,
  });
  const graph = {
    campusId: "v-78",
    status: "source-graph",
    floors: { "source-1": { level: 1, buildingLevels: { А: 1, Б: 2 } } },
    rooms: { facility: { nodeId: "facility" } },
    nodes: records.map((room) => node(room.id)).concat(node("hall")),
    edges: [
      edge("facility", "hall", 4),
      edge("hall", "А-101", 3, { kind: "door" }),
      edge("facility", "Б-201", 1, { eligible: false }),
    ],
  };
  return { graph, records, edge };
}

test("landmarks use allowed passages, ignoring closer disconnected points and rejected shortcuts", () => {
  const { graph, records } = graphFixture();
  const hint = buildPlaceLandmarks(graph, records).get("facility");
  assert.equal(hint.label, "А-101");
  assert.equal(hint.distanceMeters, 7);
  assert.deepEqual(hint.edgeIds, ["facility:hall", "hall:А-101"]);
  assert.equal(buildPlaceLandmarks(graph, records, { maxDistance: 6 }).size, 0);
});

test("another named room, vertical edge, wrong floor or reverse-only edge cannot supply a landmark", () => {
  for (const scenario of ["private", "stairs", "wrong-floor", "reverse"]) {
    const { graph, records, edge } = graphFixture();
    graph.edges = [];
    if (scenario === "private")
      graph.edges.push(
        edge("facility", "private", 1),
        edge("private", "А-101", 1),
      );
    if (scenario === "stairs")
      graph.edges.push(edge("facility", "А-101", 1, { kind: "stairs" }));
    if (scenario === "wrong-floor") {
      graph.nodes.find((node) => node.id === "А-101").floorId = "source-2";
      graph.edges.push(edge("facility", "А-101", 1));
    }
    if (scenario === "reverse")
      graph.edges.push(edge("А-101", "facility", 1, { bidirectional: false }));
    assert.equal(buildPlaceLandmarks(graph, records).size, 0, scenario);
  }
});

test("the generated hints match the current archived graph, catalog, manifest and floor files", async () => {
  const { data, missing } = await derivePlaceLandmarkData();
  assert.deepEqual(generated, data);
  assert.deepEqual(data.campusIds, ["v-78", "v-86", "s-20"]);
  const counts = data.campusIds.map(
    (campusId) =>
      Object.keys(data.hints).filter((id) => id.startsWith(campusId + "--"))
        .length,
  );
  assert.deepEqual(counts, [47, 12, 21]);
  assert.equal(Object.keys(data.hints).length, 80);
  // Student Union's canteen plan identifies the block, not a numbered
  // landmark or a new connection to the main entrance.
  const canteen = "v-86--floor-3--2r3";
  assert.equal(missing.length, 59);
  assert.equal(placeBuilding(sourceSearch.find((r) => r.id === canteen)), "Н");
  assert.ok(!missing.some((r) => r.id === canteen));
  assert.equal(data.hints[canteen], undefined);
  assert.ok(!missing.some((room) => room.id === "v-78--floor-1--6ap"));
  const v78Gaps = missing.filter((room) => room.campusId === "v-78");
  assert.equal(v78Gaps.length, 56);
  assert.equal(data.hints["v-86--floor-0--hg"].label, "Л-001");
  for (const [id, hint] of Object.entries(data.hints)) {
    assert.ok(hint.distanceMeters <= 25);
    assert.ok(hint.edgeIds.length);
    const samePlan = (room) => room.floorId === hint.floorId;
    assert.ok(sourceSearch.some((r) => r.id === id && samePlan(r)));
    assert.ok(sourceSearch.some((r) => r.id === hint.roomId && samePlan(r)));
  }
  const gaps = readFileSync(
    new URL("../docs/PLACE_LOCATION_GAPS_2026-10-20.md", import.meta.url),
    "utf8",
  );
  for (const room of v78Gaps) {
    assert.ok(gaps.includes(room.id), room.id);
    assert.ok(gaps.includes(room.floorId), room.floorId);
    assert.ok(gaps.includes(room.center.join(", ")), room.id);
  }
});

test("category search rows expose facility location and a separate numbered landmark after opening other places", async () => {
  const elements = new Map();
  const element = (tagName = "div") => ({
    tagName: tagName.toUpperCase(),
    value: "",
    children: [],
    hidden: false,
    innerHTML: "",
    attributes: {},
    listeners: {},
    replaceChildren(...children) {
      this.children = children;
      this.innerHTML = "";
    },
    append(child) {
      this.children.push(child);
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    addEventListener(name, handler) {
      this.listeners[name] = handler;
    },
    querySelectorAll(selector) {
      return this.children.flatMap((child) => [
        ...(selector === "button" && child.tagName === "BUTTON" ? [child] : []),
        ...child.querySelectorAll(selector),
      ]);
    },
  });
  const $ = (selector) => {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  };
  const sandbox = {
    $,
    escape,
    icon: () => "",
    stairSearchRecords,
    ...placeSearch,
    areaGuide,
    areaSurvey,
    rankNearbyPlaces,
    nearbyDistanceLabel,
    canRankNearbyRoutes,
    isNextInterface: () => false,
    placeLocation,
    presentPlaceIdentity,
    suggestionSubject,
    placeLandmarks: generated,
    URL,
    document: Object.assign(new EventTarget(), { createElement: element }),
  };
  const source = readFileSync(
    new URL("../src/ui/search.js", import.meta.url),
    "utf8",
  )
    .replace(/^import[\s\S]*?;\n/gm, "")
    .replace(/export /g, "")
    .replace(/import\.meta\.url/g, '"https://local.test/search.js"');
  const bindSearch = vm.runInNewContext(`${source}\n;bindSearch`, sandbox);
  const search = bindSearch({
    state: { search: records, manifest: { campuses: [campus] } },
    navigateRoom() {},
  });
  $("#search").value = "еда";
  await search.refresh();
  const rows = () =>
    $("#results")
      .querySelectorAll("button")
      .filter((row) => row.className === "place-result");
  assert.equal(
    rows().length,
    5,
    "five results are shown immediately before expanding the remaining places",
  );
  const more = $("#results")
    .querySelectorAll("button")
    .find((button) => button.className === "nearby-more");
  assert.ok(
    more,
    "other facility rows remain available through a working button",
  );
  more.onclick();
  assert.equal(rows().length, 6);
  const html = rows()
    .map((row) => row.innerHTML)
    .join("\n");
  assert.match(html, /Ориентир: Б-312 · корпус Б · 3 этаж/);
  assert.match(html, /Корпус и этаж уточняются · уровень 2 плана/);
  assert.doesNotMatch(html, /undefined|0 этаж/);
  assert.ok(
    rows().filter((row) =>
      row.innerHTML.includes("<small>У главной лестницы · 2 этаж"),
    ).length === 2,
    "only the two confirmed stair-side buffets receive physical floor 2",
  );
});

test("the right entrance descent shares the confirmed hall level without borrowing a building or lower physical level", () => {
  const upper = read("../public/data/campuses/v-78/v-78-floor2.json");
  const lower = read("../public/data/campuses/v-78/v-78-floor1.json");
  const marker = getFloorMarkers(upper).find((item) =>
    item.sourceIds.includes("v-78:edge:20735"),
  );
  const before = JSON.stringify(marker);
  const display = presentPlaceIdentity(marker, upper);
  assert.equal(display.label, "Спуск справа от главного входа");
  assert.equal(display.building, null);
  assert.equal(placeLocation(display, upper).physicalLevel, 2);
  assert.equal(placeLocation(display, upper).summary, "Главный холл · 2 этаж");
  assert.deepEqual(display.placeEvidence, {
    type: "user-confirmed",
    date: "2026-11-12",
    physicalLevel: 2,
  });
  for (const changed of [
    { ...marker, center: [0, 0], position: [0, 0] },
    { ...marker, id: "unrelated", sourceIds: [] },
    { ...marker, kind: "room" },
  ])
    assert.equal(presentPlaceIdentity(changed, upper), changed);
  const lowerMarker = getFloorMarkers(lower).find((item) =>
    item.sourceIds.includes("v-78:edge:20735"),
  );
  assert.equal(placeLocation(lowerMarker, lower).physicalLevel, null);
  assert.equal(JSON.stringify(marker), before);
});

test("stair landmarks follow short same-floor graph paths to real numbered doors only", async () => {
  const { deriveStairHints } = await import(
    "../scripts/build-stair-landmarks.mjs"
  );
  const hints = deriveStairHints();
  assert.deepEqual(hints, read("../src/data/stair-landmarks.json"));
  assert.equal(Object.keys(hints).length, 69);
  assert.deepEqual(hints["s-20:edge:2725@stairs:48.0640,50.5680"], [
    "s-20-floor3",
    "383",
    6,
  ]);
  assert.deepEqual(hints["v-86:edge:5811@stairs:-32.9025,48.4265"], [
    "v-86-floor5",
    "О-512",
    7,
  ]);
  const allPlans = manifest.campuses.flatMap((c) =>
    c.floors.map((f) => ({ ...f, campusId: c.id })),
  );
  for (const [id, [floorId, label, meters]] of Object.entries(hints)) {
    const plan = allPlans.find((f) => f.id === floorId);
    const room = {
      id,
      kind: "stairs",
      floorId,
      campusId: plan.campusId,
      label: "Лестница",
    };
    const info = placeLocation(room, plan);
    assert.ok(meters > 0 && meters <= 20);
    assert.match(label, /\d/);
    assert.equal(info.landmark, `До двери ${label} около ${meters} м`);
    assert.equal(info.building, null);
    for (const other of [
      placeLocation({ ...room, kind: "room" }, plan),
      placeLocation(room, { ...plan, id: "other-floor" }),
    ]) {
      assert.equal(other.landmark, "");
      assert.equal(other.landmarkEvidence, null);
    }
  }
});

test("Only Л-036 on the lower level of В-86 resolves to the announced medical office", () => {
  const local = sourceSearch.filter((room) => room.campusId === "v-86");
  const source = local.find((room) => room.label === "Л-036");
  const places = local.map((room) => presentPlaceIdentity(room));
  const result = places.find((r) => r.id === source.id);
  const plan = read("../public/data/campuses/v-86/v-86-floor0.json");
  assert.equal(result.kind, "medical");
  assert.equal(result.label, "Медпункт Л-036");
  assert.equal(result.placeEvidence.type, "university-announcement");
  assert.equal(result.photoHint, undefined);
  assert.deepEqual(presentPlaceIdentity(result, plan), result);
  assert.equal(placeLocation(result, plan).physicalLevel, 0);
  assert.equal(placeLocation(result, plan).building, "Л");
  assert.match(placeDescription(result), /К-8/);
  assert.equal(source.kind, "room");
  assert.equal(presentPlaceIdentity(source, { id: "v-86-floor1" }), source);
  assert.equal(
    presentPlaceIdentity({ ...source, label: "Л-036.1" }).kind,
    "room",
  );
  for (const query of [
    "медпункт",
    "здравпункт",
    "медицинский кабинет",
    "Л-036",
  ]) {
    assert.equal(
      placeSearch.findPlaces(places, { query })[0]?.id,
      source.id,
      query,
    );
  }
  assert.deepEqual(
    placeSearch.findPlaces(places, { category: "medical" }).map((p) => p.id),
    [source.id],
  );
});
