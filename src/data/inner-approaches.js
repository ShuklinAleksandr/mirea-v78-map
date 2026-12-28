// An area can be the vestibule of one numbered suite without being a
// separate entry in the room catalogue. Validate the entire branch against
// the source graph. The generator checks both sides of every mapped opening.
import entries from "./inner-approaches.json" with { type: "json" };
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
      !group.links.every((link) => {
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
    exits[outside.inner] = outside;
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

const annex201 = "v-86--floor-4--4f8";
const isAnnex201 = (graph, id) =>
  id === annex201 &&
  graph.innerApproaches?.links[id]?.door === "v-86--floor-4--4fi";

// At the shared interior door the alternative "walk" would start and end
// at the same corridor marker. It contains no mapped part of the trip.
export function innerRoomGap(known, from, to, start, end) {
  const outer = "v-86--floor-4--4fi";
  const marker =
    from === annex201 && to === outer
      ? start
      : to === annex201 && from === outer
        ? end
        : null;
  if (marker?.via !== outer || marker.edge !== "v-86:edge:3842") return;
  return {
    ...known,
    reason: "only-unmapped-leg",
    message:
      "Проход между комнатами О-201 сейчас недоступен для этого маршрута. Уточните доступ у сотрудников.",
  };
}

export function innerRoomLabel(graph, id) {
  if (isAnnex201(graph, id)) return "О-201 · внутренняя комната";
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
    const [a, b] = entrance.nodes;
    const at = nodes.findIndex(
      (n, i) =>
        n.id === (arrive ? a : b) && nodes[i + 1]?.id === (arrive ? b : a),
    );
    if (at < 0) continue;
    // From inside, announce the outer room on entering it, not after
    // leaving. A door already passed cannot be used as a turn cue.
    let index = at;
    if (!arrive) {
      while (index > 0 && nodes[index - 1].areaId === link.door) index--;
      if (index > 0) index--;
    }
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
    if (isAnnex201(graph, area))
      text = arrive
        ? "войдите в О-201. Внутренняя дверь справа"
        : "пройдите через основную аудиторию О-201 в общий коридор";
    if (turn) turn.text += " и " + text;
    else
      steps.push({
        kind: "walk",
        floorId,
        environment: "indoor",
        position,
        text: text[0].toUpperCase() + text.slice(1),
      });
  }
  return steps.sort(
    (a, b) => points.indexOf(a.position) - points.indexOf(b.position),
  );
}
