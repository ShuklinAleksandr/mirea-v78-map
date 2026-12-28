import { sportsWalkingNodes } from "../src/data/sports-passage.js";
import { withSportsComplexGraph } from "../src/data/sports-complex.js";
import { withPublicStops } from "../src/data/hall-stops.js";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { findRoute, withCampusAccess } from "../src/data/routing.js";
import { findNavigationRoute } from "../src/data/entrance-route.js";
import { indexedRoomNeighbors } from "../src/data/indexed-room-neighbors.js";
import { withLibraryPassageGraph } from "../src/data/library-passage.js";
import { atNeighborDoor } from "../src/data/neighbor-door-route.js";
import { entranceHint } from "../src/data/entrance-hints.js";
import { getSurveyBlockedEdges } from "../src/data/survey-routing.js";
import { getStairBlockedEdges } from "../src/data/stair-partition-routing.js";
const out = process.argv[2] || ".native-build/route-coverage/latest";
fs.mkdirSync(out, { recursive: true });
const read = (p) => JSON.parse(fs.readFileSync(p));
const rawGraph = read("public/data/routing/v-78.json");
// Use the observed entrance, gallery and lecture-room topology seen by
// the application. The reachability oracle still contracts components
// independently of Dijkstra and validates each nearby doorway.
const sourceGraph = withSportsComplexGraph(
  withLibraryPassageGraph(withCampusAccess(rawGraph)),
);
const graph = withPublicStops(sourceGraph);
const sourceFingerprints = Object.fromEntries(
  [
    "public/data/routing/v-78.json",
    "src/map/hall-adjacency.js",
    ...[0, 1, 2, 3, 4].map(
      (n) => `public/data/campuses/v-78/v-78-floor${n}.json`,
    ),
    ...[
      "routing.js",
      "inner-approaches.js",
      "inner-approaches.json",
      "plan-entrances.js",
      "conference.js",
      "g322-routing.js",
      "e-path.js",
      "vending.js",
      "sports-complex.js",
      "sports-passage.js",
      "g309.js",
      "v78-first-floor.js",
      "v78-first-floor-routing.js",
      "v78-hall-clearance.js",
      "v78-hall-layout.js",
      "wall-openings.js",
      "lecture-entrances.js",
      "hall-adjacency.json",
      "hall-stops.js",
      "wing-stops.js",
      "wing-passages.js",
      "standard-landings.js",
      "corridor-approaches.js",
      "corridor-controls.json",
      "i-corridor-landmarks.js",
      "v316.js",
      "situation-centre.js",
      "b217.js",
      "radio-labs.js",
      "cyber-entrance.js",
      "vr-places.js",
      "room-registration.js",
      "walk-surface.js",
      "route-landmark.js",
      "route-landmarks.json",
      "route-simplification.js",
      "route-tracking-surface.js",
      "entrance-route.js",
      "indexed-room-neighbors.js",
      "neighbor-door-route.js",
      "library-passage.js",
      "library-passage-reference.json",
      "survey-routing.js",
      "stair-partition-routing.js",
      "stair-partitions.json",
    ].map((name) => `src/data/${name}`),
  ].map((path) => [
    path,
    createHash("sha256").update(fs.readFileSync(path)).digest("hex"),
  ]),
);
const floors = [0, 1, 2, 3, 4].map((n) =>
  read(`public/data/campuses/v-78/v-78-floor${n}.json`),
);
// A previous share link for a section of Г-309 opens the same classroom.
// Duplicating those aliases would create false same-node test pairs.
const rooms = Object.entries(graph.rooms)
  .filter(([, r]) => !r.aliasOf)
  .map(([id, r], index) => ({
    id,
    index,
    ...r,
  }));
const byRoom = new Map(rooms.map((r) => [r.id, r]));
const nodeIndex = new Map(graph.nodes.map((n, i) => [n.id, i]));
const publicKinds = new Set(["entrance", "circulation", "corridor", "hall"]);
const owner = graph.nodes.map((n) => {
  if (graph.innerApproaches?.links[n.areaId]) return n.areaId;
  const r = byRoom.get(n.areaId);
  return r && !publicKinds.has(r.kind) ? r.id : null;
});
const blocked = new Set([
  ...getSurveyBlockedEdges(graph),
  ...getStairBlockedEdges(graph),
]);
const eligible = graph.edges.filter(
  (e) =>
    e.eligible &&
    !blocked.has(e.id) &&
    nodeIndex.has(e.from) &&
    nodeIndex.has(e.to) &&
    Number.isFinite(e.cost) &&
    e.cost >= 0,
);
if (eligible.some((e) => !e.bidirectional))
  throw Error(
    "Directed edges require a directed SCC audit; refusing undirected shortcut",
  );
