// An area can be the vestibule of one numbered suite without being a
// separate entry in the room catalogue. Validate the entire branch against
// the source graph. The generator checks both sides of every mapped opening.
import entries from "./inner-approaches.json" with { type: "json" };
import { branchCrossing } from "./itht-branches.js";
import { suiteCrossing, stromynkaSuiteLabel } from "./stromynka-suites.js";
import { ithtSuiteLabel, ithtSuiteCue } from "./itht-suites.js";
const views = new WeakMap();

export function withInnerApproaches(graph) {
  if (
    !graph ||
    graph.innerApproaches ||
    graph.units !== "meters" ||
    !graph.rooms ||
    !graph.edges ||
    !graph.nodes
  )
    return graph;
  if (views.has(graph)) return views.get(graph);
  const groups = entries.filter(
    (g) =>
      g.campus === graph.campusId &&
      g.geometry === graph.source?.geometrySha256?.[g.floor],
  );
  if (!groups.length) return graph;
  const links = {},
    exits = {};
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const edges = new Map(graph.edges.map((e) => [e.id, e]));
  for (const group of groups) {
    if (
      !Object.entries(group.labels).every(([id, label]) => {
        const room = graph.rooms[id];
        return (
          room?.label === label &&
          room.floorId === group.floor &&
          !room.entranceVia
        );
      })
    )
      continue;
    if (
      ![...group.links, ...(group.alternatives || [])].every((link) => {
        if (link.outerLabel) {
          const adjacent = graph.rooms[link.outer];
          if (
            adjacent?.label !== link.outerLabel ||
            adjacent.kind !== "room" ||
            adjacent.floorId !== group.floor
          )
            return false;
        }
        const edge = edges.get(link.edge);
        if (
          edge?.kind !== "door" ||
          !edge.bidirectional ||
          !edge.eligible ||
          (!group.labels[link.inner] && graph.rooms[link.inner])
        )
          return false;
        return link.nodes.every((id, i) => {
          const n = nodes.get(id);
          return (
            (id === edge.from || id === edge.to) &&
            n?.floorId === group.floor &&
            n.kind === "door" &&
            n.areaId === (i ? link.inner : link.outer) &&
            n.position?.length === 2 &&
            link.points[i].every((v, k) => Math.abs(n.position[k] - v) < 1e-6)
          );
        });
      })
    )
      continue;
    const [outside, ...inside] = group.links;
    exits[outside.inner] = group.alternatives
      ? { ...outside, alternatives: group.alternatives }
      : outside;
    for (const item of inside)
      links[item.inner] = {
        entranceVia: item.outer,
        entranceEdge: item.edge,
        door: outside.inner,
        outerEdge: outside.edge,
      };
  }
  const view = Object.keys(links).length
    ? { ...graph, innerApproaches: { links, exits } }
    : graph;
  views.set(graph, view);
  return view;
}

// Never detour via the corridor when a blocked internal doorway is
// the only missing part between endpoints in the same suite.
export function innerRoomGap(graph, known, from, to, start, end) {
  const links = graph.innerApproaches?.links;
  if (!links || !["v-86", "s-20"].includes(graph.campusId)) return;
  // A part with no plotted door can still share a corridor landmark
  // with the named suite. Avoid a "route" between two copies of that pin.
  const entrance = (id, marker) => {
    if (links[id]) return links[id].door;
    if (
      marker &&
      graph.innerApproaches.exits[marker.via]?.edge === marker.edge &&
      graph.rooms[id]?.label === graph.rooms[marker.via]?.label
    )
      return marker.via;
    return id;
  };
  const [a, b] = [entrance(from, start), entrance(to, end)];
  if (a !== b || !graph.innerApproaches.exits[a]) return;
  const outer = graph.rooms[a].label.replace(/[()]/g, "");
  return {
    ...known,
    reason: "only-unmapped-leg",
    message: `Проход между комнатами ${outer} сейчас недоступен для этого маршрута. Уточните доступ у сотрудников.`,
  };
}

export function innerRoomLabel(graph, id) {
  return stromynkaSuiteLabel(graph, id) ?? ithtSuiteLabel(graph, id);
}

