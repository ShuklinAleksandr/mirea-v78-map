// The fronts of К-112 and К-113 are at the same end of each wall.
// Six separate views (ИТХТ 15–20), not mirrored copies across the stair.
import { planOutlineKey } from "./plan-guard.js";
import {
  registerRoomOpenings,
  registeredThreshold,
  registerRoomAisles,
} from "./room-registration.js";
import { rect } from "./standard-stairs.js";

const floor = "v-86-floor1",
  corridor = floor + "-area-116";
const reason = "k-classes",
  prefix = "v-86:floor-3:";
const specs = [
  {
    number: 112,
    suffix: "2rh",
    hash: "c0e7c9e7",
    x: -11.935,
    z: 1.425,
    length: 7.09,
    depth: 5.54,
    a: [-12.0635, 6.8075],
    b: [-4.8455, 6.9895],
    original: [
      [-7.8157, 6.9146],
      [-7.016, 6.9348],
    ],
    door: 57,
    edge: 2633,
    key: "2h1",
    opening: 0.1119,
    centre: 0.0617,
    niche: 0.1808,
    outside: [-7.42213, 7.17461],
    inside: [-7.40953, 6.67477],
    nodes: [
      [-9.0635, 4.1015],
      [-7.6635, 4.1015],
      [-8.6405, 4.1525],
    ],
    screen: 0.442,
    span: 0.418,
    wall: 0.143,
    beam: 0.2,
  },
  {
    number: 113,
    suffix: "2qh",
    hash: "28a51977",
    x: 9.236,
    z: 1.284,
    length: 7.09,
    depth: 5.78,
    a: [9.2345, 6.9935],
    b: [16.3335, 7.0825],
    original: [
      [13.0308, 7.0411],
      [13.8307, 7.0511],
    ],
    door: 65,
    edge: 2627,
    key: "2h9",
    opening: 0.1235,
    centre: 0.0643,
    niche: 0.1883,
    outside: [13.42758, 7.29609],
    inside: [13.43385, 6.79613],
    nodes: [
      [12.1155, 4.0785],
      [13.4155, 4.0785],
      [12.7845, 4.1595],
    ],
    screen: 0.357,
    span: 0.426,
    wall: 0.146,
    beam: 0.207,
  },
];

