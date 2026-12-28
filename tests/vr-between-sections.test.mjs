import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { findIRouteOptions } from "../src/data/i-route-options.js";
import { withRouteSections } from "../src/data/route-sections.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";
import { partialRouteInfo, routePreviewInfo } from "../src/ui/next-route.js";

const cases = [
  ["v-86", "8--6uq", "5--5bi", "Площадка О", "Площадка Т", 5813],
  ["v-86", "0--h4", "5--5bm", "Л-021", "Площадка Т", 5787],
  ["v-86", "3--2uu", "3--2vj", "М-127/1", "М-127/10", 2730],
  ["v-86", "4--4ee", "3--2og", "К-205", "Т-114", 2617],
  ["v-86", "4--4gk", "3--2og", "актового зала", "Т-114", 3859],
  ["s-20", "0--112", "3--3di", "Коридор у 2.3", "401 в торце холла", 2666],
];
for (const campus of ["v-86", "s-20"]) {
  const { graph, rawFloors, floors, blocked } = load(campus);
  const options = { floors: rawFloors, walkingFloors: floors };
  const id = (v) => campus + "--floor-" + v;
  const entry = id(campus === "v-86" ? "3--2ni" : "0--11j");
  const direct = (a, b) => findIRouteOptions(graph, a, b, options);
  const only = (a, b, part, flags = {}) =>
    withRouteSections(
      graph,
      a,
      b,
      { ...options, ...flags },
      direct(a, b),
      part,
    );
  for (const [, a, b, x, y, door] of cases.filter(([c]) => c === campus)) {
    test(
      x +
        " ↔ " +
        y +
        " · только запрошенный средний участок, оба разрыва сохранены",
      () => {
        for (const [from, to, first, last] of [
          [id(a), id(b), x, y],
          [id(b), id(a), y, x],
        ]) {
          const failed = direct(from, to);
          assert.equal(failed.code, "no-path");
          assert.deepEqual(failed.unavailableEndpoints, ["from", "to"]);
          const prompt = only(from, to);
          assert.ok(!prompt.ok && !prompt.segments && !prompt.routeSection);
          assert.deepEqual(
            prompt.sectionChoices.map((c) => c.id),
            ["between"],
          );
          const label = prompt.sectionChoices[0].label;
          const ends = label.split(" → ");
          assert.equal(ends.length, 2);
          assert.ok(ends[0].includes(first) && ends[1].includes(last));
          for (const wrong of ["hall", "reference", "landing", "workbench"]) {
            assert.ok(!only(from, to, wrong).ok);
          }
          const path = withCheckpointCues(
            only(from, to, "between"),
            graph,
            floors,
          );
          assert.ok(path.partial && path.routeSection.id === "between");
          assert.equal(path.requestedOrigin.roomId, from);
          assert.equal(path.requestedDestination.roomId, to);
          assert.equal(path.originStatus, "section-only");
          assert.equal(path.distanceStatus, "section-only");
          for (const [leg, stop, original] of [
            [path.firstLeg, path.start, from],
            [path.lastLeg, path.end, to],
          ]) {
            assert.equal(leg.kind, "unmapped-section");
            assert.equal(leg.geometryAvailable, false);
            assert.equal(leg.viaRoomId, stop.roomId);
            assert.notEqual(stop.roomId, original);
            assert.match(leg.message, /не подтверждён/);
            assert.equal(graph.rooms[original].floorId, stop.floorId);
            assert.ok(!path.graphNodes.some((n) => n.areaId === original));
          }
          assert.equal(routePreviewInfo(path).summary, label);
          assert.match(
            routePreviewInfo(path).note,
            /обеим выбранным точкам не подтверждены/,
          );
          assert.match(partialRouteInfo(path).completion, /не подтверждён/);
          assert.ok(!path.steps.some((s) => s.kind === "arrive"));
          assert.equal(path.steps.at(-1).kind, "manual-entry");
          assert.deepEqual(path.steps.at(-1).position, path.end.point);
          assert.ok(path.edges.every((e) => e.eligible && !blocked.has(e.id)));
          // Each end must be the same as when approached independently.
          for (const [origin, endpoint] of [
            [true, from],
            [false, to],
          ]) {
            const [u, v] = origin ? [endpoint, entry] : [entry, endpoint];
            const kind = only(u, v).sectionChoices.find(
              (t) => t.id !== "hall",
            ).id;
            const part = only(u, v, kind);
            assert.deepEqual(
              origin ? part.start : part.end,
              origin ? path.start : path.end,
            );
          }
          for (const flags of [
            { withoutStairs: true },
            { accessible: true },
            { blockedEdgeIds: [campus + ":edge:" + door] },
          ]) {
            const cannot = only(from, to, "between", flags);
            assert.ok(
              !cannot.ok && !cannot.routeSection && !cannot.sectionChoices,
            );
          }
        }
      },
    );
  }
  if (campus === "v-86")
    test("Общая площадка, несвязанный коридор или доступная пара не получают ложный средний маршрут", () => {
      for (const [a, b] of [
        ["3--2qq", "3--2qu"],
        ["3--2qq", "3--2pj"],
        ["8--6uq", "8--6uo"],
        ["3--2uu", "3--2r3"],
      ]) {
        const raw = direct(id(a), id(b));
        const r = only(id(a), id(b), "between");
        assert.equal(r.ok, raw.ok);
        assert.ok(!r.sectionChoices && !r.routeSection);
      }
    });
}
