// The four broad cells on Vernadskogo 78. Local U goes from the start
// side to the arrival side. +V is toward the corridor. Bounds use the
// overlapping part of the plans in the plane of the third storey.
// Landing widths, floor rises and tread counts remain display estimates.
import { planOutlineKey } from "./plan-guard.js";
import { fitWalkingSurface } from "./walk-surface.js";
import partitions from "./stair-partitions.json" with { type: "json" };
const outlines = {
  Г: ["2c816f64", "b187d52b", "f3331c53", "cedeff0b"],
  В: ["4b491abe", "428b5e5a", "db33f6b0", "e60925fe"],
  Б: ["09101746", "3e6881ce", "c75314d6", "d27ff5e5"],
  Д: ["5252bb61", "5001c325", "3dea79dd", "efb33de9"],
};
const svg = [
  "6d0694bae1ad2e47b9689341749c92e1ef83b91996676c4120e97d2124867bec",
  "0bd46ad48eb9d4da130e74b4f7da51bb8ddb2eadf033c3439578f0a5286c03b9",
  "e8e8a7a002e4370f6213b041fadc92d7244dfc3acf9eee12d6f49c78d3adb828",
  "7427000cc65ebb7050026cfa5e6b6211c346d38237e6ce67ed67d789c3ef9f4e",
  "ea9169f9f4c8c2e3cdcc77b7b8fd4b269d446178275301a2a33bcce511fac5cb",
];
const floorKey = (level) => "v-78-floor" + level;
export const nearPortal = (a, b) =>
  a?.length === 2 &&
  b?.length === 2 &&
  Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0001;
export const toPlan = (frame, [u, v]) =>
  frame.origin.map(
    (o, i) =>
      o +
      u * frame.axisU[i] * frame.size[0] +
      v * frame.axisV[i] * frame.size[1],
  );
export const toLocal = (frame, p) =>
  [frame.axisU, frame.axisV].map(
    (t, i) =>
      ((p[0] - frame.origin[0]) * t[0] + (p[1] - frame.origin[1]) * t[1]) /
      frame.size[i],
  );
function shaft(building, areas, point, unit, [x, z, X, Z], width, source) {
  const len = Math.hypot(...unit);
  const axisU = unit.map((c) => c / len),
    axisV = [-axisU[1], axisU[0]];
  const frame = {
    origin: point.map((o, i) => o + x * axisU[i] + z * axisV[i]),
    axisU,
    axisV,
    size: [X - x, Z - z],
    status: "overlap-of-native-cells-approximate",
  };
  const links = source.map(([id, key, bottom, top], i) => ({
    id: "v-78:edge:" + id,
    key: "tr-" + key,
    bottom,
    top,
    level: i,
  }));
  return {
    building,
    frame,
    width,
    links,
    cells: areas.map((a, i) => ({
      level: i,
      area: floorKey(i) + "-area-" + a,
      down: links[i - 1],
      up: links[i],
      id:
        !i && ["Д", "Б"].includes(building)
          ? "v78-" + building + "-1-schematic-" + source[0][0]
          : building === "Д"
            ? "v78-Д-scan-" + floorKey(i)
            : "v78-" + building + "-" + i + "-ЛК2",
    })),
  };
}