// The standard two-metre turn window can span an entire vestibule.
// Resolve these short approaches on either side of the door separately.
function corner(points, i) {
  if (i <= 0 || i + 1 >= points.length) return;
  const [x, z] = points[i],
    [u, v] = points[i - 1],
    [a, b] = points[i + 1];
  if (Math.hypot(x - u, z - v) < 0.15 || Math.hypot(a - x, b - z) < 0.15)
    return;
  const angle = Math.atan2(
    (x - u) * (b - z) - (z - v) * (a - x),
    (x - u) * (a - x) + (z - v) * (b - z),
  );
  if (Math.abs(angle) < Math.PI / 4 || Math.abs(angle) > Math.PI * 0.9) return;
  return angle > 0 ? "right" : "left";
}
function corridorExit(steps, { floorId, points }, index) {
  const direction = corner(points, index);
  if (!direction) return;
  const position = points[index];
  // A close following junction may already carry its own turn cue.
  if (
    steps.some(
      (s) =>
        s.kind === "turn" &&
        Math.hypot(s.position[0] - position[0], s.position[1] - position[1]) <
          0.9,
    )
  )
    return;
  steps.push({
    kind: "turn",
    floorId,
    direction,
    environment: "indoor",
    position,
    text:
      direction === "right"
        ? "В коридоре поверните направо"
        : "В коридоре поверните налево",
  });
}

// Name the actual suite entrance only when crossed. Neighbouring internal
// doors do not require a needless trip back through the outer opening.
export function innerApproachDirections(graph, segment, steps, fromId, toId) {
  const access = graph.innerApproaches;
  if (!access) return;
  const { nodes, points, floorId } = segment;
  for (const [id, arrive] of [
    [fromId, false],
    [toId, true],
  ]) {
    const area = graph.rooms[id]?.originAreaId || id;
    const link = access.links[area];
    if (!link) continue;
    const entrance = access.exits[link.door];
    const room = graph.rooms[link.door];
    if (room?.floorId !== floorId) continue;
    // С-607 has two public-facing doors on the same corridor.
    const options = entrance.alternatives
      ? [entrance, ...entrance.alternatives]
      : [entrance];
    // When the adjoining room is an endpoint, that side of its door
    // has been clipped to the midpoint. Require both original identifiers.
    const match = (n, side, other) =>
      n?.id === side ||
      (n?.kind === "door" &&
        n.sourceNodeIds?.includes(side) &&
        n.sourceNodeIds.includes(other));
    let crossing;
    const at = nodes.findIndex((n, i) => {
      crossing = options.find(
        ({ nodes: [a, b] }) =>
          match(n, arrive ? a : b, arrive ? b : a) &&
          match(nodes[i + 1], arrive ? b : a, arrive ? a : b),
      );
      return !!crossing;
    });
    if (at < 0) continue;
    // From inside, announce the outer room on entering it, not after
    // leaving. A door already passed cannot be used as a turn cue.
    let index = at;
    if (!arrive) {
      while (index > 0 && nodes[index - 1].areaId === link.door) index--;
      if (index > 0) index--;
    }
    if (
      graph.campusId === "s-20" &&
      suiteCrossing(segment, steps, area, entrance, arrive, at, index)
    )
      continue;
    const position = points[index];
    const turn = steps.find(
      (s) =>
        s.kind === "turn" &&
        Math.hypot(s.position[0] - position[0], s.position[1] - position[1]) <
          0.85,
    );
    let text = arrive
      ? "войдите в " + room.label
      : "пройдите через " + room.label + " в общий коридор";
    text = ithtSuiteCue(area, room.label, arrive, crossing?.edge) || text;
    if (turn && graph.campusId === "v-86") {
      const pivot = arrive ? index : index + 1;
      const direction = corner(points, pivot);
      turn.position = points[pivot];
      if (!direction) {
        turn.kind = "walk";
        delete turn.direction;
        turn.text = text[0].toUpperCase() + text.slice(1);
      } else {
        turn.direction = direction;
        turn.text =
          (direction === "right" ? "Поверните направо" : "Поверните налево") +
          " и " +
          text;
      }
    } else if (turn) turn.text += " и " + text;
    else
      steps.push({
        kind: "walk",
        floorId,
        environment: "indoor",
        position,
        text: text[0].toUpperCase() + text.slice(1),
      });
    if (!arrive && graph.campusId === "v-86" && !crossing.outerLabel)
      corridorExit(steps, segment, at + 1);
  }
  branchCrossing(graph, segment, steps, fromId, toId);
  return steps.sort(
    (a, b) => points.indexOf(a.position) - points.indexOf(b.position),
  );
}
