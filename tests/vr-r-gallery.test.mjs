import { test } from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import {
  r105,
  r116,
  rSeam,
  rRoom,
  rGallery,
  rFixtures,
  historyArc,
  rPassage,
  withRGalleryAccess,
  withRGalleryFloor,
} from "../src/data/r-gallery.js";
import { rGalleryPlan, rGalleryInterior } from "../src/map/r-gallery.js";
import { landmarkKit } from "../src/map/landmark-kit.js";
import { createCampusInterior } from "../src/map/campus-interior.js";
import { withContactShadows } from "../src/map/interior-furniture.js";
import { indoorOpenings, isFramedDoor } from "../src/map/indoor-scale.js";
import { findPlaces } from "../src/data/place-search.js";
import {
  presentPlaceIdentity,
  placeDescription,
} from "../src/data/place-location.js";
import { segmentCrossesSurveyInterior as crosses } from "../src/data/survey-routing.js";
import { createRouteTrackingSurfaceGuard } from "../src/data/route-tracking-surface.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { makeCurrentRouteEndpoint } from "../src/data/current-route-origin.js";
import { pointInLocationPolygon as inside } from "../src/location.js";

const { source, graph, rawFloors, floors, places } = load("v-86");
const raw = rawFloors[1],
  f = floors[1];
const byId = new Map(graph.nodes.map((n) => [n.id, n]));
const area = f.polygons.find((a) => a.id === rGallery);
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
const go = (a, b, opts = {}) =>
  findNavigationRoute(graph, typeof a === "string" ? rRoom(a) : a, rRoom(b), {
    floors: rawFloors,
    walkingFloors: rawFloors,
    ...opts,
  });
const pin = (point) =>
  makeCurrentRouteEndpoint(
    {
      source: "manual",
      campusId: "v-86",
      floorId: f.id,
      building: "Р",
      physicalLevel: 1,
      floorEvidence: "manual",
      point,
      timestamp: 1000,
    },
    { now: 1000 },
  ).endpoint;
const thresholds = [r105, r116, rSeam];

test("Р-105, Р-116 and the open corridor require their own exact geometry, door IDs and two-sided route links", () => {
  assert.ok(f.rGallery && graph.rGallery && graph.ithtMuseum);
  assert.equal(withRGalleryFloor(raw), withRGalleryFloor(raw));
  assert.equal(withRGalleryFloor(f), f);
  assert.equal(withRGalleryAccess(source), withRGalleryAccess(source));
  assert.equal(withRGalleryAccess(graph), graph);
  for (const edit of [
    (h) => (h.polygons.find((p) => p.id === rPassage).points[0][0] += 0.001),
    (h) => (h.polygons.find((p) => p.id === rRoom("2vb")).label = "Р-117"),
    (h) => h.walls.push(h.walls.find((w) => near(w.b, rSeam.original[0]))),
    ...thresholds.map(
      (t) => (h) => (h.doors.find((d) => d.id === t.id).b[1] += 0.002),
    ),
  ]) {
    const h = structuredClone(raw);
    edit(h);
    assert.equal(withRGalleryFloor(h), h);
  }
  for (const edit of [
    (g) => (g.source.geometrySha256[f.id] = "other"),
    (g) =>
      (g.nodes.find((n) => n.id === "v-86:floor-3:2vc:n7").position[0] +=
        0.002),
    (g) => (g.nodes.find((n) => n.id === r116.ends[1][0]).position[1] += 0.001),
    ...thresholds.map(
      (t) => (g) => (g.edges.find((e) => e.id === t.edge).eligible = false),
    ),
  ]) {
    const g = structuredClone(source);
    edit(g);
    assert.equal(withRGalleryAccess(g), g);
  }
});

