import { cyberVestibule } from "./cyber-entrance.js";
import { hasSourceEdge, subtractOpening, onOpening } from "./wall-openings.js";

export const floorId = "v-78-floor1";
const planHash =
  "0bd46ad48eb9d4da130e74b4f7da51bb8ddb2eadf033c3439578f0a5286c03b9";
const cache = new WeakMap();

// Each pair identifies the two polygons sharing a real edge of the source
// plan. Numeric keys are unnamed areas, strings are catalogue rooms.
// Keep the openings and the walking paths on precisely the same boundaries.
export const areaId = (key) =>
  typeof key === "number" ? floorId + "-area-" + key : "v-78--floor-1--" + key;
const clear = [
  ["6ap", 181, [62.579, -8.7656], [60.621, -9.4776]],
  ["6ap", 181, [60.621, -9.4776], [57.891, -6.8776]],
  ["6ap", 181, [57.891, -6.8776], [57.521, -5.4976]],
  [446, 418, [-82.657, 71.1444], [-83.574, 68.5064]],
  [463, 446, [-76.45, 55.0484], [-75.841, 57.1374]],
  [466, 463, [-61.366, 49.0004], [-60.262, 52.3734]],
];
// Edges follow the corridor outline clockwise. Use one opening per adjoining
// polygon, on its longest full shared side. Door widths and offsets are schematic.
const doors = [
  [463, "6h9", [-61.366, 49.0004], [-63.994, 49.8144]],
  [463, "6gn", [-61.405, 52.7174], [-60.262, 52.3734]],
  [463, "6i0", [-63.994, 49.8144], [-66.548, 50.5954]],
  [463, "6gm", [-64.391, 53.5704], [-61.405, 52.7174]],
  [463, "6ht", [-65.683, 53.9444], [-64.391, 53.5704]],
  [463, "6hv", [-66.548, 50.5954], [-71.776, 52.2254]],
  [463, "6hz", [-70.714, 55.5514], [-65.683, 53.9444]],
  [463, "6h4", [-71.776, 52.2254], [-74.26, 53.0044]],
  [463, "6hx", [-74.26, 53.0044], [-76.883, 53.8224]],
  [463, "6hu", [-75.841, 57.1374], [-70.714, 55.5514]],
  [446, "6gz", [-76.45, 55.0484], [-79.587, 56.0364]],
  [446, "6i7", [-79.587, 56.0364], [-84.091, 57.4674]],
  [446, "6i3", [-80.886, 58.6834], [-76.128, 57.2204]],
  [446, "6ig", [-83.554, 59.5384], [-80.886, 58.6834]],
  [446, "6gy", [-83.574, 68.5064], [-84.539, 65.5524]],
  [446, "6ij", [-84.091, 57.4674], [-86.843, 58.2694]],
  [446, "6i5", [-84.539, 65.5524], [-85.308, 63.1114]],
  [446, "6gu", [-85.308, 63.1114], [-86.195, 60.3564]],
  [446, "6ha", [-86.085, 67.8104], [-84.396, 73.0554]],
  [446, 408, [-86.843, 58.2694], [-88.856, 58.9154]],
  [446, "6hp", [-86.875, 65.3014], [-86.085, 67.8104]],
  [446, "6ho", [-87.736, 62.5614], [-86.875, 65.3014]],
  [446, 467, [-88.241, 60.9054], [-87.736, 62.5614]],
  [446, "6hk", [-88.856, 58.9154], [-88.241, 60.9054]],
  [418, "6gp", [-75.038, 68.7924], [-75.85, 66.1494]],
  [418, 431, [-77.443, 69.5664], [-75.038, 68.7924]],
  [418, "6i4", [-78.331, 66.8944], [-79.345, 67.1974]],
  [418, "6h6", [-79.345, 67.1974], [-81.055, 67.7234]],
  [418, "6i9", [-80.084, 70.3674], [-77.443, 69.5664]],
  [418, 435, [-82.657, 71.1444], [-80.084, 70.3674]],
];

function opening([hall, room, a, b]) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const center = a.map((x, i) => (x + b[i]) / 2);
  const along = b.map((x, i) => (x - a[i]) / length);
  const halfWidth = Math.min(0.48, (length - 0.2) / 2);
  const side = (sign) => center.map((c, i) => c + sign * halfWidth * along[i]);
  return {
    hall,
    room,
    center,
    normal: [along[1], -along[0]],
    edge: { a, b },
    door: {
      id: floorId + "-door-i-" + room,
      a: side(-1),
      b: side(1),
      source: "user-described-corridor",
      confidence: "schematic",
    },
  };
}

export const corridorDoors = doors.map(opening);
export const midway = (from, to) => {
  const [, , a, b] = clear.find(
    ([left, right]) => left === from && right === to,
  );
  return a.map((v, i) => (v + b[i]) / 2);
};
export const cafeFront = clear[1].slice(2);
const openEdges = clear.map(([hall, room, a, b]) => ({
  hall,
  room,
  edge: { a, b },
}));
const corridors = new Set([463, 446, 418].map(areaId));
const gaps = [
  ...openEdges.map((x) => x.edge),
  ...corridorDoors.map((x) => x.door),
].map((edge) => ({
  ...edge,
  left: Math.min(edge.a[0], edge.b[0]) - 0.01,
  right: Math.max(edge.a[0], edge.b[0]) + 0.01,
  top: Math.min(edge.a[1], edge.b[1]) - 0.01,
  bottom: Math.max(edge.a[1], edge.b[1]) + 0.01,
}));
function cutWalls(wall) {
  const left = Math.min(wall.a[0], wall.b[0]),
    right = Math.max(wall.a[0], wall.b[0]);
  const top = Math.min(wall.a[1], wall.b[1]),
    bottom = Math.max(wall.a[1], wall.b[1]);
  let parts;
  for (const gap of gaps) {
    if (
      right < gap.left ||
      left > gap.right ||
      bottom < gap.top ||
      top > gap.bottom
    )
      continue;
    parts = parts
      ? parts.flatMap((part) => subtractOpening(part, gap))
      : subtractOpening(wall, gap);
    if (!parts.length) break;
  }
  return parts || wall;
}
export function withFirstFloorPassages(floor) {
  if (
    floor?.campusId !== "v-78" ||
    floor.id !== floorId ||
    floor.source?.svgSha256 !== planHash ||
    floor.firstFloorPassages ||
    !floor.walls ||
    !floor.doors ||
    !floor.polygons
  )
    return floor;
  if (cache.has(floor)) return cache.get(floor);
  const byId = new Map(floor.polygons.map((p) => [p.id, p]));
  const matches = ({ hall, room, edge }) =>
    [hall, room].every((id) => {
      const p = byId.get(areaId(id));
      return p && hasSourceEdge(p, edge);
    });
  if (!openEdges.every(matches) || !corridorDoors.every(matches)) return floor;
  const view = {
    ...floor,
    firstFloorPassages: true,
    polygons: floor.polygons.map((p) =>
      corridors.has(p.id)
        ? { ...p, kind: "corridor", building: "И", physicalLevel: 1 }
        : p,
    ),
    walls: floor.walls.flatMap(cutWalls),
    doors: [
      ...floor.doors.filter(
        (d) => !openEdges.some(({ edge }) => onOpening(d, edge)),
      ),
      ...corridorDoors.map((x) => x.door),
    ],
  };
  const result = cyberVestibule(view, byId);
  cache.set(floor, result);
  return result;
}
