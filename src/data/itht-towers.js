import {
  localStairs,
  localAreas,
  localMarker,
  localTransition,
  localInstructions,
} from "./itht-landings.js";
import { altairMarker, altairPortal } from "./altair.js";
import { siteMarker, siteTransition, siteDirections } from "./itht-links.js";
import { galleryDirections } from "./k-gallery.js";
import { planOutlineKey } from "./plan-guard.js";

// Pulse floor, by level. Each row gives the landing, outline checksum,
// door to the wing, door towards К and the verified link to the next level.
// A null exit is deliberate. Neither a stair icon nor the next floor proves it.
const series = {
  Т: [
    [
      75,
      "2d67937f",
      86,
      127,
      5800,
      "tr-5SpLn0HgW",
      [38.9725, 8.9695],
      [36.2875, 8.9695],
    ],
    [
      162,
      "d8de54f8",
      138,
      76,
      5803,
      "tr-hhBP2RtWX",
      [38.5245, 8.9195],
      [35.6415, 9.2675],
    ],
    [
      109,
      "be97776e",
      null,
      null,
      5806,
      "tr-bddOOAbdg",
      [38.4255, 9.0185],
      [35.8405, 9.2175],
    ],
    [
      93,
      "d62c3243",
      73,
      null,
      5809,
      "tr-dS6oOwpb7",
      [38.6735, 9.4665],
      [35.3925, 9.0685],
    ],
    [72, "615660c3", 75, null],
  ],
  С: [
    [
      192,
      "bef4d61d",
      194,
      345,
      5801,
      "tr-9pU4PIpIA",
      [-18.8095, -0.1905],
      [-18.7405, -3.3425],
    ],
    [
      173,
      "da6562ab",
      197,
      1,
      5804,
      "tr-e2SXwdKlh",
      [-18.8695, -0.2795],
      [-18.7895, -3.2325],
    ],
    [
      46,
      "e2fd101e",
      58,
      null,
      5807,
      "tr-E7MS3SrQZ",
      [-18.8395, -0.2005],
      [-18.7505, -3.2825],
    ],
    [
      60,
      "2c463c29",
      57,
      null,
      5810,
      "tr-09vpJTwSL",
      [-18.8995, 0.2375],
      [-18.6405, -2.9545],
    ],
    [
      58,
      "6cb6eeb3",
      50,
      null,
      5812,
      "tr-Q5mGyMo0g",
      [-18.4025, -0.0215],
      [-18.8195, -2.8055],
    ],
    [49, "08bcee2a", 39, null],
  ],
  О: [
    [
      260,
      "28def9cb",
      258,
      317,
      5802,
      "tr-mGYz1ZxxH",
      [-29.4915, 48.9365],
      [-32.8485, 48.6945],
    ],
    [
      44,
      "c1869861",
      33,
      6,
      5805,
      "tr-URApOOFKh",
      [-29.5715, 48.8025],
      [-32.9025, 48.4535],
    ],
    [
      20,
      "cc7659c0",
      9,
      null,
      5808,
      "tr-R3A4hSM_z",
      [-30.2165, 48.6675],
      [-32.8755, 48.8025],
    ],
    [
      21,
      "c0bd4724",
      27,
      null,
      5811,
      "tr-kofaHTY1V",
      [-29.8675, 48.5605],
      [-32.9025, 48.4265],
    ],
    [
      12,
      "20d5b530",
      10,
      null,
      5813,
      "tr-nNpcBDwZy",
      [-29.9475, 48.6145],
      [-33.0635, 48.5605],
    ],
    [
      8,
      "467db96c",
      null,
      null,
      5814,
      "tr-LWRMnJJFB",
      [-30.2435, 48.5335],
      [-33.0095, 48.6415],
    ],
    [19, "05a2669a", 13, null],
  ],
};
const geometry = [
  "e66d6474e8d059a8163c1599e5ccf0e07df43df895126a53dea8dbe249c3d8d2",
  "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3",
  "1b2f8fa760f57481380fb08a3adcfc003e94072bdbe2ad4f3de0fd7a7bc3a383",
  "a06a5f9cc5c52b9824164c2fe07206f7ff4ce86a47f778ddb8472761f006e89a",
  "81fd2b9c35bbdaaf7c501b7e65c84b981193287de8dc6ae8fdc3982e791d6ef5",
  "61cff8aadbc0356e4204bd93836eea575a48484011fccf326e6f42dce90c98c8",
  "ab6584825930e4e0d9e418807f587c0523e44074b6680b84845c3338c892c1b9",
  "c50064bc31a82faab9b84531e027a9c0fdb624d0658c009e31dba2daa9b1616f",
];

