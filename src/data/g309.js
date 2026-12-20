import polygonClipping from "polygon-clipping";
import adjacency from "./hall-adjacency.json" with { type: "json" };

// The three adjacent source polygons are one teaching room. The only
// entrance opens onto the common corridor facing Г-326, not into Г-326.
const room = "v-78--floor-2--a3d";
const parts = [room, "v-78--floor-2--a40", "v-78--floor-2--a4y"];
const floorId = "v-78-floor2";
const plans = new WeakMap(),
  graphs = new WeakMap();
const close = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.001;

function contains([a, b], p) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const x = p[0] - a[0],
    z = p[1] - a[1];
  return (
    Math.abs(x * dz - z * dx) < 0.001 &&
    x * (p[0] - b[0]) + z * (p[1] - b[1]) < 0.001
  );
}

export function withG309Room(floor) {
  if (
    floor?.id !== floorId ||
    floor.campusId !== "v-78" ||
    floor.g309 ||
    floor.source?.svgSha256 !==
      "e8e8a7a002e4370f6213b041fadc92d7244dfc3acf9eee12d6f49c78d3adb828" ||
    !floor.polygons ||
    !floor.doors ||
    !floor.walls
  )
    return floor;
  if (plans.has(floor)) return plans.get(floor);
  const sections = parts.map((id) => floor.polygons.find((p) => p.id === id));
  if (
    !sections.every(
      (p) =>
        p?.label === "Г-309" &&
        p.building === "Г" &&
        p.kind === "room" &&
        p.points?.length &&
        !p.holes?.length,
    )
  )
    return floor;
  const [main, ...annexes] = sections;
  const sides = (p) =>
    p.points.map((a, i) => [a, p.points[(i + 1) % p.points.length]]);
  const boundary = sides(main);
  const shared = annexes
    .flatMap(sides)
    .filter(([a, b]) =>
      boundary.some(
        ([x, y]) =>
          (close(x, a) && close(y, b)) || (close(x, b) && close(y, a)),
      ),
    );
  if (shared.length !== 5) return floor;
  const internal = ({ a, b }) =>
    shared.some((s) => contains(s, a) && contains(s, b));
  const door = (n) => floor.doors.find((d) => d.id === floorId + "-door-" + n);
  const entrance = door(226),
    closed = door(234);
  if (
    !entrance ||
    !closed ||
    !close(entrance.a, [-16.041, -22.2133]) ||
    !close(entrance.b, [-15.2884, -22.4845]) ||
    !close(closed.a, [-7.1613, -18.3888]) ||
    !close(closed.b, [-6.9108, -17.629]) ||
    ![212, 248].every((n) => door(n) && internal(door(n)))
  )
    return floor;
  const walls = floor.walls.filter((w) => !internal(w));
  if (floor.walls.length - walls.length !== 7) return floor;
  const merged = polygonClipping.union(...sections.map((p) => [p.points]));
  if (merged.length !== 1 || merged[0].length !== 1) return floor;
  const points = merged[0][0].slice(0, -1);
  const center = [0, 1].map((k) => {
    const values = points.map((p) => p[k]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  });
  const g309 = {
    ...main,
    points,
    center,
    legacyRoomIds: parts.slice(1),
    geometryStatus: "user-confirmed-single-classroom",
    entranceLandmark: "Вход из коридора со стороны Г-326",
  };
  walls.push({ a: closed.a, b: closed.b, source: "user-g309-single-entrance" });
  const view = {
    ...floor,
    g309,
    walls,
    doors: floor.doors.filter((d) => d !== closed && !internal(d)),
    polygons: floor.polygons.flatMap((p) =>
      p === main ? [g309] : annexes.includes(p) ? [] : [p],
    ),
  };
  plans.set(floor, view);
  return view;
}

export function withG309Search(records, floors) {
  const merged = floors.find((f) => f.g309)?.g309;
  if (!merged || !records.some((p) => p.id === room)) return records;
  return records
    .filter((p) => !merged.legacyRoomIds.includes(p.id))
    .map((p) =>
      p.id === room
        ? {
            ...p,
            center: merged.center,
            legacyRoomIds: merged.legacyRoomIds,
            geometryStatus: merged.geometryStatus,
            entranceLandmark: merged.entranceLandmark,
          }
        : p,
    );
}

// Preserve the original interior paths, now all in one restricted area.
// The obsolete openings between the sections are no longer route turns.
export function withG309Access(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.source?.geometrySha256?.[floorId] !==
      adjacency.sourceGeometrySha256 ||
    !graph.nodes ||
    !graph.edges ||
    !parts.every((id) => graph.rooms?.[id]?.label === "Г-309")
  )
    return graph;
  if (graphs.has(graph)) return graphs.get(graph);
  const doors = graph.edges.filter(
    (e) => e.kind === "door" && e.from.startsWith("v-78:floor-2:"),
  );
  if (
    !["9tt", "9u1", "9uf", "9tf"].every((id) =>
      doors.some((e) => e.sourceId === id),
    )
  )
    return graph;
  const rooms = { ...graph.rooms };
  for (const id of parts.slice(1))
    rooms[id] = { ...rooms[room], aliasOf: room };
  const nodes = graph.nodes.map((n) => {
    if (!parts.includes(n.areaId) && !n.id.endsWith(":door:9u1")) return n;
    if (n.floorId !== floorId) return n;
    const patched = { ...n };
    if (parts.includes(n.areaId)) patched.areaId = room;
    if (n.roomId && parts.includes(n.roomId)) patched.roomId = room;
    if (n.kind === "door" && !n.id.endsWith(":door:9tt"))
      patched.kind = "waypoint";
    return patched;
  });
  const edges = graph.edges.flatMap((e) => {
    if (e.kind !== "door" || !e.from.startsWith("v-78:floor-2:")) return [e];
    if (e.sourceId === "9u1") return [];
    if (e.sourceId === "9uf" || e.sourceId === "9tf")
      return [{ ...e, kind: "corridor", sourceId: null }];
    return [e];
  });
  const view = { ...graph, rooms, nodes, edges };
  graphs.set(graph, view);
  graphs.set(view, view);
  return view;
}
