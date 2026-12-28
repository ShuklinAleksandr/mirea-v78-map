import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withRouteSections } from "../src/data/route-sections.js";
import {
  referenceBreak,
  sectionEndpointMatches,
} from "../src/data/local-sections.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { routePreviewInfo } from "../src/ui/next-route.js";

const stops = [
  ["v-86", 3, "2uu", "М-127/1", 2730],
  ["v-86", 3, "2uz", "М-127/1", 2730],
  ["v-86", 3, "2ux", "М-127/6", 2732],
  ["v-86", 3, "2vl", "М-127/7", 2737],
  ["v-86", 3, "2w1", "М-127/9", 2728],
  ["v-86", 3, "2vj", "М-127/10", 2738],
  ["v-86", 3, "2qq", "К-116", 2625],
  ["v-86", 3, "2qu", "К-116", 2625],
  ["v-86", 3, "2og", "Т-114", 2617],
  ...["4e7", "4eb", "4ee", "4ef"].map((key) => [
    "v-86",
    4,
    key,
    "площадки у К-205",
    5792,
  ]),
  ["v-86", 0, "ii", "площадки у Л-021", 5787],
  ["v-86", 4, "4gk", "двери актового зала", 3859],
  ["v-86", 4, "4gz", "двери актового зала", 3859],
  ["s-20", 3, "3di", "401 в торце холла", 2666],
  ["s-20", 0, "112", "коридора у 2.3", 366],
];
for (const campus of ["v-86", "s-20"]) {
  const { graph: g, floors, rawFloors } = load(campus);
  const entry = campus === "s-20" ? "s-20--floor-0--11j" : "v-86--floor-3--2ni";
  const opts = { floors: rawFloors, walkingFloors: floors };
  const direct = (a, b) => findIRouteOptions(g, a, b, opts);
  for (const [, sheet, suffix, expected, edge] of stops.filter(
    ([c]) => campus === c,
  )) {
    const id = campus + "--floor-" + sheet + "--" + suffix;
    const room = g.rooms[id];
    test(
      room.label +
        " " +
        suffix +
        " · only the independently selected part, either direction",
      () => {
        for (const leaving of [true, false]) {
          const [a, b] = leaving ? [id, entry] : [entry, id];
          const failure = direct(a, b);
          assert.equal(failure.code, "no-path");
          const choose = (selected, extra) =>
            withRouteSections(
              g,
              a,
              b,
              { ...opts, ...extra },
              failure,
              selected,
            );
          const initial = choose();
          assert.ok(!initial.ok && !initial.segments);
          assert.deepEqual(
            initial.sectionChoices.map((p) => p.id),
            ["reference"],
          );
          assert.ok(initial.sectionChoices[0].label.includes(expected));
          for (const unknown of ["landing", "hall", "invalid"])
            assert.ok(!choose(unknown).ok);
          const piece = referenceBreak(g, id, leaving).pieces[0];
          const local = leaving
            ? direct(piece.point, entry)
            : direct(entry, piece.point);
          const r = withCheckpointCues(choose("reference"), g, floors);
          assert.ok(r.ok && r.partial && r.routeSection.id === "reference");
          assert.equal(r.distanceMeters, local.distanceMeters);
          assert.deepEqual(
            r.edges.map((e) => e.id),
            local.edges.map((e) => e.id),
          );
          assert.ok(!r.nodes.some((n) => n.areaId === id));
          assert.ok(sectionEndpointMatches(r, piece));
          const p = leaving ? r.start : r.end;
          const requested = leaving
            ? r.requestedOrigin
            : r.requestedDestination;
          const leg = leaving ? r.firstLeg : r.lastLeg;
          assert.equal(requested.roomId, id);
          assert.equal(leg.viaRoomId, p.roomId);
          assert.equal(leg.kind, "unmapped-section");
          assert.equal(leg.geometryAvailable, false);
          assert.equal(room.floorId, p.floorId);
          assert.deepEqual(p.point, r.nodes.at(leaving ? 0 : -1).position);
          assert.match(routePreviewInfo(r).note, /не подтверждён/);
          assert.ok(r.steps.at(leaving ? 0 : -1).text.includes(room.label));
          if (!leaving) assert.ok(!r.steps.some((s) => s.kind === "arrive"));
          const blocked = campus + ":edge:" + edge;
          // К-205 also borders the upper door from О. A closure on
          // 5792 only blocks that flight. It cannot close the entire landing.
          const cuts = [blocked];
          if (edge === 5792) {
            const viaO = choose("reference", { blockedEdgeIds: cuts });
            assert.ok(
              viaO.ok && viaO.partial && sectionEndpointMatches(viaO, piece),
            );
            const sequence = viaO.edges
              .filter((e) => e.kind === "stairs" || e.kind === "door")
              .map((e) => e.id);
            const detour = [2607, 2611, 2766, 2720, 5802, 3798, 3797].map(
              (n) => campus + ":edge:" + n,
            );
            assert.deepEqual(sequence, leaving ? detour.reverse() : detour);
            assert.ok(!sequence.includes(blocked));
            cuts.push(campus + ":edge:3797");
          }
          for (const flags of [
            { withoutStairs: true },
            { accessible: true },
            { blockedEdgeIds: cuts },
          ]) {
            const unavailable = choose("reference", flags);
            assert.ok(
              !unavailable.ok && !unavailable.sectionChoices,
              JSON.stringify(flags),
            );
          }
          if (piece.opening) {
            const n = r.nodes.at(leaving ? 0 : -1);
            assert.equal(n.kind, "door");
            assert.deepEqual(
              new Set(n.sourceNodeIds),
              new Set([piece.opening.from, piece.opening.to]),
            );
            assert.equal(piece.opening.id, blocked);
          } else if (piece.point.kind === "stairs") {
            assert.equal(piece.point.sourceIds[0], blocked);
          } else assert.equal(piece.point.originAreaId, "s-20-floor1-area-74");
        }
      },
    );
    test(
      room.label +
        " " +
        suffix +
        " · require a matching source, building, label and reference",
      () => {
        for (const patch of [
          { source: { ...g.source, sha256: "other" } },
          { source: { ...g.source, geometrySha256: {} } },
          { rooms: { ...g.rooms, [id]: { ...room, label: "other" } } },
          { rooms: { ...g.rooms, [id]: { ...room, building: null } } },
          { edges: g.edges.filter((e) => e.id !== campus + ":edge:" + edge) },
          { nodes: [...g.nodes, { kind: "door", areaId: id }] },
        ])
          assert.equal(referenceBreak({ ...g, ...patch }, id, true), undefined);
      },
    );
  }
}

