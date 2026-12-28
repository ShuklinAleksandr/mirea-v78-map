import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import plans from "../src/data/campus-route-landmarks.json" with { type: "json" };
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { getObservedFloorView } from "../src/map/hall-adjacency.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { routeLandmark } from "../src/data/route-landmark.js";
import { rankGraphPlaces } from "../src/data/nearby-places.js";
import { withRouteCheckpoints } from "../src/map/route-guidance.js";
import { requestedRoomLabels } from "../src/map/route-context.js";
import { routeEstimateLabel, partialRouteInfo } from "../src/ui/next-route.js";

const read = (path) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + path + ".json", import.meta.url)),
  );
const chemistry = read("routing/v-86");
const entry = "v-86--floor-3--2ni";
const clinic = "v-86--floor-0--hz";

test("missing access identifies the correct side even when the other room uses a landmark", () => {
  const stromynka = read("routing/s-20");
  for (const [graph, entrance, marker, expected] of [
    // Eight previously isolated places in М-126 and М-127 now have a path.
    // Т-119 now has a stop in the corridor, outside the laboratory.
    [chemistry, entry, clinic, 115],
    // Seven places behind the vestibules of 183 and 188 now have routes.
    // The fallback at 183 would leave the visitor at the wrong end of 185.
    [stromynka, "s-20--floor-0--11j", "s-20--floor-0--102", 21],
  ]) {
    assert.equal(findNavigationRoute(graph, entrance, marker).partial, true);
    const isolated = Object.keys(graph.rooms).filter(
      (id) => findNavigationRoute(graph, entrance, id).code === "no-path",
    );
    // Keep the original population in the accounting. Seventeen of
    // the 115 places now have a stop on the adjoining corridor itself.
    const view = withCampusAccess(graph);
    const stops = Object.keys(graph.rooms).filter((id) => {
      const marker = routeLandmark(view, id);
      return marker?.via.startsWith("corridor:") && !marker.previous;
    });
    const newStops = stops.filter((id) => !isolated.includes(id));
    // Local stops never turn a gap in the approach from the entrance
    // into an apparent connection.
    assert.equal(
      stops.length - newStops.length,
      graph.campusId === "v-86" ? 11 : 2,
    );
    assert.equal(newStops.length, graph.campusId === "v-86" ? 17 : 0);
    for (const id of newStops) {
      assert.equal(findRoute(graph, entrance, id).code, "no-path");
      assert.equal(
        findNavigationRoute(graph, entrance, id).end.endpointKind,
        "corridor",
      );
    }
    assert.equal(isolated.length + newStops.length, expected);
    for (const id of isolated) {
      for (const other of [entrance, marker]) {
        const out = findNavigationRoute(graph, id, other);
        const back = findNavigationRoute(graph, other, id);
        assert.deepEqual(out.unavailableEndpoints, ["from"], id);
        assert.deepEqual(back.unavailableEndpoints, ["to"], id);
        assert.match(out.message, /Уточните выход/);
        assert.match(back.message, /Уточните проход/);
        assert.equal(out.segments, undefined);
        assert.equal(back.segments, undefined);
      }
    }
  }
});

test("failure diagnostics preserve paths within a detached wing and respect blocked edges", () => {
  const graph = read("routing/s-20");
  const a = "s-20--floor-0--103";
  const b = "s-20--floor-0--104";
  const c = "s-20--floor-0--108";
  assert.equal(findNavigationRoute(graph, a, b).ok, true);
  // 188.2 has a doorway off the common 188 entrance. Only 11-13-2 is
  // isolated on this request. Check the original two-sided case as well.
  assert.deepEqual(findNavigationRoute(graph, a, c).unavailableEndpoints, [
    "from",
  ]);
  assert.deepEqual(findNavigationRoute(graph, c, a).unavailableEndpoints, [
    "to",
  ]);
  const both = findNavigationRoute(graph, a, "s-20--floor-0--112");
  assert.deepEqual(both.unavailableEndpoints, ["from", "to"]);
  assert.match(both.message, /обеих точек/);
  const blocked = findNavigationRoute(chemistry, clinic, entry, {
    blockedEdgeIds: ["v-86:edge:5787"],
  });
  assert.equal(blocked.code, "no-path");
  assert.equal(blocked.unavailableEndpoints, undefined);
  assert.equal(findNavigationRoute(chemistry, clinic, entry).ok, true);
});

