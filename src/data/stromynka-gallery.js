// The long corridor in strominka 029–032. See
// scripts/vr-audit/stromynka_corridor_fit.py. Pin each observed door pair
// to the midpoint of the two source thresholds. Only transfer their
// relative offset. Keep single centres and all existing room walls.
import { vrObservation } from "./vr-places.js";
import { planOutlineKey } from "./plan-guard.js";
import {
  registerRoomOpenings,
  registeredThreshold,
  registerRoomAisles,
} from "./room-registration.js";
import { segmentCrossesSurveyInterior as crosses } from "./survey-routing.js";
import { rect } from "./standard-stairs.js";
const floor = "s-20-floor3",
  doorStem = floor + "-door-",
  prefix = "s-20:floor-2:",
  reason = "stromynka-gallery";
export const adminCorridor = floor + "-area-36";
const area = (k) => "s-20--floor-2--" + k;
// Label, source room and checksum, door and edge numbers,
// wall ends, opening ends and both original graph references.
const rows = [
  [
    "304",
    "2wb",
    "bea6bd30",
    50,
    2271,
    [-51.195, -8.295],
    [-51.172, -4.554],
    [-51.1851, -6.6873],
    [-51.1827, -6.2874],
    ["2t7:door:2qn", [-51.43388, -6.48581]],
    ["2wb:door:2qn", [-50.93389, -6.48889]],
  ],
  [
    "306",
    "2sp",
    "26986b6e",
    97,
    2235,
    [-51.275, -16.17],
    [-51.27, -12.156],
    [-51.2725, -14.1619],
    [-51.272, -13.7619],
    ["2sp:door:2ry", [-51.02225, -13.96221]],
    ["2t7:door:2ry", [-51.52225, -13.96159]],
  ],
  [
    "309",
    "2td",
    "03f6fbb4",
    28,
    2253,
    [-55.109, -27.258],
    [-55.026, -23.448],
    [-55.0691, -25.4268],
    [-55.0604, -25.0269],
    ["2t7:door:2q1", [-54.81481, -25.23233]],
    ["2td:door:2q1", [-55.31469, -25.22144]],
  ],
  [
    "311",
    "2u9",
    "48c60b56",
    64,
    2259,
    [-55.141, -35.173],
    [-55.067, -31.239],
    [-55.1026, -33.1341],
    [-55.0951, -32.7342],
    ["2t7:door:2r1", [-54.84893, -32.93886]],
    ["2u9:door:2r1", [-55.34884, -32.92946]],
  ],
  [
    "312",
    "2wd",
    "52217a03",
    51,
    2272,
    [-51.382, -42.902],
    [-51.315, -37.352],
    [-51.3547, -40.6417],
    [-51.3499, -40.2417],
    ["2t7:door:2qo", [-51.60228, -40.43867]],
    ["2wd:door:2qo", [-51.10232, -40.4447]],
  ],
  [
    "313",
    "2vv",
    "2b231639",
    86,
    2269,
    [-55.16, -38.894],
    [-55.141, -35.173],
    [-55.1517, -37.277],
    [-55.1497, -36.877],
    ["2t7:door:2rn", [-54.90073, -37.07831]],
    ["2vv:door:2rn", [-55.40072, -37.07576]],
  ],
  [
    "314",
    "2ta",
    "36612ab6",
    44,
    2252,
    [-51.516, -48.617],
    [-51.382, -42.902],
    [-51.4492, -45.7663],
    [-51.4398, -45.3664],
    ["2t7:door:2qh", [-51.6944, -45.56047]],
    ["2ta:door:2qh", [-51.19454, -45.57219]],
  ],
  [
    "315",
    "2ti",
    "3f004505",
    0,
    2255,
    [-55.16, -38.894],
    [-55.16, -42.839],
    [-55.16, -40.4519],
    [-55.16, -40.8519],
    ["2t7:door:2p9", [-54.91, -40.65189]],
    ["2ti:door:2p9", [-55.41, -40.65189]],
  ],
  [
    "317",
    "2u3",
    "7b842ba9",
    40,
    2258,
    [-55.16, -42.839],
    [-55.16, -46.69],
    [-55.16, -44.8749],
    [-55.16, -45.2749],
    ["2t7:door:2qd", [-54.91, -45.07489]],
    ["2u3:door:2qd", [-55.41, -45.07489]],
  ],
  [
    "305а",
    "2vn",
    "458af65c",
    39,
    2265,
    [-54.962, -7.548],
    [-54.941, -3.831],
    [-54.9519, -5.762],
    [-54.9496, -5.362],
    ["2t7:door:2qc", [-54.70078, -5.56342]],
    ["2vn:door:2qc", [-55.20078, -5.56059]],
  ],
  [
    "307а",
    "2te",
    "8578d4b7",
    13,
    2254,
    [-54.967, -15.388],
    [-54.939, -11.615],
    [-54.9535, -13.5713],
    [-54.9505, -13.1713],
    ["2t7:door:2pm", [-54.70204, -13.37319]],
    ["2te:door:2pm", [-55.20203, -13.36948]],
  ],
];
// Longitudinal separation (first minus second), in metres. We use
// neither the absolute camera registration nor rounded plan centres.
const stations = new Map(
  rows.map(([label, , , , , , , a, b]) => [label, (a[1] + b[1]) / 2]),
);
for (const [a, b, gap] of [
  ["304", "305а", -0.188],
  ["306", "307а", 0.091],
  ["312", "315", 2.236],
  ["314", "317", 0.059],
]) {
  const mid = (stations.get(a) + stations.get(b)) / 2;
  stations.set(a, mid + gap / 2);
  stations.set(b, mid - gap / 2);
}
export const adminDoors = rows.map(
  ([label, k, key, door, e, a, b, c, d, from, to]) => {
    const z = stations.get(label);
    const room = area(k);
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const gate = registeredThreshold({
      a,
      b,
      u: (z - a[1]) / (b[1] - a[1]),
      width: 1.04 / length,
      id: doorStem + door,
      edge: "s-20:edge:" + e,
      original: [c, d],
      ends: [from, to].map(([n, p]) => [
        prefix + n,
        n.startsWith("2t7:") ? adminCorridor : room,
        p,
      ]),
    });
    return { ...gate, label, room, key };
  },
);
const gateIds = new Set(adminDoors.map((d) => d.id));
// Piecewise centre lines of the side walls of 2t7. The small offset
// near the service room on the even side is preserved.
const west = [
  [-55.178, -51.197],
  [-55.16, -46.69],
  [-55.16, -38.894],
  [-55.141, -35.173],
  [-55.067, -31.239],
  [-55.09, -30.414],
  [-55.096, -29.742],
  [-55.108, -28.929],
  [-55.109, -27.258],
  [-55.026, -23.448],
  [-54.999, -17.567],
  [-54.967, -15.388],
  [-54.939, -11.615],
  [-54.962, -7.548],
  [-54.941, -3.831],
  [-54.904, -0.093],
  [-54.872, 4.102],
];
const east = [
  [-51.516, -48.617],
  [-51.382, -42.902],
  [-51.315, -37.352],
  [-51.358, -27.841],
  [-51.676, -27.841],
  [-51.591, -26.641],
  [-51.577, -25.72],
  [-51.573, -24.708],
  [-51.183, -24.719],
  [-51.175, -24.046],
  [-51.275, -16.17],
  [-51.27, -12.156],
  [-51.195, -8.295],
  [-51.172, -4.554],
  [-51.129, -0.896],
  [-51.129, 3.789],
];
export function adminWall(side, z) {
  const points = side > 0 ? east : west;
  const i = points.findIndex(
    (p, j) => j > 0 && p[1] >= z && points[j - 1][1] <= z,
  );
  if (i < 1) return null;
  const [x0, z0] = points[i - 1],
    [x1, z1] = points[i];
  if (z1 <= z0) return x1;
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
}
// Matched in order between the existing doorways. A narrow pilaster
// without an observed crosspiece is kept distinct from a full arch.
export const archBays = [
  [2, -0.81],
  [3, -4.69],
  [4, -10.51],
  [5, -14.964],
  [6, -18.402, true],
  [7, -22.843],
  [9, -30.318],
  [10, -35.931],
  [12, -40.547],
  [13, -43.743, true],
  [14, -47.435],
].map(([number, z, slim = false]) => ({
  number,
  z,
  slim,
  half: slim ? 0.33 : 0.398,
  projection: slim ? 0.186 : 0.413,
}));
export const adminPiers = archBays.flatMap(({ number, z, half, projection }) =>
  [-1, 1].map((side) => {
    const points = [-1, 1].map((k) => [
      adminWall(side, z + k * half),
      z + k * half,
    ]);
    points.push(
      ...[...points].reverse().map(([x, y]) => [x - side * projection, y]),
    );
    return {
      points,
      type: "pier",
      number,
      side,
      source: reason,
      areaId: adminCorridor,
    };
  }),
);
const clearances = adminPiers.map(({ points, side, number }) => {
  const x = points.map((p) => p[0]),
    z = points.map((p) => p[1]);
  return {
    type: "clearance",
    areaId: adminCorridor,
    number,
    points: rect(
      Math.min(...x) - (side > 0 ? 0.134 : 0),
      Math.min(...z) - 0.112,
      Math.max(...x) + (side < 0 ? 0.134 : 0),
      Math.max(...z) + 0.112,
    ),
  };
});
const plans = new WeakMap(),
  graphs = new WeakMap();
