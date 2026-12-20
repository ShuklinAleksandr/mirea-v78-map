import navigation from "./pirogovskaya-navigation.json" with { type: "json" };

// The archive and links keep their original IDs. Both the renderer and the
// manual location worker must see exactly the same new fills and open seams.
const cache = new WeakMap();

function withIdentity(place, plan) {
  const values = plan?.changes[place.id];
  return values ? { ...place, ...values } : place;
}

export function withPirogovskayaPlaces(places) {
  return [
    ...places.map((p) => withIdentity(p, navigation[p.floorId])),
    ...navigation["mp-1-floor1"].entrances,
  ];
}

export function withPirogovskayaPlan(floor) {
  if (floor?.campusId !== "mp-1" || floor.hasPirogovskayaPassages) return floor;
  if (cache.has(floor)) return cache.get(floor);
  const plan = navigation[floor.id];
  if (!plan || plan.svgSha256 !== floor.source?.svgSha256) return floor;
  const omitted = new Set(plan.omitWalls);
  const additions = plan.fills.map((area, i) => ({
    ...area,
    id: floor.id + "-passage-" + i,
    roomId: null,
    label: null,
    building: null,
    kind: "circulation",
    confidence: "schematic",
    sourceGeometry: "osm-indoor",
  }));
  const result = {
    ...floor,
    hasPirogovskayaPassages: true,
    polygons: [
      ...floor.polygons.map((p) => withIdentity(p, plan)),
      ...additions,
    ],
    footprints: [...floor.footprints, ...plan.fills],
    walls: [
      ...floor.walls.filter((_, i) => !omitted.has(i)),
      ...plan.addWalls.map(([a, b]) => ({
        a,
        b,
        source: "schematic-boundary",
        confidence: "schematic",
      })),
    ],
    markers: [
      ...floor.markers.map((p) => withIdentity(p, plan)),
      ...(plan.entrances || []),
    ],
  };
  cache.set(floor, result);
  return result;
}
