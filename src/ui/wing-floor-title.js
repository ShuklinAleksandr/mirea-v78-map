import { wingPassages } from "../data/wing-passages.js";
import { wingStops } from "../data/wing-stops.js";

// One source sheet represents both A2 and the third floor of four wings.
// A route via И may visit the sheet twice. Use only crossings actually
// inside this segment, in travel order. This label never splits the path
// or changes the floor selector's behaviour.
export function wingFloorTitle(route, segment) {
  if (
    route?.campusId !== "v-78" ||
    segment?.floorId !== "v-78-floor2" ||
    !segment.nodes?.length
  )
    return null;
  const labels = [];
  function append(building, level) {
    const value = building + "·" + level;
    if (labels.at(-1) !== value) labels.push(value);
  }
  function endpoint(place, node) {
    if (place?.endpointKind !== "passage") return;
    const stop = wingStops.find(
      (p) =>
        p.id === place.roomId &&
        p.approach.node === node.id &&
        p.approach.area === node.areaId,
    );
    if (stop) append(stop.building, stop.physicalLevel);
  }
  endpoint(route.start, segment.nodes[0]);
  for (const s of route.steps || []) {
    const cue = s.wingPassage;
    if (!cue || s.floorId !== segment.floorId) continue;
    const link = wingPassages.find((p) => p.id === cue.id);
    if (!link) continue;
    const [from, to] =
      cue.to === link.wing ? [link.a, link.b] : [link.b, link.a];
    if (
      cue.to !== to.building ||
      cue.physicalLevel !== to.physicalLevel ||
      (cue.from && cue.from !== from.building)
    )
      continue;
    const i = segment.nodes.findIndex(
      (n) => n.id === to.inner && n.areaId === link.id,
    );
    if (i < 0 || segment.nodes[i + 1]?.id !== to.outer) continue;
    if (cue.from) append(from.building, from.physicalLevel);
    else if (!labels.length) labels.push("Переход");
    append(to.building, to.physicalLevel);
  }
  endpoint(route.end, segment.nodes.at(-1));
  return labels.length ? labels.join(" → ") : null;
}
