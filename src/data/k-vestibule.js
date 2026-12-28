import {
  approachWalk,
  approachGraph,
  approachFloor,
  approachHeight,
} from "./k-approaches.js";
import { fitGalleryAccess, fitGalleryFloor } from "./k-gallery.js";
import { planOutlineKey } from "./plan-guard.js";
import { rect } from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";

// itht-001 (at the turnstiles) and the reverse view from the two
// museum doors in itht-002. Enter on the intermediate landing, go up
// straight to the gallery, or down on either flank to the lower hall.
// All heights and offsets are approximate, in the two original plan frames.
const historyDoor = "v-86--floor-3--2n8",
  exhibitionsDoor = "v-86--floor-3--2nd";
export const kEdge = "v-86:edge:5784";
const lower = "v-86-floor0",
  upper = "v-86-floor1";
const lowerHall = lower + "-area-39",
  upperHall = upper + "-area-37";
const ref = "tr-XZmjRu3x_";
const lo = "v-86:floor-0:hp:",
  hi = "v-86:floor-3:2nm:";
const nodes = [lo + "portal:j3", hi + "portal:2yg"];
const source = [
  [1.8185, 56.2185],
  [1.6495, 61.5305],
];
const near = (p, q) =>
  Array.isArray(p) && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0001;
export const kProfile = {
  center: 1.75,
  top: 58.22,
  apron: 62.06,
  bottom: 58.62,
  width: 4.08,
  sideWidth: 2.06,
  // Left and right as seen from the turnstiles.
  left: -1.55,
  right: 5.05,
  posts: [-2.99, 6.42],
  fraction: 0.5,
};
const { left, right, top, bottom, apron, center, posts } = kProfile;
const obstacles = [
  [
    ...[left, right].map((x) => rect(x - 1.11, bottom, x + 1.11, 62.66)),
    ...posts.map((x) => rect(x - 0.25, 59.32, x + 0.25, 59.95)),
    rect(-0.46, 61.08, 3.98, 62.66),
    // Leave access to the actual door behind the central run.
    rect(7.7, 60.65, 16.56, 62.28),
    rect(18.64, 61.74, 20.23, 62.52),
    rect(10.08, 59.71, 10.64, 60.27),
    rect(19.27, 59.1, 19.83, 59.66),
  ],
  [
    // The central flight belongs to the walking surface of plan 1.
    // The parallel descents are reached only from the apron.
    rect(-3.3, top, -0.12, apron + 0.16),
    rect(3.62, top, 6.83, apron + 0.16),
    rect(0.83, 53.42, 2.52, 54.44),
  ],
];
const geometry = [
  "e66d6474e8d059a8163c1599e5ccf0e07df43df895126a53dea8dbe249c3d8d2",
  "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3",
];

const floorCache = new WeakMap();
export function withKVestibuleFloor(floor) {
  if (
    ![lower, upper].includes(floor?.id) ||
    floor.kVestibule ||
    floor.units !== "meters" ||
    !floor.polygons ||
    !floor.transitions
  )
    return floor;
  if (floorCache.has(floor)) return floorCache.get(floor);
  const i = floor.id === lower ? 0 : 1;
  const checks = i
    ? [
        [upperHall, "9a161d20"],
        ["v-86--floor-3--2ni", "22fe8a02"],
        [upper + "-area-41", "d0a09a22"],
        [upper + "-area-43", "173ff635"],
      ]
    : [
        [lowerHall, "878384b6"],
        [lower + "-area-26", "5dd03caf"],
      ];
  const hit = floor.transitions.filter((t) => t.id === kEdge);
  if (
    floor.level !== i ||
    hit.length !== 1 ||
    hit[0].kind !== "stairs" ||
    hit[0].sourceId !== ref ||
    hit[0].targetFloorId !== (i ? lower : upper) ||
    !near(hit[0].position, source[i]) ||
    !near(hit[0].targetPosition, source[1 - i]) ||
    checks.some(
      ([id, key]) =>
        planOutlineKey(floor.polygons.find((p) => p.id === id)) !== key,
    )
  )
    return floor;
  const result = {
    ...floor,
    kVestibule: true,
    fixedObstacles: [
      ...(floor.fixedObstacles || []),
      ...obstacles[i].map((points, k) => ({
        id: floor.id + "-vestibule-" + k,
        areaId: i ? upperHall : lowerHall,
        points,
      })),
    ],
  };
  const adjusted = fitGalleryFloor(approachFloor(result));
  floorCache.set(floor, adjusted);
  return adjusted;
}