test("The line between open areas 355 and 315 has no jambs. Door 198 and 216 retain their observed centres and widths", () => {
  const h = withRGalleryFloor(raw);
  assert.equal(h.walls.length, raw.walls.length - 2);
  assert.equal(h.doors.length, raw.doors.length);
  assert.equal(h.doors.filter((d, i) => d !== raw.doors[i]).length, 3);
  const rendered = indoorOpenings(h.walls, h.doors, h.id);
  for (const [t, length] of [
    [rSeam, 1.7915],
    [r105, 1.25],
    [r116, 0.82],
  ]) {
    const d = rendered.doors.find((d) => d.id === t.id);
    assert.ok(near(d.a, t.opening.a) && near(d.b, t.opening.b));
    assert.ok(
      Math.abs(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) - length) < 0.001,
    );
    assert.equal(isFramedDoor(d), t !== rSeam);
    assert.equal(!!d.openSeam, t === rSeam);
    if (t === rSeam) {
      for (const w of h.walls)
        assert.ok(![w.a, w.b].some((p) => t.original.some((q) => near(q, p))));
    } else {
      for (const [end, far] of [
        [d.a, t.a],
        [d.b, t.b],
      ]) {
        const neighbours = h.walls.filter(
          (w) => near(w.a, end) || near(w.b, end),
        );
        assert.equal(neighbours.length, 1);
        assert.ok(near(neighbours[0].a, far) || near(neighbours[0].b, far));
      }
    }
    const [a, b] = t.ends.map(([id]) => byId.get(id).position);
    assert.ok(
      near(
        t.centre,
        a.map((x, i) => (x + b[i]) / 2),
      ),
    );
  }
  assert.ok(
    near(r105.centre, [-26.02571, 77.16682]) &&
      near(r116.centre, [-30.1055, 73.02106]),
  );
});

test("Six sides and three waypoints are repriced. Each closure still cuts its original approach in both directions", () => {
  const ids = new Set(
    graph.nodes
      .filter((o) => o.walkingAdjustment === "r-gallery")
      .map((o) => o.id),
  );
  assert.equal(ids.size, 9);
  assert.deepEqual(
    graph.edges.filter((o) => o.blockedBy === "r-gallery").map((e) => e.id),
    [8614, 8615, 8685].map((i) => "v-86:edge:" + i),
  );
  for (const e of graph.edges) {
    if (!e.eligible) continue;
    const a = byId.get(e.from),
      b = byId.get(e.to);
    if (ids.has(e.from) || ids.has(e.to))
      assert.ok(
        Math.abs(
          e.distanceMeters -
            Math.hypot(
              a.position[0] - b.position[0],
              a.position[1] - b.position[1],
            ),
        ) < 0.00001,
        e.id,
      );
    if (a.areaId === rGallery && b.areaId === rGallery)
      assert.ok(
        [...rFixtures, ...f.walkClearances].every(
          (o) => !crosses(a.position, b.position, o.points),
        ),
        e.id,
      );
  }
  for (const [t, q] of [
    [r105, "2v0"],
    [r116, "2vb"],
    [rSeam, "2v4"],
  ]) {
    for (const [a, b] of [
      [q, "2ni"],
      ["2ni", q],
    ]) {
      const r = go(a, b);
      assert.ok(r.ok && !r.partial && r.edges.some((e) => e.id === t.edge));
      if (t !== rSeam)
        assert.ok(near((a === q ? r.start : r.end).point, t.centre));
      assert.ok(!go(a, b, { blockedEdgeIds: [t.edge] }).ok);
    }
  }
});

test("72 ordered pairs for the entrance and eight corridor doors stay clear of all fixtures after route simplification", () => {
  const ids = ["2ni", "2vb", "2v0", "2wu", "2w9", "2us", "2v4", "2uq", "2w4"];
  for (const a of ids)
    for (const b of ids) {
      if (a === b) continue;
      const r = go(a, b);
      assert.ok(r.ok && !r.partial, a + " " + b);
      for (const { points } of r.segments)
        for (let i = 1; i < points.length; i++) {
          assert.ok(
            [...rFixtures, ...f.walkClearances].every(
              (o) => !crosses(points[i - 1], points[i], o.points),
            ),
            a + " " + b,
          );
        }
    }
  const words = (a, b) =>
    go(a, b)
      .steps.map((s) => s.text)
      .join(" ");
  assert.match(
    words("2ni", "2v4"),
    /к галерее портретов.*красной надписи МИТХТ.*торце/,
  );
  assert.match(words("2v4", "2ni"), /мимо Р-105 и Р-117.*к Р-118/);
  assert.match(words("2vb", "2ni"), /коридор к Р-105/);
  assert.match(words("2ni", "2vb"), /галерее портретов.*стенду «Вехи истории»/);
  assert.doesNotMatch(words("2ni", "2vb"), /надписи МИТХТ/);
  assert.match(words("2ni", "2wu"), /вход не виден/);
  assert.match(words("2wu", "2ni"), /Уточните выход/);
  assert.match(words("2ni", "2us"), /проверьте номер/);
});

