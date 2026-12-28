// The data exporter checks every parent link against both room outlines, the
// floor-plan opening and the original graph edge. Chains run inside → outside.
const rule = (graph, id) => graph.innerApproaches?.links[id] || graph.rooms[id];
export function entranceChain(graph, roomId) {
  const chain = [];
  let id = roomId;
  while (rule(graph, id)?.entranceVia && !chain.includes(id)) {
    chain.push(id);
    id = rule(graph, id).entranceVia;
  }
  if (chain.length) chain.push(id);
  return chain;
}

// Only the two endpoint chains can use an intermediate room. A route can
// leave an origin suite or enter a destination suite, through its recorded
// door in the correct direction. It cannot cut between public corridors.
export function planEntranceAccess(graph, fromId, toId) {
  const from = entranceChain(graph, fromId);
  const to = entranceChain(graph, toId);
  if (!from.length && !to.length) return null;
  const parents = new Set([...from.slice(1), ...to.slice(1)]);
  parents.delete(fromId);
  parents.delete(toId);
  const departing = new Set(
    from.slice(0, -1).map((id) => rule(graph, id).entranceEdge),
  );
  const arriving = new Set(
    to.slice(0, -1).map((id) => rule(graph, id).entranceEdge),
  );
  function registered(id, edge) {
    const outside =
      graph.campusId === "v-86" && graph.innerApproaches?.exits[id];
    return (
      !outside ||
      edge.id === outside.edge ||
      outside.alternatives?.some((e) => e.edge === edge.id) === true
    );
  }
  return {
    parents,
    allows(a, b, edge) {
      if (a === b || (!parents.has(a) && !parents.has(b))) return true;
      if (a === null) return b === to.at(-1) && registered(b, edge);
      if (b === null) return a === from.at(-1) && registered(a, edge);
      return (
        (departing.has(edge.id) && rule(graph, a)?.entranceVia === b) ||
        (arriving.has(edge.id) && rule(graph, b)?.entranceVia === a)
      );
    },
  };
}
