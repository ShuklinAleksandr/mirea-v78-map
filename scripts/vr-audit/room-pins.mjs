// Sample the navigation API with manual starts inside the observed rooms.
// Keep the original plans as worker inputs. Check both raw legs and the
// simplified polylines, even for an origin just behind a fixture.
import assert from "node:assert/strict";
import { load } from "./maps.mjs";
import { getStairWalkingBarriers } from "../../src/map/stairs.js";
import { makeCurrentRouteEndpoint } from "../../src/data/current-route-origin.js";
import { findNavigationRoute } from "../../src/data/entrance-route.js";
import { pointInLocationPolygon as inside } from "../../src/location.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
import {
  isMainThread,
  Worker,
  workerData,
  parentPort,
} from "node:worker_threads";
import { availableParallelism } from "node:os";

const cases = {
  sMaterials: {
    campus: "s-20",
    level: 2,
    rooms: ["1xt", "1y3", "213"],
    doors: [1618, 1636, 1593],
    counts: [4623, 3847, 579],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  s358: {
    campus: "s-20",
    level: 3,
    rooms: ["2vw"],
    doors: [2325],
    counts: [1105, 1211, 131],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  s418: {
    campus: "s-20",
    level: 4,
    rooms: ["3bu"],
    doors: [2696],
    counts: [728, 801, 151],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  sInstruments: {
    campus: "s-20",
    level: 1,
    rooms: ["14r", "14p"],
    doors: [994, 992],
    counts: [2327, 1725, 334],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  sElectronics: {
    campus: "s-20",
    level: 3,
    rooms: ["2v8", "2u1", "2tb"],
    doors: [2312, 2293, 2274],
    counts: [5783, 3865, 581],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  s399: {
    campus: "s-20",
    level: 3,
    rooms: ["2wh"],
    doors: [2289],
    counts: [1429, 1124, 240],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  sVR: {
    campus: "s-20",
    level: 2,
    rooms: ["204"],
    doors: ["edge:observed-door:s-20--floor-1--204"],
    counts: [2136, 1488, 219],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  sClasses: {
    campus: "s-20",
    level: 2,
    rooms: ["1zt", "20j", "1xu"],
    doors: [1625, 1631, 1619],
    counts: [3776, 2972, 303],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  s185: {
    campus: "s-20",
    level: 1,
    rooms: ["12a"],
    target: "s-20--floor-0--12a",
    counts: [11020, 5603, 304],
    step: 0.12,
  },
  sAdmin: {
    campus: "s-20",
    level: 3,
    rooms: ["area-36"],
    target: "s-20--floor-0--11j",
    step: 0.146,
    counts: [14558, 310, 0],
  },
  sEntry: {
    campus: "s-20",
    level: 1,
    rooms: ["area-29", "11j"],
    target: "s-20--floor-1--1zi",
    step: 0.136,
    counts: [4709, 634, 71],
    stair: "s-20:stairs:main:1-2",
  },
  sLabs: {
    campus: "s-20",
    level: 1,
    rooms: ["108", "12v", "10p"],
    doors: [918, 1005, 963],
    counts: [8394, 5860, 894],
    target: "s-20--floor-0--11j",
    step: 0.12,
  },
  sGallery: {
    campus: "s-20",
    level: 2,
    rooms: ["area-40"],
    target: "s-20--floor-0--11j",
    step: 0.146,
    counts: [3546, 2070, 0],
    stair: "s-20:stairs:main:1-2",
    protectWell: true,
  },
  // The door to the public hallway is unconfirmed. Walk within Т-119 only.
  t119: {
    campus: "v-86",
    level: 1,
    rooms: ["2oq"],
    target: "v-86--floor-3--2oq",
    counts: [1690, 1276, 280],
    step: 0.12,
  },
  catalysis: {
    campus: "v-86",
    level: 2,
    rooms: ["4j7"],
    doors: [3941],
    counts: [1599, 1291, 181],
    target: "v-86--floor-3--2ni",
    step: 0.12,
  },
  computers: {
    campus: "v-86",
    level: 5,
    rooms: ["6gv", "6gf"],
    doors: [5385, 5365],
    counts: [1718, 1557, 234],
    target: "v-86--floor-3--2ni",
    step: 0.12,
  },
  analysis: {
    campus: "v-86",
    level: 2,
    rooms: ["4fe", "4eo"],
    doors: [3840, 3807],
    counts: [2024, 1700, 291],
    target: "v-86--floor-3--2ni",
    step: 0.12,
  },
  tPair: {
    campus: "v-86",
    level: 2,
    rooms: ["4i6", "4hx"],
    doors: [3875, 3872],
    counts: [1079, 1140, 366],
    target: "v-86--floor-3--2ni",
    step: 0.12,
  },
  oPhysical: {
    campus: "v-86",
    level: 1,
    rooms: ["2tg", "2tf"],
    counts: [4471, 3110, 319],
    doors: [2699, 2698],
    target: "v-86--floor-3--2ni",
    step: 0.12,
  },
  oUpper: {
    campus: "v-86",
    level: 6,
    rooms: ["6ur", "6uo"],
    doors: [5652, 5649],
    target: "v-86--floor-8--6uq",
    step: 0.12,
    counts: [2793, 2352, 298],
  },
  oLabs: {
    campus: "v-86",
    level: 2,
    rooms: ["4fb", "4fg"],
    counts: [3009, 2141, 215],
    doors: [3837, 3841],
    target: "v-86--floor-3--2ni",
    step: 0.12,
  },
  kClasses: {
    campus: "v-86",
    level: 1,
    rooms: ["2rh", "2qh"],
    doors: [2633, 2627],
    target: "v-86--floor-3--2ni",
    step: 0.12,
    counts: [2124, 3077, 319],
  },
  kGallery: {
    campus: "v-86",
    level: 1,
    rooms: ["area-31", "area-32"],
    doors: [2604, 2604],
    target: "v-86--floor-3--2mt",
    step: 0.182,
    counts: [6080, 407, 120],
  },
  rHall: {
    campus: "v-86",
    level: 1,
    rooms: ["area-315"],
    doors: [2761],
    target: "v-86--floor-3--2ni",
    step: 0.172,
    counts: [2370, 150, 2],
  },
  k78: {
    campus: "v-86",
    level: 1,
    rooms: ["area-11", "area-15"],
    doors: [2583, 2590],
    target: "v-86--floor-3--2ni",
    step: 0.169,
    counts: [3497, 43, 83],
  },
  t310: {
    campus: "v-86",
    level: 3,
    rooms: ["5bi"],
    doors: [4542],
    target: "v-86--floor-5--5b5",
    step: 0.12,
    counts: [837, 616, 103],
  },
  museum: {
    campus: "v-86",
    level: 1,
    rooms: ["2n8", "2nd"],
    doors: [2594, 2599],
    target: "v-86--floor-3--2ni",
    step: 0.159,
    counts: [1070, 834, 144],
  },
};
const lanes = Math.min(6, availableParallelism());
if (isMainThread) {
  for (const [name, c] of Object.entries(cases)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(name))
      continue;
    const rows = await Promise.all(
      Array.from(
        { length: lanes },
        (_, lane) =>
          new Promise((resolve, reject) => {
            const w = new Worker(new URL(import.meta.url), {
              workerData: { c, lane },
            });
            w.once("message", resolve);
            w.once("error", reject);
            w.once("exit", (code) => {
              if (code) reject(new Error("worker " + lane + " failed"));
            });
          }),
      ),
    );
    const total = rows.reduce(
      (t, { counts }) => counts.map((n, i) => n + t[i]),
      [0, 0, 0],
    );
    console.log(name, total, rows.flatMap((r) => r.rejected).slice(0, 20));
    if (c.counts) assert.deepEqual(total, c.counts);
    assert.ok(!rows.some((r) => r.rejected.length));
  }
} else {
  const { c, lane } = workerData;
  const { campus, level, rooms, target, step } = c;
  const { graph, floors, rawFloors } = load(campus);
  const f = floors.find((q) => q.level === level);
  const counts = [0, 0, 0],
    rejected = [];
  const opts = { floors: rawFloors, walkingFloors: rawFloors };
  const gap = ([x, z], { points }) =>
    Math.min(
      ...points.map(([a, b], i) => {
        const [u, v] = points[(i + 1) % points.length],
          dx = u - a,
          dz = v - b;
        const t = Math.max(
          0,
          Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
        );
        return Math.hypot(a + t * dx - x, b + t * dz - z);
      }),
    );
  for (const [index, suffix] of rooms.entries()) {
    const room = f.polygons.find(
      (a) => a.id.endsWith("--" + suffix) || a.id === f.id + "-" + suffix,
    );
    const obstacles = (f.fixedObstacles || []).filter(
      (a) => a.areaId === room.id,
    );
    if (c.protectWell)
      obstacles.push(
        ...getStairWalkingBarriers(f).filter((a) =>
          a.sourcePolygonIds.includes(room.id),
        ),
      );
    assert.ok(obstacles.length);
    const x = room.points.map((p) => p[0]),
      z = room.points.map((p) => p[1]);
    for (let a = Math.min(...x) + step * 0.38; a < Math.max(...x); a += step)
      for (
        let b = Math.min(...z) + (lane + 0.45) * step;
        b < Math.max(...z);
        b += lanes * step
      ) {
        const point = [a, b];
        if (!inside(point, room)) continue;
        const { endpoint } = makeCurrentRouteEndpoint(
          {
            source: "manual",
            campusId: campus,
            floorId: f.id,
            building: room.building,
            physicalLevel: level,
            floorEvidence: "manual",
            point,
            timestamp: 1000,
          },
          { now: 1000 },
        );
        const path = findNavigationRoute(graph, endpoint, target, opts);
        if (obstacles.some((o) => inside(point, o))) {
          assert.equal(
            path.code,
            "location-connector-unavailable",
            suffix + " " + point,
          );
          counts[1]++;
          continue;
        }
        if (!path.ok) {
          assert.equal(path.code, "location-connector-unavailable");
          const d = Math.min(...[room, ...obstacles].map((o) => gap(point, o)));
          if (d > 0.18) rejected.push({ suffix, point, d });
          counts[2]++;
          continue;
        }
        assert.ok(!path.partial && path.end.roomId === target);
        if (c.stair)
          assert.ok(
            path.transitions.some(
              (t) =>
                t.sourceEdgeId === c.stair ||
                t.sourceEdgeId === c.stair + ":200",
            ),
          );
        if (c.doors)
          assert.ok(
            path.edges.some(
              (e) =>
                e.id ===
                (typeof c.doors[index] === "string"
                  ? c.doors[index]
                  : campus + ":edge:" + c.doors[index]),
            ),
          );
        for (const list of [
          path.nodes.filter((n) => n.floorId === f.id).map((n) => n.position),
          ...path.segments
            .filter((s) => s.floorId === f.id)
            .map((s) => s.points),
        ])
          for (let i = 1; i < list.length; i++)
            for (const obs of obstacles)
              assert.ok(
                !crosses(list[i - 1], list[i], obs.points),
                JSON.stringify({
                  suffix,
                  point,
                  obs,
                  a: list[i - 1],
                  b: list[i],
                }),
              );
        counts[0]++;
      }
  }
  parentPort.postMessage({ counts, rejected });
}
