import { getFloorMarkers } from "./utils.js";
import { planLabel } from "./wayfinding-labels.js";

// Two SVG arrows may represent the same landing. Collapse them only in
// result lists. Every original ID still works in old links and saved places.
export function distinctStairLandings(records) {
  const seenLandings = new Set();
  return records.filter((item) => {
    if (item.campusId !== "mp-1" || item.kind !== "stairs" || !item.shaftId)
      return true;
    const key = item.floorId + ":" + item.shaftId;
    if (seenLandings.has(key)) return false;
    seenLandings.add(key);
    return true;
  });
}

// Discover landings without adding them to the destination or routing index.
// В-78 has named/photo-backed results. Paired МП-1 symbols share a landing.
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
  const items = distinctStairLandings(stairs).map((item) => {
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
    if (!item.towerLanding && (!count || count < 2)) return item;
    const position = (positions.get(item.floorId) || 0) + 1;
    positions.set(item.floorId, position);
    if (
      item.campusId === "mp-1" &&
      item.restrictedExit === 5 &&
      item.shaftId === "Б2"
    )
      return {
        ...item,
        searchSummary: item.searchSummary + " · выход у Б-504 на снимке заперт",
      };
    if (item.campusId === "mp-1" && !item.shaftId && item.entranceLandmark) {
      return {
        ...item,
        searchSummary:
          item.searchSummary + " · только ориентир, переход не подтверждён",
      };
    }
    if (item.towerLanding || item.localLanding)
      return {
        ...item,
        searchSummary:
          item.searchSummary +
          (item.siteLocation ? " · " + item.siteLocation : "") +
          (item.unverifiedExitLevel
            ? " · выход на " + item.unverifiedExitLevel + " этаже уточняется"
            : ""),
      };
    return {
      ...item,
      searchSummary: item.searchSummary + ` · ${position} из ${count} на плане`,
    };
  });
}
