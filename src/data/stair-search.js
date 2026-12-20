import { getFloorMarkers } from "./utils.js";
import { planLabel } from "./wayfinding-labels.js";

// Discover landings without adding them to the destination or routing index.
// В-78 has named/photo-backed results and МП-1 only has schematic symbols.
// On В-86 and С-20 a landing is a group of original graph transitions.
export function stairSearchRecords(index, floors = [], campusId) {
  const plans = new Map(
    floors.filter((f) => f.campusId === campusId).map((f) => [f.id, f]),
  );
  const stairs =
    campusId === "v-86" || campusId === "s-20"
      ? [...plans.values()].flatMap((floor) =>
          getFloorMarkers(floor).filter(
            (item) => item.kind === "stairs" && item.targets.length,
          ),
        )
      : index.filter(
          (item) => item.kind === "stairs" && item.campusId === campusId,
        );
  if (campusId === "v-78") return stairs;
  const counts = new Map();
  const positions = new Map();
  const items = stairs.map((item) => {
    const floor = plans.get(item.floorId);
    if (!floor) return item;
    const stops = [...new Set((item.targets || []).map((t) => t.floorId))]
      .filter((id) => id !== floor.id && plans.has(id))
      .map((id) => plans.get(id))
      .sort((a, b) => a.level - b.level);
    const searchSummary =
      planLabel(floor) +
      (stops.length ? " → " + stops.map((f) => planLabel(f)).join(", ") : "");
    counts.set(floor.id, (counts.get(floor.id) || 0) + 1);
    return { ...item, searchSummary };
  });
  return items.map((item) => {
    const count = counts.get(item.floorId);
    if (!count || count < 2) return item;
    const position = (positions.get(item.floorId) || 0) + 1;
    positions.set(item.floorId, position);
    return {
      ...item,
      searchSummary: item.searchSummary + ` · ${position} из ${count} на плане`,
    };
  });
}