const floorId = (level) => "v-86-floor" + level;
const areaId = (level, area) =>
  area == null ? null : floorId(level) + "-area-" + area;
const same = (v, p) => v?.[0] === p[0] && v[1] === p[1];
const cells = new Map(),
  links = new Map();
for (const [building, rows] of Object.entries(series)) {
  const landings = rows.map(([area, key, wing, hall], i) => {
    const level = i + 1;
    const cell = {
      building,
      level,
      floorId: floorId(level),
      areaId: areaId(level, area),
      key,
      wing: areaId(level, wing),
      hall: areaId(level, hall),
    };
    cells.set(cell.areaId, cell);
    return cell;
  });
  for (const [i, [, , , , edge, sourceId, start, end]] of rows
    .slice(0, -1)
    .entries()) {
    links.set("v-86:edge:" + edge, {
      sourceId,
      lower: landings[i],
      upper: landings[i + 1],
      start,
      end,
    });
  }
}

export function towerMarker(floor, m) {
  if (m.kind !== "stairs" || m.sourceIds.length !== 1 || m.targets.length !== 1)
    return m;
  const link = links.get(m.sourceIds[0]) || localStairs.get(m.sourceIds[0]);
  if (!link) return m;
  const up = floor.id === link.lower.floorId;
  const here = up ? link.lower : link.upper,
    there = up ? link.upper : link.lower;
  const { building, level } = here;
  const target = m.targets[0];
  // The archive stores a portal twice. The generic marker adapter folds
  // coincident records, so also reject a stale or relocated second copy.
  for (const rows of [floor.markers, floor.transitions]) {
    const copies = rows?.filter((r) => r.id === m.sourceIds[0]);
    if (copies?.length !== 1) return m;
    const raw = copies[0];
    if (
      raw.kind !== "stairs" ||
      raw.sourceId !== link.sourceId ||
      raw.targetFloorId !== there.floorId ||
      !same(raw.position, up ? link.start : link.end) ||
      !same(raw.targetPosition, up ? link.end : link.start)
    )
      return m;
  }
  if (
    floor.id !== here.floorId ||
    floor.level !== level ||
    ((!link.site || building != null) &&
      floor.buildingLevels?.[building] !== level) ||
    target.floorId !== there.floorId ||
    target.sourceId !== link.sourceId ||
    !same(m.center, up ? link.start : link.end) ||
    !same(target.center, up ? link.end : link.start) ||
    planOutlineKey(floor.polygons?.find((p) => p.id === here.areaId)) !==
      here.key
  )
    return m;
  if (link.site) return altairMarker(floor, siteMarker(m, link, here, up));
  if (link.group) return localMarker(m, link, here, there, up);
  const direction = up ? "Подъём" : "Спуск";
  const action = direction + " на " + there.level + " этаж";
  return {
    ...m,
    building,
    physicalLevel: level,
    shaftId: "v-86-" + building,
    towerLanding: here.areaId,
    stairDirection: up ? 1 : -1,
    label: "Лестница корпуса " + building + " · " + action.toLowerCase(),
    destinationLabel: action,
    searchAliases: [
      "лестница " + building,
      "лестницы " + building,
      "лестницы корпуса " + building,
      "лестница " + building + " " + level + " этаж",
      building + " лестница",
    ],
    unverifiedExitLevel: !here.wing
      ? here.level
      : !there.wing
        ? there.level
        : null,
    note: !here.wing
      ? "На плане этого этажа нет прохода с лестницы в корпус " +
        building +
        ". Уточните выход на месте."
      : !there.wing
        ? "На " +
          there.level +
          " этаже выход с лестницы в корпус " +
          building +
          " на плане не указан."
        : "Эта лестница связывает этажи с 1 по " +
          series[building].length +
          ". Форма маршей уточняется.",
  };
}

