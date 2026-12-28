import test from "node:test";
import assert from "node:assert/strict";
import { load } from "../scripts/vr-audit/maps.mjs";
import { routeLandmark } from "../src/data/route-landmark.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import parts from "../src/data/numbered-room-parts.json" with { type: "json" };
import { resolveSavedRoutePlace } from "../src/data/saved-map-place.js";

for (const [campus, entry, count] of [
  ["v-78", "v-78--floor-2--9yb", 14],
  ["v-86", "v-86--floor-3--2ni", 7],
  ["s-20", "s-20--floor-0--11j", 17],
]) {
  test(
    campus +
      " · partial routes to saved parts stop at the right shared door in both directions",
    () => {
      const { graph, places, rawFloors: floors } = load(campus);
      const resolve = (k) => resolveSavedRoutePlace(k, places, floors);
      const origin = resolve(entry);
      let n = 0;
      for (const [label, via, ...others] of parts)
        for (const id of others) {
          if (!id.startsWith(campus)) continue;
          const marker = routeLandmark(graph, id);
          if (!marker || marker.via !== via) continue;
          const point = resolve(id);
          assert.equal(point?.id, id);
          let active = false;
          for (const depart of [false, true]) {
            const r = findNavigationRoute(
              graph,
              ...(depart ? [point, origin] : [origin, point]),
              { floors, walkingFloors: floors },
            );
            if (!r.partial) continue;
            const i = depart ? 0 : -1,
              leg = depart ? r.firstLeg : r.lastLeg;
            assert.equal(leg.viaRoomId, via, id);
            assert.equal(leg.geometryAvailable, false);
            assert.equal(
              (depart ? r.requestedOrigin : r.requestedDestination).roomId,
              id,
            );
            assert.equal((depart ? r.start : r.end).roomId, via);
            assert.deepEqual(
              r.nodes.at(i).position,
              r.segments.at(i).points.at(i),
            );
            assert.equal(r.steps.at(i).text, leg.message);
            assert.ok(leg.message.includes(label));
            assert.ok(!leg.message.includes("как пройти к «" + label + "»"));
            if (leg.message.includes("выбранной части")) {
              assert.match(
                leg.message,
                depart ? /^Начните у входа/ : /^Вы у входа/,
              );
              if (id === "s-20--floor-2--2vs")
                assert.match(
                  leg.message,
                  /через лабораторию 333 не подтверждён/,
                );
              if (depart) {
                assert.ok(active);
                n++;
              } else active = true;
            } else assert.match(leg.message, /двойной двери|Вехи истории/);
          }
        }
      assert.equal(n, count);
    },
  );
}
