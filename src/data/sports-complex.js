import { fitSportsLandings } from "./sports-stair.js";
import { libraryPassageSegmentCovered as covered } from "./library-passage.js";
// В78, строение 5. The public BTI plan (see docs/WEB_D_SPORTS.md,
// p. 82, stair Б, corridor 5) shows a continuous T junction here.
// The imported room renderer treats the shared polygon edge as a wall.
export const SPORTS_LOBBY = "v-78-floor0-area-40";
export const LARGE_HALL = "v-78--floor-1--6kk";
export const SPORTS_HALLS = {
  [LARGE_HALL]: "верхний зал",
  "v-78--floor-0--24v": "нижний зал",
  "v-78--floor-0--24d": "физкультурный зал",
};
export function sportsHallTitle(id) {
  const name = SPORTS_HALLS[id];
  if (!name) return null;
  return id === LARGE_HALL
    ? "Большой зал"
    : name[0].toUpperCase() + name.slice(1);
}
export const SPORTS_JUNCTION = "v-78:sports:stair-b-corridor-5";
const floorId = "v-78-floor0";
const matches = (p, q) => p?.[0] === q[0] && p[1] === q[1];
const anchor = (id, area, point) => [
  "v-78:floor-0:" + id,
  "v-78-floor0-area-" + area,
  point,
];
// Only uninterrupted corridor intersections visible on the lower plan.
// Closed rooms and the two transverse doorways are not shortcuts.
const passages = [
  [
    SPORTS_JUNCTION,
    [275.401, -80.4096],
    [272.77, -81.4766],
    anchor("23i:n109", 248, [274.648, -81.96757]),
    anchor("23y:n0", 264, [274.239, -79.97657]),
  ],
  [
    "v-78:sports:stair-a-corridor-7",
    [244.983, -92.7396],
    [242.357, -93.7516],
    anchor("23i:n11", 248, [244.091, -94.27957]),
    anchor("24b:n0", 267, [243.252, -91.95157]),
  ],
  [
    "v-78:sports:intake-south",
    [284.594, -79.0656],
    [283.83, -77.0306],
    anchor("23i:n120", 248, [282.91, -78.53957]),
    anchor("23e:n16", 244, [285.26, -77.60757]),
  ],
  [
    "v-78:sports:intake-north",
    [288.166, -87.6976],
    [287.387, -85.7206],
    anchor("232:n4", 32, [286.605, -87.26657]),
    anchor("23e:n3", 244, [291.64, -85.41757]),
  ],
];
const floorVersion =
  "6d0694bae1ad2e47b9689341749c92e1ef83b91996676c4120e97d2124867bec";
const graphVersion =
  "6279e0c77ad3e70274aadc6622c64c17282a3e90e4cc5858c19975125c4f632b";
const geometryVersion =
  "1963609b3d52d68f2d20c1999cb3411cd6fa935fe97cebd5ebd126454c6c94b5";
const lobbyAnchor = anchor("240:n2", 40, [266.746, -66.68757]);
const anchors = [lobbyAnchor, ...passages.flatMap((r) => r.slice(3))];
export const sportsLobby = {
  id: SPORTS_LOBBY,
  campusId: "v-78",
  floorId,
  level: 0,
  building: null,
  label: "Спорткомплекс",
  kind: "entrance",
  center: lobbyAnchor[2],
  hasPolygon: true,
  confidence: "source-plan",
  searchAliases: [
    "спортивный комплекс",
    "спортивный корпус",
    "спорткорпус",
    "физкультурный комплекс",
    "физкультурно оздоровительный комплекс",
    "ФОК",
    "вход в спорткомплекс",
    "переход в спорткомплекс",
    "спорткомплекс мирэа",
    "sports complex",
  ],
};
const byFloor = new WeakMap();
const pair = (p, a, b) =>
  p?.kind === "unclassified" &&
  !p.holes?.length &&
  p.points?.some(
    (q, i) => matches(q, a) && matches(p.points[(i + 1) % p.points.length], b),
  );