export function withAdminFloor(f) {
  if (
    f?.id !== floor ||
    !f.stromynkaPassages ||
    f.adminGallery ||
    f.units !== "meters"
  )
    return f;
  if (plans.has(f)) return plans.get(f);
  const areas = new Map(f.polygons.map((p) => [p.id, p]));
  if (
    planOutlineKey(areas.get(adminCorridor)) !== "eb34dbc9" ||
    adminDoors.some(
      ({ room, key, label }) =>
        planOutlineKey(areas.get(room)) !== key ||
        areas.get(room).label !== label,
    )
  )
    return f;
  const result = registerRoomOpenings(f, adminDoors);
  if (!result) return f;
  const doors = result.doors.map((d) =>
    gateIds.has(d.id) ? { ...d, gFrame: true, adminFrame: true } : d,
  );
  const out = {
    ...f,
    walls: result.walls,
    doors,
    adminGallery: true,
    fixedObstacles: [...(f.fixedObstacles || []), ...adminPiers],
    walkClearances: [...(f.walkClearances || []), ...clearances],
  };
  plans.set(f, out);
  return out;
}
export function withAdminAccess(g) {
  if (!g.stromynkaPassages || g.adminGallery || g.campusId !== "s-20") return g;
  if (graphs.has(g)) return graphs.get(g);
  if (g.nodes.some((n) => n.id.startsWith(prefix + "2t7:bay:"))) return g;
  if (
    adminDoors.some(
      ({ room, label }) =>
        g.rooms?.[room]?.label !== label || g.rooms[room].floorId !== floor,
    )
  )
    return g;
  const out = registerRoomAisles(g, {
    reason,
    thresholds: adminDoors,
    fixtures: clearances,
    rooms: [
      {
        id: adminCorridor,
        prefix: prefix + "2t7:",
        moves: [
          ["n1", [-53.433, -25.381], [-53.362, -25.381]],
          ["n2", [-53.153, -22.721], [-53.117, -22.721]],
          ["n4", [-51.053, 7.519], [-52.97, 7.519]],
        ],
        aisles: [],
      },
    ],
    flag: "adminGallery",
    allowSimplification: new Set([adminCorridor]),
  });
  if (!out) return g;
  const result = aisles(out);
  graphs.set(g, result);
  return result;
}
function aisles(g) {
  const seeds = g.nodes.filter(
    (n) => n.areaId === adminCorridor && n.position[1] < 4,
  );
  const nodes = [...g.nodes],
    edges = [...g.edges];
  // The source is nearly a visibility graph. Removing only its diagonals
  // sent walkers to a far end of the hall to round one pier. Supply
  // short in-corridor links clear of the piers. Keep lateral paths for
  // two doors on the same side so they do not need a detour to the centre.
  let previous = [];
  for (const bay of archBays) {
    const group = [];
    for (const lane of [0, 1, -1]) {
      const z = bay.z,
        x =
          lane === 0
            ? (adminWall(-1, z) + adminWall(1, z)) / 2
            : adminWall(lane, z) - lane * 0.917;
      const n = {
        floorId: floor,
        sourceLevel: 3,
        physicalLevel: 3,
        areaId: adminCorridor,
        building: "Основной",
        roomId: null,
        kind: "waypoint",
        id:
          prefix +
          "2t7:bay:" +
          bay.number +
          (lane === 0 ? "" : lane === 1 ? ":east" : ":west"),
        position: [x, z],
        walkingAdjustment: reason,
      };
      const neighbors = seeds.filter((s) => Math.abs(s.position[1] - z) <= 8.2);
      neighbors.push(...previous, ...group);
      for (const b of neighbors) {
        const [u, v] = b.position;
        if (clearances.some((a) => crosses(n.position, b.position, a.points)))
          continue;
        const cost = Math.hypot(u - x, v - z);
        edges.push({
          from: n.id,
          to: b.id,
          id: n.id + ":" + b.id.slice(prefix.length),
          kind: "corridor",
          distanceMeters: cost,
          cost,
          eligible: true,
          bidirectional: true,
          sourceId: null,
          geometrySource: reason,
        });
      }
      nodes.push(n);
      group.push(n);
    }
    previous = group;
  }
  return { ...g, nodes, edges };
}

export function adminCue(g, id, atDoor, start = false) {
  if (!g.adminGallery || !atDoor || !id?.startsWith("s-20--floor-2--")) return;
  const mark = vrObservation({ ...g.rooms[id], id });
  if (!mark?.cue) return;
  return mark.label + (start ? ". Начните у двери " : " · дверь ") + mark.cue;
}

export function adminTurn(g, nodes, step, n, way) {
  if (!g.adminGallery || n?.id !== prefix + "2t7:door:2qf") return;
  const z = nodes[nodes.indexOf(n) + 1]?.position[1];
  if (z < 0) step.text = "Поверните " + way + " в коридор с белыми арками";
  if (z > 4) step.text = "У двери 303 поверните " + way + " в холл";
}