function fitRoom(r) {
  const id = "v-86--floor-3--" + r.suffix,
    code = prefix + r.suffix + ":";
  const { length: L, depth: D, a, b } = r;
  const point = ([x, z]) => [x + r.x, z + r.z];
  // In the surveyed views the outside jamb meets the return. In the
  // cutaway leave 12 cm from the axis of the adjoining partition, so the
  // reveals are visible and do not enter the next room.
  const wallLength = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u = 1 - Math.max(r.centre, r.opening / 2 + 0.12 / wallLength);
  const threshold = registeredThreshold({
    a,
    b,
    u,
    width: r.opening,
    original: r.original,
    id: floor + "-door-" + r.door,
    edge: "v-86:edge:" + r.edge,
    ends: [
      [prefix + "2pt:door:" + r.key, corridor, r.outside],
      [code + "door:" + r.key, id, r.inside],
    ],
  });
  const fixtures = [];
  function add(role, x, z, u, v, points = rect(x, z, u, v)) {
    fixtures.push({
      role,
      areaId: id,
      source: reason,
      x,
      z,
      u,
      v,
      points: points.map(point),
    });
  }
  const front = L * (1 - r.niche);
  const lip = D * (1 - r.wall);
  const atWall = (x) =>
    a[1] + ((b[1] - a[1]) * (x + r.x - a[0])) / (b[0] - a[0]) - r.z;
  const left = r.number === 112 ? -0.072 : 0.008;
  add("return", left, lip, front, atWall(front), [
    [left, lip],
    [front, lip],
    [front, atWall(front)],
    [left, atWall(left)],
  ]);
  add("sill", 0.2, 0.045, L - 0.19, 0.212);
  add(
    "screen",
    L - 0.192,
    (r.screen - r.span / 2) * D,
    L - 0.011,
    (r.screen + r.span / 2) * D,
  );
  // The gap between a seat and the rear of the next desk is not a
  // through aisle. Keep the two aisles and the path at the screen open.
  const rows = [0.15, 0.447, 0.743].map((t) => D * t);
  const desks = [];
  for (const [bank, z] of rows.entries()) {
    for (let j = 0; j < 6; j++) {
      const x = 0.845 + j * 0.847;
      desks.push({
        x,
        z,
        bank,
        column: j,
        pc: r.number === 113 && bank > 0 && j < 5,
      });
    }
    add("desks", 0.215, z - 0.5, 5.305, z + 0.5);
  }
  const teacher = { x: r.number === 113 ? 5.575 : 5.75, z: 1.019 };
  add("teacher", teacher.x - 0.253, 0.353, teacher.x + 0.608, 1.685);
  const walk = D * 0.595,
    far = D * 0.299;
  const moves = [
    ["n0", [4.34, walk]],
    ["n1", [6.204, walk]],
    ["anchor", [6.37, 4.47]],
  ].map(([k, p], i) => [k, r.nodes[i], point(p)]);
  const aisles = [
    [6.5, 4.61],
    [5.49, walk],
    [2.43, walk],
    [0.49, walk],
    [5.53, far + 0.085],
    [6.79, 1.74],
    [6.79, 0.65],
    [4.32, far],
    [2.43, far],
    [0.49, far],
    [5.55, 2.38],
    [5.575, 4.293],
  ].map(point);
  return {
    ...r,
    id,
    point,
    atWall,
    front,
    lip,
    desks,
    rows,
    teacher,
    threshold,
    fixtures,
    walk: { id, prefix: code, moves, aisles },
  };
}

export const kClasses = specs.map(fitRoom);
const openings = kClasses.map((r) => r.threshold);
const fixtures = kClasses.flatMap((r) => r.fixtures);
const plans = new WeakMap(),
  graphs = new WeakMap();
export function withKClassesFloor(f) {
  if (f?.id !== floor || f.units !== "meters" || f.kClasses) return f;
  if (plans.has(f)) return plans.get(f);
  if (planOutlineKey(f.polygons?.find((a) => a.id === corridor)) !== "f017159a")
    return f;
  const rooms = new Set();
  for (const r of kClasses) {
    const p = f.polygons.find((a) => a.id === r.id);
    if (
      p?.label !== "К-" + r.number ||
      p.building !== "К" ||
      p.kind !== "room" ||
      planOutlineKey(p) !== r.hash
    )
      return f;
    rooms.add(p);
  }
  const changes = registerRoomOpenings(f, openings);
  if (!changes) return f;
  const out = {
    ...f,
    ...changes,
    kClasses: true,
    polygons: f.polygons.map((p) =>
      rooms.has(p) ? { ...p, kClass: true } : p,
    ),
    doors: changes.doors.map((d) =>
      openings.some((t) => t.id === d.id)
        ? { ...d, kClass: true, gFrame: true }
        : d,
    ),
    fixedObstacles: [...(f.fixedObstacles || []), ...fixtures],
  };
  plans.set(f, out);
  return out;
}

export function withKClassesAccess(g) {
  if (g?.campusId !== "v-86" || g.kClasses || g.units !== "meters") return g;
  if (graphs.has(g)) return graphs.get(g);
  if (
    g.source?.geometrySha256?.[floor] !==
    "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3"
  )
    return g;
  for (const r of kClasses) {
    const p = g.rooms?.[r.id];
    if (
      p?.label !== "К-" + r.number ||
      p.floorId !== floor ||
      p.building !== "К"
    )
      return g;
  }
  const out = registerRoomAisles(g, {
    reason,
    thresholds: openings,
    fixtures,
    rooms: kClasses.map((r) => r.walk),
    allowSimplification: new Set([corridor]),
    flag: "kClasses",
  });
  if (!out) return g;
  graphs.set(g, out);
  return out;
}