function reviewed(graph, cell) {
  return (
    graph.campusId === "v-86" &&
    cell &&
    graph.source?.geometrySha256?.[cell.floorId] === geometry[cell.level]
  );
}

export function towerTransition(graph, edge, from, to) {
  if (graph.campusId !== "v-86" || edge?.kind !== "stairs") return null;
  const link = links.get(edge.id) || localStairs.get(edge.id);
  if (!link || edge.sourceId !== link.sourceId) return null;
  const up = link.lower.floorId === from.floorId;
  const here = up ? link.lower : link.upper,
    there = up ? link.upper : link.lower;
  if (
    !reviewed(graph, here) ||
    !reviewed(graph, there) ||
    from.areaId !== here.areaId ||
    to.areaId !== there.areaId ||
    from.floorId !== here.floorId ||
    to.floorId !== there.floorId ||
    !altairPortal(graph, link.number, from, up ? link.start : link.end) ||
    !altairPortal(graph, link.number, to, up ? link.end : link.start)
  )
    return null;
  if (link.number === 5784) return null;
  if (link.site) return siteTransition(link, here, up);
  if (link.group) return localTransition(link, here, there, up);
  return {
    tower: here.building,
    landing: here.areaId,
    nextLanding: there.areaId,
    stairDirection: up ? 1 : -1,
    label:
      (up ? "Поднимитесь" : "Спуститесь") +
      " по лестнице корпуса " +
      here.building +
      " на " +
      there.level +
      " этаж",
    mapLabel: (up ? "↑ " : "↓ ") + there.level + " этаж · " + here.building,
    arrivalLabel:
      (here.level === 2 ? "Со " : "С ") +
      here.level +
      " этажа · корпус " +
      here.building,
  };
}

function exitName(cell, next) {
  if (!next) return null;
  return next.areaId === cell.hall
    ? "К"
    : next.areaId === cell.wing
      ? cell.building
      : null;
}

function continuing(incoming, outgoing, segment) {
  return (
    incoming?.nextLanding &&
    incoming.nextLanding === outgoing?.landing &&
    incoming.stairDirection === outgoing.stairDirection &&
    segment.nodes.every((n) => n.areaId === incoming.nextLanding)
  );
}

// Preserve an explicit hand-off per floor. Only the two points in the same
// reviewed cell qualify. A change to another stair still needs its walk.
export function towerInstructions(graph, segments, steps, transitions, i) {
  if (graph.campusId !== "v-86") return;
  const incoming = transitions[i - 1],
    outgoing = transitions[i];
  const segment = segments[i];
  localInstructions(segments, steps, transitions, i);
  throughLanding(graph, segment, steps);
  labelTowerVisit(graph, segment);
  galleryDirections(graph, segment, steps);
  siteDirections(segments, steps, transitions, i, localAreas);
  if (!incoming?.tower && !outgoing?.tower) return;
  const first = segment.nodes[0];
  const walk = steps.find(
    (s) => s.kind === "walk" && same(s.position, first.position),
  );
  const here = cells.get(first.areaId);
  // Floor confirmation and location tracking must use the same wing as
  // the button. Only nodes on the routed copy acquire the registration.
  segment.nodes = segment.nodes.map((n) => {
    if (n.kind !== "stairs") return n;
    const cell = cells.get(n.areaId);
    if (
      !cell ||
      (cell.areaId !== incoming?.nextLanding &&
        cell.areaId !== outgoing?.landing)
    )
      return n;
    return { ...n, building: cell.building, physicalLevel: cell.level };
  });
  if (continuing(incoming, outgoing, segment)) {
    if (walk) steps.splice(steps.indexOf(walk), 1);
    const next = cells.get(outgoing.nextLanding);
    outgoing.label =
      (outgoing.stairDirection > 0 ? "Поднимитесь" : "Спуститесь") +
      " по той же лестнице на " +
      next.level +
      " этаж";
    return;
  }
  if (outgoing?.tower) {
    let end = i;
    while (
      continuing(transitions[end], transitions[end + 1], segments[end + 1])
    )
      end++;
    if (end > i) {
      const level = cells.get(transitions[end].nextLanding).level;
      outgoing.label += ". Оставайтесь на лестнице до " + level + " этажа";
    }
  }
  if (walk && here && incoming?.nextLanding === here.areaId) {
    const exit = exitName(
      here,
      segment.nodes.find((n) => n.areaId !== here.areaId),
    );
    if (exit)
      walk.text =
        here.level + " этаж. Выйдите с лестницы в сторону корпуса " + exit;
  }
}