function throughOpening({ a, b, start, end }, u, v) {
  const [dx, dz] = [v[0] - u[0], v[1] - u[1]],
    [sx, sz] = [b[0] - a[0], b[1] - a[1]];
  const det = dx * sz - dz * sx;
  if (Math.abs(det) < 1e-10) return false;
  const t = ((a[0] - u[0]) * dz - (a[1] - u[1]) * dx) / det;
  if (t < 0 || t > 1) return false;
  const p = [a[0] + t * sx, a[1] + t * sz];
  return covered(u, p, start) && covered(p, v, end);
}

export function throughSportsJunction(floor, u, v) {
  return (
    floor.sportsJunction?.openings?.some(
      (o) => throughOpening(o, u, v) || throughOpening(o, v, u),
    ) || false
  );
}
export function withSportsJunction(floor) {
  if (
    floor?.id !== floorId ||
    floor.campusId !== "v-78" ||
    floor.sportsJunction ||
    floor.source?.svgSha256 !== floorVersion ||
    !floor.walls ||
    !floor.polygons
  )
    return floor;
  if (byFloor.has(floor)) return byFloor.get(floor);
  const omit = new Set(),
    openings = [];
  for (const [id, a, b, u, v] of passages) {
    const walls = floor.walls.filter(
      (w) =>
        w.source === "source-svg-boundary" &&
        ((matches(w.a, a) && matches(w.b, b)) ||
          (matches(w.a, b) && matches(w.b, a))),
    );
    const start = floor.polygons.find((p) => p.id === u[1]),
      end = floor.polygons.find((p) => p.id === v[1]);
    const opening = { id, a, b, start, end };
    if (
      walls.length !== 1 ||
      !pair(start, b, a) ||
      !pair(end, a, b) ||
      !throughOpening(opening, u[2], v[2])
    )
      return floor;
    openings.push(opening);
    omit.add(walls[0]);
  }
  const view = {
    ...floor,
    walls: floor.walls.filter((w) => !omit.has(w)),
    sportsJunction: { id: SPORTS_JUNCTION, openings },
  };
  byFloor.set(floor, view);
  return view;
}
const byGraph = new WeakMap();
export function withSportsComplexGraph(graph) {
  if (
    graph?.campusId !== "v-78" ||
    graph.sportsJunction ||
    graph.units !== "meters" ||
    graph.source?.sha256 !== graphVersion ||
    graph.source?.geometrySha256?.[floorId] !== geometryVersion
  )
    return graph;
  if (byGraph.has(graph)) return byGraph.get(graph);
  if (
    !graph.nodes ||
    !graph.edges ||
    !graph.rooms ||
    graph.rooms[SPORTS_LOBBY] ||
    graph.edges.some((e) => passages.some((row) => row[0] === e.id)) ||
    !anchors.every(([id, area, point]) => {
      const nodes = graph.nodes.filter((n) => n.id === id),
        n = nodes[0];
      return (
        nodes.length === 1 &&
        n.floorId === floorId &&
        n.areaId === area &&
        n.kind === "waypoint" &&
        !n.roomId &&
        matches(n.position, point) &&
        graph.edges.some(
          (e) =>
            e.eligible &&
            e.kind === "corridor" &&
            (e.from === id || e.to === id),
        )
      );
    })
  )
    return graph;
  const [nodeId] = lobbyAnchor;
  const links = passages.map(([id, , , [from, , u], [to, , v]]) => {
    const distanceMeters = Math.hypot(u[0] - v[0], u[1] - v[1]);
    return {
      id,
      from,
      to,
      kind: "corridor",
      bidirectional: true,
      distanceMeters,
      cost: distanceMeters,
      eligible: true,
      ephemeral: true,
      source: "bti-v78-building-5-p82",
      confidence: "plan-corroborated",
      distanceStatus: "source-plan-local-estimate",
    };
  });
  const result = {
    ...graph,
    sportsJunction: SPORTS_JUNCTION,
    rooms: {
      ...graph.rooms,
      [SPORTS_LOBBY]: {
        nodeId,
        label: sportsLobby.label,
        kind: sportsLobby.kind,
        floorId,
        building: null,
        physicalLevel: null,
        connected: true,
      },
    },
    edges: [...graph.edges, ...links],
  };
  const fitted = fitSportsLandings(result);
  byGraph.set(graph, fitted);
  return fitted;
}

