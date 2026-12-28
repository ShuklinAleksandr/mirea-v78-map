// The source has actual doorways within these groups but no continuous
// path to them from the main entrance. The two references in a group
// are alternatives in case the requested place is the reference itself.
// Never use a room number alone (two rooms 2 and seven Н-105 polygons).
import controls from "./corridor-controls.json" with { type: "json" };
import { towerTransition } from "./itht-towers.js";
import { corridorApproach } from "./corridor-approaches.js";
import { siteLinks } from "./itht-links.js";

const wings = [
  {
    prefix: "s-20--floor-0--",
    floorId: "s-20-floor1",
    building: "Основной",
    level: 1,
    rooms: "143 10b 117 14z 103 104 12x 13m 13f 12p 13q",
    gap: "Стромынка, 1 этаж. Проход между этим коридором и главным входом на плане не подтверждён.",
    doors: [
      ["12x", "191", 997, 98, [49.73948, 35.1787]],
      ["10b", "3", 955, 144, [51.9122, -1.71339]],
    ],
  },
  {
    prefix: "v-86--floor-3--",
    floorId: "v-86-floor1",
    building: "Н",
    level: 1,
    rooms: "2pj 2py 2q2 2r8 2pw 2qg 2ps 2rk 2q0",
    gap: "Корпус Н, 1 этаж. Проход между этим коридором и главным входом на плане не подтверждён.",
    doors: [
      ["2py", "Н-103.2", 2635, 143, [6.9135, -11.77164]],
      ["2pj", "Н-105", 2623, 143, [8.895355, -15.570195], " напротив Н-104"],
    ],
  },
  {
    prefix: "v-86--floor-0--",
    floorId: "v-86-floor0",
    building: "Л",
    level: 0,
    rooms: "h4 h7 gp go gv in",
    gap: "Корпус Л, уровень 0. Проход между нижней площадкой и коридором не подтверждён.",
    doors: [
      ["h4", "Л-021", 515, 63, [34.74135, 28.08792]],
      ["h7", "Л-032", 518, 63, [36.214325, 30.30629]],
    ],
  },
];
const index = new Map(
  wings.flatMap((w) => w.rooms.split(" ").map((s) => [w.prefix + s, w])),
);
const samePosition = (a, b) =>
  a?.length === 2 && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
const sameWing = (p, w, kind = "room") =>
  p?.kind === kind &&
  p.floorId === w.floorId &&
  p.building === w.building &&
  p.physicalLevel === w.level;
const edge = (g, number, kind) =>
  g.edges.find(
    (e) =>
      e.id === g.campusId + ":edge:" + number &&
      e.kind === kind &&
      e.eligible &&
      e.bidirectional &&
      !e.ephemeral,
  );

// In Л the other piece stops at the lower end of the flight from Л-116.
// Keep its own landing name separate from the Л-036 clinic's directions.
function reviewedLanding(g, number) {
  const upperStop = number === 5792;
  const flight = edge(g, number, "stairs");
  if (!flight) return;
  const lower = g.nodes.find((n) => n.id === flight.from),
    upper = g.nodes.find((n) => n.id === flight.to);
  if (
    lower?.kind !== "stairs" ||
    upper?.kind !== "stairs" ||
    !samePosition(
      lower.position,
      upperStop ? [-25.9925, 56.0895] : [29.0205, 26.8585],
    ) ||
    !samePosition(
      upper.position,
      upperStop ? [-25.1175, 54.8465] : [28.4295, 27.0555],
    ) ||
    towerTransition(g, flight, lower, upper)?.siteStep !== number
  )
    return;
  const stop = upperStop ? upper : lower;
  return {
    id: flight.id + "@stairs:" + stop.position.join(","),
    kind: "stairs",
    floorId: stop.floorId,
    campusId: g.campusId,
    position: stop.position,
    nodeId: stop.id,
    sourceIds: [flight.id],
    label: siteLinks[number].at[upperStop ? 1 : 0],
  };
}