if (rooms.some((r) => !nodeIndex.has(r.nodeId)))
  throw Error("Missing room endpoint");
if (new Set(rooms.map((r) => r.nodeId)).size !== rooms.length)
  throw Error("Shared anchors need separate same-node treatment");
const parent = graph.nodes.map((_, i) => i),
  rank = new Uint8Array(parent.length);
const root = (i) => {
  while (parent[i] !== i) {
    parent[i] = parent[parent[i]];
    i = parent[i];
  }
  return i;
};
const union = (a, b) => {
  a = root(a);
  b = root(b);
  if (a === b) return;
  if (rank[a] < rank[b]) [a, b] = [b, a];
  parent[b] = a;
  if (rank[a] === rank[b]) rank[a]++;
};
for (const e of eligible) {
  const a = nodeIndex.get(e.from),
    b = nodeIndex.get(e.to);
  if (owner[a] === owner[b]) union(a, b);
}
const componentRoots = new Map(),
  components = [];
const nodeComponent = graph.nodes.map((n, i) => {
  const r = root(i);
  if (!componentRoots.has(r)) {
    componentRoots.set(r, components.length);
    components.push({
      id: components.length,
      owner: owner[i],
      nodes: [],
      neighbors: new Set(),
      publicToOwner: new Map(),
    });
  }
  const c = componentRoots.get(r);
  components[c].nodes.push(i);
  return c;
});
for (const e of eligible) {
  const a = nodeComponent[nodeIndex.get(e.from)],
    b = nodeComponent[nodeIndex.get(e.to)];
  if (a !== b) {
    components[a].neighbors.add(b);
    components[b].neighbors.add(a);
  }
}
for (const c of components)
  if (c.owner === null)
    for (const b of c.neighbors) {
      const other = components[b];
      if (!c.publicToOwner.has(other.owner))
        c.publicToOwner.set(other.owner, []);
      c.publicToOwner.get(other.owner).push(b);
    }
