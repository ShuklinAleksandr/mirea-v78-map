import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  withKVestibule,
  withKVestibuleFloor,
} from "../src/data/k-vestibule.js";
import {
  westScreen,
  eastScreen,
  whiteDoors,
  kGalleryFixtures,
  kArea,
} from "../src/data/k-gallery.js";
import { indoorOpenings } from "../src/map/indoor-scale.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { findPlaces } from "../src/data/place-search.js";
import { kGalleryInterior } from "../src/map/k-gallery.js";

const { source, places, graph, rawFloors, floors } = load("v-86");
const raw = rawFloors[1],
  f = floors[1];
const byId = new Map(graph.nodes.map((n) => [n.id, n]));
const key = (q) => places.find((p) => p.id.endsWith("--" + q))?.id ?? q;
const ref = (i) => "v-86:edge:" + i;
const route = (a, b, blocked) =>
  withCheckpointCues(
    findNavigationRoute(graph, key(a), key(b), {
      floors: rawFloors,
      walkingFloors: rawFloors,
      ...(blocked ? { blockedEdgeIds: [ref(blocked)] } : {}),
    }),
    graph,
    rawFloors,
  );
const words = (...args) =>
  route(...args)
    .steps.map((s) => s.text)
    .join(" ");
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const thresholds = [westScreen, eastScreen, whiteDoors];
test("Museum gallery edits only apply to the checked plans and original, eligible portal pairs", () => {
  assert.ok(graph.kGallery && f.kGallery);
  assert.equal(withKVestibule(graph), graph);
  assert.equal(withKVestibuleFloor(f), f);
  for (const edit of [
    (h) => (h.polygons.find((a) => a.id === kArea(321)).points[1][0] += 0.001),
    (h) => (h.doors.find((d) => d.id === f.id + "-door-7").a[0] += 0.002),
    ...thresholds.map(
      (t) => (h) => (h.doors.find((d) => d.id === t.id).b[0] += 0.002),
    ),
  ]) {
    const h = structuredClone(raw);
    edit(h);
    assert.ok(!withKVestibuleFloor(h).kGallery);
  }
  for (const edit of [
    (h) => (h.source.geometrySha256[f.id] = "other"),
    (h) =>
      (h.nodes.find((n) => n.id === westScreen.ends[0][0]).position[1] +=
        0.001),
    ...thresholds.map(
      (t) => (h) => (h.edges.find((e) => e.id === t.edge).eligible = false),
    ),
  ]) {
    const h = structuredClone(source);
    edit(h);
    assert.ok(!withKVestibule(h).kGallery);
  }
});
test("The clock, wooden lobby screen and white doors align with wall ends, the 2D strokes and both graph sides", () => {
  const visible = indoorOpenings(f.walls, f.doors, f.id).doors;
  assert.equal(visible.filter((d) => d.kPanel).length, 4);
  for (const [t, length] of [
    [westScreen, 1.3337],
    [eastScreen, 1.21758],
    [whiteDoors, 1.23604],
  ]) {
    const d = visible.find((d) => d.id === t.id);
    assert.ok(near(d.a, t.opening.a) && near(d.b, t.opening.b));
    assert.ok(
      Math.abs(Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) - length) < 0.0001,
    );
    for (const p of [d.a, d.b])
      assert.equal(
        f.walls.filter((w) => near(w.a, p) || near(w.b, p)).length,
        1,
      );
    const [a, b] = t.ends.map(([id]) => byId.get(id).position);
    assert.ok(
      near(
        a.map((x, i) => (x + b[i]) / 2),
        t.centre,
      ),
    );
  }
  assert.ok(near(westScreen.centre, [-8.834035, 54.705445]));
  assert.ok(near(eastScreen.centre, [21.933776, 55.654704]));
  assert.ok(near(whiteDoors.centre, [32.010586, 60.898]));
});
test("Three tactile strips turn through each opening, including the pair of glazed leaves beside К-119", () => {
  const beams = [];
  kGalleryInterior({ box: () => {}, beam: (a, b) => beams.push([a, b]) });
  for (const [x, z, k] of [
    [...westScreen.centre, 0],
    [...eastScreen.centre, 0],
    [24.6169, 48.406, 2],
  ]) {
    const v = k === 0 ? x : z,
      j = 2 - k;
    const offsets = beams
      .flatMap(([a, b]) => {
        if ((a[k] - v) * (b[k] - v) > 0 || a[k] === b[k]) return [];
        const y = a[j] + ((b[j] - a[j]) * (v - a[k])) / (b[k] - a[k]);
        return [y - (k === 0 ? z : x)];
      })
      .filter((d) => Math.abs(d) < 0.2);
    assert.equal(offsets.length, 3);
  }
});
test("Reprice all six portal nodes. Forbid cuts through the coffee bank and the Lomonosov pedestal", () => {
  const moved = new Set(
    graph.nodes
      .filter((o) => o.walkingAdjustment === "k-gallery")
      .map((o) => o.id),
  );
  assert.equal(moved.size, 6);
  assert.equal(kGalleryFixtures.length, 18);
  assert.deepEqual(
    graph.edges.filter((e) => e.blockedBy === "k-gallery").map((e) => e.id),
    [6412, 6413, 6418, 6771].map(ref),
  );
  for (const e of graph.edges) {
    if (!e.eligible || (!moved.has(e.from) && !moved.has(e.to))) continue;
    const p = byId.get(e.from).position,
      q = byId.get(e.to).position;
    assert.ok(
      Math.abs(e.distanceMeters - Math.hypot(p[0] - q[0], p[1] - q[1])) <
        0.00001,
      e.id,
    );
  }
});
test("462 ordered trips in the gallery, through the junctions and on the two stairs avoid the actual first-floor fixtures after simplification", () => {
  const ids = [
    "2ni",
    "2v0",
    "2ob",
    "2mt",
    "2np",
    "2mm",
    "v-86-vending-k",
    "v-86-vending-l",
    "2nu",
    "2v9",
    "2qh",
    "2on",
    "4gp",
    "4fb",
    "2rh",
    "2nd",
    "2n8",
    "2w2",
    "2vu",
    "2vq",
    "2wr",
    "2ur",
  ];
  const obstacles = [...f.fixedObstacles, ...f.walkClearances];
  for (const a of ids)
    for (const b of ids) {
      if (a === b) continue;
      const r = route(a, b);
      assert.ok(r.ok && !r.partial, a + " " + b);
      for (const s of r.segments) {
        if (s.floorId !== f.id) continue;
        for (let i = 1; i < s.points.length; i++)
          assert.ok(
            obstacles.every(
              (o) => !crosses(s.points[i - 1], s.points[i], o.points),
            ),
            a + " " + b,
          );
      }
    }
});

