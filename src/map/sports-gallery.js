import polygonClipping from "polygon-clipping";
import { D_PLAN, sportsGallery } from "../data/sports-passage.js";

const views = new WeakMap();

// Use the existing roof, glazing and weather meshes. The gallery must stay out
// of the road filter: the road under the raised end remains driveable.
export function sportsGalleryExterior(data, d) {
  if (
    !data ||
    d?.id !== D_PLAN ||
    !d.sportsPassage ||
    data.units !== "meters" ||
    !data.footprints?.length
  )
    return data;
  if (views.has(data)) return views.get(data);
  const polygon = (p) => [p.points, ...(p.holes || [])];
  const bridge = polygon(sportsGallery.plan);
  const neighbours = data.footprints.filter(
    (p) => polygonClipping.intersection(polygon(p), bridge).length,
  );
  // A new shell package may already include the bridge or have moved a wing.
  if (neighbours.length !== 2) return data;
  const merged = polygonClipping.union(...neighbours.map(polygon), bridge);
  if (merged.length !== 1) return data;
  const [[boundary, ...holes]] = merged;
  const combined = {
    points: boundary.slice(0, -1),
    holes: holes.map((r) => r.slice(0, -1)),
  };
  const shells = [sportsGallery.upper, sportsGallery.lower].map((p, i) => ({
    ...p,
    id: "v-78:sports-gallery:" + i,
    base: i ? 0 : 3.6,
    height: 3.6,
    heightStatus: "schematic",
  }));
  const view = {
    ...data,
    planFootprints: [
      ...data.footprints.filter((p) => !neighbours.includes(p)),
      combined,
    ],
    displayShells: [...(data.displayShells || data.shells || []), ...shells],
    displayFacadeBands: [
      ...(data.displayFacadeBands || data.facadeBands || []),
      ...shells.map((p) => ({
        base: p.base,
        top: p.base + p.height,
        rings: [p],
      })),
    ],
  };
  views.set(data, view);
  return view;
}