for (const r of rooms) r.component = nodeComponent[nodeIndex.get(r.nodeId)];
// Independent directed entrance chains on contracted source components.
const byEdge = new Map(eligible.map((edge) => [edge.id, edge]));
// A corridor behind an outer classroom can itself be restricted, even
// when it has no search entry. Every step still needs the physical door.
const entryFor = (id) => {
  const source = graph.innerApproaches?.links[id] || byRoom.get(id);
  assert.ok(source, id);
  return { ...source, id };
};
function entrancePlan(id) {
  let inner = entryFor(id);
  const visited = new Set();
  const owners = [],
    links = [];
  while (inner.entranceVia) {
    assert.ok(!visited.has(inner.id), "Entrance cycle " + inner.id);
    visited.add(inner.id);
    const edge = byEdge.get(inner.entranceEdge);
    if (!edge) break;
    const ends = [nodeIndex.get(edge.from), nodeIndex.get(edge.to)];
    if (owner[ends[0]] !== inner.id) ends.reverse();
    assert.deepEqual(
      ends.map((n) => owner[n]),
      [inner.id, inner.entranceVia],
    );
    links.push(ends.map((n) => nodeComponent[n]));
    owners.push(inner.entranceVia);
    inner = entryFor(inner.entranceVia);
  }
  return { owners, links };
}
const plans = new Map(rooms.map((room) => [room.id, entrancePlan(room.id)]));
// The venue has no certified entrance. Its confirmed approach is the
// existing public landing, not a room or a new connection to the hall.
const landingNode = nodeIndex.get("v-78:floor-1:6k0:portal:6or");
assert.equal(owner[landingNode], null);
assert.equal(graph.nodes[landingNode].kind, "stairs");
const approach = "conference-landing";
byRoom.set(approach, {
  id: approach,
  index: rooms.length,
  component: nodeComponent[landingNode],
  floorId: graph.nodes[landingNode].floorId,
});
plans.set(approach, { owners: [], links: [] });
// Contract each reviewed corridor stop to the component of its own
// source waypoint. An interior stop has both ends of a bidirectional edge
// in the same component. No new adjacency or private-room access is added.
const corridorTargets = new Map();
function registerStop(id, nodeId, area, targets) {
  const i = nodeIndex.get(nodeId);
  assert.equal(graph.nodes[i].areaId, area);
  assert.equal(graph.nodes[i].kind, "waypoint");
  assert.ok(!byRoom.has(id));
  assert.ok(!graph.rooms[area]);
  byRoom.set(id, {
    id,
    index: byRoom.size,
    component: nodeComponent[i],
    owner: owner[i],
    floorId: graph.nodes[i].floorId,
  });
  plans.set(
    id,
    owner[i] === null ? { owners: [], links: [] } : entrancePlan(owner[i]),
  );
  for (const key of targets) {
    assert.equal(byRoom.get(key).floorId, graph.nodes[i].floorId);
    corridorTargets.set(key, id);
  }
}
for (const section of read("src/data/corridor-controls.json")["v-78"]
  .sections) {
  const e = byEdge.get(section.edge);
  assert.ok(e.bidirectional && e.kind === "corridor");
  assert.equal(
    nodeComponent[nodeIndex.get(e.from)],
    nodeComponent[nodeIndex.get(e.to)],
  );
  for (const [room] of section.targets)
    registerStop("corridor:" + room, e.from, section.area, [room]);
}
for (const [id, n, area, ids] of [
  ["100", "6ix:n3", 440, ["6hn"]],
  ["101", "6ix:n33", 440, ["6hy"]],
  ["102", "6ix:n53", 440, ["6hl"]],
  ["west", "access:west-end", 446, ["6ie", "6hq", "6hg", "6h1", "6hs", "6i6"]],
  ["east", "access:east-end", 418, ["6gr", "6gt"]],
])
  registerStop(
    "v-78-i-corridor-" + id,
    "v-78:floor-1:" + n,
    "v-78-floor1-area-" + area,
    ids.map((k) => "v-78--floor-1--" + k),
  );
