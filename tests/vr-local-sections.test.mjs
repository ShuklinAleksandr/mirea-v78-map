import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withRouteSections } from "../src/data/route-sections.js";
import {
  localBreak,
  sectionEndpointMatches,
} from "../src/data/local-sections.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { routePreviewInfo } from "../src/ui/next-route.js";
import { routeLandmark } from "../src/data/route-landmark.js";

const groups = [
  [
    "Стромынка",
    "s-20",
    0,
    "12x 10b 143 117 14z 103 104 13m 13f 12p 13q",
    9,
    997,
    955,
  ],
  ["Н1", "v-86", 3, "2py 2pj 2q2 2r8 2pw 2qg 2ps 2rk 2q0", 4, 2635, 2623],
  ["Л0", "v-86", 0, "h4 h7 gp go gv in", 3, 515, 518],
];
for (const [
  wing,
  campus,
  sheet,
  suffixes,
  exact,
  primary,
  alternative,
] of groups) {
  const { graph, floors, rawFloors, blocked } = load(campus);
  const ids = suffixes
    .split(" ")
    .map((s) => campus + "--floor-" + sheet + "--" + s);
  const entry = campus === "s-20" ? "s-20--floor-0--11j" : "v-86--floor-3--2ni";
  const floor = graph.rooms[ids[0]].floorId;
  const opts = { floors: rawFloors, walkingFloors: floors };
  const direct = (a, b) => findIRouteOptions(graph, a, b, opts);
  const choose = (a, b, section, extra = {}) =>
    withRouteSections(
      graph,
      a,
      b,
      { ...opts, ...extra },
      direct(a, b),
      section,
    );
  const edge = (x) => campus + ":edge:" + x;
  test(
    wing +
      " · all local pairs use known doors or reviewed corridor stops, never a path from outside",
    () => {
      for (const [i, a] of ids.entries())
        for (const [j, b] of ids.entries()) {
          if (a === b) continue;
          const r = choose(a, b, "hall");
          assert.ok(
            r.ok && !r.sectionChoices && !r.routeSection,
            a + " -> " + b,
          );
          assert.equal(!!r.partial, i >= exact || j >= exact);
          assert.ok(
            r.nodes.every((n) => n.floorId === floor && n.kind !== "stairs"),
          );
          assert.ok(
            r.edges.every(
              (e) => !blocked.has(e.id) && !blocked.has(e.originalSourceEdgeId),
            ),
          );
          for (const [target, endpoint, node, leg, room] of [
            [a, r.start, r.nodes[0], r.firstLeg, i < exact],
            [b, r.end, r.nodes.at(-1), r.lastLeg, j < exact],
          ]) {
            assert.equal(endpoint.roomId, room ? target : "corridor:" + target);
            assert.deepEqual(endpoint.point, node.position);
            assert.equal(node.kind, room ? "door" : "waypoint");
            if (room) assert.equal(node.sourceNodeIds.length, 2);
            else {
              assert.equal(leg.geometryAvailable, false);
              assert.equal(leg.kind, "area-landmark");
              assert.equal(
                node.areaId,
                routeLandmark(graph, target).corridor.originAreaId,
              );
            }
          }
        }
    },
  );
  test(
    wing +
      " · opt in from both directions, keep the exact local segment and preserve both uncharted legs",
    () => {
      for (const [i, target] of ids.entries())
        for (const reverse of [false, true]) {
          const [a, b] = reverse ? [target, entry] : [entry, target];
          const hint = choose(a, b);
          assert.ok(!hint.ok && hint.code === "no-path" && !hint.segments);
          const expected =
            wing === "Л0"
              ? reverse
                ? ["hall", "landing"]
                : ["landing", "hall"]
              : ["hall"];
          assert.deepEqual(
            hint.sectionChoices.map((c) => c.id),
            expected,
          );
          assert.ok(!choose(a, b, "unknown").ok);
          const r = withCheckpointCues(choose(a, b, "hall"), graph, floors);
          assert.ok(r.ok && r.partial && r.routeSection.id === "hall");
          assert.ok(
            !r.transitions.length &&
              r.segments.length === 1 &&
              r.nodes.every((n) => n.floorId === floor),
          );
          const ref = i === 0 ? ids[1] : ids[0];
          const source = reverse ? direct(target, ref) : direct(ref, target);
          const door = graph.edges.find(
            (e) => e.id === edge(i === 0 ? alternative : primary),
          );
          const shown = reverse ? r.end : r.start;
          const node = reverse ? r.nodes.at(-1) : r.nodes[0];
          assert.equal(shown.roomId, ref);
          assert.equal(shown.label, graph.rooms[ref].label);
          assert.deepEqual(
            new Set(node.sourceNodeIds),
            new Set([door.from, door.to]),
          );
          assert.ok(r.edges.some((e) => e.id === door.id));
          assert.deepEqual(r.nodes, source.nodes);
          assert.deepEqual(
            r.edges.map((e) => e.id),
            source.edges.map((e) => e.id),
          );
          assert.equal(r.distanceMeters, source.distanceMeters);
          assert.equal(r.durationMinutes, source.durationMinutes);
          assert.equal(
            (reverse ? r.requestedDestination : r.requestedOrigin).roomId,
            entry,
          );
          assert.equal(
            (reverse ? r.lastLeg : r.firstLeg).kind,
            "unmapped-section",
          );
          assert.match(routePreviewInfo(r).note, /не подтверждён/);
          assert.match((reverse ? r.steps.at(-1) : r.steps[0]).text, /у двери/);
          if (i >= exact) {
            assert.equal(
              (reverse ? r.requestedOrigin : r.requestedDestination).roomId,
              target,
            );
            assert.equal(
              (reverse ? r.firstLeg : r.lastLeg).kind,
              "area-landmark",
            );
          }
          if (i >= exact || reverse)
            assert.ok(!r.steps.some((s) => s.kind === "arrive"));
          for (const flags of [
            { blockedEdgeIds: [door.id] },
            { accessible: true },
            { withoutStairs: true },
          ]) {
            const denied = choose(a, b, "hall", flags);
            assert.ok(
              !denied.ok &&
                !denied.sectionChoices?.some((c) => c.id === "hall"),
            );
          }
          if (wing === "Л0") {
            const landing = choose(a, b, "landing");
            assert.ok(landing.ok && landing.partial);
            assert.equal(
              (reverse ? landing.start : landing.end).label,
              "Нижняя площадка у Л-021",
            );
            assert.deepEqual(
              (reverse ? landing.start : landing.end).point,
              [29.0205, 26.8585],
            );
            assert.ok(landing.edges.some((e) => e.id === edge(5787)));
            assert.ok(
              !landing.nodes.some(
                (n) =>
                  n.areaId === target || n.areaId === "v-86-floor0-area-63",
              ),
            );
            assert.ok(
              !choose(a, b, "landing", { blockedEdgeIds: [edge(5787)] }).ok,
            );
            assert.ok(
              !direct(localBreak(graph, target, false).pieces[0].point, ref).ok,
            );
          } else assert.ok(!choose(a, b, "landing").ok);
        }
    },
  );
  test(
    wing +
      " · reject shifted plans, substituted references and wrong thresholds",
    () => {
      const target = ids[1];
      const p = localBreak(graph, target, false).pieces.find(
        (c) => c.id === "hall",
      );
      const r = direct(ids[0], target);
      assert.ok(sectionEndpointMatches(r, p));
      assert.ok(!sectionEndpointMatches(r, { ...p, position: [0, 0] }));
      assert.ok(
        !sectionEndpointMatches(r, {
          ...p,
          opening: { ...p.opening, from: "other" },
        }),
      );
      for (const patch of [
        { source: { ...graph.source, geometrySha256: {} } },
        { source: { ...graph.source, sha256: "other" } },
        {
          rooms: {
            ...graph.rooms,
            [ids[0]]: { ...graph.rooms[ids[0]], label: "other" },
          },
        },
        { edges: graph.edges.filter((e) => e.id !== edge(primary)) },
        {
          nodes: graph.nodes.map((n) =>
            n.id === p.opening.to ? { ...n, position: [0, 0] } : n,
          ),
        },
      ])
        assert.equal(
          localBreak({ ...graph, ...patch }, target, false),
          undefined,
        );
      for (const id of [
        "s-20--floor-0--10v",
        "v-86--floor-0--hz",
        "v-86--floor-3--2pn",
        "v-86--floor-3--2r3",
      ]) {
        assert.equal(localBreak(graph, id, false), undefined);
      }
    },
  );
}