// Explain a gap only after the router has verified that the other endpoint
// is reachable from the entrance. Absence of an exit on a plan is not a closure.
export function towerGap(graph, room, label, origin) {
  if (graph.campusId !== "v-86" || !room) return null;
  const cell = [...cells.values()].find(
    (c) =>
      !c.wing && c.floorId === room.floorId && c.building === room.building,
  );
  if (!reviewed(graph, cell)) return null;
  return (
    "На плане " +
    cell.level +
    " этажа корпуса " +
    cell.building +
    " не отмечен выход с лестницы в коридор. Уточните " +
    (origin ? "выход со стороны " : "проход к ") +
    label +
    " на месте."
  );
}

// For the six through-landings require *both* recorded door crossings in
// order. Passing a stair sign or touching a single portal is insufficient.
function throughLanding(graph, segment, steps) {
  if (!["v-86-floor1", "v-86-floor2"].includes(segment.floorId)) return;
  const ns = segment.nodes;
  const order = (s) => segment.points.findIndex((p) => same(s.position, p));
  for (let j = 1; j < ns.length - 2; j++) {
    const a = ns[j],
      b = ns[j + 1];
    const cell = cells.get(a.areaId);
    if (
      !cell?.hall ||
      !reviewed(graph, cell) ||
      a.kind !== "door" ||
      b.kind !== "door" ||
      b.areaId !== a.areaId ||
      ns[j - 1].kind !== "door" ||
      ns[j + 2].kind !== "door"
    )
      continue;
    const enter = exitName(cell, ns[j - 1]),
      exit = exitName(cell, ns[j + 2]);
    if (!enter || !exit || enter === exit) continue;
    const index = steps.findIndex((s) => order(s) > j);
    steps.splice(index < 0 ? steps.length : index, 0, {
      kind: "walk",
      floorId: segment.floorId,
      position: a.position,
      environment: "indoor",
      towerCrossing: cell.areaId,
      text:
        "Пройдите через лестничную площадку в сторону корпуса " +
        exit +
        ". Оставайтесь на " +
        cell.level +
        " этаже",
    });
  }
}

export function towerEndpoint(graph, node) {
  if (graph.campusId !== "v-86" || node?.kind !== "stairs") return null;
  const here = cells.get(node.areaId) || localAreas.get(node.areaId);
  if (!reviewed(graph, here) || node.floorId !== here.floorId) return null;
  if (localAreas.has(node.areaId)) {
    for (const link of localStairs.values()) {
      const landing =
        link.lower.floorId === node.floorId ? link.lower : link.upper;
      if (
        landing.areaId === node.areaId &&
        altairPortal(graph, link.number, node, landing.position)
      ) {
        if (link.site) return link.site.at[landing === link.lower ? 0 : 1];
        return (
          "Площадка на " +
          here.level +
          " этаже · " +
          link.pair +
          " · " +
          link.side
        );
      }
    }
    return null;
  }
  for (const link of links.values()) {
    const up = link.lower === here;
    if (
      (up || link.upper === here) &&
      same(node.position, up ? link.start : link.end)
    ) {
      const direction = up ? "подъёма" : "спуска",
        level = up ? link.upper.level : link.lower.level;
      return (
        "Площадка корпуса " +
        here.building +
        " на " +
        here.level +
        " этаже, у " +
        direction +
        " на " +
        level +
        " этаж"
      );
    }
  }
  return null;
}