export function localBreak(g, id, leaving) {
  const w = index.get(id),
    plan = controls[g.campusId];
  if (
    !w ||
    !plan ||
    g.units !== "meters" ||
    plan.graph !== g.source?.sha256 ||
    !plan.geometry[w.floorId] ||
    plan.geometry[w.floorId] !== g.source.geometrySha256?.[w.floorId] ||
    !sameWing(g.rooms[id], w, id === "s-20--floor-0--13f" ? "toilet" : "room")
  )
    return;
  const [suffix, number, door, area, position, detail = ""] = w.doors.find(
    ([key]) => w.prefix + key !== id,
  );
  const ref = w.prefix + suffix;
  const opening = edge(g, door, "door");
  if (!opening || !sameWing(g.rooms[ref], w) || g.rooms[ref].label !== number)
    return;
  const thresholds = [opening.from, opening.to].map((q) =>
    g.nodes.find((n) => n.id === q),
  );
  if (
    !thresholds.every((n) => n?.kind === "door" && n.floorId === w.floorId) ||
    !thresholds.some((n) => n.areaId === ref) ||
    !thresholds.some((n) => n.areaId === w.floorId + "-area-" + area) ||
    !samePosition(
      thresholds[0].position.map((v, i) => (v + thresholds[1].position[i]) / 2),
      position,
    )
  )
    return;
  const pieces = [];
  if (w.building === "Л") {
    const landing = reviewedLanding(g, 5787);
    if (landing)
      pieces.push({
        id: "landing",
        point: landing,
        atStart: leaving,
        label: (leaving ? "С площадки" : "До площадки") + " у Л-021",
        location: "на нижней площадке у Л-021",
      });
  }
  pieces.push({
    id: "hall",
    point: {
      id: ref,
      kind: "room",
      label: number,
      approachLabel: "Дверь " + number + detail,
    },
    atStart: !leaving,
    opening,
    position,
    label: (leaving ? "До двери " : "От двери ") + number + detail,
    location: "у двери " + number + detail,
  });
  if (leaving) pieces.reverse();
  return { pieces, gap: w.gap };
}

// Drawing the room anchor would be wrong. Check that the *displayed* path
// ends at the midpoint of the same portal pair, in either direction.
export function sectionEndpointMatches(route, piece) {
  const { point, atStart, opening, position } = piece;
  const index = atStart ? 0 : -1;
  if ((atStart ? route.start : route.end).roomId !== point.id) return false;
  if (!opening) return route.graphNodes.at(index).id === point.nodeId;
  const door = route.nodes.at(index);
  return (
    door?.kind === "door" &&
    door.roomId === point.id &&
    samePosition(door.position, position) &&
    door.sourceNodeIds?.length === 2 &&
    [opening.from, opening.to].every((n) => door.sourceNodeIds.includes(n)) &&
    route.edges.some((e) => e.id === opening.id)
  );
}
// The remaining outlines do not have a known entrance. Offer the user a
// separate trip to an identified landmark, never an inter-room connection.
// Each row has a known end (door, landing, or previously reviewed corridor).
const references = new Map();
function group(campus, sheet, level, building, definitions) {
  const prefix = campus + "--floor-" + sheet + "--";
  for (const [
    suffix,
    label,
    ref,
    name,
    door,
    position,
    detail = "",
  ] of definitions) {
    references.set(prefix + suffix, {
      campus,
      floorId: campus + "-floor" + level,
      level,
      building,
      label,
      ref: door ? prefix + ref : ref,
      name,
      door,
      position,
      detail,
    });
  }
}
// Five doors in the two parts of М-127/16. Each reference room borders
// the unmarked outline. The route must stop on the visitor's side of it.
group("v-86", 3, 1, "М", [
  ...[
    ["2uu", 3],
    ["2uz", 4],
  ].map(([key, n]) => [
    key,
    "М-127/" + n,
    "2uo",
    "М-127/1",
    2730,
    [-42.370995, -0.282255],
  ]),
  ["2ux", "М-127/5", "2va", "М-127/6", 2732, [-42.295095, -8.205995]],
  ["2vl", "М-127/8", "2vw", "М-127/7", 2737, [-42.26712, -10.436775]],
  ["2w1", "М-127/11", "2uc", "М-127/9", 2728, [-38.975655, -13.244295]],
  ["2vj", "М-127/12", "2vx", "М-127/10", 2738, [-37.51743, -11.322875]],
]);
group(
  "v-86",
  3,
  1,
  "К",
  ["2qq", "2qu"].map((key) => [
    key,
    "К-115",
    "2q7",
    "К-116",
    2625,
    [26.20296, 2.89852],
  ]),
);
group("v-86", 3, 1, "Т", [
  ["2og", "Т-115", "2p5", "Т-114", 2617, [109.280815, 10.827305]],
]);
group(
  "v-86",
  4,
  2,
  "К",
  ["4e7", "4eb", "4ee", "4ef"].map((key) => [key, "К-205", 5792]),
);
group("v-86", 0, 0, "Л", [["ii", "Л-036.1", 5787]]);
// Both rooms share the rear wall with the assembly hall. Only its public
// entrance is registered. There is no evidence for a walk through the hall.
const assemblyHall = "v-86--floor-4--4gb";
group("v-86", 4, 2, "З", [
  ["4gk", "З-08", "4gb", "Актовый зал", 3859, [11.418095, 55.90985]],
  ["4gz", "З-09", "4gb", "Актовый зал", 3859, [11.418095, 55.90985]],
]);
group("s-20", 3, 4, "Основной", [
  ["3di", "06а", "3cl", "401", 2666, [-51.520015, 13.4128], " в торце холла"],
]);
group("s-20", 0, 1, "Основной", [["112", "2.2", "s-20--floor-0--109"]]);

