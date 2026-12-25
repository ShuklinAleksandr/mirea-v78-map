import {
  areaId,
  cafeFront,
  corridorDoors,
  floorId,
  midway,
} from "./v78-first-floor.js";
import { cafeWaypoint } from "./v78-hall-layout.js";

const geometryHash =
  "00662efaf0d44e68ba615e0e8cb2d3a77b5e8a4a6d0eafadeae0052b9084da7c";
const graphs = new WeakMap();
const prefix = "v-78:floor-1:";
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const interpolate = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Connect to the centre line of the *same* passage. A nearby leg on the
// opposite side of a wall must never be selected across the corner.
function project(point, leg) {
  const a = leg.start.position,
    b = leg.end.position;
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / (dx * dx + dz * dz),
    ),
  );
  const position = interpolate(a, b, t);
  return { leg, t, position, distance: distance(point, position) };
}

export function withFirstFloorAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.source?.geometrySha256?.[floorId] !== geometryHash ||
    graph.firstFloorPassages ||
    !graph.nodes ||
    !graph.edges ||
    !graph.rooms
  )
    return graph;
  if (graphs.has(graph)) return graphs.get(graph);
  const orig = new Map(
    graph.nodes
      .filter((node) => node.floorId === floorId)
      .map((n) => [n.id, n]),
  );
  const ref = (id) => orig.get(prefix + id);
  const anchor = (key) => orig.get(graph.rooms[areaId(key)]?.nodeId);
  const entrances = corridorDoors.filter((d) => typeof d.room === "string");
  const required = {
    466: ["6jm:n4", "6jm:n7", "6jm:n8"],
    463: ["6jj:n2"],
    446: ["6j2:n2"],
    418: ["6ib:n1"],
    181: ["6bq:n63", "6bq:n68", "6bq:n58"],
  };
  if (
    ![...entrances.map((d) => d.room), "6ap"].every(
      (id) => anchor(id)?.areaId === areaId(id),
    ) ||
    !Object.entries(required).every(([area, keys]) =>
      keys.every((key) => ref(key)?.areaId === areaId(+area)),
    )
  )
    return graph;

  const rooms = { ...graph.rooms },
    nodes = [],
    edges = [];
  function add(key, position, area, kind = "waypoint") {
    const node = {
      id: prefix + "access:" + key,
      floorId,
      position,
      areaId: areaId(area),
      roomId: typeof area === "string" ? areaId(area) : null,
      kind,
      building: area === 181 || area === "6ap" ? "А" : "И",
      physicalLevel: 1,
      sourceLevel: 1,
    };
    nodes.push(node);
    return node;
  }
  function join(from, to, door = null) {
    const d = distance(from.position, to.position);
    edges.push({
      id: prefix + "access-edge:" + edges.length,
      from: from.id,
      to: to.id,
      kind: door ? "door" : "corridor",
      bidirectional: true,
      distanceMeters: d,
      cost: d,
      sourceId: door,
      eligible: true,
      confidence: "schematic",
    });
  }
  // Keep room interiors restricted to the endpoints. Arrival/starting points
  // are just inside each actual gap, never in the middle of classroom desks.
  function threshold(hall, room, center, normal, source) {
    const offset = (sign) => center.map((c, i) => c + sign * 0.2 * normal[i]);
    const outside = add("outside-" + room, offset(1), hall, "door");
    const inside = add("inside-" + room, offset(-1), room, "door");
    join(outside, inside, source);
    join(inside, anchor(room));
    const key = areaId(room);
    rooms[key] = {
      ...rooms[key],
      nodeId: inside.id,
      building: inside.building,
      physicalLevel: 1,
      connected: true,
      entranceEvidence: "user-described-corridor",
      entrancePrecision: "schematic",
    };
    return outside;
  }

  const approach = add("lobby", cafeWaypoint.position, 466);
  for (const key of required[466]) join(ref(key), approach);
  const entry = add("entry", midway(466, 463), 463);
  const seam = add("through", midway(463, 446), 446);
  const corner = add("corner", [-87.51, 59.67], 446);
  const junction = add("junction", [-84.18, 70.17], 446);
  const end = add("west-end", [-83.57, 71.94], 446);
  const spur = add("spur", midway(446, 418), 418);
  const east = add("east-end", [-76.25, 67.73], 418);
  join(approach, entry);
  join(junction, spur);
  const legs = [
    [463, entry, seam],
    [446, seam, corner],
    [446, corner, junction],
    [446, junction, end],
    [418, spur, east],
  ].map(([hall, start, end]) => ({ hall, start, end, stops: [] }));
  function attach(hall, node) {
    const nearest = legs
      .filter((leg) => leg.hall === hall)
      .map((leg) => project(node.position, leg))
      .sort((a, b) => a.distance - b.distance)[0];
    nearest.leg.stops.push({ ...nearest, node });
  }
  for (const hall of [463, 446, 418]) attach(hall, ref(required[hall][0]));
  for (const { hall, room, center, normal, door } of entrances)
    attach(hall, threshold(hall, room, center, normal, door.id));
  for (const { hall, start, end, stops } of legs) {
    let prev = start;
    for (const { position, node } of stops.sort((a, b) => a.t - b.t)) {
      let crossing = prev;
      if (distance(prev.position, position) > 0.08) {
        crossing =
          distance(end.position, position) < 0.08
            ? end
            : add("axis-" + nodes.length, position, hall);
        join(prev, crossing);
      }
      join(crossing, node);
      prev = crossing;
    }
    if (prev !== end) join(prev, end);
  }

  // The new serving side faces the hall. Preserve the existing rear entrance.
  const [a, b] = cafeFront;
  const normal = [
    (a[1] - b[1]) / distance(a, b),
    (b[0] - a[0]) / distance(a, b),
  ];
  const counter = threshold(
    181,
    "6ap",
    interpolate(a, b, 0.5),
    normal,
    "unifood-a-front",
  );
  rooms[areaId("6ap")].label = "Unifood у А-127";
  for (const key of required[181]) join(ref(key), counter);
  const view = {
    ...graph,
    firstFloorPassages: true,
    rooms,
    nodes: graph.nodes.concat(nodes),
    edges: graph.edges.concat(edges),
  };
  graphs.set(graph, view);
  return view;
}