test("The short walk out of Л-101 reaches the aisle before turning. Both directions keep a separate step", () => {
  for (const [a, b, re] of [
    ["2ob", "2mt", /направо перед автоматами к белым дверям/],
    ["2mt", "2ob", /налево за автоматами к Л-101/],
    ["2ob", "v-86-vending-l", /направо к автоматам/],
    ["v-86-vending-l", "2ob", /налево к Л-101/],
  ]) {
    const r = route(a, b);
    assert.equal(r.steps.length, 3);
    assert.ok(near(r.steps[1].position, [28.9555, 60.7965]));
    assert.match(r.steps[1].text, re);
  }
});
test("Left, right and straight at the museum exits follow the actual paired doors, including during closures", () => {
  assert.match(
    words("2ni", "2nu"),
    /направо за деревянными дверями к Л-101.*через белые двери.*перед Л-104.*Л-117/,
  );
  assert.match(
    words("2nu", "2ni"),
    /к Л-104.*к читальному залу.*у Л-101.*двери в галерею к музею/,
  );
  assert.match(words("2ni", "4gp"), /прямо к лестнице у Л-101.*К-222.*З-20/);
  for (const q of ["2mm", "2np", "2qh", "2on"]) {
    assert.match(words("2ni", q), /налево за деревянными дверями.*К-119/);
    assert.doesNotMatch(words("2ni", q), /Л-101/);
  }
  assert.match(words("2ni", "2v9"), /под часами.*К-106.*к блоку М.*М-113/);
  assert.match(words("2v9", "2ni"), /к корпусу К.*К-106.*К-104.*бюста/);
  assert.match(
    words("2ni", "2v0"),
    /под часами.*налево к блоку Р.*двойной двери/,
  );
  assert.match(words("2ni", "4fb"), /под часами.*площадку корпуса О/);
  for (const [blocked, q, via, re] of [
    [2611, "2v0", 2602, /под часами/],
    [2602, "2qh", 2611, /деревянными дверями/],
    [2601, "2qh", 2611, /стеклянным дверям/],
    [2604, "2mt", 506, /через белые двери/],
  ])
    for (const [a, b] of [
      ["2ni", q],
      [q, "2ni"],
    ]) {
      const r = route(a, b, blocked);
      assert.ok(r.ok && !r.partial && r.edges.some((e) => e.id === ref(via)));
      assert.ok(!r.edges.some((e) => e.id === ref(blocked)));
      assert.doesNotMatch(r.steps.map((s) => s.text).join(" "), re);
    }
});
test("Keep both names of the reading room. The canteen has a door, but the approach to that corridor is unresolved", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const query of [
    "Читальный зал",
    "Зал Читательный",
    "Читальный зал ИТХТ",
  ]) {
    const [item] = findPlaces(items, { query });
    assert.equal(item.id, key("2mt"));
    assert.equal(item.label, "Читальный зал");
    assert.equal(item.building, "Л");
    assert.match(placeDescription(item), /Вход в зал справа/);
  }
  const reading = findPlaces(items, { query: "Читальный зал" });
  assert.deepEqual(
    reading.slice(0, 2).map((p) => p.id),
    [key("2mt"), key("2ob")],
  );
  assert.match(placeDescription(reading[1]), /в Л-101 рядом с автоматами/);
  assert.equal(
    findPlaces(items, { query: "читальный зал Л-101" })[0].id,
    key("2ob"),
  );
  assert.match(words("2ni", "2mt"), /по плану.*Л-101.*у автоматов/);
  assert.match(words("2ni", "2ob"), /Л-101 · дверь рядом с автоматами/);
  assert.equal(
    route("2ni", "2ob").edges.findLast((e) => e.kind === "door").id,
    ref(2605),
  );
  assert.equal(
    route("2ni", "2mt").edges.findLast((e) => e.kind === "door").id,
    ref(2582),
  );
  const [hall] = findPlaces(items, { query: "столовая блока Н" });
  assert.equal(hall.id, key("2r3"));
  assert.equal(hall.building, "Н");
  assert.match(placeDescription(hall), /дверь в зал/);
  for (const [a, b, what] of [
    ["2ni", "2r3", /Уточните проход/],
    ["2r3", "2ni", /Уточните выход/],
  ]) {
    const r = route(a, b);
    assert.equal(r.code, "no-path");
    assert.match(r.message, /Столовая.*блок Н.*нет непрерывного пути/);
    assert.match(r.message, what);
    assert.equal(r.segments, undefined);
  }
});

test("The route chips distinguish a change of wing from a change of floor in both directions", () => {
  for (const [a, b, labels] of [
    ["2ni", "2v9", ["К·1 → М·1"]],
    ["2ni", "2v0", ["К·1 → Р·1"]],
    ["2ni", "2mt", ["К·1 → Л·1"]],
    ["2ob", "2mt", ["Л·1"]],
    ["2ni", "i8", [undefined, "К·0 → Л·0"]],
    ["2ni", "4gp", [undefined, "К·2 → З·2"]],
    ["2v9", "2nu", ["М·1 → К·1 → Л·1"]],
    ["2ni", "2on", ["К·1 → Т·1"]],
  ]) {
    const chips = (a, b) => route(a, b).segments.map((s) => s.towerVisit);
    assert.deepEqual(chips(a, b), labels);
    assert.deepEqual(
      chips(b, a),
      [...labels].reverse().map((l) => l?.split(" → ").reverse().join(" → ")),
    );
  }
});