function doorReference(g, d, leaving) {
  const { ref, name, door, position, detail } = d;
  const target = g.rooms[ref];
  const opening = edge(g, door, "door");
  // The source doesn't assign a building or a physical floor to the hall.
  // Match that record exactly, without inferring the missing fields from З.
  const assembly = ref === assemblyHall;
  const matches = assembly
    ? target?.kind === "room" &&
      target.floorId === d.floorId &&
      target.nodeId === "v-86:floor-4:4gb:anchor" &&
      target.building === null &&
      target.physicalLevel === null
    : sameWing(target, d);
  if (!opening || !matches || target.label !== name) return;
  const display = assembly ? "актового зала" : name;
  const [a, b] = [opening.from, opening.to].map((q) =>
    g.nodes.find((n) => n.id === q),
  );
  if (
    ![a, b].every((n) => n?.kind === "door" && n.floorId === d.floorId) ||
    a.areaId === b.areaId ||
    ![a.areaId, b.areaId].includes(ref) ||
    (assembly && ![a.areaId, b.areaId].includes("v-86-floor2-area-96")) ||
    !samePosition(
      a.position.map((v, i) => (v + b.position[i]) / 2),
      position,
    )
  )
    return;
  return {
    point: {
      id: ref,
      kind: "room",
      label: name,
      approachLabel: "Дверь " + display + detail,
    },
    position,
    opening,
    label: (leaving ? "От двери " : "До двери ") + display + detail,
    location: "у двери " + display + detail,
  };
}

function referencePoint(g, d, leaving) {
  if (d.door) return doorReference(g, d, leaving);
  if (typeof d.ref === "number") {
    const point = reviewedLanding(g, d.ref);
    if (!point || point.floorId !== d.floorId) return;
    const site = d.ref === 5792 ? "у К-205" : "у Л-021";
    return {
      point,
      label: (leaving ? "С площадки " : "До площадки ") + site,
      location: "на площадке " + site,
    };
  }
  const point = corridorApproach(g, d.ref)?.corridor;
  if (
    point?.floorId !== d.floorId ||
    point?.label !== "Коридор у 2.3" ||
    !samePosition(point.position, [19.752476, -58.220012])
  )
    return;
  return {
    point,
    label: (leaving ? "Из коридора" : "До коридора") + " у 2.3",
    location: "в коридоре у 2.3",
  };
}

export function referenceBreak(g, id, leaving) {
  const d = references.get(id),
    room = g.rooms[id];
  const p = controls[g.campusId];
  if (
    !d ||
    !p ||
    d.campus !== g.campusId ||
    g.units !== "meters" ||
    p.graph !== g.source?.sha256 ||
    !p.geometry[d.floorId] ||
    p.geometry[d.floorId] !== g.source.geometrySha256?.[d.floorId] ||
    !sameWing(room, d) ||
    room.label !== d.label ||
    !g.nodes.some(
      (n) => n.id === room.nodeId && n.areaId === id && n.floorId === d.floorId,
    ) ||
    g.nodes.some((n) => n.areaId === id && n.kind === "door")
  )
    return;
  const piece = referencePoint(g, d, leaving);
  if (!piece) return;
  const gap = leaving
    ? "Путь из «" +
      room.label +
      "» к ориентиру не подтверждён. Уточните выход на месте."
    : "Путь от ориентира до «" +
      room.label +
      "» не подтверждён. Уточните вход на месте.";
  return { pieces: [{ ...piece, id: "reference", atStart: leaving }], gap };
}