const width = byRoom.size;
const exactCache = new Int8Array(width * width);
const exactReach = (aId, bId) => {
  if (aId === bId) return false;
  const a = byRoom.get(aId),
    b = byRoom.get(bId);
  if (!a || !b) return false;
  const key = a.index * width + b.index;
  if (exactCache[key]) return exactCache[key] === 1;
  const startPlan = plans.get(aId),
    targetPlan = plans.get(bId);
  const startOwner = a.owner ?? aId,
    targetOwner = b.owner ?? bId;
  const allowed = [
    startOwner,
    targetOwner,
    ...startPlan.owners,
    ...targetPlan.owners,
  ];
  const extra = (id) => id !== null && id !== startOwner && id !== targetOwner;
  let ok = a.component === b.component;
  const seen = new Set([a.component]),
    queue = [a.component];
  for (let i = 0; !ok && i < queue.length; i++) {
    const c = components[queue[i]];
    const next =
      c.owner === null
        ? allowed.flatMap((id) => c.publicToOwner.get(id) || [])
        : c.neighbors;
    for (const n of next) {
      const ownerB = components[n].owner;
      if (ownerB !== null && !allowed.includes(ownerB)) continue;
      if (extra(c.owner) || extra(ownerB)) {
        const legal =
          (c.owner === null && ownerB === targetPlan.owners.at(-1)) ||
          (ownerB === null && c.owner === startPlan.owners.at(-1)) ||
          startPlan.links.some(([u, v]) => u === c.id && v === n) ||
          targetPlan.links.some(([u, v]) => v === c.id && u === n);
        if (!legal) continue;
      }
      if (n === b.component) {
        ok = true;
        break;
      }
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  exactCache[key] = exactCache[b.index * width + a.index] = ok ? 1 : -1;
  return ok;
};
// Source-component isolation exactly follows routing.js's diagnostic: all raw
// internal edges, including rejected ones, count; any raw exit prevents this label.
const rawAdj = graph.nodes.map(() => []),
  rawOutside = graph.nodes.map(() => false);
for (const e of graph.edges) {
  const a = nodeIndex.get(e.from),
    b = nodeIndex.get(e.to);
  if (a === undefined || b === undefined) continue;
  if (graph.nodes[a].areaId === graph.nodes[b].areaId) {
    rawAdj[a].push(b);
    rawAdj[b].push(a);
  } else {
    rawOutside[a] = true;
    rawOutside[b] = true;
  }
}
const isolated = new Map(),
  ownRawComponents = new Map();
for (const r of rooms) {
  const anchor = nodeIndex.get(r.nodeId),
    seen = new Set([anchor]),
    q = [anchor];
  for (let i = 0; i < q.length; i++)
    for (const n of rawAdj[q[i]])
      if (!seen.has(n)) {
        seen.add(n);
        q.push(n);
      }
  isolated.set(r.id, !q.some((n) => rawOutside[n]));
  ownRawComponents.set(r.id, seen);
}
const neighborMap = new Map(
  rooms.map((r) => [
    r.id,
    indexedRoomNeighbors(
      graph,
      r.id,
      floors.find((f) => f.id === r.floorId),
    ),
  ]),
);
const fallbackRooms = new Set(
  [...neighborMap.values()].flat().map((c) => c.roomId),
);
for (const e of eligible) {
  const a = graph.nodes[nodeIndex.get(e.from)],
    b = graph.nodes[nodeIndex.get(e.to)];
  if (
    a.areaId !== b.areaId &&
    e.kind !== "door" &&
    (fallbackRooms.has(a.areaId) || fallbackRooms.has(b.areaId))
  )
    throw Error(
      "Fallback may use a non-door exit; requires exact path validation " +
        e.id,
    );
}
const zeroDoors = new Map(
  [...fallbackRooms].map((id) => [id, Boolean(atNeighborDoor(graph, id))]),
);
const destinationResolve = (from, to) => {
  if (from === to) return null;
  if (exactReach(from, to)) return { from, to, kind: "exact" };
  const r = byRoom.get(to),
    hint = entranceHint({ id: to }),
    via = hint && byRoom.get(hint.viaRoomId);
  if (
    isolated.get(to) &&
    via &&
    via.floorId === r.floorId &&
    (from === via.id || exactReach(from, via.id))
  )
    return { from, to: via.id, kind: "parent", zero: from === via.id };
  for (const c of neighborMap.get(to) || [])
    if (
      exactReach(from, c.roomId) ||
      (from === c.roomId && zeroDoors.get(c.roomId))
    )
      return {
        from,
        to: c.roomId,
        kind: "nearby-destination",
        zeroDoor: from === c.roomId,
      };
  return null;
};
const doorResolve = (from, to) => {
  if (from === to) return null;
  const direct = destinationResolve(from, to);
  if (direct) return direct;
  for (const c of neighborMap.get(from) || []) {
    let route = destinationResolve(c.roomId, to);
    if (c.roomId === to && zeroDoors.get(c.roomId))
      route = { from: c.roomId, to, kind: "exact", zeroDoor: true };
    if (route?.zero && route.kind === "parent" && zeroDoors.get(c.roomId))
      route = { ...route, zero: false, zeroDoor: true };
    if (route && !route.zero)
      return {
        ...route,
        kind: route.kind === "exact" ? "nearby-origin" : "both-" + route.kind,
      };
  }
  return null;
};
const landmarks = read("src/data/route-landmarks.json").rooms;
const auditorium = byRoom.get("v-78--floor-1--6kc");
assert.ok(
  auditorium.label.includes("Черепаха") &&
    auditorium.floorId === byRoom.get(approach).floorId,
);
landmarks[auditorium.id] = { via: approach };
for (const r of rooms.filter((r) => r.g322)) {
  delete landmarks[r.id];
  const parent = { A1: "A", B1: "B", G: "V" }[r.g322];
  if (parent)
    landmarks[r.id] = { via: rooms.find((s) => s.g322 === parent).id };
}
for (const [id, via] of corridorTargets)
  landmarks[id] = { via, backup: landmarks[id]?.via };
// Reachability of a neighbouring door alone cannot predict *which* end
// the app should use. Check the component of the wall-facing point against
// the other endpoint without asking the app to choose its own fallback.
const knownResolve = (from, to) => {
  const door = doorResolve(from, to);
  if (!door || door.kind === "exact") return door;
  const start = door.from !== from && corridorTargets.get(from);
  const end = door.to !== to && corridorTargets.get(to);
  if (start && end && exactReach(start, end))
    return { from: start, to: end, kind: "both-landmark" };
  if (start && exactReach(start, door.to))
    return {
      from: start,
      to: door.to,
      kind: door.to === to ? "landmark-origin" : "both-landmark",
    };
  if (end && exactReach(door.from, end))
    return {
      from: door.from,
      to: end,
      kind: door.from === from ? "landmark-destination" : "both-landmark",
    };
  return door;
};
const navigationResolve = (from, to) => {
  const known = knownResolve(from, to);
  if (known || from === to) return known;
  const start = landmarks[from]?.via,
    end = landmarks[to]?.via;
  const oldStart = landmarks[from]?.backup,
    oldEnd = landmarks[to]?.backup;
  const candidates = [
    [null, end],
    [start, null],
  ];
  if (oldStart) candidates.push([oldStart, null]);
  if (oldEnd) candidates.push([null, oldEnd]);
  if (start && end) {
    candidates.push([start, end]);
    if (oldEnd) candidates.push([start, oldEnd]);
    if (oldStart) candidates.push([oldStart, end]);
    if (oldStart && oldEnd) candidates.push([oldStart, oldEnd]);
  }
  for (const [a, b] of candidates) {
    if (!a && !b) continue;
    const origin = a || from,
      destination = b || to;
    const route =
      origin === destination
        ? { from: origin, to: destination, zeroDoor: true }
        : knownResolve(origin, destination);
    if (
      route &&
      !route.zero &&
      (!a || route.from === a) &&
      (!b || route.to === b)
    )
      return {
        ...route,
        kind:
          a && b
            ? "both-landmark"
            : a
              ? "landmark-origin"
              : "landmark-destination",
      };
  }
  return null;
};
const main = rooms.find((r) => r.id === "v-78--floor-2--9yb");
const mainRows = [],
  examples = [];
let formed = 0,
  comparisons = 0;
const walking = { checkedRoutes: 0, straightenedRoutes: 0, removedVertices: 0 };
const describeFailure = (r) => {
  const own = ownRawComponents.get(r.id),
    external = [];
  for (const e of graph.edges) {
    const ai = nodeIndex.get(e.from),
      bi = nodeIndex.get(e.to);
    if (ai === undefined || bi === undefined) continue;
    const a = own.has(ai),
      b = own.has(bi);
    if (a === b) continue;
    const other = graph.nodes[a ? bi : ai];
    external.push({
      id: e.id,
      kind: e.kind,
      eligible: e.eligible,
      blocked: blocked.has(e.id),
      otherArea: other.areaId,
      otherLabel: graph.rooms[other.areaId]?.label || null,
    });
  }
  const allowed = external.filter((e) => e.eligible && !e.blocked);
  const publicExits = allowed.filter(
    (e) =>
      !graph.rooms[e.otherArea] ||
      publicKinds.has(graph.rooms[e.otherArea].kind),
  );
  return {
    reason: !external.length
      ? "no-source-exit"
      : !allowed.length
        ? "blocked-source-exit"
        : !publicExits.length
          ? "exit-only-through-another-room"
          : "separate-public-component",
    rawExitCount: external.length,
    eligibleExitCount: allowed.length,
    sourceComponentNodes: own.size,
    exits: external,
  };
};
// The walkable centreline includes intermediate points on the gallery and
// gym stairs. Validate simplification against the expanded centreline, keeping
// the independent source-edge and entrance comparisons below.
function walkingReference(route) {
  const nodes = sportsWalkingNodes(
    sourceGraph,
    route.nodes,
    route.edges,
    floors,
  );
  if (nodes === route.nodes) return route;
  const transitions = route.transitions.map(({ sourceEdgeId }) =>
    sourceGraph.edges.find((e) => e.id === sourceEdgeId),
  );
  const segments = [];
  let meters = 0;
  let previous = null;
  for (const node of nodes) {
    const edge = transitions[segments.length - 1];
    if (
      !previous ||
      node.floorId !== previous.floorId ||
      (edge &&
        ((previous.id === edge.from && node.id === edge.to) ||
          (previous.id === edge.to && node.id === edge.from)))
    ) {
      segments.push({ floorId: node.floorId, nodes: [], points: [] });
    } else
      meters += Math.hypot(
        previous.position[0] - node.position[0],
        previous.position[1] - node.position[1],
      );
    segments.at(-1).nodes.push(node);
    segments.at(-1).points.push(node.position);
    previous = node;
  }
  return { ...route, segments, horizontalDistanceMeters: meters };
}
for (const r of rooms) {
  if (r.id === main.id) {
    mainRows.push({
      ...r,
      status: "origin",
      exact: true,
      reachable: true,
      transitions: 0,
    });
    continue;
  }
  const exact = findRoute(sourceGraph, main.id, r.id),
    result = findNavigationRoute(sourceGraph, main.id, r.id, { floors }),
    predicted = navigationResolve(main.id, r.id);
  comparisons++;
  if (
    exact.ok !== exactReach(main.id, r.id) ||
    result.ok !== Boolean(predicted)
  )
    throw Error(
      `Main reachability disagrees with Dijkstra: ${r.label} (${r.id})`,
    );
  if (result.ok) {
    if (corridorTargets.has(r.id)) {
      assert.equal(predicted.to, corridorTargets.get(r.id), r.id);
      assert.equal(result.end.roomId, predicted.to, r.id);
    }
    formed++;
    const route = findNavigationRoute(sourceGraph, main.id, r.id, {
      floors,
      walkingFloors: floors,
    });
    assert.deepEqual(route.start, result.start);
    assert.deepEqual(route.end, result.end);
    const reference = walkingReference(result);
    if (reference === result)
      assert.deepEqual(route.transitions, result.transitions);
    else {
      assert.deepEqual(
        route.transitions.map((t) => t.sourceEdgeId),
        result.transitions.map((t) => t.sourceEdgeId),
      );
      for (const [index, t] of route.transitions.entries()) {
        assert.deepEqual(t.point, reference.segments[index].points.at(-1));
        assert.deepEqual(
          t.targetPoint,
          reference.segments[index + 1].points[0],
        );
      }
    }
    assert.deepEqual(
      route.edges.map((edge) => edge.id),
      result.edges.map((edge) => edge.id),
    );
    assert.equal(route.segments.length, result.segments.length);
    let removed = 0,
      meters = 0;
    for (const [index, segment] of route.segments.entries()) {
      const raw = reference.segments[index];
      assert.equal(segment.floorId, raw.floorId);
      assert.deepEqual(segment.points[0], raw.points[0]);
      assert.deepEqual(segment.points.at(-1), raw.points.at(-1));
      let cursor = 0;
      for (const [i, node] of segment.nodes.entries()) {
        while (cursor < raw.nodes.length && raw.nodes[cursor].id !== node.id)
          cursor++;
        assert.ok(cursor < raw.nodes.length);
        cursor++;
        assert.deepEqual(node.position, segment.points[i]);
        if (i)
          meters += Math.hypot(
            node.position[0] - segment.points[i - 1][0],
            node.position[1] - segment.points[i - 1][1],
          );
      }
      removed += raw.points.length - segment.points.length;
    }
    if (route.horizontalDistanceMeters != null) {
      assert.ok(Math.abs(meters - route.horizontalDistanceMeters) < 1e-6);
      assert.ok(meters <= reference.horizontalDistanceMeters + 1e-6);
    }
    walking.checkedRoutes++;
    if (removed > 0) walking.straightenedRoutes++;
    walking.removedVertices += removed;
  }
  const status =
    result.lastLeg?.kind === "hall-landmark"
      ? "landmark"
      : exact.ok
        ? "exact"
        : result.ok
          ? result.lastLeg?.kind === "inside-parent"
            ? "parent"
            : result.lastLeg?.kind === "area-landmark"
              ? "landmark"
              : "indexed-neighbor"
          : "unreachable";
  const row = {
    ...r,
    status,
    exact: exact.ok,
    reachable: result.ok,
    actualDestination: result.end?.roomId || null,
    viaLabel: result.end?.label || null,
    landmark: ["area-landmark", "hall-landmark"].includes(result.lastLeg?.kind)
      ? result.lastLeg
      : null,
    transitions: result.transitions?.length ?? null,
    sourceFloors: result.segments
      ? [...new Set(result.segments.map((s) => s.floorId))]
      : [],
    sourceFailure: exact.ok
      ? null
      : {
          code: exact.code,
          reason: exact.reason || null,
          ...describeFailure(r),
        },
  };
  mainRows.push(row);
  if (result.ok && row.sourceFloors.length >= 3 && examples.length < 12)
    examples.push({
      roomId: r.id,
      label: r.label,
      sourceFloors: row.sourceFloors,
      transitions: result.transitions.map((t) => ({
        edge: t.sourceEdgeId,
        from: t.fromFloorId,
        to: t.toFloorId,
      })),
    });
  if (comparisons % 200 === 0) console.log("main checked", comparisons);
}
const counts = {};
const perRoom = rooms.map((r) => ({
  id: r.id,
  label: r.label,
  exactOutgoing: 0,
  reachableOutgoing: 0,
  exactIncoming: 0,
  reachableIncoming: 0,
}));
let pairs = 0,
  zeroDoorWaypoints = 0,
  parentRoomInstructions = 0;
let sampleChecks = 0;
const expectedPairs = Buffer.alloc(rooms.length ** 2);
for (const a of rooms) {
  for (const b of rooms) {
    if (a.id === b.id) continue;
    pairs++;
    const exact = exactReach(a.id, b.id),
      nav = navigationResolve(a.id, b.id);
    // A real graph point in front of a landmark still needs a last
    // visual instruction. The website reports those trips as partial.
    const manual =
      a.endpointKind === "hall-landmark" || b.endpointKind === "hall-landmark";
    const key = manual && nav ? "hall-landmark" : nav?.kind || "unreachable";
    expectedPairs[a.index * rooms.length + b.index] =
      exact && !manual ? 1 : nav ? 2 : 3;
    if (nav?.zeroDoor) zeroDoorWaypoints++;
    if (nav?.zero) parentRoomInstructions++;
    counts[key] = (counts[key] || 0) + 1;
    if (exact) {
      perRoom[a.index].exactOutgoing++;
      perRoom[b.index].exactIncoming++;
    }
    if (nav) {
      perRoom[a.index].reachableOutgoing++;
      perRoom[b.index].reachableIncoming++;
    }
    if (
      (nav?.zeroDoor && !nav.kind.includes("landmark")) ||
      (a.index * rooms.length + b.index) % 12647 === 0 ||
      ((a.label === "А-177.1" || a.label === "Г-424-4") &&
        ["И-205-а", "И-200", "А-177.1", "Г-424-4"].includes(b.label))
    ) {
      const real = findNavigationRoute(sourceGraph, a.id, b.id, { floors });
      sampleChecks++;
      if (real.ok !== Boolean(nav))
        throw Error(
          `All-pairs reachability disagrees: ${a.label} -> ${b.label}`,
        );
    }
  }
  if (a.index % 250 === 0) console.log("all-pairs origins", a.index);
}
fs.writeFileSync(path.join(out, "expected-pairs.bin"), expectedPairs);
const summarize = (rows) => ({
  total: rows.length,
  ...Object.fromEntries(
    [
      "origin",
      "exact",
      "parent",
      "indexed-neighbor",
      "landmark",
      "unreachable",
    ].map((s) => [s, rows.filter((r) => r.status === s).length]),
  ),
});
const firstToFourth = [];
for (const building of ["А", "Б", "В", "Г", "Д"]) {
  const endpoints = [1, 4].map((level) =>
    mainRows.find(
      (r) =>
        r.building === building &&
        r.physicalLevel === level &&
        r.status === "exact" &&
        r.kind === "room",
    ),
  );
  if (!endpoints.every(Boolean)) continue;
  for (const [from, to] of [endpoints, [...endpoints].reverse()]) {
    const result = findRoute(sourceGraph, from.id, to.id);
    if (!result.ok || result.transitions.length < 3)
      throw Error(`First-to-fourth route failed: ${from.label} → ${to.label}`);
    firstToFourth.push({
      from: from.label,
      to: to.label,
      fromId: from.id,
      toId: to.id,
      sourceFloors: result.segments.map((s) => s.floorId),
      transitionEdges: result.transitions.map((t) => t.sourceEdgeId),
    });
  }
}
const summary = {
  checkedAt: new Date().toISOString(),
  walkingGeometryFromMain: walking,
  sourceFingerprints,
  graphOverlay: {
    id: graph.userConfirmedLibraryPassage?.id || null,
    originalNodes: rawGraph.nodes.length,
    originalEdges: rawGraph.edges.length,
    addedNodes: graph.nodes.length - rawGraph.nodes.length,
    addedEdges: graph.edges.length - rawGraph.edges.length,
    addedEdgeSource: "library, sport, classroom entrances and public landmarks",
  },
  scope: {
    allNamedPlaces: rooms.length,
    kindRoom: rooms.filter((r) => r.kind === "room").length,
    numberedRoom: rooms.filter(
      (r) => r.kind === "room" && /^[А-ЯЁ]-\d/u.test(r.label),
    ).length,
    orderedDistinctPairs: pairs,
  },
  method: {
    allPairs:
      "Component reachability with public areas, origin and target, and directed source doorway chains for their reviewed inner entrances. Fallback candidates independently validate shared wall and every candidate external eligible edge is a source door. Zero-door waypoints checked separately through atNeighborDoor; these are not physical links between indexed rooms. Unrelated rooms remain excluded.",
    compressedComponents: components.length,
    publicComponents: components.filter((c) => c.owner === null).length,
    eligibleEdges: eligible.length,
    excludedEdges: graph.edges.length - eligible.length,
    dijkstraMainComparisons: comparisons,
    dijkstraPairSampleChecks: sampleChecks,
    formedRoutesFromMain: formed,
    firstToFourthDijkstraChecks: firstToFourth.length,
  },
  mainEntrance: {
    id: main.id,
    label: main.label,
    allPlaces: summarize(mainRows),
    kindRoom: summarize(mainRows.filter((r) => r.kind === "room")),
    numberedRooms: summarize(
      mainRows.filter((r) => r.kind === "room" && /^[А-ЯЁ]-\d/u.test(r.label)),
    ),
  },
  allPairs: counts,
  zeroLengthResults: { zeroDoorWaypoints, parentRoomInstructions },
  noExternalReachability: {
    outgoingZero: perRoom
      .filter((r) => r.reachableOutgoing === 0)
      .map((r) => r.id),
    incomingZero: perRoom
      .filter((r) => r.reachableIncoming === 0)
      .map((r) => r.id),
  },
  multiFloorExamples: examples,
  firstToFourth,
  perBuilding: Object.fromEntries(
    [...new Set(rooms.map((r) => r.building || "?"))].map((b) => [
      b,
      summarize(mainRows.filter((r) => (r.building || "?") === b)),
    ]),
  ),
};
fs.writeFileSync(out + "/summary.json", JSON.stringify(summary, null, 2));
fs.writeFileSync(
  out + "/rooms.json",
  JSON.stringify(
    mainRows.map((r, i) => ({ ...r, pairReachability: perRoom[i] })),
    null,
    2,
  ),
);
fs.writeFileSync(
  out + "/components.json",
  JSON.stringify(
    components.map((c) => ({
      id: c.id,
      owner: c.owner,
      nodes: c.nodes.length,
      floors: [...new Set(c.nodes.map((n) => graph.nodes[n].floorId))],
      neighborComponents: [...c.neighbors],
      namedRooms: rooms
        .filter((r) => r.component === c.id)
        .map((r) => ({ id: r.id, label: r.label })),
    })),
    null,
    2,
  ),
);
const csv = (rows) => {
  const fields = [
    "id",
    "label",
    "building",
    "physicalLevel",
    "floorId",
    "kind",
    "status",
    "viaLabel",
    "reason",
    "rawExitCount",
    "eligibleExitCount",
    "sourceComponentNodes",
    "exactOutgoing",
    "reachableOutgoing",
    "exactIncoming",
    "reachableIncoming",
  ];
  return (
    "\uFEFF" +
    fields.join(",") +
    "\n" +
    rows
      .map((r) => {
        const rr = { ...r, ...(r.sourceFailure || {}), ...perRoom[r.index] };
        return fields
          .map((k) => '"' + String(rr[k] ?? "").replaceAll('"', '""') + '"')
          .join(",");
      })
      .join("\n") +
    "\n"
  );
};
fs.writeFileSync(out + "/all-places.csv", csv(mainRows));
fs.writeFileSync(
  out + "/unreachable-from-main.csv",
  csv(mainRows.filter((r) => r.status === "unreachable")),
);
console.log(JSON.stringify(summary, null, 2));
