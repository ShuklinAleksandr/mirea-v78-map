// The source has actual doorways within these groups but no continuous
// path to them from the main entrance. The two references in a group
// are alternatives in case the requested place is the reference itself.
// Never use a room number alone (two rooms 2 and seven Н-105 polygons).
import controls from "./corridor-controls.json" with { type: "json" };
import { towerTransition } from "./itht-towers.js";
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
function lowerLanding(g) {
  const flight = edge(g, 5787, "stairs");
  if (!flight) return;
  const lower = g.nodes.find((n) => n.id === flight.from),
    upper = g.nodes.find((n) => n.id === flight.to);
  if (
    lower?.kind !== "stairs" ||
    upper?.kind !== "stairs" ||
    !samePosition(lower.position, [29.0205, 26.8585]) ||
    !samePosition(upper.position, [28.4295, 27.0555]) ||
    towerTransition(g, flight, lower, upper)?.siteStep !== 5787
  )
    return;
  return {
    id: flight.id + "@stairs:" + lower.position.join(","),
    kind: "stairs",
    floorId: lower.floorId,
    campusId: g.campusId,
    position: lower.position,
    nodeId: lower.id,
    sourceIds: [flight.id],
    label: siteLinks[5787].at[0],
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
    const landing = lowerLanding(g);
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