const graphCache = new WeakMap();
export function withKVestibule(graph) {
  if (
    graph?.campusId !== "v-86" ||
    graph.kVestibule ||
    graph.units !== "meters" ||
    !graph.nodes?.length ||
    !graph.edges?.length ||
    [lower, upper].some(
      (id, i) => graph.source?.geometrySha256?.[id] !== geometry[i],
    )
  )
    return graph;
  if (graphCache.has(graph)) return graphCache.get(graph);
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const matches = graph.edges.filter((e) => e.id === kEdge),
    e = matches[0];
  if (
    matches.length !== 1 ||
    e.kind !== "stairs" ||
    !e.eligible ||
    !e.bidirectional ||
    e.sourceId !== ref ||
    e.from !== nodes[0] ||
    e.to !== nodes[1] ||
    nodes.some((id, i) => {
      const n = byId.get(id);
      return (
        n?.kind !== "stairs" ||
        n.areaId !== [lowerHall, upperHall][i] ||
        n.floorId !== [lower, upper][i] ||
        n.roomId ||
        !near(n.position, source[i])
      );
    })
  )
    return graph;
  const positions = new Map([
    [nodes[0], [right, bottom - 0.3]],
    [nodes[1], [right, apron + 0.44]],
    [hi + "n9", [left, apron + 0.91]],
    [hi + "n10", [right, apron + 0.91]],
    [hi + "n12", [center, apron + 0.81]],
    [hi + "anchor", [center, apron + 0.2]],
    [hi + "n11", [0.16, apron + 0.76]],
    [hi + "n13", [3.34, apron + 0.76]],
  ]);
  const sourceWalk = graph.edges.find((e) => e.id === "v-86:edge:719");
  if (
    !sourceWalk?.eligible ||
    sourceWalk.kind !== "corridor" ||
    !sourceWalk.bidirectional ||
    ![sourceWalk.from, sourceWalk.to].includes(hi + "n12") ||
    ![sourceWalk.from, sourceWalk.to].includes(hi + "n4") ||
    ![
      ...positions.keys(),
      hi + "n4",
      lo + "n100",
      lo + "n91",
      lo + "n13",
      lo + "anchor",
      lo + "n77",
    ].every((id) => byId.has(id))
  )
    return graph;
  const added = [],
    links = [];
  const point = (n, id, position, kind = "waypoint") => {
    const item = {
      ...byId.get(n),
      id,
      position,
      kind,
      walkingAdjustment: "k-vestibule",
    };
    byId.set(id, item);
    added.push(item);
    return id;
  };
  const walk = (from, to, parent) => {
    const a = positions.get(from) || byId.get(from).position,
      b = positions.get(to) || byId.get(to).position;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    links.push({
      id: "v-86:k-approach:" + links.length,
      from,
      to,
      kind: "corridor",
      bidirectional: true,
      distanceMeters: d,
      cost: d,
      sourceId: null,
      eligible: true,
      preserveShape: true,
      ...(parent ? { originalSourceEdgeId: parent } : {}),
    });
  };
  const west = nodes.map((n, i) =>
    point(n, n + ":left", [left, i ? apron + 0.44 : bottom - 0.3], "stairs"),
  );
  links.push({
    ...e,
    id: kEdge + ":left",
    from: west[0],
    to: west[1],
    originalSourceEdgeId: kEdge,
  });
  walk(west[1], hi + "n9");
  walk(west[1], hi + "n11");
  walk(west[1], hi + "door:2g1");
  walk(west[0], lo + "n100");
  walk(west[0], lo + "n91");
  walk(west[0], lo + "n13");
  walk(nodes[0], lo + "anchor");
  walk(nodes[0], lo + "n77");
  const foot = point(hi + "n12", hi + "rise", [center, apron]);
  const head = point(hi + "n4", hi + "gallery", [center, top]);
  walk(hi + "n12", foot, sourceWalk.id);
  walk(foot, head, sourceWalk.id);
  walk(head, hi + "n4", sourceWalk.id);
  const fitted = fitWalkingSurface(
    {
      ...graph,
      nodes: [...graph.nodes, ...added],
      edges: [...graph.edges, ...links],
    },
    {
      reason: "k-vestibule",
      positions,
      barriers: new Map([
        [lowerHall, obstacles[0]],
        [upperHall, obstacles[1]],
      ]),
    },
  );
  const points = new Map(fitted.nodes.map((n) => [n.id, n]));
  const result = {
    ...fitted,
    kVestibule: true,
    edges: fitted.edges.map((edge) => {
      if (
        edge.kind !== "corridor" ||
        !edge.eligible ||
        edge.originalSourceEdgeId === sourceWalk.id
      )
        return edge;
      const a = points.get(edge.from),
        b = points.get(edge.to);
      if (
        a?.areaId === upperHall &&
        b?.areaId === upperHall &&
        Math.min(a.position[1], b.position[1]) < top &&
        Math.max(a.position[1], b.position[1]) > apron
      )
        return { ...edge, eligible: false, blockedBy: "k-central-flight" };
      return edge;
    }),
  };
  const adjusted = fitGalleryAccess(approachGraph(result), obstacles[1]);
  graphCache.set(graph, adjusted);
  return adjusted;
}

