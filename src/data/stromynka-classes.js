// Stromynka 075–081. Local u follows the door wall from left to right
// when looking towards the corridor, v points into the room. Class 13
// faces the opposite direction. Fit fractions in stromynka_classes_fit.py.
import { registeredRoom, registeredThreshold } from "./room-registration.js";
import { vrObservation } from "./vr-places.js";
import { labLayout } from "./itht-lab-layout.js";
import { nearPortal } from "./standard-stairs.js";

const floor = "s-20-floor2",
  prefix = "s-20:floor-1:",
  hall = floor + "-area-57",
  reason = "stromynka-classes",
  hash = "ddd12b661a1d3888ba47ce10a97230ba6ca33287a3cb5349698784a6cf4c26f9";
const room = (k) => "s-20--floor-1--" + k;
const six = room("1zt"),
  nine = room("20j"),
  thirteen = room("1xu"),
  old = [room("1yl"), room("209")];
const a = [27.414, 63.592],
  b = [16.428, 63.497],
  c = [31.612, 61.572];
export const classDoors = [
  registeredThreshold({
    id: floor + "-door-11",
    edge: "s-20:edge:1625",
    a,
    b: [31.912, 63.596],
    u: 0.443,
    width: 0.187,
    original: [
      [29.2488, 63.5936],
      [29.7488, 63.5941],
    ],
    ends: [
      [prefix + "1y0:door:1tu", hall, [29.49905, 63.34385]],
      [prefix + "1zt:door:1tu", six, [29.4986, 63.84385]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-113",
    edge: "s-20:edge:1631",
    a: b,
    b: [21.714, 63.556],
    u: 0.488,
    width: 0.158,
    original: [
      [19.1805, 63.5277],
      [19.6804, 63.5333],
    ],
    ends: [
      [prefix + "1y0:door:1wo", hall, [19.43324, 63.28053]],
      [prefix + "20j:door:1wo", nine, [19.42766, 63.7805]],
    ],
  }),
  registeredThreshold({
    id: floor + "-door-57",
    edge: "s-20:edge:1619",
    a: [26.71, 61.512],
    b: c,
    u: 1 - 0.437,
    width: 0.171,
    original: [
      [29.4071, 61.545],
      [29.9071, 61.5511],
    ],
    ends: [
      [prefix + "1xu:door:1v4", thirteen, [29.66014, 61.29809]],
      [prefix + "1y0:door:1v4", hall, [29.65402, 61.79805]],
    ],
  }),
];
function row(items, type, x, z, u, v, count, side = 0) {
  items.push([type, x, z, u, v, count]);
  if (!count) return;
  for (let j = 0; j < count; j++) {
    const t = z + ((v - z) * (j + 0.5)) / count;
    for (const s of side ? [side] : [-1, 1]) {
      const h = s > 0 ? u + 0.169 : x - 0.169;
      items.push(["seat", h - 0.145, t - 0.177, h + 0.145, t + 0.177, s]);
    }
  }
}
const first = [
  ["fire", 1.214, 0.107, 1.411, 0.307],
  ["lectern", 2.779, 0.589, 4.011, 1.141],
  ["guest", 3.008, 0.16, 3.396, 0.525],
  ["guest", 3.578, 0.16, 3.966, 0.525],
];
row(first, "left", 0.079, 0.921, 0.56, 6.189, 6, 1);
row(first, "right", 3.867, 1.586, 4.412, 6.189, 6, -1);
row(first, "island", 1.631, 1.763, 2.718, 5.977, 6);
const middle = [
  ["locker", 0.772, 0.107, 1.703, 0.519],
  ["locker", 3.542, 0.107, 4.473, 0.519],
  ["tripod", 0.208, 6.115, 0.816, 6.733],
  ["instrument", 2.14, 1.249, 3.371, 5.456],
  ["tutor", 3.538, 5.918, 5.162, 6.569],
  ["guest", 3.662, 5.496, 4.022, 5.867],
  ["guest", 4.266, 5.496, 4.626, 5.867],
];
row(middle, "left", 0.172, 1.179, 0.801, 5.574, 4, 1);
row(middle, "right", 4.439, 1.147, 5.124, 5.021, 3, -1);
for (const [x, side, zs] of [
  [1.933, -1, [2.263, 3.381, 4.837]],
  [3.58, 1, [2.018, 3.733, 4.814]],
]) {
  for (const z of zs)
    middle.push(["seat", x - 0.17, z - 0.187, x + 0.17, z + 0.187, side]);
}
const last = [
  ["fire", 1.259, 0.109, 1.465, 0.312],
  ["rack", 1.842, 1.077, 2.431, 1.843],
  ["lectern", 3.484, 0.167, 4.718, 0.796],
  ["seat", 3.87, 0.854, 4.219, 1.228, 0],
];
row(last, "left", 0.105, 0.697, 0.589, 6.367, 7, 1);
row(last, "right", 4.237, 1.476, 4.782, 6.365, 6, -1);
row(last, "island", 1.646, 2.136, 2.923, 6.318, 6);
function along(x, zs) {
  return zs.map((z) => [x, z]);
}
export const sClasses = [
  registeredRoom(
    reason,
    six,
    prefix,
    a,
    -Math.atan2(0.004, 4.498),
    first,
    [
      ["1zt:n0", [28.309, 64.392], [1.083, 1.111]],
      ["1zt:n1", [31.009, 64.392], [2.491, 1.359]],
      ["1zt:anchor", [29.662, 64.418], [1.993, 0.928]],
      ["1yl:n0", [28.499, 66.439], [1.091, 2.868]],
      ["1yl:n1", [28.499, 69.239], [1.092, 5.662]],
      ["1yl:anchor", [28.55, 67.848], [1.092, 4.255]],
      ["209:n0", [30.796, 66.339], [3.29, 2.769]],
      ["209:n1", [30.796, 69.239], [3.29, 5.642]],
      ["209:anchor", [30.81, 67.849], [3.29, 4.166]],
    ],
    [
      [0.53, 0.511],
      [1.531, 1.356],
      [3.258, 1.435],
      [4.228, 1.363],
      [4.245, 0.343],
      ...along(1.09, [1.745, 3.464, 5.155, 6.433]),
      ...along(3.296, [1.976, 3.496, 5.011, 6.377]),
      [2.152, 6.416],
      [4.224, 6.565],
      [0.532, 6.511],
    ],
  ),
  registeredRoom(
    reason,
    nine,
    prefix + "20j:",
    b,
    -Math.atan2(0.059, 5.286),
    middle,
    [
      ["n0", [19.028, 66.297], [1.397, 1.003]],
      ["n1", [19.028, 67.797], [3.918, 1.019]],
      ["anchor", [19.083, 67.011], [2.631, 0.72]],
    ],
    [
      [0.537, 0.724],
      [1.972, 0.797],
      [3.271, 0.776],
      [4.814, 0.742],
      ...along(1.456, [1.592, 2.862, 4.081, 5.181, 6.331]),
      ...along(3.937, [1.418, 2.771, 3.937, 5.19]),
      [4.119, 5.258],
      [4.892, 5.32],
      [4.926, 5.661],
      [3.166, 5.916],
      [2.217, 6.252],
      [3.285, 6.632],
      [0.47, 5.881],
      [1.35, 5.857],
    ],
  ),
  registeredRoom(
    reason,
    thirteen,
    prefix + "1xu:",
    c,
    Math.PI - Math.atan2(0.06, 4.902),
    last,
    [
      ["n0", [29.099, 57.211], [1.255, 0.715]],
      ["n1", [29.099, 59.011], [3.057, 1.049]],
      ["anchor", [29.166, 58.135], [2.142, 0.629]],
    ],
    [
      [0.521, 0.397],
      [1.095, 1.017],
      [1.499, 1.364],
      [3.512, 1.365],
      ...along(1.112, [1.928, 3.174, 4.192, 5.421, 6.557]),
      ...along(3.59, [2.031, 3.128, 4.218, 5.327, 6.563]),
      [2.209, 6.558],
      [4.483, 6.605],
      [0.638, 6.601],
    ],
  ),
];

const registration = labLayout({
  campusId: "s-20",
  building: "Основной",
  floor,
  reason,
  flag: "sClasses",
  hash,
  records: [
    [six, "№6.", "8ae6d14f"],
    [old[0], "№6.", "06cb6cfc"],
    [old[1], "№6", "aea55ffb"],
    [nine, "№9", "b24c339f"],
    [thirteen, "13", "bd4109c3"],
  ],
  corridors: [[hall, "c7b70e55"]],
  rooms: sClasses,
  doors: classDoors,
  areaFlag: "sLab",
  sillFlag: "sLabSill",
  windows: [
    [
      [27.399, 70.463],
      [29.698, 70.44],
    ],
    [
      [29.698, 70.44],
      [31.947, 70.43],
    ],
    [
      [16.463, 70.497],
      [21.741, 70.498],
    ],
    [
      [31.607, 54.711],
      [26.741, 54.726],
    ],
  ],
});
const plans = new WeakMap(),
  graphs = new WeakMap();
// All three fragments of 6 have separately checked rings. Remove
// just their three common sides. Preserve each exterior vertex.
export function withClassFloor(f) {
  if (
    f?.id !== floor ||
    f.sClasses ||
    f.source?.svgSha256 !==
      "f10a9b8e68f6cce6007fe7ec5450019ce8f1697e1533776a4e460c74a25991ab"
  )
    return f;
  if (plans.has(f)) return plans.get(f);
  const v = registration.view(f);
  if (v === f) return f;
  const find = (id) => v.polygons.find((p) => p.id === id);
  const p = find(six),
    d = p.points,
    l = find(old[0]).points,
    r = find(old[1]).points;
  const internal = new Set();
  for (const [a, b] of [
    [d[1], d[2]],
    [d[2], d[3]],
    [l[0], l[1]],
  ]) {
    const ws = v.walls.filter(
      (w) =>
        (nearPortal(w.a, a) && nearPortal(w.b, b)) ||
        (nearPortal(w.a, b) && nearPortal(w.b, a)),
    );
    if (ws.length !== 1 || ws[0].source !== "source-svg-boundary") return f;
    internal.add(ws[0]);
  }
  if (
    v.doors.some(
      (w) =>
        w.id !== classDoors[0].id &&
        w.a[0] > 27.39 &&
        w.a[0] < 31.95 &&
        w.a[1] >= 63.59 &&
        w.a[1] < 70.47,
    )
  )
    return f;
  const merged = {
    ...p,
    label: "№6",
    points: [d[0], d[1], l[3], l[0], r[0], r[1], d[4]],
    center: [29.666, 67.024],
    legacyRoomIds: old,
    geometryStatus: "virtual-tour-single-classroom",
  };
  const view = {
    ...v,
    walls: v.walls.filter((w) => !internal.has(w)),
    polygons: v.polygons.flatMap((q) =>
      q === p ? [merged] : old.includes(q.id) ? [] : [q],
    ),
  };
  plans.set(f, view);
  return view;
}
export function withClassSearch(records, floors) {
  const merged = floors
    .find((f) => f.id === floor && f.sClasses)
    ?.polygons.find((p) => p.id === six);
  if (!merged || !records.some((r) => r.id === six && r.label === "№6."))
    return records;
  const survey = vrObservation({ ...merged, floorId: floor });
  return records
    .filter((r) => !old.includes(r.id))
    .map((r) =>
      r.id === six
        ? {
            ...r,
            label: merged.label,
            center: merged.center,
            searchAliases: [
              ...new Set([
                ...(r.searchAliases || []),
                ...(survey?.aliases || []),
              ]),
            ],
            legacyRoomIds: old,
            geometryStatus: merged.geometryStatus,
          }
        : r,
    );
}
export function withClassAccess(g) {
  if (
    g?.campusId !== "s-20" ||
    g.sClasses ||
    !g.nodes ||
    !g.edges ||
    !g.rooms ||
    g.source?.geometrySha256?.[floor] !== hash
  )
    return g;
  if (graphs.has(g)) return graphs.get(g);
  const parts = [six, ...old],
    members = g.nodes.filter((n) => parts.includes(n.areaId));
  if (members.length !== 10 || members.some((n) => n.floorId !== floor))
    return g;
  for (const [i, id] of parts.entries()) {
    const anchor = prefix + ["1zt", "1yl", "209"][i] + ":anchor";
    if (
      g.rooms[id]?.nodeId !== anchor ||
      !members.some(
        (n) => n.id === anchor && n.roomId === id && n.areaId === id,
      )
    )
      return g;
  }
  const ids = new Set(members.map((n) => n.id));
  if (
    g.edges.some(
      (e) => ids.has(e.from) !== ids.has(e.to) && e.id !== classDoors[0].edge,
    )
  )
    return g;
  const input = {
    ...g,
    nodes: g.nodes.map((n) =>
      old.includes(n.areaId) ? { ...n, areaId: six, roomId: null } : n,
    ),
  };
  const v = registration.access(input);
  if (v === input) return g;
  const rooms = { ...v.rooms, [six]: { ...v.rooms[six], label: "№6" } };
  for (const id of old) rooms[id] = { ...rooms[six], aliasOf: six };
  const view = { ...v, rooms };
  graphs.set(g, view);
  return view;
}

export function classCue(g, id, atDoor, origin = false) {
  if (!g.sClasses || !atDoor) return null;
  const key = g.rooms[id]?.aliasOf || id;
  const door = classDoors[sClasses.findIndex((r) => r.id === key)];
  if (!door?.ends.every(([nodeId]) => atDoor.sourceNodeIds?.includes(nodeId)))
    return null;
  if (key === six)
    return origin
      ? "Выйдите из класса №6 в коридор. Напротив аудитория 13."
      : "№6 · дверь напротив 13. Внутри по центру два ряда мониторов.";
  if (key === nine)
    return origin
      ? "Выйдите из №9 между двумя шкафами. Напротив аудитория 10."
      : "№9 · напротив 10, рядом с №8. Сразу за дверью два шкафа.";
  if (key === thirteen)
    return origin
      ? "Обойдите сетевую стойку и выйдите из 13. Напротив класс №6."
      : "13 · напротив №6. Сразу за дверью обойдите сетевую стойку сбоку.";
  return null;
}
