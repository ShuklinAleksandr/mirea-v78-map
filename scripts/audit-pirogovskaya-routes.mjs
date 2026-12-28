// Exhaustive regression audit for the non-metric plans. Run explicitly after
// changes to the archive, path review, shortest path or turn instructions.
import { readFileSync } from "node:fs";
import { findRoute } from "../src/data/routing.js";
import { withCheckpointCues } from "../src/data/checkpoint-cues.js";

const graph = JSON.parse(
  readFileSync(new URL("../public/data/routing/mp-1.json", import.meta.url)),
);
const index = new Map(graph.nodes.map((node, id) => [node.id, id]));
// Independent reference costs. This deliberately does not import any
// adjacency, endpoint or path reconstruction code from the application.
// The source labels the basement −1 and the ground floor 1.
const order = (level) => (level === -1 ? 0 : level);
const n = index.size;
// Floyd–Warshall, once for actual cost, once for the previous weight
// and once with unit vertical, zero horizontal costs. Count crossings
// separately, so a cheaper path with extra stairs is a failing result.
function reference(tariff) {
  const costs = Array.from({ length: n }, (_, i) => {
    const row = new Float64Array(n).fill(Infinity);
    row[i] = 0;
    return row;
  });
  const steps = Array.from({ length: n }, () => new Uint16Array(n));
  const add = (a, b, edge) => {
    const stair = edge.kind === "stairs";
    const weight = stair ? (tariff ?? edge.cost) : tariff === 1 ? 0 : edge.cost;
    if (weight >= costs[a][b]) return;
    costs[a][b] = weight;
    steps[a][b] = Number(stair);
  };
  for (const edge of graph.edges) {
    if (!edge.eligible) continue;
    const a = index.get(edge.from),
      b = index.get(edge.to);
    add(a, b, edge);
    if (edge.bidirectional) add(b, a, edge);
  }
  for (let k = 0; k < n; k++) {
    const tail = costs[k],
      more = steps[k];
    for (let i = 0; i < n; i++) {
      const row = costs[i],
        prefix = row[k],
        flights = steps[i],
        count = flights[k];
      if (!Number.isFinite(prefix)) continue;
      for (let j = 0; j < n; j++) {
        const total = prefix + tail[j];
        if (row[j] > total) {
          row[j] = total;
          flights[j] = count + more[j];
        }
      }
    }
  }
  return { costs, steps };
}
const { costs, steps } = reference();
const old = reference(16);
const minSteps = reference(1).costs;
let extraNodePairs = 0;
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++)
    if (steps[i][j] > minSteps[i][j]) extraNodePairs++;

const places = Object.entries(graph.rooms);
const stops = new Map(
  places.map(([id, r]) => [
    id,
    (r.thresholds || r.suiteOptions)?.map((t) => t.nodeId) || [r.nodeId],
  ]),
);
const entrances = new Set(),
  exits = new Set();
