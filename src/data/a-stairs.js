// The pulse sheets of A have locally different origins. Compare the front
// walls, not the symbol centroids (scripts/vr-audit/cells.py). All positions
// are in a floor's own coordinates until stacking a specific journey.
import measured from "./a-stair-cells.json" with { type: "json" };
import {
  knownWingGeometry,
  knownWingPlan,
  matchingMarkers,
  nearPortal,
  rect,
  toPlan,
} from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { planOutlineKey } from "./plan-guard.js";

const floorId = (i) => "v-78-floor" + i;
function layoutId(number, level) {
  if (level === 1 && number <= 4)
    return "v78-А-1-schematic-" + (20732 - number);
  if (level === 4 && number === 4) return "v78-source-floor4-schematic-20760";
  const prefix = level === 1 && number !== 7 ? "photo-" : "";
  return "v78-А-" + level + "-" + prefix + "ЛК-" + number;
}

export const aShafts = measured.map((row) => {
  const { number, level: first, v, side, size, passage } = row;
  const axisV = v.map((t) => t / Math.hypot(...v));
  const axisU = [side * axisV[1], -side * axisV[0]];
  const links = row.links.map(([id, key, bottom, top], i) => ({
    id: "v-78:edge:" + id,
    key,
    bottom,
    top,
    level: first + i,
  }));
  const cells = row.plans.map(([area, outline, photo, x, z], i) => {
    const level = first + i;
    const frame = {
      origin: [x, z].map(
        (t, j) => t - axisV[j] * (size[1] + 0.14) - (axisU[j] * size[0]) / 2,
      ),
      axisU,
      axisV,
      size,
      status: "local-fit-to-corridor-wall",
    };
    return {
      area: floorId(level) + "-area-" + area,
      outline,
      photo: photo ? "photo-" + photo : null,
      level,
      panel: row.panels.find((p) => p.level === level),
      frame,
      id: layoutId(number, level),
      up: links[i],
      down: links[i - 1],
      first: i === 0,
      last: i === row.plans.length - 1,
    };
  });
  return { number, name: "ЛК-" + number, links, cells, passage };
});
const registry = new Map(
  aShafts.flatMap((s) => s.cells.map((cell) => [cell.id, { shaft: s, cell }])),
);
export function aStairCell(layout, floor) {
  const pair = registry.get(layout.id);
  if (!pair || !knownWingPlan(floor)) return;
  const { shaft, cell } = pair;
  if (
    cell.level !== floor.level ||
    layout.fitAreaId !== cell.area ||
    floor.buildingLevels?.А !== cell.level ||
    (layout.physicalFloor != null && layout.physicalFloor !== cell.level) ||
    layout.label !== shaft.name ||
    (layout.building && layout.building !== "А") ||
    (cell.photo && !layout.sourcePhotoIds?.includes(cell.photo)) ||
    planOutlineKey(floor.polygons?.find((a) => a.id === cell.area)) !==
      cell.outline ||
    !matchingMarkers(floor, cell)
  )
    return;
  return pair;
}

// The same plane, nose, turn and approach are used from both floors.
// At the lower vestibules leave a passage under the higher return and
// space beyond the landing for the lateral doors. The rise is illustrative.
export function aRun(shaft, level) {
  const depth = shaft.cells[0].frame.size[1];
  const short = level === 1 && shaft.passage;
  const fromFront = (d) => 1 - d / depth;
  const rear = short ? fromFront(short) : 0.025;
  return {
    rear,
    turn: rear + (short ? 1.12 : 1.55) / depth,
    nose: fromFront(shaft.passage ? 1.56 : 1.87),
    turnRise: short ? 0.6 : 0.5,
    front: 0.991,
  };
}
export function aPortal(cell, up) {
  return [up ? 0.25 : 0.75, 1 - 0.87 / cell.frame.size[1]];
}