test("З-08 и З-09 · только к двери зала из коридора 96, без маршрута насквозь", () => {
  const { graph: g, floors, rawFloors } = load("v-86");
  const from = "v-86--floor-4--4gk",
    to = "v-86--floor-4--4gz",
    hall = "v-86--floor-4--4gb";
  const opts = { floors: rawFloors, walkingFloors: floors };
  const failure = findIRouteOptions(g, from, to, opts);
  assert.equal(failure.code, "no-path");
  for (const option of [undefined, "between", "reference"]) {
    const r = withRouteSections(g, from, to, opts, failure, option);
    assert.ok(!r.ok && !r.segments && !r.sectionChoices);
  }
  for (const patch of [
    { building: "З" },
    { physicalLevel: 2 },
    { nodeId: g.rooms[from].nodeId },
    { label: "Другая дверь" },
  ])
    assert.equal(
      referenceBreak(
        { ...g, rooms: { ...g.rooms, [hall]: { ...g.rooms[hall], ...patch } } },
        from,
        false,
      ),
      undefined,
    );
  const opening = g.edges.find((e) => e.id === "v-86:edge:3859");
  const nodes = g.nodes.map((n) =>
    [opening.from, opening.to].includes(n.id) && n.areaId !== hall
      ? { ...n, areaId: "other" }
      : n,
  );
  assert.equal(referenceBreak({ ...g, nodes }, to, true), undefined);
});
