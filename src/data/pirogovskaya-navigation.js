import navigation from "./pirogovskaya-navigation.json" with { type: "json" };
import { withSignalGallery } from "./pirogovskaya-gallery.js";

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
    ...navigation["mp-1-floor5"].signs,
  ];
}

export function withPirogovskayaPlan(floor) {
  if (floor?.campusId !== "mp-1" || floor.hasPirogovskayaPassages) return floor;
  if (cache.has(floor)) return cache.get(floor);
  const plan = navigation[floor.id];
  if (!plan || plan.svgSha256 !== floor.source?.svgSha256) return floor;
  const omitted = new Set(plan.omitWalls);
  const signs = [];
  const polygons = floor.polygons.map((p) => {
    const item = withIdentity(p, plan);
    if (!item.corridorSign) return item;
    // The survey identifies the sign but contradicts the archive's room
    // number. A saved ID selects the sign. Leave the old wall geometry in
    // place and never highlight or route into a guessed part of the room.
    const { points, holes, roomId, ...sign } = item;
    signs.push({
      ...sign,
      campusId: floor.campusId,
      floorId: floor.id,
      level: floor.level,
      position: sign.center,
    });
    return {
      ...p,
      id: p.id + "-outline",
      roomId: null,
      label: null,
      sourceRoomId: p.id,
      kind: "unclassified",
    };
  });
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
    polygons: [...polygons, ...additions],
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
      ...signs,
      ...(plan.signs || []),
    ],
  };
  const view = withSignalGallery(result);
  cache.set(floor, view);
  return view;
}