function aLocalBarriers(shaft, cell) {
  const { nose, rear } = aRun(shaft, cell.level);
  if (cell.first && shaft.passage)
    return [rect(-0.15, rear - 0.025, 0.49, nose + 0.018)];
  return [rect(-0.15, -0.5, 1.15, nose + 0.012)];
}
export function aBarriers(shaft, cell) {
  return aLocalBarriers(shaft, cell).map((r) =>
    r.map((p) => toPlan(cell.frame, p)),
  );
}

// Place the existing passage's bends in the clear strip beyond the
// footprint of the lower run. The same source door nodes stay immobile.
function passagePoints(shaft, cell) {
  const { rear, turn } = aRun(shaft, cell.level);
  const lane = rear - 0.56 / cell.frame.size[1];
  return {
    n0: [0.29, 0.87],
    n1: [0.74, 0.866],
    n2: [0.75, 0.71],
    n3: [0.75, lane],
    n4: [0.29, lane],
    n5: [0.62, lane],
    anchor: [0.75, turn],
  };
}

const cache = new WeakMap();
export function withAStairAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.aStairs ||
    !graph.nodes ||
    !graph.edges
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const byArea = new Map(
    aShafts.flatMap((s) => s.cells.map((c) => [c.area, []])),
  );
  for (const node of graph.nodes) byArea.get(node.areaId)?.push(node);
  const transitions = graph.edges.filter((e) => e.kind === "stairs");
  const positions = new Map(),
    barriers = new Map(),
    levels = new Map(),
    directions = {};
  for (const shaft of aShafts) {
    const checked = new Map();
    const valid = shaft.cells.every((cell) => {
      const list = byArea.get(cell.area);
      const portals = list.filter((n) => n.kind === "stairs");
      const links = [cell.up, cell.down].filter(Boolean);
      if (
        !knownWingGeometry(graph, cell.level) ||
        graph.floors?.[floorId(cell.level)]?.buildingLevels?.А !== cell.level ||
        !list.length ||
        portals.length !== links.length ||
        list.some(
          (n) =>
            n.floorId !== floorId(cell.level) ||
            n.sourceLevel !== cell.level ||
            n.roomId ||
            (n.building && n.building !== "А") ||
            (n.physicalLevel != null && n.physicalLevel !== cell.level),
        )
      )
        return false;
      for (const link of links) {
        const up = link === cell.up;
        const hits = transitions.filter((e) => e.id === link.id);
        const e = hits[0];
        if (
          hits.length !== 1 ||
          !e.eligible ||
          !e.bidirectional ||
          e.sourceId !== link.key
        )
          return false;
        const n = portals.find(
          (n) =>
            (n.id === e.from || n.id === e.to) &&
            nearPortal(n.position, up ? link.bottom : link.top),
        );
        if (!n) return false;
        checked.set(n.id, toPlan(cell.frame, aPortal(cell, up)));
      }
      if (cell.first && shaft.passage) {
        const points = passagePoints(shaft, cell);
        for (const n of list) {
          if (n.kind !== "waypoint") continue;
          const p = points[n.id.split(":").at(-1)];
          if (!p) return false;
          checked.set(n.id, toPlan(cell.frame, p));
        }
      }
      return true;
    });
    if (!valid) continue;
    for (const [id, p] of checked) positions.set(id, p);
    for (const c of shaft.cells) {
      levels.set(c.area, c.level);
      barriers.set(c.area, aBarriers(shaft, c));
    }
    for (const l of shaft.links)
      directions[l.id] = { name: shaft.name, level: l.level, building: "А" };
  }
  if (!barriers.size) return graph;
  const view = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "a-stair-landing",
  });
  view.nodes = view.nodes.map((n) => {
    const level = levels.get(n.areaId);
    return level && (!n.building || n.physicalLevel == null)
      ? { ...n, building: "А", physicalLevel: level }
      : n;
  });
  view.aStairs = directions;
  cache.set(graph, view);
  return view;
}
