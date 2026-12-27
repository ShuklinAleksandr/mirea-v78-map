// The only new openings allowed here have two matching polygons, a
// reviewed break on a second plan and clear connectors on the same side.
// Rebuild outside the client with scripts/vr-audit/openings.py.
import reviewed from "./observed-doors.json" with { type: "json" };
import { planOutlineKey } from "./plan-guard.js";

const plans = new WeakMap(),
  graphs = new WeakMap();
const near = (p, q) =>
  p?.length === 2 &&
  q?.length === 2 &&
  Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.00001;
const sourceId = (room) => "observed-door:" + room;
const edgeId = (room) => "edge:" + sourceId(room);

export function withObservedDoors(floor) {
  const fit = reviewed[floor?.id];
  if (
    !fit ||
    floor.observedDoors ||
    floor.units !== "meters" ||
    floor.id !== floor.campusId + "-floor" + floor.level ||
    floor.source?.svgSha256 !== fit.svg ||
    !floor.polygons ||
    !floor.doors ||
    !floor.walls
  )
    return floor;
  if (plans.has(floor)) return plans.get(floor);
  const areas = new Map(floor.polygons.map((p) => [p.id, p]));
  const valid = (key) => planOutlineKey(areas.get(key)) === fit.outlines[key];
  const replace = new Map(),
    add = [],
    suites = new Set(),
    applied = [];
  for (const d of fit.doors) {
    if (
      !valid(d.room) ||
      !valid(d.outer) ||
      areas.get(d.room).label !== d.label
    )
      continue;
    const matches = floor.walls.filter(
      (w) =>
        w.source === "source-svg-boundary" &&
        near(w.a, d.wall[0]) &&
        near(w.b, d.wall[1]),
    );
    if (
      matches.length !== 1 ||
      floor.doors.some((o) => o.id === sourceId(d.room))
    )
      continue;
    const w = matches[0],
      [a, b] = d.opening;
    replace.set(w, [
      { ...w, b: a },
      { ...w, a: b },
    ]);
    add.push({
      id: sourceId(d.room),
      a,
      b,
      source: "registered-plan-opening",
      confidence: "plan-position-approximate",
      roomId: d.room,
      outerAreaId: d.outer,
    });
    applied.push(d.room);
    if (d.via) suites.add(d.outer);
  }
  if (!add.length) return floor;
  const view = {
    ...floor,
    walls: floor.walls.flatMap((w) => replace.get(w) || [w]),
    doors: [...floor.doors, ...add],
    polygons: floor.polygons.map((p) =>
      suites.has(p.id) ? { ...p, sharedEntranceHall: true } : p,
    ),
    observedDoors: applied,
  };
  plans.set(floor, view);
  return view;
}

// Walking floors can arrive independently from the routing graph. A
// superseded drawing must not let a path cross a now-continuous wall.
export function observedDoorOptions(graph, options) {
  if (!graph.observedDoorAccess?.length) return options;
  let closed;
  for (const list of [options.floors, options.walkingFloors]) {
    if (!list?.length) continue;
    for (const floor of list) {
      const fit = reviewed[floor?.id];
      if (!fit || floor.campusId !== graph.campusId) continue;
      const view = withObservedDoors(floor);
      for (const d of fit.doors) {
        if (view.observedDoors?.includes(d.room)) continue;
        closed ??= new Set(options.blockedEdgeIds || []);
        closed.add(edgeId(d.room));
      }
    }
  }
  return closed ? { ...options, blockedEdgeIds: [...closed] } : options;
}