const counts = {
  places: places.length,
  identical: 0,
  directed: 0,
  sameApproach: 0,
  corridorOrLanding: 0,
  includesLandmark: 0,
  viaPassage: 0,
  multiLevel: 0,
  minimumChanges: 0,
  oldExtraPairs: 0,
  oldUnnecessaryFloorChanges: 0,
  oldCouldStayOnFloor: 0,
  sameFloorDetours: 0,
  extraNodePairs,
  instructions: 0,
  roomTurns: 0,
  stairTurns: 0,
  roomCheckpoints: 0,
  errors: 0,
};
// Compare the actual on-screen hints to the review sheet. In particular
// check the *joint*, not just that a room of this number exists somewhere.
const printed = new Map(
  readFileSync(new URL("./mp1-thresholds.tsv", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((row) => {
      const [sheet, stroke, label, , x, z, u, v] = row.split("\t");
      return [
        "mp-1-floor" + sheet + "-area-" + stroke,
        { label, at: [+x, +z], stop: [+u, +v] },
      ];
    }),
);
const near = (a, b) => a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4;
function checkCue(r, s) {
  const c = s.planCue,
    place = graph.rooms[c.roomId];
  const section = r.segments[s.checkpoint.sectionIndex];
  const i = section.nodes.findIndex((n) => n.id === c.nodeId);
  const at = section.nodes[i];
  if (
    !at ||
    at.floorId !== s.floorId ||
    place.floorId !== s.floorId ||
    !near(at.position, c.position) ||
    !s.text.includes(c.label)
  )
    return "wrong landmark or visit";
  if (!c.stroke) {
    if (
      at.kind !== "landing" ||
      at.landmark !== c.label ||
      place.nodeId !== at.id ||
      !r.transitions.some(
        (t) =>
          t.fromFloorId === s.floorId &&
          near(t.point, at.position) &&
          t.sourceEdgeId !== "mp-1:e468",
      )
    )
      return "wrong staircase cue";
    counts.stairTurns++;
    return;
  }
  const mark = printed.get(c.stroke);
  const threshold = place.thresholds?.find((m) => m.stroke === c.stroke);
  if (
    mark?.label !== c.label ||
    c.label !== place.label ||
    !near(mark.at, at.position) ||
    !threshold ||
    !near(mark.stop, graph.nodes[index.get(threshold.nodeId)].position) ||
    !near(c.point, threshold.point)
  )
    return "unreviewed signpost";
  if (!c.side) {
    if (
      threshold.nodeId !== r.graphNodes.at(-1).id ||
      ![r.end.roomId, r.lastLeg?.viaRoomId].includes(c.roomId)
    )
      return "wrong terminal cue";
  } else {
    if (!i || !s.text.includes(c.side)) return "missing side";
    const [x, z] = at.position,
      [u, v] = section.nodes[i - 1].position;
    const bearing = Math.atan2(z - v, x - u),
      wall = Math.atan2(c.point[1] - z, c.point[0] - x);
    const sin = Math.sin(wall - bearing);
    if (Math.abs(sin) < 0.84 || c.side !== (sin > 0 ? "справа" : "слева"))
      return "wrong side";
  }
  if (s.kind === "checkpoint") {
    if (
      Math.hypot(s.position[0] - mark.at[0], s.position[1] - mark.at[1]) > 2.501
    )
      return "distant cue";
    counts.roomCheckpoints++;
  } else counts.roomTurns++;
}
function check(from, to) {
  const [a, origin] = from;
  const [b, target] = to;
  const raw = findRoute(graph, a, b);
  const r = withCheckpointCues(raw, graph, []);
  if (a === b) {
    counts.identical++;
    return r.code === "same-place" && !r.ok ? null : "self";
  }
  counts.directed++;
  if (!r.ok) return r.code || "no result";
  if (
    !r.schematic ||
    r.distanceMeters !== null ||
    r.durationMinutes !== null ||
    r.horizontalDistanceMeters !== null
  )
    return "false precision";
  let expected = Infinity,
    minimum = Infinity,
    previous = Infinity,
    formerSteps = 0;
  for (const u of stops.get(a))
    for (const v of stops.get(b)) {
      const i = index.get(u),
        j = index.get(v);
      expected = Math.min(expected, costs[i][j]);
      minimum = Math.min(minimum, minSteps[i][j]);
      if (previous > old.costs[i][j]) {
        previous = old.costs[i][j];
        formerSteps = old.steps[i][j];
      }
    }
  if (formerSteps > minimum) {
    counts.oldExtraPairs++;
    counts.oldUnnecessaryFloorChanges += formerSteps - minimum;
    if (!minimum) counts.oldCouldStayOnFloor++;
  }
  counts.minimumChanges += minimum;
  if (r.transitions.length !== minimum) return "vertical detour";
  if (minimum && r.start.floorId === r.end.floorId) {
    counts.sameFloorDetours++;
    if (!r.accessNote) return "return without explanation";
  }
  const actual = r.edges.reduce((v, e) => v + e.cost, 0);
  if (
    !Number.isFinite(expected) ||
    Math.abs(actual - expected) > 1e-6 ||
    Math.abs(actual - r.diagnostics.routingCost) > 1e-6
  )
    return "cost";
  if (
    !stops.get(a).includes(r.graphNodes[0].id) ||
    !stops.get(b).includes(r.graphNodes.at(-1).id) ||
    r.graphNodes.length !== r.edges.length + 1 ||
    r.start.roomId !== a ||
    r.end.roomId !== b
  )
    return "endpoints";
  for (const [room, node, hit] of [
    [origin, r.graphNodes[0], exits],
    [target, r.graphNodes.at(-1), entrances],
  ]) {
    if (room.thresholds)
      hit.add(room.thresholds.find((t) => t.nodeId === node.id).stroke);
  }
  if (r.sharedApproach !== (expected === 0)) return "shared";
  if (r.sharedApproach) {
    counts.sameApproach++;
    if (
      r.steps.length !== 1 ||
      !r.commonLabel ||
      r.edges.length ||
      r.graphNodes[0].id !== r.graphNodes.at(-1).id ||
      !r.steps[0].text
    )
      return "shared steps";
  } else if (raw.steps[0]?.kind !== "start") return "departure";
  // A checkpoint can combine the departure with the first staircase or an
  // immediately adjacent turn. Both endpoint instructions must survive.
  for (const i of [0, -1]) {
    const original = raw.steps.at(i)?.text?.replace(/\.\s*$/, "");
    if (!original || !r.steps.at(i)?.text?.includes(original))
      return i ? "lost arrival message" : "lost departure message";
  }
  if (r.steps.at(-1)?.kind !== (r.lastLeg ? "manual-entry" : "arrive"))
    return "arrival";
  if (
    !!r.firstLeg !== (origin.endpointKind === "schematic-landmark") ||
    !!r.lastLeg !== (target.endpointKind === "schematic-landmark") ||
    !!r.partial !== !!(r.firstLeg || r.lastLeg)
  )
    return "unmarked landmark";
  if (r.partial) counts.includesLandmark++;
  else counts.corridorOrLanding++;
  let via = false,
    stairs = 0;
  for (const [i, e] of r.edges.entries()) {
    const u = r.graphNodes[i],
      v = r.graphNodes[i + 1];
    if (
      !(
        (e.from === u.id && e.to === v.id) ||
        (e.bidirectional && e.to === u.id && e.from === v.id)
      )
    )
      return "disconnected";
    if (e.passage) via = true;
    if (e.kind === "stairs") {
      stairs++;
      if (
        !u.shaftId ||
        u.shaftId !== v.shaftId ||
        Math.abs(order(u.sourceLevel) - order(v.sourceLevel)) !== 1
      )
        return "stairs";
    } else if (u.floorId !== v.floorId) return "floor jump";
  }
  if (
    via !== !!r.passage ||
    via !== r.steps.some((s) => s.kind === "passage") ||
    (via && !r.accessNote)
  )
    return "passage warning";
  if (via) counts.viaPassage++;
  if (
    stairs !== r.transitions.length ||
    stairs !== r.steps.filter((s) => s.targetFloorId).length ||
    r.segments.length !== stairs + 1
  )
    return "floor changes";
  if (stairs) counts.multiLevel++;
  if (!r.hasCheckpoints || !r.steps.length) return "no checkpoints";
  let section = 0,
    position = -1;
  for (const s of r.steps) {
    const { sectionIndex, distance } = s.checkpoint;
    if (
      !Number.isFinite(distance) ||
      !s.position.every(Number.isFinite) ||
      s.floorId !== r.segments[sectionIndex].floorId ||
      sectionIndex < section ||
      sectionIndex > section + 1 ||
      (sectionIndex === section && distance + 1e-6 < position)
    )
      return "out of order";
    if (!s.text || /undefined|NaN|null/.test(s.text))
      return "invalid instruction";
    if (s.planCue) {
      const error = checkCue(r, s);
      if (error) return error;
    }
    section = sectionIndex;
    position = distance;
    counts.instructions++;
  }
  if (
    section !== stairs ||
    r.steps[0].floorId !== origin.floorId ||
    r.steps.at(-1).floorId !== target.floorId
  )
    return "missing floor";
  return null;
}
const problems = new Map();
for (const from of places) {
  for (const to of places) {
    const error = check(from, to);
    if (!error) continue;
    counts.errors++;
    if (!problems.has(error)) {
      problems.set(error, 0);
      console.error(error, from[0], to[0]);
    }
    problems.set(error, problems.get(error) + 1);
  }
}
console.log(
  JSON.stringify(
    {
      ...counts,
      arrivalMarks: entrances.size,
      departureMarks: exits.size,
      problems: Object.fromEntries(problems),
    },
    null,
    2,
  ),
);
if (
  counts.errors ||
  extraNodePairs ||
  !counts.directed ||
  !counts.stairTurns ||
  !counts.roomTurns ||
  !counts.roomCheckpoints ||
  [exits, entrances].some((hits) => hits.size !== graph.stats.printedApproaches)
)
  process.exitCode = 1;
