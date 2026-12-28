// The О6 and Т3 stair landings and the public corridors on those floors
// are in different connected components. The two references below are
// independent, never endpoints of a connector. Use the original crossing
// beside each named landmark to check the identity of the corridor.
import { towerGap, towerTransition } from "./itht-towers.js";
import { tHall } from "./t-corridor.js";

const records = [
  {
    building: "Т",
    level: 3,
    stair: 5803,
    door: 4535,
    room: "v-86--floor-5--5b5",
    number: "Т-301",
    area: tHall,
    node: "v-86:floor-5:5c5:n2",
    position: [44.7165, 9.3615],
    threshold: [44.97987, 7.96632],
  },
  {
    building: "О",
    level: 6,
    stair: 5813,
    door: 5651,
    room: "v-86--floor-8--6uq",
    number: "О-601",
    area: "v-86-floor6-area-3",
    node: "v-86:floor-8:6u5:n4",
    position: [-39.3045, 48.3145],
    threshold: [-38.7537, 49.84487],
  },
];
const same = (a, b) => a?.[0] === b[0] && a[1] === b[1];

function reviewed(graph, record) {
  if (
    !record ||
    graph.campusId !== "v-86" ||
    graph.units !== "meters" ||
    graph.source?.sha256 !==
      "1a0994f7b2137f2478e0e544ade8f604476bb8ad1872f17ef55cfb017978f9f5"
  )
    return;
  const {
    stair,
    door,
    building,
    level,
    room,
    number,
    area,
    node,
    position,
    threshold,
  } = record;
  const floorId = "v-86-floor" + level;
  const ref = graph.rooms?.[room];
  const edge = (code, kind) =>
    graph.edges.find(
      (e) =>
        e.id === "v-86:edge:" + code &&
        e.eligible &&
        e.bidirectional &&
        e.kind === kind,
    );
  const stairs = edge(stair, "stairs"),
    opening = edge(door, "door");
  if (
    !stairs ||
    !opening ||
    ref?.label !== number ||
    ref.kind !== "room" ||
    ref.floorId !== floorId ||
    ref.building !== building ||
    ref.physicalLevel !== level ||
    !towerGap(graph, ref, number, false) ||
    (area === tHall
      ? !graph.tHall || graph.rooms[area]?.kind !== "corridor"
      : graph.rooms[area])
  )
    return;
  const get = (id) => graph.nodes.find((n) => n.id === id);
  const lower = get(stairs.from),
    upper = get(stairs.to);
  if (
    lower?.kind !== "stairs" ||
    upper?.kind !== "stairs" ||
    upper.floorId !== floorId ||
    towerTransition(graph, stairs, lower, upper)?.tower !== building
  )
    return;
  const doorway = [get(opening.from), get(opening.to)];
  if (
    !doorway.every((n) => n?.kind === "door" && n.floorId === floorId) ||
    !doorway.some((n) => n.areaId === room) ||
    !doorway.some((n) => n.areaId === area && same(n.position, threshold))
  )
    return;
  const point = get(node);
  if (
    point?.kind !== "waypoint" ||
    point.roomId ||
    point.floorId !== floorId ||
    point.areaId !== area ||
    !same(point.position, position)
  )
    return;
  const common = {
    campusId: graph.campusId,
    building,
    physicalLevel: level,
    floorId,
  };
  return {
    landing: {
      ...common,
      kind: "stairs",
      id: stairs.id + "@stairs:" + upper.position.join(","),
      position: upper.position,
      sourceIds: [stairs.id],
      nodeId: upper.id,
      label: `Площадка корпуса ${building} на ${level} этаже`,
    },
    hall: {
      ...common,
      id: "tower-hall:" + room,
      kind: "section-waypoint",
      endpointKind: "corridor",
      position,
      nodeId: node,
      originAreaId: area,
      label: "Коридор у " + number,
    },
  };
}

export function towerBreak(graph, room) {
  if (!room || !["room", "corridor"].includes(room.kind)) return;
  return reviewed(
    graph,
    records.find(
      (r) =>
        r.building === room.building &&
        r.level === room.physicalLevel &&
        room.floorId === "v-86-floor" + r.level,
    ),
  );
}

export function towerHallEndpoint(graph, value) {
  const point = reviewed(
    graph,
    records.find((r) => value.id === "tower-hall:" + r.room),
  )?.hall;
  if (
    !point ||
    value.kind !== point.kind ||
    value.nodeId !== point.nodeId ||
    value.floorId !== point.floorId ||
    value.campusId !== point.campusId ||
    !same(value.position, point.position)
  )
    return [];
  return [point];
}