for (const [campus, expected] of [
  // Л-101а, the stockroom and М-126/2 no longer point to unrelated doors.
  ["v-86", 96],
  // Both parts of 99 now refer to the fire cabinet, never door 83.
  ["s-20", 108],
]) {
  test(
    campus +
      " fallback routes end at existing numbered doors on the same level in both directions",
    () => {
      const graph = read("routing/" + campus);
      const main = Object.keys(graph.rooms).find(
        (key) => graph.rooms[key].kind === "entrance",
      );
      const floors = new Map(
        Object.keys(graph.floors).map((id) => [
          id,
          read("campuses/" + campus + "/" + id),
        ]),
      );
      const edges = new Map(graph.edges.map((e) => [e.id, e]));
      const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
      const view = withCampusAccess(graph);
      const active = new Map(view.nodes.map((n) => [n.id, n]));
      const markers = Object.entries(plans[campus].rooms);
      assert.equal(markers.length, expected);
      for (const [id, marker] of markers) {
        const target = graph.rooms[id],
          via = graph.rooms[marker.via];
        // A verified suite is directly routable until the inner door
        // closes. Exercise both cases, using its own outer entrance.
        const suite = view.innerApproaches?.links[id];
        const conditional = view.observedDoorAccess?.includes(id)
          ? "edge:observed-door:" + id
          : suite?.entranceEdge;
        // The native numbered door is still required if the closer
        // surveyed stretch of corridor is unavailable for this trip.
        const preferred = routeLandmark(graph, id);
        const blocked = [
          conditional,
          preferred?.previous && preferred.edge,
        ].filter(Boolean);
        if (preferred?.previous) {
          const close = findNavigationRoute(graph, main, id);
          assert.equal(close.end.roomId, preferred.via);
          assert.ok(close.lastLeg.proximityMeters < marker.meters);
          assert.equal(preferred.previous.via, marker.via);
        }
        const closure = blocked.length ? { blockedEdgeIds: blocked } : {};
        if (conditional && !suite) {
          assert.ok(
            findRoute(graph, main, id).ok && findRoute(graph, id, main).ok,
          );
        }
        if (suite) {
          assert.equal(suite.outerEdge, marker.edge);
          assert.equal(suite.door, marker.via);
          assert.ok(
            findRoute(graph, main, id).ok && findRoute(graph, id, main).ok,
          );
        }
        assert.equal(findRoute(graph, main, id, closure).code, "no-path", id);
        assert.equal(via.floorId, target.floorId);
        assert.match(via.label, /\d/);
        if (target.building) assert.equal(via.building, target.building);
        assert.ok(marker.meters <= (target.building ? 10 : 4));
        const edge = edges.get(marker.edge);
        assert.equal(edge.kind, "door");
        assert.ok(edge.eligible && edge.bidirectional);
        const [a, b] = [
          nodes.get(edge.from).position,
          nodes.get(edge.to).position,
        ];
        const middle = a.map((v, i) => (v + b[i]) / 2);
        const opening = floors
          .get(target.floorId)
          .doors.find((d) => d.id === marker.opening);
        const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        assert.ok(
          dist(opening.a, middle) + dist(middle, opening.b) <=
            dist(opening.a, opening.b) + 0.06,
        );
        // Keep the source-plan check above. The active entrance may
        // move along that same boundary in a registered interior.
        const [u, v] = [
          active.get(edge.from).position,
          active.get(edge.to).position,
        ];
        const destination = u.map((x, i) => (x + v[i]) / 2);
        const shown = getObservedFloorView(
          floors.get(target.floorId),
        ).doors.find((d) => d.id === marker.opening);
        const shift = dist(middle, destination);
        if (shift > 1e-6) {
          assert.equal(shown.source, "registered-plan-opening");
          assert.deepEqual(shown.sourceEndpoints, [opening.a, opening.b]);
        }
        const shownMid = shown.a.map((x, i) => (x + shown.b[i]) / 2);
        assert.ok(dist(shownMid, destination) < 0.001);
        for (const reverse of [true, false]) {
          const route = reverse
            ? findNavigationRoute(graph, id, main, closure)
            : findNavigationRoute(graph, main, id, closure);
          assert.equal(route.partial, true, id);
          const leg = reverse ? route.firstLeg : route.lastLeg;
          assert.equal(leg.geometryAvailable, false);
          assert.equal(leg.scope, "same-floor");
          assert.equal(
            (reverse ? route.requestedOrigin : route.requestedDestination)
              .roomId,
            id,
          );
          const anchor = reverse ? route.start : route.end;
          assert.equal(anchor.roomId, marker.via);
          assert.deepEqual(anchor.point, destination);
          assert.ok(!route.nodes.some((node) => node.areaId === id));
        }
      }
      const [target, marker] = markers[0];
      const changed = {
        ...graph,
        source: { ...graph.source, geometrySha256: {} },
      };
      assert.equal(routeLandmark(changed, target), null);
      assert.equal(findNavigationRoute(changed, main, target).code, "no-path");
      assert.equal(
        findNavigationRoute(graph, main, target, {
          blockedEdgeIds: [marker.edge],
        }).code,
        "no-path",
      );
    },
  );
}
test("Л-036 retains the uncharted last leg after the lower landing at К-8", () => {
  assert.equal(findRoute(chemistry, entry, clinic).code, "no-path");
  const route = withRouteCheckpoints(
    findNavigationRoute(chemistry, entry, clinic),
  );
  assert.equal(route.partial, true);
  assert.equal(route.end.floorId, "v-86-floor0");
  assert.equal(route.end.endpointKind, "stairs");
  assert.deepEqual(route.end.point, route.transitions.at(-1).targetPoint);
  assert.equal(route.segments.at(-1).points.length, 1);
  assert.equal(route.end.label, "Лестница у К-8");
  assert.equal(route.requestedDestination.label, "Медпункт Л-036");
  assert.equal(route.steps.at(-1).kind, "manual-entry");
  assert.match(route.steps.at(-1).text, /Л-036.*справа/);
  const info = partialRouteInfo(route);
  assert.match(info.finalNote, /до двери/);
  assert.match(routeEstimateLabel(route), /до лестницы у К-8/);
  assert.notEqual(info.finalNote, route.steps.at(-1).text);
  const reverse = withRouteCheckpoints(
    findNavigationRoute(chemistry, clinic, entry),
  );
  assert.equal(reverse.requestedOrigin.roomId, clinic);
  assert.deepEqual(reverse.start, route.end);
  assert.ok(reverse.steps.every((s) => !s.text.includes("..")));
  const blocked = findNavigationRoute(chemistry, entry, clinic, {
    blockedEdgeIds: ["v-86:edge:5787"],
  });
  assert.equal(blocked.code, "no-path");
  const floor = read("campuses/v-86/v-86-floor0");
  const labels = [{ id: clinic, position: { x: 24.3, z: 38.9 } }];
  assert.deepEqual(requestedRoomLabels(floor, route, labels), [
    { id: clinic, text: "Л-036", point: [24.3, 38.9] },
  ]);
  assert.deepEqual(
    requestedRoomLabels({ ...floor, id: "v-86-floor1" }, route, labels),
    [],
  );
});
test("A partial route cannot become the nearest complete walk, even with a manual position", () => {
  const record = { ...chemistry.rooms[clinic], campusId: "v-86", id: clinic };
  const result = rankGraphPlaces(
    [record],
    { campusId: "v-86", floorId: "v-86-floor1", placeId: entry },
    chemistry,
  );
  assert.equal(result.nearest, null);
  assert.equal(result.items[0].distanceKind, "landmark");
  assert.equal(result.items[0].minutes, null);
  assert.equal(result.items[0].distanceMeters, null);
});
