// Altair tour. Add identities to the existing Pulse polygons. Neither a
// new detached sheet nor a guess based on a missing room number is needed.
import {
  altairGround,
  fitAltairLabs,
  registerAltairGlass,
} from "./altair-fixtures.js";
import { altairUpper, fitClasses, corridorSeats } from "./altair-classes.js";
import {
  fitPartitions,
  registerPartitions,
  upperLabel,
  upperId,
} from "./altair-partitions.js";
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
    381,
    "2x6",
    "de4da1b0",
    "Лаборатория программирования",
    [-87.0752, -18.2542],
    [-87.02085, -16.94983],
    2802,
    59,
    "В конце левого крыла за 105. Двойная серая дверь, внутри чёрные кресла с красными экранами. Номер на табличке не читается.",
    [
      "Лаборатория программирования Альтаир",
      "Тренажёры Альтаир",
      "Программирование 86с2",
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
// The last four targets share the lecture suite. Only the door of
// 208 is seen from 207г. Do not invent a function or its furniture.
const upper = [
  [
    215,
    "4jt",
    "3959e7fe",
    "207а",
    [-91.8012, 9.1633],
    [-91.80113, 9.16272],
    3960,
    19,
    "Лекционная аудитория в конце холла у левой лестницы. Синие перегородки, окна с цветными жалюзи.",
    ["Лекционная аудитория 207а", "207a"],
  ],
  [
    225,
    "4k3",
    "c63aa100",
    "207б",
    [-91.765, 4.345],
    [-91.76483, 4.34504],
    3968,
    20,
    "Лекционная секция за синей перегородкой со стороны лестницы. Ближе к 200, чем дверь 207а.",
    ["Лекционная аудитория 207б"],
  ],
  [
    220,
    "4jy",
    "630b666f",
    "207в",
    [-91.7372, -0.3536],
    [-91.73734, -0.35935],
    3974,
    21,
    "Лекционная секция у стеклянных дверей 200. Из холла через 207б, если открыта перегородка.",
    ["Лекционная аудитория 207в", "207b"],
  ],
  [
    226,
    "4k4",
    "ccd92819",
    "207г",
    [-91.6663, -5.0143],
    [-91.66255, -5.01535],
    3975,
    40,
    "Последняя лекционная секция вдоль витража зала 200. Из холла через 207б и 207в, если открыты перегородки.",
    ["Лекционная аудитория 207г"],
  ],
  [
    236,
    "4ke",
    "910730c3",
    "208",
    [-94.1423, -8.8688],
    [-94.1525, -8.88885],
    null,
    41,
    "Дверь 208 в дальнем углу 207г у окна и передвижной доски. Доступ через лекционные секции уточните на месте.",
    [],
  ],
];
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
  103: [
    49,
    "Техстанция радиоволновых измерений и сигнальных процессов. Миновав вход в 102, пройдите в короткий коридор. Слева дверь с зелёной табличкой.",
    [
      "Техстанция радиоволновых измерений и сигнальных процессов",
      "Радиоволновые измерения Альтаир",
    ],
  ],
  104: [
    53,
    "Техстанция технологических процессов радиоэлектронных средств. Первая из двух дверей с зелёными табличками напротив стекла 101. Внутри оранжевые вытяжные рукава.",
    [
      "Техстанция технологических процессов радиоэлектронных средств",
      "Технологические процессы Альтаир",
    ],
  ],
  105: [
    57,
    "Техстанция микропроцессорных устройств и технологий. Из холла по коридору со стеклянной стеной, вторая зелёная табличка после поворота.",
    [
      "Техстанция микропроцессорных устройств и технологий",
      "Микропроцессоры Альтаир",
    ],
  ],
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
  201: [
    34,
    "Компьютерный класс дальше 202 по коридору с синими диванами. За стеклом жёлтые столы.",
    [],
  ],
  202: [
    35,
    "Компьютерный класс с жёлтыми столами между 201 и 203. На стеклянной двери жёлтый круг.",
    [],
  ],
  212: [
    31,
    "Угловая стеклянная дверь со стороны синих диванов, напротив входа в 203.",
    [],
  ],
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
  205: [
    24,
    "Дверь рядом с IT-школой, напротив бокового выхода из зала 200.",
    [],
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
  const station = aliases.find((name) => name.startsWith("Техстанция "));
  const description = detail?.description || profile?.[1];
  return {
    ...(description
      ? {
          photoHint: description,
          placeEvidence: {
            type: "virtual-tour-and-plan",
            scene:
              detail?.ref || "altair-" + String(profile[0]).padStart(3, "0"),
          },
        }
      : {}),
    searchAliases: [
      ...new Set([
        ...(room.searchAliases || []),
        ...aliases,
        ...(station
          ? [
              station.slice("Техстанция ".length),
              "Техстанция " + room.label,
              "Альтаир техстанция " + room.label,
              ...aliases
                .filter((name) => name.endsWith(" Альтаир"))
                .map((name) => "Альтаир " + name.slice(0, -" Альтаир".length)),
            ]
          : []),
        ...[
          "86с2",
          "строение 2",
          "стр. 2",
          "Вернадского 86с2",
          "Альтаир",
          "Технопарк",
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
const toHall = doorOf(
  "207v-200",
  2,
  [-86.8685, -2.6722],
  [-87.0011, 2.0223],
  0.493,
  1.477,
);
const to208 = doorOf(
  "208",
  2,
  [-91.8088, -7.3414],
  [-96.4731, -7.3354],
  0.749,
  0.834,
);
const conference = upperId("4jx");
const hallLink = "v-86:altair:207v-200",
  storageLink = "v-86:altair:208";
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
  [226, [-89.2969, -0.8607], [-89.2827, -1.6605]],
  [227, [-89.279, -4.3913], [-89.2733, -3.5914]],
  [230, [-91.7796, 2.8859], [-91.7791, 3.6858]],
  [237, [-89.5624, -12.0799], [-88.7626, -12.0687]],
  [239, [-93.5647, 4.3523], [-92.7649, 4.3399]],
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
  const groundLabel = [
    ["2xh", "103", "a96a10b3", 49],
    ["2xk", "104", "b36ab73c", 53],
    ["2x9", "105", "f7e586ba", 57],
    ["2xe", "108", "4e27c5b2", 68],
  ];
  if (specific)
    for (const [suffix, number, checksum] of groundLabel) {
      const p = f.polygons.find((p) => p.id === "v-86--floor-3--" + suffix);
      if (
        p?.label !== number ||
        p.inset !== "v86-building-2" ||
        planOutlineKey(p) !== checksum
      )
        return f;
    }
  for (const [id, a, b] of specific ? groundGates : []) {
    const d = f.doors.find((d) => d.id === f.id + "-door-" + id);
    if (!same(d?.a, a) || !same(d?.b, b)) return f;
  }
  const patch = insert(f, specific ? [front] : [toHall, to208]);
  if (
    !patch ||
    !(specific ? registerAltairGlass(f, patch) : registerPartitions(f, patch))
  )
    return f;
  const polygons = f.polygons.map((p) => {
    const review = specific
      ? groundLabel.find((t) => p.id === "v-86--floor-3--" + t[0])
      : upperLabel.find((t) => p.id === upperId(t[0]));
    if (review)
      return {
        ...p,
        altairIdentity: "altair-" + String(review[3]).padStart(3, "0"),
        physicalLevel: f.level,
      };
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
      ...(specific ? altairGround : altairUpper).flatMap((r) => r.fixtures),
      ...(specific ? [] : corridorSeats),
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
function addLink(ns, nodes, edges, portal, key, areas, links) {
  const { level } = portal;
  const existing = (id) => ns.get("v-86:floor-" + (2 + level) + ":" + id);
  const points = [portal.plus, portal.minus].map((position, i) => ({
    id: key + (i ? ":inside" : ":hall"),
    areaId: areas[i],
    position,
    kind: "door",
    floorId: floor(level),
    sourceLevel: level,
    physicalLevel: level,
    building: null,
    roomId: null,
  }));
  if (points.some((p) => ns.has(p.id)) || edges.some((e) => e.id === key))
    return false;
  for (const [i, p] of points.entries())
    for (const other of links[i]) {
      const q = existing(other);
      if (q?.areaId !== p.areaId) return false;
      edges.push(connector(p.id + ":" + other, p, q));
    }
  nodes.push(...points);
  edges.push(connector(key, ...points, "door"));
  return true;
}
export function withAltairRoomAccess(g, galleryBlocks = []) {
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
  if (
    !addLink(
      ns,
      nodes,
      edges,
      front,
      entrance101,
      [area(1, 405), primary101],
      [
        ["2xu:n1", "2xu:n2", "2xu:n3", "2xu:n5"],
        ["2wz:anchor", "2wz:n350", "2wz:n201"],
      ],
    )
  )
    return g;
  if (
    !addLink(
      ns,
      nodes,
      edges,
      toHall,
      hallLink,
      [area(2, 220), conference],
      [
        ["4jy:n1", "4jy:anchor", "4jy:door:4d9", "4jy:door:4di"],
        ["4jx:n2", "4jx:n0", "4jx:anchor"],
      ],
    )
  )
    return g;
  if (
    !addLink(
      ns,
      nodes,
      edges,
      to208,
      storageLink,
      [area(2, 236), area(2, 226)],
      [
        ["4ke:n0", "4ke:n1", "4ke:anchor"],
        ["4k4:n0", "4k4:anchor"],
      ],
    )
  )
    return g;
  for (const [inner, outer, entranceEdge] of [
    [220, 225, edge(3974)],
    [226, 220, edge(3975)],
    [236, 226, storageLink],
  ]) {
    rooms[area(2, inner)] = {
      ...rooms[area(2, inner)],
      entranceVia: area(2, outer),
      entranceEdge,
    };
  }
  // Two side entrances may be used only when the room across the
  // partition is itself a selected endpoint.
  rooms[area(2, 225)].approachFrom = { id: area(2, 215), gate: edge(3961) };
  rooms[area(2, 220)].approachFrom = { id: conference, gate: hallLink };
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
  const lower = fitAltairLabs({ ...g, nodes, edges, rooms, altairRooms: true });
  const adjusted = lower && fitPartitions(lower, ns, es, galleryBlocks);
  return (adjusted && fitClasses(adjusted)) || g;
}

export function altairArrival(g, id, door) {
  if (!g.altairRooms || !door) return null;
  if (id === conference) {
    if (door.sourceNodeIds?.includes(hallLink + ":inside"))
      return "200 · двойная стеклянная дверь из 207в";
    if (door.sourceNodeIds?.some((n) => n.includes(":4jw:")))
      return "200 · серая дверь между лестницами";
    if (
      door.sourceNodeIds?.some((n) => n.endsWith(":4dd") || n.endsWith(":4d5"))
    )
      return "200 · стеклянная дверь со стороны IT-школы";
  }
  if (id === primary101) {
    if (door.sourceNodeIds?.includes(entrance101 + ":inside"))
      return "101 · двойная дверь между лестницами, напротив турникетов";
    return "101 · стеклянная дверь лаборатории виртуальной реальности";
  }
  return (
    {
      [area(2, 215)]: "207а · секция у окон за синей перегородкой",
      [area(2, 225)]: "207б · синяя перегородка у лестницы",
      [area(2, 220)]: "207в · секция напротив стеклянных дверей 200",
      [area(2, 226)]: "207г · последняя секция вдоль стекла зала 200",
      [area(2, 236)]: "208 · серая дверь у окна в дальнем углу 207г",
      [upperId("4k0")]:
        "201 · стеклянная дверь в конце ряда классов, рядом с 202",
      [upperId("4ka")]: "202 · дверь с жёлтым кругом между 201 и 203",
      [upperId("4ju")]: "203 · класс Яндекс Лицея напротив 212",
      [upperId("4jr")]: "204 · стеклянная дверь в торце коридора у поворота",
      [upperId("4kd")]: "212 · угловая стеклянная дверь рядом с синим диваном",
      [upperId("4k2")]:
        "206 · стеклянная дверь с жёлтым кругом и надписью IT-школы",
      [upperId("4k5")]: "205 · серая дверь рядом с IT-школой",
      "v-86--floor-3--2xe": "108 · стеклянная дверь с оранжевой полосой",
      [area(1, 407)]: "102 · зелёная табличка у двери техстанции",
      "v-86--floor-3--2xh": "103 · зелёная табличка за проёмом рядом с 102",
      "v-86--floor-3--2xk":
        "104 · зелёная табличка напротив стеклянной стены 101",
      "v-86--floor-3--2x9":
        "105 · следующая дверь после 104 по пути от лестницы",
      [area(1, 381)]:
        "Лаборатория программирования · двойная серая дверь в торце коридора",
      [area(1, 372)]: "107 · боковая дверь перед выходом, напротив вешалок",
      [area(1, 386)]: "109а · дверь справа в общем тамбуре",
      [area(1, 402)]: "109б · дальняя дверь в общем тамбуре",
      [area(1, 391)]: "Лаборатория химии · в конце коридора за 108",
    }[id] || null
  );
}

// Attach the cue to the first partition actually crossed. A door-to-door
// route from 200 uses the glass door, whereas a visit from the lobby
// reaches the blue folding door. Never name sections skipped by the route.
export function sectionDirections(g, segment, steps) {
  if (!g.altairRooms || segment.floorId !== floor(2)) return;
  const { nodes, points, floorId } = segment;
  const hall = area(2, 218);
  const group = [area(2, 215), area(2, 225), area(2, 220), area(2, 226)];
  const path = [];
  for (const [i, n] of nodes.entries())
    if (n.areaId !== path.at(-1)?.id) path.push({ id: n.areaId, i });
  const inside = path.filter((p) => group.includes(p.id));
  if (!inside.length) return;
  const suite = inside.filter(
    (p) => p.id !== path[0].id && p.id !== path.at(-1).id,
  );
  const first = inside[0].id,
    last = inside.at(-1).id;
  const fromGlass =
    path[0].id === conference && first === group[2] && path[1]?.id === first;
  const toGlass =
    path.at(-1).id === conference &&
    last === group[2] &&
    path.at(-2)?.id === last;
  const fromHall = path.some(
    (p, i) => p.id === hall && path[i + 1]?.id === group[1],
  );
  const toHall = path.some(
    (p, i) => p.id === hall && path[i - 1]?.id === group[1],
  );
  if (!suite.length && !fromGlass && !toGlass) return;
  const start = nodes[0].areaId;
  let text = fromGlass
    ? "Из 200 пройдите через стеклянные двери в 207в"
    : fromHall
      ? "Войдите в 207б через синюю перегородку"
      : start === area(2, 236)
        ? "Из 208 выйдите в 207г"
        : "Выйдите из " + g.rooms[first].label;
  const names = suite
    .filter(
      (p) =>
        !(p.id === first && (fromGlass || fromHall || start === area(2, 236))),
    )
    .map((p) => g.rooms[p.id].label);
  if (names.length)
    text +=
      ". Пройдите через " +
      (names.length === 1
        ? names[0]
        : names.slice(0, -1).join(", ") + " и " + names.at(-1));
  if (toGlass) text += " к стеклянной двери 200";
  if (toHall) text += " к синей двери в холл";
  if (inside.length > 1) text += ". Уточните, открыты ли перегородки";
  const at = Math.max(0, inside[0].i - 1),
    position = points[at];
  const existing = steps.find(
    (s) => s.kind === "walk" && s.position === position,
  );
  if (existing) {
    existing.text = text;
    existing.environment = "indoor";
  } else
    steps.push({
      kind: "walk",
      floorId,
      environment: "indoor",
      position,
      text,
    });
  for (const step of steps) {
    if (step.kind !== "turn") continue;
    const pt = nodes.find((n) => n.position === step.position);
    if (pt?.areaId === group[3] && pt.id.endsWith(":n1"))
      step.text +=
        start === area(2, 236)
          ? " к стеклянной стене зала 200"
          : " между рядами столов 207г";
    if (pt?.areaId === group[3] && pt.id.endsWith(":n0"))
      step.text +=
        start === area(2, 236) ? " в проход между столами" : " у окна";
  }
  steps.sort((a, b) => points.indexOf(a.position) - points.indexOf(b.position));
}