// In one trip the same source sheet can be visited in two isolated wings.
// A stage title lists only the landings and sides actually reached. These
// short names do not assign an entire shared corridor to either building.
// Only the documented side of each junction can identify the wing. Area
// 31 serves both К and Л. Its route can go to either end or to the stairs.
// The lower hall and all rooms in the detached drawing use separate keys.
const galleryWings = new Map([
  ...[37, 321, 317, 345, 332, 116, 164, 32, 127].map((i) => [
    areaId(1, i),
    "К",
  ]),
  ...[51, 54, 12, 4, 3, 44].map((i) => [areaId(1, i), "Л"]),
  [areaId(1, 354), "М"],
  [areaId(1, 285), "М"],
  [areaId(1, 355), "Р"],
  [areaId(1, 315), "Р"],
  [areaId(0, 39), "К"],
  [areaId(0, 12), "Л"],
  ["v-86--floor-3--2ob", "Л"],
  ["v-86--floor-3--2mt", "Л"],
  [areaId(2, 96), "К"],
  ["v-86--floor-4--4gp", "З"],
]);
function labelTowerVisit(graph, segment) {
  const path = [];
  const add = (b) => {
    if (b && path.at(-1) !== b) path.push(b);
  };
  const ns = segment.nodes;
  const visit = ns[0]?.sourceLevel;
  const gallery =
    graph.kGallery &&
    [0, 1, 2].includes(visit) &&
    segment.floorId === floorId(visit) &&
    graph.source?.geometrySha256?.[segment.floorId] === geometry[visit];
  let level;
  for (const [i, n] of ns.entries()) {
    if (gallery) add(galleryWings.get(n.areaId));
    const cell = cells.get(n.areaId);
    if (!reviewed(graph, cell) || cell.floorId !== segment.floorId) continue;
    level = cell.level;
    add(exitName(cell, ns[i - 1]));
    add(cell.building);
    add(exitName(cell, ns[i + 1]));
  }
  if (
    gallery &&
    (path.length > 1 || ns.some((n) => n.areaId === "v-86--floor-3--2mt"))
  )
    level = visit;
  if (level != null)
    segment.towerVisit = path.map((b) => b + "·" + level).join(" → ");
}

// For guided steps only. At a stair or a named threshold the next corridor
// often has no wing. Do not retain the building from a previous visit to the
// same sheet, or extend the doorway's identity to a GPS sample nearby.
export function towerRouteContext(floor, point, nodes) {
  if (
    floor?.campusId !== "v-86" ||
    !Array.isArray(nodes) ||
    !Array.isArray(point)
  )
    return null;
  const matches = nodes.filter(
    (n) =>
      n.floorId === floor.id &&
      n.position &&
      Math.hypot(n.position[0] - point[0], n.position[1] - point[1]) < 1e-5,
  );
  if (matches.length !== 1) return null;
  const n = matches[0];
  const cell = cells.get(n.areaId) || localAreas.get(n.areaId);
  const landing =
    cell &&
    cell.floorId === floor.id &&
    planOutlineKey(floor.polygons?.find((p) => p.id === cell.areaId)) ===
      cell.key;
  const room =
    n.kind === "door" &&
    n.sourceNodeIds?.length === 2 &&
    n.roomId &&
    floor.polygons?.some(
      (p) => p.roomId === n.roomId && p.building === n.building,
    );
  const building = landing ? cell.building : room ? n.building : null;
  const physicalLevel = landing ? cell.level : n.physicalLevel;
  return building &&
    floor.level === physicalLevel &&
    floor.buildingLevels?.[building] === physicalLevel
    ? { building, physicalLevel }
    : null;
}
