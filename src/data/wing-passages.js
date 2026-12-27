import { knownWingGeometry, nearPortal } from "./standard-stairs.js";
import { planOutlineKey } from "./plan-guard.js";

const level = "v-78-floor2";
const area = (id) => level + "-area-" + id;
const node = (space, door) => "v-78:floor-2:" + space + ":door:" + door;
const edge = (id) => "v-78:edge:" + id;
function passage(wing, key, number, space, ends) {
  function end([
    building,
    physicalLevel,
    hall,
    parent,
    door,
    portal,
    e,
    point,
  ]) {
    return {
      building,
      physicalLevel,
      hall: area(hall),
      portal: level + "-door-" + portal,
      edge: edge(e),
      outer: node(parent, door),
      inner: node(space, door),
      point,
    };
  }
  return { wing, key, id: area(number), a: end(ends[0]), b: end(ends[1]) };
}

// All four links have a pair of existing thresholds on one source sheet.
// Their endpoints use two different systems of physical floor numbering.
export const wingPassages = [
  passage("Г", "77f88e20", 27, "a02", [
    ["А", 2, 56, "a0v", "9o9", 26, 15335, [-1.69093, -8.48319]],
    ["Г", 3, 221, "a5g", "9z7", 420, 15336, [-4.67722, -16.89631]],
  ]),
  passage("В", "7b057d59", 41, "a0g", [
    ["А", 2, 24, "9zz", "9oz", 52, 15322, [90.76655, -10.80365]],
    ["В", 3, 151, "a3i", "9z5", 418, 15366, [94.07246, -18.60135]],
  ]),
  passage("Б", "9dd66f62", 63, "a12", [
    ["А", 2, 29, "a04", "9ou", 47, 15348, [161.0005, 16.08273]],
    ["Б", 3, 103, "a26", "9z8", 421, 15393, [163.96599, 8.04611]],
  ]),
  passage("Д", "5670975f", 35, "a0a", [
    ["А", 2, 29, "a04", "9pg", 69, 15339, [232.053, 41.91977]],
    ["Д", 3, 294, "a7h", "9z6", 419, 15362, [234.98326, 33.58145]],
  ]),
];

export function wingOnPlan(polygon) {
  const passage = wingPassages.find((link) => link.id === polygon?.id);
  if (passage && planOutlineKey(polygon) === passage.key) return passage;
}
function threshold(link, passage, landing, edges) {
  return [link.a, link.b].find(
    (p) =>
      p.inner === passage.id &&
      nearPortal(passage.position, p.point) &&
      p.outer === landing?.id &&
      p.hall === landing.areaId &&
      edges.some((e) => e.id === p.edge && e.eligible && e.kind === "door"),
  );
}
// Add the action before entering the link. Retain the actual direction
// of the turn, and never represent a number change as a stair transition.
export function wingDirections(
  graph,
  { floorId, nodes, points },
  steps,
  edges,
) {
  if (
    floorId !== level ||
    graph?.campusId !== "v-78" ||
    !knownWingGeometry(graph, 2)
  )
    return;
  let changed = false;
  for (let i = 0; i < nodes.length; i++) {
    const link = wingPassages.find((p) => p.id === nodes[i].areaId);
    if (!link) continue;
    const start = i;
    while (nodes[i + 1]?.areaId === link.id) i++;
    const entry = threshold(link, nodes[start], nodes[start - 1], edges);
    const exit = threshold(link, nodes[i], nodes[i + 1], edges);
    const inside = start === 0 && nodes[0].endpointKind === "user-location";
    if (!exit || (!entry && !inside) || entry === exit) continue;
    const at = inside ? 0 : start - 1;
    const position = points[at],
      target = exit.building,
      floor = exit.physicalLevel;
    const passage = {
      id: link.id,
      from: entry?.building || null,
      to: target,
      physicalLevel: floor,
      point: points[start].map((c, k) => (c + points[i][k]) / 2),
      label: "В корпус " + target + " · " + floor + "-й этаж",
    };
    const turn = steps.find(
      (s) => s.kind === "turn" && s.position === position,
    );
    const destination = floor + "-й этаж корпуса " + target;
    const text = inside
      ? "Выйдите из перехода на " + destination
      : (turn ? turn.text + " в переход" : "Пройдите по переходу") +
        ". Вы выйдете на " +
        destination;
    if (turn) {
      turn.text = text;
      turn.wingPassage = passage;
    } else {
      const first = steps.find(
        (s) => s.kind === "walk" && s.position === position && !s.environment,
      );
      const cue = {
        kind: "walk",
        floorId,
        environment: "indoor",
        position,
        text,
        wingPassage: passage,
      };
      if (first) Object.assign(first, cue);
      else steps.push(cue);
    }
    changed = true;
  }
  if (changed)
    steps.sort(
      (a, b) => points.indexOf(a.position) - points.indexOf(b.position),
    );
}

// Preserve complete source walls and door spans for routing and the plan.
// These flags change the material above the sill in a single-storey view.
const returns = {
  Г: [
    [-2.547, -17.9256],
    [0.224, -19.0086],
  ],
  В: [
    [96.326, -17.9876],
    [98.728, -17.0406],
  ],
  Б: [
    [166.27, 8.6374],
    [168.783, 9.5724],
  ],
};
const v316 = "v-78--floor-2--a1v";
export function galleryWalls(floor) {
  if (!floor?.walls || !floor.doors || floor.id !== level) return floor?.walls;
  const tags = new Map();
  const match = ([a, b]) =>
    floor.walls.find(
      (w) =>
        w.source === "source-svg-boundary" &&
        nearPortal(w.a, a) &&
        nearPortal(w.b, b),
    );
  for (const link of wingPassages) {
    const poly = floor.polygons.find((p) => p.id === link.id);
    if (!wingOnPlan(poly)) continue;
    const [a, b, c, d] = poly.points;
    const right = match([a, b]),
      left = match([c, d]);
    if (
      !right ||
      !left ||
      ![link.a, link.b].every((p) => floor.doors.some((o) => o.id === p.portal))
    )
      continue;
    const flag = (w, kind) =>
      tags.set(w, {
        wing: link.wing,
        kind,
        areaId: kind === "left" || kind === "right" ? link.id : link.b.hall,
        pipes:
          (kind === "right" && link.wing !== "Д") ||
          (kind === "foyer" && link.wing !== "Б"),
      });
    flag(right, "right");
    flag(left, "left");
    if (!floor.observedLandings?.includes(link.b.hall)) continue;
    const window = returns[link.wing] && match(returns[link.wing]);
    if (window) flag(window, "foyer");
    if (
      link.wing !== "В" ||
      planOutlineKey(floor.polygons.find((p) => p.id === v316)) !== "4e829544"
    )
      continue;
    const door = floor.doors.find((d) => d.id === level + "-door-185");
    const large = match([c, [94.2404, -24.5278]]),
      small = match([
        [94.5167, -25.2786],
        [95.474, -27.8796],
      ]);
    if (
      !large ||
      !small ||
      !nearPortal(door?.a, large.b) ||
      !nearPortal(door?.b, small.a)
    )
      continue;
    flag(large, "v316");
    flag(small, "v316-end");
  }
  return floor.walls.map((w) =>
    tags.has(w) ? { ...w, wingWindow: tags.get(w) } : w,
  );
}