export function kHeight([x, z], floor) {
  if (x > 25 && floor?.kApproaches) return approachHeight([x, z], floor);
  if (x < -4 || x > 7.5 || z <= top || z > 68.4) return 0;
  return -kProfile.fraction * Math.min(1, (z - top) / (apron - top));
}

export function kWalkNodes(graph, routeNodes) {
  if (!graph.kVestibule) return routeNodes;
  return routeNodes.map((n) => {
    if (n.floorId !== upper) return n;
    const local = graph.kApproaches && approachWalk(n);
    if (local) return local;
    const fraction = kHeight(n.position);
    return fraction || n.id === hi + "gallery"
      ? { ...n, stairFraction: fraction }
      : n;
  });
}
export function kTransition(graph, edge, from) {
  if (!graph.kVestibule || ![kEdge, kEdge + ":left"].includes(edge?.id))
    return {};
  const up = from.floorId === lower;
  const branch = edge.id === kEdge ? "right" : "left";
  return {
    geometryStatus: "itht-vestibule",
    kBranch: branch,
    label: up
      ? "Поднимитесь по боковой лестнице в вестибюль у главного входа · уровень 1"
      : "Спуститесь по боковой лестнице в нижний холл · уровень 0",
  };
}

export function kInstructions(graph, segment, steps, toId) {
  if (!graph.kVestibule || segment.floorId !== upper || !steps.length) return;
  const { nodes: ns } = segment;
  const first = ns[0],
    last = ns.at(-1);
  const a = ns.findIndex((n) => n.id === hi + "rise"),
    b = ns.findIndex((n) => n.id === hi + "gallery");
  const side = [first, last].find((n) =>
    [nodes[1], nodes[1] + ":left"].includes(n.id),
  );
  const startsAtEntry =
    first.areaId === "v-86--floor-3--2ni" || first.position[1] > 65;
  const fromEntry = startsAtEntry ? "За турникетами " : "";
  const rightSide = side?.id === nodes[1];
  // The two flanks look reversed from the museum gallery.
  const turn = rightSide ? "налево" : "направо";
  const toward = rightSide ? "вправо" : "влево";
  const cue = (n, text, direction) => ({
    kind: direction ? "turn" : "walk",
    text,
    position: n.position,
    floorId: upper,
    ...(direction ? { direction } : { environment: "indoor" }),
  });
  const onRun =
    first.position[1] > top &&
    first.position[1] < apron &&
    first.position[0] > -0.12 &&
    first.position[0] < 3.62;
  if (!onRun && (a < 0 || b < 0)) {
    if (!side) return;
    const label =
      side === last
        ? fromEntry +
          (startsAtEntry ? "сверните" : "Пройдите") +
          " " +
          toward +
          " к боковому спуску вдоль широкой лестницы"
        : "Идите к выходу через турникеты";
    steps.splice(0, steps.length, cue(first, label));
    return;
  }
  const up = onRun ? b >= 0 : a < b;
  const local = (s) =>
    s.position[1] >= 54.9 &&
    s.position[1] <= 68.4 &&
    Math.abs(s.position[0] - center) < 5.32;
  const around = steps.filter(
    (s) => s.kind === "turn" && !local(s) && (!onRun || s.position[1] < top),
  );
  if (up) {
    const text = side
      ? "Развернитесь на площадке. Поднимитесь по широкой лестнице к бюсту Ломоносова"
      : startsAtEntry
        ? "За турникетами поднимитесь прямо по широкой лестнице к бюсту Ломоносова"
        : "Поднимитесь по широкой лестнице к бюсту Ломоносова";
    const museum =
      toId === historyDoor
        ? "Слева от бюста — исторический зал К-101"
        : toId === exhibitionsDoor
          ? "Справа от бюста — зал сменных экспозиций К-124"
          : null;
    const i = ns.findIndex((n) => n.id === hi + "n4");
    const dir = ns[i + 1]?.position[0] < center ? "left" : "right";
    steps.splice(
      0,
      steps.length,
      cue(first, text),
      ...(i < 0 || i === ns.length - 1
        ? []
        : [
            cue(
              ns[i],
              museum ||
                (dir === "left"
                  ? "Поверните налево у бюста Ломоносова"
                  : "Поверните направо у бюста Ломоносова"),
              dir,
            ),
          ]),
      ...around,
    );
  } else {
    const main = cue(
      ns[b] || first,
      "Спуститесь по широкой лестнице к турникетам",
    );
    const branch = side
      ? [
          cue(
            ns[a] || first,
            "На площадке поверните " +
              turn +
              " и развернитесь к боковому спуску",
            rightSide ? "left" : "right",
          ),
        ]
      : [];
    const index = ns.findIndex((n) => n.id === hi + "n4");
    const approach = ns[index];
    const offset = ns[index - 1]?.position[0] - center;
    const back =
      approach && Math.abs(offset) > 3.8
        ? cue(
            approach,
            (offset > 0
              ? "У бюста Ломоносова поверните налево"
              : "У бюста Ломоносова поверните направо") +
              " и спуститесь по широкой лестнице к турникетам",
            offset > 0 ? "left" : "right",
          )
        : approach
          ? { ...main, position: approach.position }
          : main;
    const inGallery =
      first.areaId === upperHall ||
      [historyDoor, exhibitionsDoor].includes(first.areaId);
    steps.splice(
      0,
      steps.length,
      ...(onRun
        ? []
        : inGallery
          ? [cue(first, "Пройдите к бюсту Ломоносова у широкой лестницы")]
          : steps.filter((s) => s.kind === "walk")),
      ...around,
      back,
      ...branch,
    );
  }
}