function corridor(a, b, key, index) {
  const length = Math.hypot(
    a.position[0] - b.position[0],
    a.position[1] - b.position[1],
  );
  return {
    id: key + ":" + index,
    from: a.id,
    to: b.id,
    kind: "corridor",
    bidirectional: true,
    distanceMeters: length,
    cost: length,
    eligible: true,
    sourceId: null,
    preserveShape: true,
    geometrySource: "registered-plan-opening",
  };
}
function portal(d, side, area, reference) {
  const key = sourceId(d.room);
  return {
    id: key + ":" + side,
    position: d[side],
    areaId: area,
    roomId: null,
    kind: side === "via" ? "waypoint" : "door",
    floorId: reference.floorId,
    sourceLevel: reference.sourceLevel,
    building: reference.building,
    physicalLevel: reference.physicalLevel,
    geometrySource: "registered-plan-opening",
  };
}
export function withObservedAccess(graph) {
  if (
    graph?.units !== "meters" ||
    !graph.rooms ||
    !graph.nodes ||
    !graph.edges ||
    graph.observedDoorAccess
  )
    return graph;
  if (graphs.has(graph)) return graphs.get(graph);
  const floors = Object.entries(reviewed).filter(
    ([id, f]) =>
      id.startsWith(graph.campusId + "-floor") &&
      graph.source?.geometrySha256?.[id] === f.geometry,
  );
  if (!floors.length) return graph;
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const attached = new Set();
  for (const e of graph.edges) {
    // A changed floor or an existing door (including a closure) takes
    // precedence over an old plan observation.
    if (e.kind !== "door") continue;
    attached.add(nodes.get(e.from)?.areaId);
    attached.add(nodes.get(e.to)?.areaId);
  }
  const rooms = { ...graph.rooms },
    extra = [],
    edges = [],
    applied = [],
    bends = new Map();
  for (const [id, fit] of floors)
    for (const d of fit.doors) {
      const room = rooms[d.room],
        suite = rooms[d.outer];
      if (
        room?.floorId !== id ||
        room.label !== d.label ||
        room.nodeId !== d.connect[0] ||
        room.entranceEdge ||
        attached.has(d.room) ||
        Boolean(d.via) !== Boolean(suite) ||
        (suite &&
          (suite.floorId !== id ||
            suite.building !== room.building ||
            suite.physicalLevel !== room.physicalLevel))
      )
        continue;
      const refs = d.connect.map((key) => nodes.get(key));
      if (
        !refs.every(
          (n, i) =>
            n?.areaId === (i ? d.outer : d.room) &&
            n.floorId === id &&
            near(n.position, fit.nodes[n.id]),
        )
      )
        continue;
      const [anchor, ...outside] = refs;
      if (
        anchor.building !== room.building ||
        anchor.physicalLevel !== room.physicalLevel ||
        (d.via && outside.filter((n) => n.kind === "door").length !== 1)
      )
        continue;
      const inner = portal(d, "inner", d.room, anchor),
        hall = portal(d, "hall", d.outer, anchor);
      const key = edgeId(d.room);
      const link = (a, b) => edges.push(corridor(a, b, key, serial++));
      let serial = 0;
      extra.push(inner, hall);
      link(anchor, inner);
      const door = {
        ...corridor(inner, hall, key, 0),
        id: key,
        kind: "door",
        sourceId: sourceId(d.room),
      };
      edges.push(door);
      applied.push(d.room);
      let approach = hall;
      if (d.via) {
        const entry = outside.find((n) => n.kind === "door");
        // A route that starts at a named suite begins just inside its
        // public entrance, not at a desk or the centre of its bounding box.
        rooms[d.outer] = {
          ...suite,
          nodeId: entry.id,
          sharedEntranceHall: true,
        };
        rooms[d.room] = {
          ...room,
          entranceVia: d.outer,
          entranceEdge: key,
          observedDoor: true,
        };
        approach = portal(d, "via", d.outer, anchor);
        extra.push(approach);
        link(hall, approach);
        const earlier = bends.get(d.outer) || [];
        for (const other of earlier) link(other, approach);
        bends.set(d.outer, [...earlier, approach]);
      } else rooms[d.room] = { ...room, observedDoor: true };
      for (const n of outside) link(approach, n);
    }
  if (!applied.length) return graph;
  const view = {
    ...graph,
    nodes: [...graph.nodes, ...extra],
    edges: [...graph.edges, ...edges],
    rooms,
    observedDoorAccess: applied,
  };
  graphs.set(graph, view);
  return view;
}

// Instructions at the common entrance are valid only when it is actually
// crossed. From one office to the next the side depends on travel direction.
export function suiteInstructions(graph, segment, steps, fromId, toId) {
  const child = graph.rooms[toId];
  const parent = child?.observedDoor && graph.rooms[child.entranceVia];
  if (
    !parent?.sharedEntranceHall ||
    segment.floorId !== parent.floorId ||
    fromId === child.entranceVia
  )
    return steps;
  const i = segment.nodes.findIndex((n) => n.id === parent.nodeId);
  if (i < 1 || segment.nodes[i - 1].areaId === child.entranceVia) return steps;
  const p = segment.nodes[i].position;
  const turn = steps.find(
    (s) =>
      s.kind === "turn" &&
      Math.hypot(s.position[0] - p[0], s.position[1] - p[1]) < 0.7,
  );
  const target =
    child.entranceVia === "v-78--floor-3--cvi"
      ? ". Дверь " + child.label + " слева"
      : "";
  if (turn) turn.text += " и войдите в " + parent.label + target;
  else
    steps.push({
      kind: "walk",
      environment: "indoor",
      floorId: parent.floorId,
      position: p,
      text: "Войдите в " + parent.label + target,
    });
  return steps.sort(
    (a, b) =>
      segment.points.indexOf(a.position) - segment.points.indexOf(b.position),
  );
}
