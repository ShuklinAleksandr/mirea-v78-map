// End of the 188 suite. Directions follow the drawing, with local Z
// towards the windows. The plan and tour disagree on the outer numbers.
// Keep IDs, numbers and pins from Pulse. Match interiors by the physical
// door, length and column instead. See docs/vr-audit/stromynka-labs.md.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { nearPortal } from "./standard-stairs.js";

const floor = "s-20-floor1",
  reason = "stromynka-labs";
const id = (k) => "s-20--floor-0--" + k,
  n = (k) => "s-20:floor-0:" + k + ":";
export const westLab = id("12v"),
  middleLab = id("108"),
  eastLab = id("10p");
const hall = id("12n"),
  v = n("12v"),
  m = n("108"),
  t = n("10p"),
  c = n("12n");
const westTop = [47.794, 58.272],
  westJoint = [47.839, 60.306];
const oldTop = [45.881, 58.271],
  oldJoint = [45.9, 60.328];
const side = registeredThreshold({
  id: floor + "-door-76",
  edge: "s-20:edge:1005",
  a: westTop,
  b: westJoint,
  u: 0.39,
  width: 0.447,
  original: [
    [45.8884, 59.0773],
    [45.8912, 59.3773],
  ],
  ends: [
    [c + "door:zc", hall, [46.13982, 59.22499]],
    [v + "door:zc", westLab, [45.63984, 59.22961]],
  ],
});
export const sLabDoors = [
  // Validate the old returns on both sides before bringing this section
  // of wall onto the adjoining partition.
  { ...side, a: oldTop, b: oldJoint },
  registeredThreshold({
    id: floor + "-door-88",
    edge: "s-20:edge:918",
    a: westJoint,
    b: [53.705, 60.239],
    u: 0.57,
    width: 0.168,
    original: [
      [51.0309, 60.2695],
      [51.3309, 60.2661],
    ],
    ends: [
      [m + "door:zo", middleLab, [51.18372, 60.51781]],
      [c + "door:zo", hall, [51.178, 60.01785]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-70",
    edge: "s-20:edge:963",
    a: [53.705, 60.239],
    b: [55.712, 60.196],
    u: 0.645,
    width: 0.556,
    original: [
      [54.5965, 60.2199],
      [54.8964, 60.2135],
    ],
    ends: [
      [t + "door:z6", eastLab, [54.75179, 60.46663]],
      [c + "door:z6", hall, [54.74108, 59.96674]],
    ],
  }),
];

// Model the two continuous side rows separately from the free-standing
// double tables. No turn through a desktop or through the seat behind it.
function rows(west) {
  const width = west ? 5.703 : 5.492,
    mid = width / 2,
    count = west ? 8 : 7,
    spacing = west ? 1.314 : 1.174,
    center = west ? 2.901 : 3.076,
    first = west ? 2.076 : 1.559,
    pitch = west ? 1.473 : 1.401,
    half = west ? 1.11 : 1.038;
  const items = [],
    aisles = [];
  const last = west ? 13.523 : 11.47;
  for (let k = 0; k < count; k++) {
    const z = center + k * spacing;
    items.push(["pair", mid - half, z - 0.268, mid + half, z + 0.268, k]);
    for (const seat of [-3, -1, 1, 3]) {
      const x = mid + seat * half * 0.25;
      items.push(["fixed", x - 0.17, z + 0.296, x + 0.17, z + 0.629, k]);
    }
  }
  for (const direction of [-1, 1]) {
    const edge = mid + direction * (mid - 0.114),
      u = edge - direction * 0.608;
    for (let i = 0; i < 7; i++) {
      const z = first + i * pitch;
      items.push([
        "bench",
        Math.min(edge, u),
        z,
        Math.max(edge, u),
        z + pitch - 0.024,
        direction,
      ]);
      for (const d of [0.245, 0.745]) {
        const x = u - direction * 0.2,
          t = z + pitch * d;
        items.push([
          "swivel",
          x - 0.185,
          t - 0.185,
          x + 0.185,
          t + 0.185,
          direction,
        ]);
      }
    }
    const x = mid + direction * ((mid - 1.11 + half) / 2);
    for (let j = 0; j < count; j++) {
      const z = center + j * spacing;
      aisles.push([x, z - 0.406], [x, z + 0.34]);
    }
    aisles.push([x, last - 0.384], [mid + direction * 0.75, last - 0.384]);
  }
  aisles.push([mid, last - 0.384]);
  if (west) {
    items.push(
      ["lectern", 0.984, 0.885, 2.38, 1.591],
      ["fixed", 1.353, 0.441, 1.765, 0.838, -1],
      ["column", 5.292, 1.358, 5.631, 1.775],
      ["glazing", 0.198, 13.526, 5.526, 13.727],
    );
    aisles.push(
      [0.554, 0.627],
      [0.523, 1.814],
      [1.51, 2.196],
      [2.726, 1.369],
      [3.32, 2.15],
      [4.133, 2.076],
    );
  } else {
    items.push(
      ["lectern", 3.819, 0.982, 5.175, 1.531],
      ["fixed", 4.251, 0.536, 4.658, 0.938, -1],
      ["glazing", 0.231, 11.493, 5.213, 11.694],
    );
    aisles.push(
      [5.227, 0.256],
      [3.673, 0.268],
      [1.477, 1.952],
      [2.026, 0.766],
      [2.542, 1.794],
      [3.43, 0.814],
      [4.081, 2.002],
    );
  }
  return { items, aisles };
}
const left = rows(true),
  right = rows(false);
const west = registeredRoom(
  reason,
  westLab,
  v,
  [42.091, 58.268],
  0,
  left.items,
  [
    ["n0", [44.991, 59.268], [3.32, 1.076]],
    ["n1", [45.891, 59.368], [4.918, 0.8]],
    ["n2", [43.991, 60.268], [2.067, 2.103]],
    ["n3", [43.991, 62.268], [1.458, 3.994]],
    ["n4", [44.991, 63.268], [4.218, 4.513]],
    ["n5", [44.991, 69.068], [4.218, 10.808]],
    ["anchor", [45.013, 66.047], [4.721, 0.864]],
  ],
  left.aisles,
);
const east = registeredRoom(
  reason,
  eastLab,
  t,
  [53.742, 60.229],
  0.017,
  right.items,
  [
    ["n0", [54.705, 60.229], [1.251, 0.444]],
    ["n1", [54.705, 61.229], [1.251, 1.241]],
    ["n2", [56.505, 62.929], [2.502, 2.139]],
    ["n3", [56.605, 69.329], [1.321, 9.182]],
    ["anchor", [56.637, 66.08], [1.261, 0.865]],
  ],
  right.aisles,
);

const items = [
  ["teacher", 0.193, 1.278, 1.532, 1.967],
  ["fixed", 0.622, 0.81, 1.048, 1.248, -1],
  ["panel", 4.55, 0.085, 5.363, 0.294],
  ["glazing", 0.558, 11.462, 2.411, 11.656],
];
// The final stand on the parquet is past the pier, not equally spaced
// with the first five. Projected separately from the staircase.
for (const [direction, starts] of [
  [-1, [2.653, 3.951, 5.383, 6.608, 7.879, 10.138]],
  [1, [2.282, 3.558, 4.87, 6.116]],
]) {
  for (const z of starts) {
    const x = direction === 1 ? 4.748 : 0.961,
      end = direction === 1 ? 5.753 + 0.021 * z : 0.106;
    items.push([
      "trainer",
      Math.min(x, end),
      z - 0.563,
      Math.max(x, end),
      z + 0.563,
      direction,
    ]);
    const a = x - direction * 0.225;
    items.push([
      "swivel",
      a - 0.197,
      z - 0.196,
      a + 0.197,
      z + 0.196,
      direction,
    ]);
  }
}
items.push(["column", 0.116, 8.619, 0.519, 8.995]);
const middle = registeredRoom(
  reason,
  middleLab,
  m,
  westJoint,
  0,
  items,
  [
    ["n0", [50.839, 63.239], [3.102, 2.658]],
    ["n1", [50.839, 68.939], [1.807, 8.64]],
    ["anchor", [50.842, 66.22], [3.346, 0.918]],
  ],
  [
    [0.338, 0.833],
    [0.441, 0.381],
    [1.439, 0.417],
    [4.006, 6.072],
    [4.101, 6.512],
    [4.477, 6.852],
    [4.551, 6.936],
    [5.383, 7.165],
    [1.874, 1.248],
    [3.753, 1.735],
    [1.941, 3.054],
    [3.836, 3.557],
    [1.904, 4.736],
    [3.234, 4.711],
    [3.841, 5.462],
    [2.133, 5.821],
    [1.861, 6.939],
    [1.816, 7.873],
    [1.882, 9.362],
    [2.821, 9.935],
    [1.825, 10.911],
    [3.027, 11.143],
    [2.97, 8.889],
  ],
);

// Heading of the lower flight in the drawing (relative to +X).
// d goes up the diagonal. Positive lateral offsets face the benches
// at local X=4.75. Start the straight flight beyond the shared landing.
const angle = (42.4 * Math.PI) / 180,
  ca = Math.cos(angle),
  sa = Math.sin(angle);
export function lowStep(d, y) {
  return [2.83 + d * ca + y * sa, 6.85 + d * sa - y * ca];
}
export const sLabFlight = {
  angle,
  run: 0.306,
  rise: 0.152,
  half: 0.79,
  upperX: 4.464,
  upperZ: 9.78,
  upperHalf: 0.695,
  upperRun: 0.278,
  upperRise: 0.15,
};
const plate = 5 * sLabFlight.run;
function outline(p) {
  const h = 0.835 + p;
  return [
    lowStep(-0.037 - p, -h),
    lowStep(-0.037 - p, h),
    lowStep(2.709 + p, h),
    [5.914 + p, 8.086 - p],
    [5.99 + p, 11.675 + p],
    [3.638 - p, 11.675 + p],
    [3.638 - p, 8.807 + p],
    [...lowStep(plate, -h)],
  ].map(middle.point);
}
middle.fixtures.push({
  areaId: middleLab,
  type: "internal-steps",
  source: reason,
  points: outline(0),
  clearance: outline(0.181),
});
export const sLabRooms = [west, middle, east];

const registration = labLayout({
  campusId: "s-20",
  building: "Основной",
  floor,
  reason,
  flag: "stromynkaLabs",
  hash: "cd125830931b1a9823651256e236a95f03aea538b585464973fe4fd9243fc341",
  records: [
    [westLab, "188.1", "69b1ffd8"],
    [middleLab, "188.2", "111a6714"],
    [eastLab, "188.3", "0b216f47"],
  ],
  corridors: [[hall, "8f33695b"]],
  rooms: sLabRooms,
  doors: sLabDoors,
  areaFlag: "sLab",
  sillFlag: "sLabSill",
  windows: [
    [
      [42.116, 72.203],
      [47.852, 72.078],
    ],
    [
      [47.852, 72.078],
      [53.954, 72.101],
    ],
    [
      [53.954, 72.101],
      [59.428, 72.052],
    ],
  ],
});

// Align the return between the end of the washroom partition and the
// corner beside 188.2. The two outer walls, both neighbouring rooms and
// the sum of the hall and lab areas remain unchanged.
const floorViews = new WeakMap(),
  links = new WeakMap();
export function withSLabFloor(f) {
  if (f?.id !== floor || f.stromynkaLabs) return f;
  if (floorViews.has(f)) return floorViews.get(f);
  const next = registration.view(f);
  if (next === f) return f;
  const at = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 0.00001);
  const match = (w, p, q) => at(w.a, p) && at(w.b, q);
  const remove = next.walls.filter((w) => match(w, oldJoint, westJoint));
  const extend = next.walls.filter((w) => match(w, westTop, oldTop));
  const start = next.walls.filter((w) => match(w, oldTop, side.opening.a));
  const end = next.walls.filter((w) => match(w, side.opening.b, oldJoint));
  if (
    [remove, extend, start, end].some(
      (ws) => ws.length !== 1 || ws[0].source !== "source-svg-boundary",
    )
  )
    return f;
  if (
    next.walls.filter((w) =>
      [w.a, w.b].some((p) => at(p, oldJoint) || at(p, oldTop)),
    ).length !== 5
  )
    return f;
  const out = {
    ...next,
    walls: next.walls
      .filter((w) => w !== remove[0])
      .map((w) =>
        w === start[0]
          ? { ...w, a: westTop }
          : w === end[0]
            ? { ...w, b: westJoint }
            : w,
      ),
    polygons: next.polygons.map((p) => {
      if (p.id === hall)
        return {
          ...p,
          sLabHall: true,
          points: p.points.filter((q) => !at(q, oldTop) && !at(q, oldJoint)),
        };
      if (p.id === westLab)
        return {
          ...p,
          points: p.points.map((q) => (at(q, oldJoint) ? westTop : q)),
        };
      return p;
    }),
  };
  floorViews.set(f, out);
  return out;
}
export function withSLabAccess(g) {
  if (g?.campusId !== "s-20" || g.stromynkaLabs) return g;
  if (links.has(g)) return links.get(g);
  if (
    !sLabRooms.every(
      (r) => g.innerApproaches?.links[r.id]?.entranceVia === hall,
    )
  )
    return g;
  const key = c + "n7",
    node = g.nodes.find((n) => n.id === key);
  if (
    node?.areaId !== hall ||
    node.kind !== "waypoint" ||
    !nearPortal(node.position, [46.881, 59.286])
  )
    return g;
  const gate = g.nodes.find((n) => n.id === c + "door:z4"),
    bend = g.nodes.find((n) => n.id === c + "n8");
  if (
    gate?.areaId !== hall ||
    bend?.areaId !== hall ||
    !nearPortal(gate.position, [51.29861, 55.80611]) ||
    !nearPortal(bend.position, [51.581, 59.286])
  )
    return g;
  const next = registration.access(g);
  if (next === g) return g;
  // Continue past both toilet doors. Previously the shortest path
  // used the second toilet jamb as an intermediate turn waypoint.
  const link = {
    id: "s-20:stromynka-labs:hall",
    from: gate.id,
    to: bend.id,
    kind: "corridor",
    bidirectional: true,
    eligible: true,
    cost: 0,
    distanceMeters: 0,
    sourceId: null,
    preserveShape: true,
  };
  if (next.edges.some((e) => e.id === link.id)) return g;
  const out = fitWalkingSurface(
    { ...next, edges: [...next.edges, link] },
    {
      reason,
      positions: new Map([
        [key, [48.657, 59.108]],
        [bend.id, [51.356, 59.206]],
      ]),
      barriers: new Map([[hall, []]]),
      allowSimplification: new Set([hall]),
    },
  );
  links.set(g, out);
  return out;
}

export function sLabCue(g, room, atDoor, depart = false) {
  if (!g.stromynkaLabs || !atDoor) return;
  const i = sLabRooms.findIndex((r) => r.id === room);
  if (
    i < 0 ||
    !sLabDoors[i].ends.every(([key]) => atDoor.sourceNodeIds?.includes(key))
  )
    return;
  if (room === middleLab)
    return depart
      ? "188.2. Выйдите в коридор через белую дверь у доски. Лестница в глубине ведёт к другой двери"
      : "188.2 · белая дверь у доски. В глубине видна поворотная лестница";
  const label = g.rooms[room].label;
  if (depart)
    return (
      label + " по плану. Сверьте номер на двери и выйдите в коридор блока 188"
    );
  return room === westLab
    ? "188.1 по плану · боковая дверь у колонны. Если номер другой, проверьте двойную дверь с другой стороны от 188.2"
    : "188.3 по плану · двойная дверь. Если номер другой, проверьте боковую дверь за 188.2";
}