// One source transition. Two lane choices, both of which obey closure
// of the parent. The central steps stay in their own walking section.
export const kReferences = [lower, upper].map((floorId, i) => ({
  id: "v86-vestibule-" + i,
  floorId,
  strictSourceMarkerMatch: true,
  sourceMarkerIds: [kEdge, kEdge + ":left"],
  label: i ? "Лестница у турникетов" : "Боковые лестницы нижнего холла",
  routingPortals: [kEdge, kEdge + ":left"].map((sourceEdgeId, j) => ({
    sourceEdgeId,
    floorId,
    sourceTransitionId: ref,
    position: j ? [left, i ? apron + 0.44 : bottom - 0.3] : source[i],
  })),
}));

export function kStairLayouts(floor) {
  if (!withKVestibuleFloor(floor)?.kVestibule) return [];
  const i = floor.level;
  const area = i ? upperHall : lowerHall;
  if (!floor.polygons.some((p) => p.id === area)) return [];
  const r = kReferences[i];
  const frame = {
    origin: [-3, 58],
    axisU: [1, 0],
    axisV: [0, 1],
    size: [9.5, 5],
  };
  const u = (x) => (x + 3) / 9.5,
    v = (z) => (z - 58) / 5;
  const side = [right, left].map((x, j) => ({
    from: [u(x), v(bottom)],
    to: [u(x), v(apron)],
    width: kProfile.sideWidth,
    treadCount: 11,
    baseFraction: -i,
    topFraction: 0.5 - i,
    sourceTransitionId: r.sourceMarkerIds[j],
    approach: [u(x), v(bottom - 0.3)],
    exit: [u(x), v(apron + 0.44)],
    rails: true,
  }));
  const main = {
    from: [u(center), v(apron)],
    to: [u(center), v(top)],
    width: kProfile.width,
    treadCount: 12,
    baseFraction: -0.5,
    topFraction: 0,
    local: true,
  };
  const flights = i ? [...side, main] : side;
  const planFlights = flights.map((f) =>
    i && !f.local ? { ...f, from: [f.from[0], v(59.36)] } : f,
  );
  const planFootprints = planFlights.map((f) =>
    rect(
      f.from[0] - f.width / 19,
      Math.min(f.from[1], f.to[1]),
      f.from[0] + f.width / 19,
      Math.max(f.from[1], f.to[1]),
    ),
  );
  return [
    {
      ...r,
      kVestibule: true,
      frame,
      center: i ? [center, 62.63] : [center, 56.67],
      fitAreaId: area,
      building: "К",
      campusId: "v-86",
      physicalFloor: i,
      sourcePortals: [r.routingPortals[0]],
      geometryCenter: [center, 60.2],
      geometryStatus: "vr-plan-approximate-height",
      geometrySource: "itht-vestibule",
      geometryEvidence: "itht-001, itht-002",
      shapeReviewStatus: "vr-plan-observed",
      dimensionsStatus: "approximate",
      existenceStatus: "source-graph-existence",
      routingStatus: "source-graph-transition",
      shape: "three-parallel-flights",
      sourcePhotoIds: [],
      sourcePhotos: [],
      levelRole: i ? "entrance-and-gallery" : "lower-departure",
      note: "У турникетов широкая лестница поднимается к музею. По обе стороны от неё — спуски к нижнему холлу. Форма по экскурсии ИТХТ, размеры и число ступеней приблизительные.",
      footprint: rect(0.01, v(top), 0.995, v(apron)),
      planFlights,
      planFootprints,
      flights,
      landings: i
        ? []
        : [
            {
              elevationFraction: 0.5,
              points: rect(u(-2.78), v(apron), u(6.26), v(62.49)),
              railEdges: [],
            },
          ],
      colors: { structure: "#e0d9ce", nosing: "#aaa8a1", railing: "#48444a" },
    },
  ];
}

export function kStairPath(t, floor, display, rise, stack) {
  if (!display || t.geometryStatus !== "itht-vestibule") return null;
  const i = floor.level,
    x = kProfile[t.kBranch];
  const up = t.fromFloorId === lower;
  const low = up ? t.point : t.targetPoint,
    high = up ? t.targetPoint : t.point;
  if (!near(low, [x, bottom - 0.3]) || !near(high, [x, apron + 0.44]))
    return null;
  const y = 0.31 - rise * i,
    landing = y + 0.1 + rise * 0.5;
  // Split precisely at the top tread when both plans are visible.
  const path = [
    [x, y, low[1]],
    [x, y + 0.1, bottom],
    [x, landing, apron],
    [x, landing, high[1]],
  ];
  const points = stack ? (i ? path.slice(-2) : path.slice(0, 3)) : path;
  return {
    points: up ? points : points.reverse(),
    sourcePoint: i ? high : low,
    sourceEdgeId: t.sourceEdgeId,
    sectionAtLanding: true,
    status: "itht-vestibule",
    anchorAtEnd: floor.id === t.toFloorId,
  };
}
