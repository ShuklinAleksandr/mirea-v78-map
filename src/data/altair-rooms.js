// Altair tour. Add identities to the existing Pulse polygons. Neither a
// new detached sheet nor a guess based on a missing room number is needed.
import {
  altairGround,
  fitAltairLabs,
  registerAltairGlass,
} from "./altair-fixtures.js";
import { planOutlineKey } from "./plan-guard.js";
import { nearPortal as same } from "./standard-stairs.js";

const floor = (n) => "v-86-floor" + n;
const area = (level, i) => floor(level) + "-area-" + i;
const edge = (n) => "v-86:edge:" + n;
const node = (level, id) => "v-86:floor-" + (level + 2) + ":" + id + ":";
const ground = [
  // area, anchor suffix, polygon checksum, label, plan centre, anchor,
  // crossing, first frame, landmark, optional aliases
  [
    399,
    "2xo",
    "0bae9535",
    "Вход в Альтаир",
    [-79.9093, 13.4033],
    [-79.90954, 13.403],
    2813,
    1,
    "Отдельный вход в технопарк. За тамбуром три турникета, прямо за ними дверь 101. Уточните допуск на месте.",
    ["Вход в технопарк", "Вход 86с2", "Альтаир вход", "Вход в строение 2"],
  ],
  [
    374,
    "2wz",
    "f7f1f745",
    "101",
    [-84.1024, -5.0453],
    [-76.17737, -1.4817],
    2794,
    2,
    "Лаборатория интерактивных систем виртуальной реальности. Главная дверь между лестницами, напротив турникетов. В крыльях есть стеклянные двери.",
    [
      "Лаборатория интерактивных систем виртуальной реальности",
      "Виртуальная реальность Альтаир",
      "VR Альтаир",
      "VR лаборатория Альтаир",
    ],
  ],
  [
    407,
    "2xw",
    "3592d0e3",
    "102",
    [-89.5409, 8.0483],
    [-89.53884, 8.04862],
    2809,
    46,
    "Техстанция радиоволновых систем и комплексов. За левой лестницей зелёная табличка перед тамбуром 103.",
    [
      "Техстанция радиоволновых систем и комплексов",
      "Радиоволновые системы Альтаир",
    ],
  ],
  [
    372,
    "2wx",
    "050f0d76",
    "107",
    [-67.8966, 8.3656],
    [-67.90522, 9.22651],
    2793,
    63,
    "Из холла пройдите мимо правой лестницы. Ищите боковую дверь перед табло выхода, напротив вешалок.",
    [],
  ],
  [
    386,
    "2xb",
    "164973e4",
    "109а",
    [-65.4622, -15.4706],
    [-65.45762, -14.45879],
    2810,
    66,
    "Лаборатория биохакинга. Из коридора напротив санузла войдите в общий тамбур. Дверь справа.",
    ["Биохакинг 109а", "Лаборатория биохакинга 109а"],
  ],
  [
    402,
    "2xr",
    "d10c773f",
    "109б",
    [-69.4887, -15.478],
    [-69.49113, -15.4882],
    2814,
    65,
    "Лаборатория биохакинга. Из коридора напротив санузла войдите в общий тамбур. Дверь прямо, немного правее входа.",
    ["Биохакинг 109б", "Лаборатория биохакинга 109б"],
  ],
  [
    391,
    "2xg",
    "5185efd7",
    "Лаборатория химии",
    [-68.0043, -19.3595],
    [-68.01025, -19.36334],
    2798,
    8,
    "Лаборатория органической и неорганической химии. В глубине правого крыла за 108, в торце коридора. Номер на табличке неразборчив.",
    ["Химия Альтаир", "Лаборатория органической и неорганической химии"],
  ],
];
const upper = [];
export const altairRooms = [ground, upper].flatMap((spec, i) =>
  spec.map(
    ([
      part,
      suffix,
      outline,
      label,
      center,
      position,
      gate,
      ref,
      description,
      aliases,
      more = {},
    ]) => {
      const level = i + 1,
        floorId = floor(level);
      return {
        id: area(level, part),
        label,
        kind: part === 399 ? "entrance" : "room",
        campusId: "v-86",
        floorId,
        level,
        center,
        building: null,
        outline,
        position,
        gate,
        nodeId: node(level, suffix) + "anchor",
        ref: "altair-" + String(ref).padStart(3, "0"),
        description,
        aliases,
        ...more,
      };
    },
  ),
);
const byId = new Map(altairRooms.map((p) => [p.id, p]));
export const primary101 = area(1, 374);
export const vestibule = area(1, 399);
const profiles = {
  108: [
    68,
    "Лаборатория юных исследователей. От правой лестницы по жёлтой полосе в коридор. Стеклянная дверь справа.",
    ["Лаборатория юных исследователей", "Юные исследователи"],
  ],
  200: [
    22,
    "Конференц-зал между лестницами на втором этаже. В холле две серые двери. Со стороны компьютерных классов есть стеклянные двери.",
    ["Конференц-зал Альтаир", "Альтаир конференц-зал"],
  ],
  201: [34, "Компьютерный класс в дальнем коридоре, рядом с 202.", []],
  202: [35, "Компьютерный класс между 201 и 203.", []],
  203: [
    38,
    "Класс Яндекс Лицея. Соседние классы 202 и 204.",
    ["Яндекс Лицей 203", "Лицей Яндекса 203"],
  ],
  204: [
    32,
    "Класс Яндекс Лицея. У поворота в дальний коридор, рядом с 203.",
    ["Яндекс Лицей 204", "Лицей Яндекса 204"],
  ],
  206: [
    28,
    "IT-школа Samsung. Со стороны холла второго этажа ищите вход справа в стеклянной перегородке, напротив зала 200.",
    ["Samsung", "Самсунг", "IT школа Samsung", "Школа Samsung"],
  ],
};
export function altairProfile(room, item) {
  const detail = byId.get(room.id),
    profile = profiles[item.label];
  const aliases = detail?.aliases || profile?.[2] || [];
  const description = detail?.description || profile?.[1];
  return {
    ...(description
      ? {
          photoHint: description,
          placeEvidence:
            detail?.ref || "altair-" + String(profile[0]).padStart(3, "0"),
        }
      : {}),
    searchAliases: [
      ...new Set([
        ...(room.searchAliases || []),
        ...aliases,
        ...[
          "86с2",
          "строение 2",
          "стр. 2",
          "Вернадского 86с2",
          "Альтаир",
          "Технопарк Альтаир",
          "Altair",
        ].flatMap((label) => [
          label + " " + room.label,
          room.label + " " + label,
        ]),
      ]),
    ],
  };
}
// The unloaded catalogue is keyed to the published annex anchors. When a
// floor is available, the polygon and both jambs must have passed as well.
export function withAltairCatalog(records, floors) {
  const available = new Set();
  const byKey = new Map(records.map((r) => [r.id, r]));
  const out = [];
  for (const [level, suffix, label] of [
    [1, "2xe", "108"],
    [2, "4jx", "200"],
  ]) {
    const check = byKey.get("v-86--floor-" + (level + 2) + "--" + suffix);
    if (
      check?.label !== label ||
      check.floorId !== floor(level) ||
      check.campusId !== "v-86" ||
      check.building
    )
      continue;
    const f = floors?.find((t) => t.id === check.floorId);
    for (const p of altairRooms.filter((r) => r.level === level)) {
      if (
        floors &&
        (!f?.altairRooms ||
          !f.polygons.some((q) => q.id === p.id && q.altairIdentity === p.ref))
      )
        continue;
      available.add(p.id);
      if (byKey.has(p.id)) continue;
      const { id, label, kind, level, center, building, campusId, floorId } = p;
      out.push({
        id,
        label,
        kind,
        campusId,
        floorId,
        level,
        building,
        center,
        hasPolygon: true,
        confidence: "vr-plan",
        sourceKind: "unclassified",
        altairIdentity: p.ref,
        ...altairProfile(p, p),
      });
    }
  }
  if (!out.length && !records.some((r) => r.altairIdentity)) return records;
  return [
    ...records.filter((r) => !r.altairIdentity || available.has(r.id)),
    ...out,
  ];
}