test("Search prefers the marked door. No inner link to an unverified part of either suite", () => {
  const items = places.map((p) => presentPlaceIdentity(p));
  for (const [query, q, inner, t, fragment] of [
    ["Дирекция ИТХТ", "2v0", "2um", r105, /двойной двери/],
    ["Вехи истории", "2vb", "2ws", r116, /«Вехи истории»/],
  ]) {
    const [first] = findPlaces(items, { query });
    assert.equal(first.id, rRoom(q));
    assert.match(placeDescription(first), fragment);
    for (const [a, b] of [
      ["2ni", inner],
      [inner, "2ni"],
    ]) {
      const r = go(a, b);
      assert.ok(r.ok && r.partial);
      assert.ok(near((a === inner ? r.start : r.end).point, t.centre));
      assert.match(
        r.steps.map((s) => s.text).join(" "),
        /Вход в эту часть помещения не показан/,
      );
    }
  }
  for (const q of ["2wu", "2us"])
    assert.equal(
      items.find((p) => p.id === rRoom(q)).placeEvidence.type,
      "plan-conflict",
    );
});

test("The wall return and all 12 planters reject a manual pin, with open ground on both approaches", () => {
  assert.equal(rFixtures.length, 13);
  const safe = createRouteTrackingSurfaceGuard(raw);
  for (const o of rFixtures) {
    assert.ok(
      o.points.every(
        (p) => inside(p, area) || [rSeam.b].some((q) => near(q, p)),
      ),
    );
    const point =
      o.type === "history"
        ? [-28.85, 73.43]
        : o.points[0].map((x, i) => (x + o.points[2][i]) / 2);
    assert.ok(inside(point, o));
    assert.ok(!safe(point, point, area.id));
    assert.equal(
      go(pin(point), "2ni").code,
      "location-connector-unavailable",
      o.type,
    );
  }
  for (const p of [
    [-30.21, 73.56],
    [-29.04, 75.62],
    [-37.51, 75.6],
    [-39.8, 75.9],
  ]) {
    const r = go(pin(p), "2ni");
    assert.ok(r.ok && !r.partial && r.edges.some((e) => e.id === rSeam.edge));
    for (const { points } of r.segments)
      for (let i = 1; i < points.length; i++)
        for (const o of rFixtures)
          assert.ok(!crosses(points[i - 1], points[i], o.points));
  }
});

test("Outline, curved wall, sill and low planter geometry share the walkable map. The suites do not contain rows of classroom furniture", () => {
  const group = createCampusInterior(raw);
  for (const p of f.polygons.filter(
    (p) => p.building === "Р" && ["Р-105", "Р-116", "Р-117"].includes(p.label),
  ))
    assert.ok(!group.userData.roomIds.includes(p.id));
  assert.equal(rGalleryPlan(raw), null);
  assert.ok(rGalleryPlan(f).every(Number.isFinite));
  assert.equal(
    rGalleryPlan(f).length,
    rFixtures.reduce((n, o) => n + 6 * o.points.length, 0),
  );
  assert.equal(historyArc.length, 13);
  assert.ok(near(historyArc.at(-1), [-28.5285, 75.2955]));
  const kit = withContactShadows(landmarkKit("interior"));
  const mesh = rGalleryInterior(kit, f, (ids, material) => {
    assert.deepEqual(ids, [rGallery, rPassage]);
    assert.ok(material.planks);
  });
  assert.ok(mesh.isMesh);
  const coords = mesh.geometry.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    const p = [coords.getX(i), coords.getZ(i)];
    assert.ok(rFixtures.slice(1).some((o) => inside(p, o)));
  }
  const model = kit.finish();
  const rects = model.getObjectByName("Тени у пола");
  assert.equal(rects.count, 12);
  assert.ok(model.getObjectByName("box-stone").count > 300);
});
