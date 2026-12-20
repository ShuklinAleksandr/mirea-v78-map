import adjacency from "./hall-adjacency.json" with { type: "json" };

// Facing the lecture rooms from the A2 corridor, only the right-hand door
// is in use. A5, A7 and A8 already have just that one. Do not close internal
// doors to adjoining rooms or alter any entrance on the third floor.
// [room, left opening, retained opening, source graph portal, left midpoint]
const entries = [
  ["9zw", 54, 5, "9p1", 187.9854, 34.4002],
  ["9zn", 75, 42, "9pm", 169.1559, 27.283],
  ["a08", 67, 65, "9pe", 145.7441, 18.2648],
  ["9yn", 66, 85, "9pd", 126.232, 10.7485],
  ["9yw", 21, 76, "9o4", -26.612, 7.6504],
];
const plans = new WeakMap(),
  graphs = new WeakMap();
const at = (door, x, z) =>
  door?.a &&
  door.b &&
  Math.hypot((door.a[0] + door.b[0]) / 2 - x, (door.a[1] + door.b[1]) / 2 - z) <
    0.001;

export function withLectureEntrances(floor) {
  if (
    floor?.id !== "v-78-floor2" ||
    floor.campusId !== "v-78" ||
    !floor.doors?.length ||
    !floor.walls
  )
    return floor;
  if (plans.has(floor)) return plans.get(floor);
  const doors = new Map(floor.doors.map((d) => [d.id, d]));
  const closed = new Set();
  for (const [room, left, right, , x, z] of entries) {
    const door = doors.get("v-78-floor2-door-" + left);
    if (
      at(door, x, z) &&
      doors.has("v-78-floor2-door-" + right) &&
      floor.polygons?.some(
        (p) => p.id === "v-78--floor-2--" + room && p.kind === "room",
      )
    )
      closed.add(door);
  }
  const view = !closed.size
    ? floor
    : {
        ...floor,
        doors: floor.doors.filter((d) => !closed.has(d)),
        walls: [
          ...floor.walls,
          ...[...closed].map(({ a, b }) => ({
            a,
            b,
            source: "user-lecture-entrance",
          })),
        ],
      };
  plans.set(floor, view);
  plans.set(view, view);
  return view;
}

// Leave the archived graph and all waypoints intact. All consumers of the
// runtime graph, including nearest doors, must agree with the drawn wall.
export function withLectureAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.source?.geometrySha256?.["v-78-floor2"] !==
      adjacency.sourceGeometrySha256 ||
    !graph.edges
  )
    return graph;
  if (graphs.has(graph)) return graphs.get(graph);
  const portals = new Set(entries.map((entry) => entry[3]));
  const closed = (edge) =>
    edge.kind === "door" &&
    portals.has(edge.sourceId) &&
    edge.from?.startsWith("v-78:floor-2:") &&
    edge.to?.startsWith("v-78:floor-2:");
  const view = graph.edges.some(closed)
    ? { ...graph, edges: graph.edges.filter((e) => !closed(e)) }
    : graph;
  graphs.set(graph, view);
  graphs.set(view, view);
  return view;
}