const entrance101 = "v-86:altair:101";
const doorOf = (name, level, a, b, c, width) => {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const point = (u) => a.map((v, i) => v + (b[i] - v) * (c + u / length));
  const center = point(0),
    d = 0.137475 / length;
  const offset = [(a[1] - b[1]) * d, (b[0] - a[0]) * d];
  return {
    name,
    level,
    a,
    b,
    center,
    plus: center.map((v, i) => v + offset[i]),
    minus: center.map((v, i) => v - offset[i]),
    door: {
      id: floor(level) + "-door-altair-" + name,
      a: point(-width * 0.5),
      b: point(width * 0.5),
      source: "altair-vr",
      confidence: "vr-plan",
    },
  };
};
// Left to right, plus = lobby. Width estimated from the double leaf.
const front = doorOf(
  "101",
  1,
  [-87.2463, 1.9711],
  [-72.6899, 2.0663],
  (-79.91 + 87.2463) / 14.5564,
  1.536,
);
function insert(f, portals) {
  const walls = [...f.walls],
    doors = [...f.doors];
  for (const p of portals) {
    const i = walls.findIndex((w) => same(w.a, p.a) && same(w.b, p.b));
    if (i < 0 || doors.some((d) => d.id === p.door.id)) return null;
    const w = walls[i];
    walls.splice(i, 1, { ...w, b: p.door.a }, { ...w, a: p.door.b });
    doors.push(p.door);
  }
  return { walls, doors };
}
const groundGates = [
  [225, [-67.4529, 6.7068], [-66.653, 6.713]],
  [232, [-69.3979, -13.9807], [-68.598, -13.9771]],
  [233, [-72.7442, -10.9395], [-72.741, -10.1396]],
  [236, [-90.8574, 4.3362], [-90.0574, 4.3461]],
  [238, [-80.3047, 14.4799], [-79.5048, 14.4812]],
  [241, [-87.1347, -10.0404], [-87.1271, -10.8404]],
  [243, [-72.5058, -17.0216], [-71.7059, -17.0132]],
  [244, [-67.8886, -13.7747], [-67.8811, -12.9748]],
  [248, [-80.5765, 12.3249], [-79.7766, 12.3263]],
  [249, [-70.4632, -12.0328], [-69.6636, -12.0102]],
];
export function withAltairRoomFloor(f) {
  const rows = altairRooms.filter((p) => p.level === f.level);
  if (!f.altairStairs || !rows.length || f.altairRooms) return f;
  for (const r of rows) {
    const p = f.polygons.find((p) => p.id === r.id);
    if (
      p?.inset !== "v86-building-2" ||
      p.kind !== "unclassified" ||
      p.label ||
      p.roomId ||
      !same(p.center, r.center) ||
      planOutlineKey(p) !== r.outline
    )
      return f;
  }
  const specific = f.level === 1;
  const junior = "v-86--floor-3--2xe";
  if (specific) {
    const p = f.polygons.find((p) => p.id === junior);
    if (
      p?.label !== "108" ||
      p.inset !== "v86-building-2" ||
      planOutlineKey(p) !== "4e27c5b2"
    )
      return f;
  }
  for (const [id, a, b] of specific ? groundGates : []) {
    const d = f.doors.find((d) => d.id === f.id + "-door-" + id);
    if (!same(d?.a, a) || !same(d?.b, b)) return f;
  }
  const patch = insert(f, specific ? [front] : []);
  if (!patch || (specific && !registerAltairGlass(f, patch))) return f;
  const polygons = f.polygons.map((p) => {
    if (p.id === junior)
      return { ...p, altairIdentity: "altair-068", physicalLevel: 1 };
    const r = byId.get(p.id);
    if (!r) return p;
    return {
      ...p,
      label: r.label,
      kind: r.kind,
      roomId: p.id,
      physicalLevel: f.level,
      altairIdentity: r.ref,
      confidence: "vr-plan",
      ...altairProfile(r, r),
    };
  });
  return {
    ...f,
    ...patch,
    polygons,
    altairRooms: true,
    fixedObstacles: [
      ...(f.fixedObstacles || []),
      ...(specific ? altairGround.flatMap((r) => r.fixtures) : []),
    ],
  };
}
const connector = (id, from, to, kind = "corridor") => {
  const distanceMeters = Math.hypot(
    from.position[0] - to.position[0],
    from.position[1] - to.position[1],
  );
  return {
    id,
    from: from.id,
    to: to.id,
    kind,
    distanceMeters,
    cost: distanceMeters,
    bidirectional: true,
    eligible: true,
    preserveShape: true,
    sourceId: kind === "door" ? id : null,
  };
};
function addFront(ns, nodes, edges) {
  const existing = (id) => ns.get("v-86:floor-3:" + id);
  const links = [
    ["2xu:n1", "2xu:n2", "2xu:n3", "2xu:n5"],
    ["2wz:anchor", "2wz:n350", "2wz:n201"],
  ];
  const points = [front.plus, front.minus].map((position, i) => ({
    id: entrance101 + (i ? ":inside" : ":hall"),
    areaId: i ? primary101 : area(1, 405),
    position,
    kind: "door",
    floorId: floor(1),
    sourceLevel: 1,
    physicalLevel: 1,
    building: null,
    roomId: null,
  }));
  for (const [i, p] of points.entries())
    for (const other of links[i]) {
      const q = existing(other);
      if (q?.areaId !== p.areaId) return false;
      edges.push(connector(p.id + ":" + other, p, q));
    }
  nodes.push(...points);
  edges.push(connector(entrance101, ...points, "door"));
  return true;
}
export function withAltairRoomAccess(g) {
  if (!g.altairStairs || g.altairRooms) return g;
  const ns = new Map(g.nodes.map((n) => [n.id, n]));
  const es = new Map(
    g.edges.filter((e) => e.kind === "door").map((e) => [e.id, e]),
  );
  const rooms = { ...g.rooms };
  const anchors = new Map();
  for (const r of altairRooms) {
    const anchor = ns.get(r.nodeId);
    if (
      rooms[r.id] ||
      anchor?.areaId !== r.id ||
      anchor.floorId !== r.floorId ||
      anchor.roomId ||
      !same(anchor.position, r.position)
    )
      return g;
    if (r.gate) {
      const e = es.get(edge(r.gate));
      if (
        !e?.eligible ||
        !e.bidirectional ||
        ![e.from, e.to].some((id) => ns.get(id)?.areaId === r.id)
      )
        return g;
    }
    anchors.set(r.nodeId, r.id);
    rooms[r.id] = {
      nodeId: r.nodeId,
      label: r.label,
      kind: r.kind,
      floorId: r.floorId,
      building: null,
      physicalLevel: r.level,
      connected: true,
      altairIdentity: r.ref,
      ...(r.id === vestibule ? { corridorAnchor: true } : {}),
    };
  }
  const nodes = g.nodes.map((p) =>
    anchors.has(p.id)
      ? { ...p, roomId: anchors.get(p.id), physicalLevel: p.sourceLevel }
      : p,
  );
  const edges = [...g.edges];
  if (!addFront(ns, nodes, edges)) return g;
  const alternatives = [
    { nodeId: entrance101 + ":inside", doorEdgeId: entrance101 },
  ];
  for (const n of [2794, 2795]) {
    const e = es.get(edge(n));
    if (
      !e ||
      ns.get(e.from)?.areaId !== primary101 ||
      ns.get(e.to)?.areaId !== area(1, n === 2794 ? 377 : 378)
    )
      return g;
    alternatives.push({ nodeId: e.from, doorEdgeId: e.id });
  }
  rooms[primary101].altairDoors = alternatives;
  return fitAltairLabs({ ...g, nodes, edges, rooms, altairRooms: true }) || g;
}

export function altairArrival(g, id, door) {
  if (!g.altairRooms || !door) return null;
  if (id === primary101) {
    if (door.sourceNodeIds?.includes(entrance101 + ":inside"))
      return "101 · двойная дверь между лестницами, напротив турникетов";
    return "101 · стеклянная дверь лаборатории виртуальной реальности";
  }
  return (
    {
      "v-86--floor-3--2xe": "108 · стеклянная дверь с оранжевой полосой",
      [area(1, 407)]: "102 · зелёная табличка у двери техстанции",
      [area(1, 372)]: "107 · боковая дверь перед выходом, напротив вешалок",
      [area(1, 386)]: "109а · дверь справа в общем тамбуре",
      [area(1, 402)]: "109б · дальняя дверь в общем тамбуре",
      [area(1, 391)]: "Лаборатория химии · в конце коридора за 108",
    }[id] || null
  );
}