export const standardShafts = [
  shaft(
    "Г",
    [185, 307, 201, 173],
    [-12.5807, -33.6169],
    [0.941267, -0.337664],
    [0.46, 0.28, 7.96, 7.15],
    0.18,
    [
      [20714, "mMhMAzwlN", [-9.852, -30.11857], [-4.535, -30.03357]],
      [20721, "JNx5J_Wtp", [-8.971, -28.52657], [-4.535, -29.57857]],
      [20740, "jL_wBMeum", [-9.113, -28.55457], [-4.108, -29.66357]],
    ],
  ),
  shaft(
    "В",
    [120, 259, 184, 159],
    [98.8813, -37.3652],
    [0.931804, 0.362962],
    [0.15, 0.03, 8.03, 7.48],
    0.16,
    [
      [20715, "HY3XJiroC", [97.704, -32.57557], [102.319, -29.49957]],
      [20722, "3PXTIw9o1", [97.902, -30.95857], [102.753, -28.82857]],
      [20741, "MCb3rtwbK", [98.296, -30.80057], [103.424, -28.63157]],
    ],
  ),
  shaft(
    "Б",
    [64, 229, 98, 105],
    [168.5734, -10.8047],
    [0.938386, 0.345588],
    [0.43, 0.08, 8.03, 7.52],
    0.16,
    [
      [20716, "8B6GCLPIK", [167.751, -5.89957], [173.795, -2.98757]],
      [20723, "TeI4t3AqK", [167.375, -4.55357], [173.325, -2.98757]],
      [20742, "sTdpqT8qp", [168.221, -4.70957], [173.356, -2.51757]],
    ],
  ),
  shaft(
    "Д",
    [191, 398, 264, 232],
    [237.79795, 5.73141],
    [0.92661636, 0.37600814],
    [0.08, 0.17, 8.19, 7.58],
    0.197,
    [
      [20717, "69C1dzd6s", [236.471, 11.26243], [241.982, 14.76943]],
      [20724, "31JYFRXLN", [236.314, 12.89043], [242.201, 14.51843]],
      [20743, "hGR447Yqf", [236.878, 12.35843], [242.389, 14.55043]],
    ],
  ),
];
export function knownWingPlan(floor) {
  return (
    floor?.campusId === "v-78" &&
    floor.units === "meters" &&
    Boolean(svg[floor.level]) &&
    floor.id === floorKey(floor.level) &&
    svg[floor.level] === floor.source?.svgSha256
  );
}
export function knownWingGeometry(graph, level) {
  const key = floorKey(level);
  const expected =
    level === 0
      ? "1963609b3d52d68f2d20c1999cb3411cd6fa935fe97cebd5ebd126454c6c94b5"
      : level === 4
        ? "7d2107e1af01759bdfc5874876e352673fd0e0c21f8fa8ea30a2deb2f5734850"
        : partitions.sourceGeometrySha256[key];
  return (
    Boolean(expected) &&
    graph.source?.geometrySha256?.[key] === expected &&
    graph.source?.stairLayoutsSha256 === partitions.sourceStairLayoutsSha256
  );
}
export function cellMatches(floor, layout) {
  if (!knownWingPlan(floor)) return;
  const shaft = standardShafts.find(
    (s) => s.cells[floor.level]?.id === layout.id,
  );
  if (!shaft) return;
  const { building, cells } = shaft;
  const cell = cells[floor.level];
  if (
    layout.fitAreaId !== cell.area ||
    floor.buildingLevels?.[building] !== cell.level + 1 ||
    planOutlineKey(floor.polygons?.find((p) => p.id === cell.area)) !==
      outlines[building][cell.level]
  )
    return;
  if (!matchingMarkers(floor, cell)) return;
  return { shaft, cell };
}

export function matchingMarkers(floor, cell) {
  for (const link of [cell.down, cell.up].filter(Boolean)) {
    const up = link === cell.up;
    if (
      ![floor.markers, floor.transitions].every(
        (list) =>
          list?.filter((m) => m.id === link.id).length === 1 &&
          list.some(
            (m) =>
              m.id === link.id &&
              m.kind === "stairs" &&
              m.sourceId === link.key &&
              m.targetFloorId === floorKey(cell.level + (up ? 1 : -1)) &&
              nearPortal(m.position, up ? link.bottom : link.top) &&
              nearPortal(m.targetPosition, up ? link.top : link.bottom),
          ),
      )
    )
      return;
  }
  return true;
}

export const rect = (a, b, c, d) => [
  [a, b],
  [c, b],
  [c, d],
  [a, d],
];
// Д1 · ПМ 8.1. The source anchor is above the short, full-width steps.
// Route to their foot on the left of the central pier. The two door nodes,
// level and source stair ID stay fixed. All proportions are in the common
// frame for Д1–Д4. The lobby extends well beyond the upper cells.
export const dLobby = {
  foot: [0.186, 1.657],
  step: [0.036, 1.303, 1.101, 1.515],
  pier: [0.522, 1.515, 0.615, 1.618],
  rise: 0.16,
  turnHeight: 0.58,
};
export const dFirstLink = "v-78:edge:20717";
export const dFirstNode = "v-78:floor-0:21d:portal:25f";
export const walkStart = (shaft, link) =>
  link.id === dFirstLink ? toPlan(shaft.frame, dLobby.foot) : link.bottom;

