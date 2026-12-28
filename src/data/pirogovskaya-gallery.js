// The outer shell is the schematic archive. The visible end wall in Б-502
// precedes the sign of Б-503. The space behind it is deliberately unnamed.
import { planOutlineKey } from "./plan-guard.js";
export const lecture502 = "mp-1-floor5--room--790cd56a635b2093";
const bounds = [
  [lecture502, "312fce71"],
  ["mp-1-floor5-area-96", "327f34e7"],
  ["mp-1-floor5-area-97", "e2340041"],
  ["mp-1-floor5-area-98", "ee06d9ef"],
];
const walk = "mp-1-floor5-walk-1";
const body = (type, x, z, u, v, areaId = walk) => ({
  type,
  x,
  z,
  u,
  v,
  areaId,
  points: [
    [x, z],
    [u, z],
    [u, v],
    [x, v],
  ],
});
export const museumCases = [
  body("screen", -37.97, 11.44, -37.15, 12.7),
  body("console", -37.95, 13.12, -37.29, 21.82),
  body("radio", -37.96, 24.22, -37.38, 25.44),
  body("figure", -37.93, 28.93, -37.38, 29.52),
  body("console", -37.95, 31.54, -37.29, 38.52),
  body("plinth", -37.95, 40.92, -37.33, 41.54),
  body("shelf", -37.96, 42.57, -37.61, 43.32),
  body("figure", -37.94, 8.35, -37.41, 8.92),
  body("figure", -36.43, 7.88, -35.96, 8.22),
  body("figure", -35.09, 12.04, -34.53, 12.64),
  body("figure", -35.12, 41.99, -34.54, 42.52),
  body("vitrine", -35.03, 15.1, -34.46, 16.79),
  body("case", -35.12, 19.37, -34.46, 26.67),
  body("case", -35.12, 28.99, -34.46, 38.4),
  body("vitrine", -35.02, 38.47, -34.46, 39.99),
  body("plinth", -35.07, 40.31, -34.46, 41.59),
  body("plinth", -37.93, 45.37, -37.35, 46.13),
  body("case", -37.87, 46.16, -36.6, 46.65),
  ...[12.93, 41.77].flatMap((z) => [
    body("pier", -38, z - 0.151, -37.47, z + 0.151),
    body("pier", -34.93, z - 0.151, -34.425, z + 0.151),
  ]),
  body("frame", -33.966, 7.93, -33.822, 9.52),
  body("frame", -33.966, 11.08, -33.822, 12.81),
  body("lock", -32.177, 41.8, -31.9518, 46.818),
  body("return", -33.98, 25.29, -33.6, 26.65, lecture502),
];
export const lectureBack = 38.33;
const left = -34.0217,
  right = -25.8333;
export function withSignalGallery(f) {
  if (
    f?.id !== "mp-1-floor5" ||
    f.signalGallery ||
    !f.hasPirogovskayaPassages ||
    f.units !== "map-units" ||
    !f.markers.some((p) => p.id === "mp-1-floor5-sign-b512")
  )
    return f;
  if (
    !bounds.every(
      ([id, key]) =>
        planOutlineKey(f.polygons.find((p) => p.id === id)) === key,
    )
  )
    return f;
  const b = f.polygons.find((p) => p.id === lecture502);
  const limit = lectureBack;
  const section = [
    [left, limit],
    [right, limit],
  ];
  const front = {
    ...b,
    points: [...b.points.slice(0, 6), ...section, ...b.points.slice(20)],
    center: [b.center[0], (limit + 19.8188) / 2],
    signalClass: true,
  };
  const rear = {
    ...b,
    id: b.id + "-rear",
    label: null,
    kind: "unclassified",
    roomId: null,
    sourceId: null,
    center: [b.center[0], (limit + 40.9783) / 2],
    points: [section[0], ...b.points.slice(6, 20), section[1]],
  };
  // Both source strokes and the barrier across the end of the classroom
  // stay opaque to route attachment, even where we show high windows.
  const walls = f.walls.map((w) => {
    const [x, z] = w.a,
      [u, v] = w.b;
    if (
      x === u &&
      [left, right, -34.3232].includes(x) &&
      Math.min(z, v) > 12 &&
      Math.abs(z - v) > 20
    )
      return { ...w, signalSill: true };
    return w;
  });
  if (walls.filter((w) => w.signalSill).length !== 3) return f;
  walls.push({
    a: section[0],
    b: section[1],
    source: "signal-gallery",
    confidence: "schematic",
  });
  return {
    ...f,
    signalGallery: true,
    walls,
    polygons: [...f.polygons.map((p) => (p === b ? front : p)), rear],
    fixedObstacles: [...(f.fixedObstacles || []), ...museumCases],
  };
}