// Numeric labels such as "17" in this wing denote plan rooms, not verified
// teaching rooms. Keep them out of the automatic classroom furnishing rule.
const supportRooms = new Set(
  "230 231 233 234 235 236 238 239 241 243 244 246 248 250 251 252 253 22k 22l 22m 22n 22o 22p 22r 22v 22w 22y 23a 23b 23d 23f 23g 23h 23l 23m 23o 23p 23q 23r 23t 23u 23v 23x 23z 24a 24e 24g 24i 24j 24k 24l 24m 24n 24p 24r 24s 24t 24u 24w 24y 24z"
    .split(" ")
    .map((k) => "v-78--floor-0--" + k),
);
export function sportsSupport(room) {
  return supportRooms.has(room?.roomId || room?.id);
}
// Identical native names, no numbers on the plan or confirmed door signs.
// Order describes just the named locker rooms, as approached from the
// sports lobby. Do not convert a position in this list to a room number.
const lockerPositions = new Map();
const lockerOrdinal = [
  "первая",
  "вторая",
  "третья",
  "четвёртая",
  "пятая",
  "шестая",
  "седьмая",
];
for (const [ids, far] of [
  [["231", "23l", "252", "23d", "23h", "23x", "24e"], false],
  [["233", "22p", "238", "23b"], true],
]) {
  const approach = far
    ? "От холла поверните направо, обойдите ряд комнат и вернитесь по параллельному коридору."
    : "От холла поверните налево в первый поперечный коридор.";
  for (const [i, id] of ids.entries()) {
    const order = i + 1 + "-я из " + ids.length;
    lockerPositions.set("v-78--floor-0--" + id, {
      order: lockerPositions.size + 1,
      landmark: (far ? "Дальний коридор" : "Ближний коридор") + " · " + order,
      description:
        approach +
        " На плане это " +
        lockerOrdinal[i] +
        " раздевалка справа. Другие двери в ряду пропускайте.",
    });
  }
}
lockerPositions.set("v-78--floor-0--250", {
  order: 12,
  landmark: "У лестницы А, напротив нижнего зала",
  description:
    "В первом поперечном коридоре поверните налево. В конце нижнего зала снова поверните налево к лестнице А. Дверь справа, до лестницы.",
});
for (const [id, location, description] of [
  [
    "22k",
    "У физкультурного зала",
    "На схемах расходится положение входа. Уточните у сотрудников, с какой стороны войти.",
  ],
  [
    "23t",
    "За залом, у душевой",
    "На старом плане здесь коридор. Назначение помещения и вход требуют проверки.",
  ],
  [
    "23v",
    "За залом, малая комната",
    "На старом плане здесь кладовая. Назначение помещения и вход требуют проверки.",
  ],
]) {
  lockerPositions.set("v-78--floor-0--" + id, {
    order: lockerPositions.size + 1,
    landmark: location + " · вход не проверен",
    description,
    uncertain: true,
  });
}
export function lockerPosition(room) {
  if (room?.label !== "Раздевалка") return null;
  return lockerPositions.get(room.roomId || room.id) || null;
}
export function sportsDescription(room) {
  const locker = lockerPosition(room);
  if (locker) return locker.description;
  switch (room.roomId || room.id) {
    case SPORTS_LOBBY:
      return "К раздевалкам идите прямо между маршами под площадкой. Чтобы попасть в большой зал, поверните к левому маршу и поднимитесь в сторону перехода. На площадке дважды поверните налево.";
    case LARGE_HALL:
      return "В холле спорткомплекса поднимитесь по левому маршу и дважды поверните налево. С верхней площадки войдите в большой зал. Справа — баскетбол, в двух других секциях — волейбольные сетки и футбольные ворота у стен. Расстановка показана схематично.";
    case "v-78--floor-0--24v":
      return "Войдите из перехода и пройдите через холл. Дверь в зал слева, перед поперечным коридором.";
    case "v-78--floor-0--24d":
      return "Из холла пройдите до поперечного коридора и поверните налево. Зал находится в дальнем конце коридора.";
    default:
      return null;
  }
}