// A shifted node may still match the old card, but only if both its
// registered walk position and its source point belong to the same entry.
export function validDLobbyNode(n) {
  const shaft = standardShafts.find((s) => s.building === "Д");
  return (
    n?.id === dFirstNode &&
    n.areaId === shaft.cells[0].area &&
    n.floorId === floorKey(0) &&
    n.kind === "stairs" &&
    n.walkingAdjustment === "wide-stair-runs" &&
    nearPortal(n.position, walkStart(shaft, shaft.links[0])) &&
    nearPortal(n.sourcePosition, shaft.links[0].bottom)
  );
}
export function flightBounds(shaft, link) {
  const { frame, width } = shaft;
  const side = 0.02 + width / 2;
  // The initial tread must clear even the recessed first-floor doors.
  // Leave a deck at the actual top portal, including the offset on Б2.
  const lower = Math.min(0.7, toLocal(frame, link.bottom)[1] - 0.055);
  const upper = Math.min(0.7, toLocal(frame, link.top)[1] - 0.055);
  return {
    side,
    lower,
    upper,
    turn: shaft.building === "Д" ? 0.231 : 0.22,
    inner: 0.02 + width,
  };
}
export function cellBarriers(shaft, cell) {
  const { frame } = shaft;
  if (cell.up?.id === dFirstLink) {
    // All four sides of the raised deck are against the hall walls.
    // The usual horizontal walk between the two side doors is retained.
    return [
      rect(-0.15, -0.25, 1.28, dLobby.step[3] + 0.025),
      rect(
        dLobby.pier[0] - 0.041,
        dLobby.pier[1],
        dLobby.pier[2] + 0.041,
        dLobby.pier[3] + 0.043,
      ),
    ].map((r) => r.map((p) => toPlan(frame, p)));
  }
  const { lower, inner } = flightBounds(shaft, cell.up || cell.down);
  const { upper } = flightBounds(shaft, cell.down || cell.up);
  const rings =
    cell.level === 0
      ? // At the foot, the plan is wider than the stair. Do not close the
        // passage under the other arm (including the rear side door in Б1).
        [rect(0.005, 0.2, inner + 0.018, lower + 0.009)]
      : [
          rect(-0.04, -0.1, 0.99 - inner, 0.707),
          rect(1 - inner - 0.02, -0.1, 1.04, upper + 0.01),
        ];
  return rings.map((r) => r.map((p) => toPlan(frame, p)));
}
const cache = new WeakMap();
const closed = "v-78:edge:15534";
export function withStandardAccess(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.units !== "meters" ||
    graph.standardStairs ||
    !graph.nodes ||
    !graph.edges ||
    graph.source?.stairLayoutsSha256 !== partitions.sourceStairLayoutsSha256
  )
    return graph;
  if (cache.has(graph)) return cache.get(graph);
  const selected = standardShafts.flatMap((s) => s.links);
  const ids = new Set(selected.map((l) => l.id));
  const links = new Map(
    graph.edges
      .filter(
        (e) => ids.has(e.id) || e.id === closed || e.id === "v-78:edge:15565",
      )
      .map((e) => [e.id, e]),
  );
  const nodes = new Map(
    graph.nodes.filter((n) => n.kind === "stairs").map((n) => [n.id, n]),
  );
  const barriers = new Map(),
    positions = new Map(),
    assign = new Map(),
    guidance = {};
  const current = (i) => knownWingGeometry(graph, i);
  for (const shaft of standardShafts) {
    const valid = shaft.links.every((l) => {
      const e = links.get(l.id);
      if (
        !current(l.level) ||
        !current(l.level + 1) ||
        e?.kind !== "stairs" ||
        // Temporarily closing a connection does not remove its physical
        // obstacle. Keep Д's raised lobby protected on the very same plans.
        (!e.eligible && shaft.building !== "Д") ||
        !e.bidirectional ||
        e.sourceId !== l.key
      )
        return false;
      const ends = [nodes.get(e.from), nodes.get(e.to)];
      return [l.bottom, l.top].every((p, j) => {
        const cell = shaft.cells[l.level + j];
        return ends.some(
          (n) =>
            n?.areaId === cell.area &&
            n.floorId === floorKey(cell.level) &&
            nearPortal(n.position, p) &&
            (!n.building || n.building === shaft.building) &&
            (n.physicalLevel == null || n.physicalLevel === cell.level + 1),
        );
      });
    });
    if (!valid) continue;
    if (shaft.building === "Д") {
      const bottom = nodes.get(dFirstNode);
      if (
        !bottom ||
        ![links.get(dFirstLink).from, links.get(dFirstLink).to].includes(
          bottom.id,
        ) ||
        !nearPortal(bottom.position, shaft.links[0].bottom) ||
        bottom.areaId !== shaft.cells[0].area
      )
        continue;
      positions.set(dFirstNode, walkStart(shaft, shaft.links[0]));
    }
    for (const cell of shaft.cells) {
      barriers.set(cell.area, cellBarriers(shaft, cell));
      assign.set(cell.area, {
        building: shaft.building,
        physicalLevel: cell.level + 1,
      });
    }
    for (const l of shaft.links)
      guidance[l.id] = { building: shaft.building, level: l.level };
  }
  if (!barriers.size) return graph;
  const view = fitWalkingSurface(graph, {
    positions,
    barriers,
    reason: "wide-stair-runs",
  });
  view.nodes = view.nodes.map((n) => {
    const info = assign.get(n.areaId);
    if (
      !info ||
      n.kind !== "stairs" ||
      (n.building === info.building && n.physicalLevel === info.physicalLevel)
    )
      return n;
    return { ...n, ...info };
  });
  // Г3, IMG_3156. WC opens from the corridor, not through the right
  // descent. Keep both source records and the usable 9u7 entry.
  const side = links.get(closed),
    hall = links.get("v-78:edge:15565");
  if (
    guidance["v-78:edge:20721"] &&
    side?.kind === "door" &&
    side.sourceId === "9u9" &&
    side.from === "v-78:floor-2:a4w:door:9u9" &&
    side.to === "v-78:floor-2:a5w:door:9u9" &&
    hall?.eligible &&
    hall.kind === "door" &&
    hall.sourceId === "9u7" &&
    hall.bidirectional &&
    hall.from === "v-78:floor-2:a5w:door:9u7" &&
    hall.to === "v-78:floor-2:a60:door:9u7"
  ) {
    view.edges = view.edges.map((e) =>
      e.id === closed
        ? { ...e, eligible: false, blockedBy: "g3-wc-stair-conflict" }
        : e,
    );
  }
  view.standardStairs = guidance;
  cache.set(graph, view);
  return view;
}
export function standardTransition(graph, edge, before, approach) {
  const info = graph.standardStairs?.[edge?.id];
  if (!info) return {};
  const up = before.floorId === floorKey(info.level),
    level = info.level + (up ? 2 : 1);
  const name = info.building === "Д" ? "лестнице" : "ЛК2";
  const uncertain = info.level === 0 && info.building === "Б";
  const firstD = edge.id === dFirstLink;
  const door =
    before.floorId === floorKey(2) &&
    approach?.kind === "door" &&
    approach.areaId === before.areaId &&
    {
      Б: graph.landingClearance?.includes("v-78-floor2-area-103")
        ? {
            "9ra": "через левую светлую дверь со стороны Б-313",
            "9re": "через правую светлую дверь со стороны Б-312",
          }
        : null,
      Г: {
        "9tu": "через левую зелёную дверь",
        "9te": "через правую зелёную дверь",
      },
      В: {
        "9sw": "через левую светлую дверь у жёлтой полосы",
        "9sd": "через правую светлую дверь у стенда ИПТИП",
      },
    }[info.building]?.[approach.id.split(":").at(-1)];
  return {
    label:
      (firstD && up ? "Пройдите по широким ступеням к левому маршу. " : "") +
      (door ? "Пройдите " + door + ". " : "") +
      (up ? "Поднимитесь" : "Спуститесь") +
      " по " +
      name +
      " на " +
      level +
      " этаж корпуса " +
      info.building +
      (uncertain
        ? ". Сверьтесь с указателями на площадке"
        : ". На площадке развернитесь " + (up ? "направо" : "налево")) +
      (firstD && !up ? ". Затем спуститесь по широким ступеням в холл" : ""),
    mapLabel:
      (up ? "↑ " : "↓ ") +
      level +
      " этаж · " +
      (info.building === "Д" ? "корпус Д" : "ЛК2 " + info.building),
    arrivalLabel:
      "С " +
      before.physicalLevel +
      "-го этажа · " +
      (info.building === "Д" ? "корпус Д" : "ЛК2 " + info.building),
  };
}
