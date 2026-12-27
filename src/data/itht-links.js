// Unlike the continuous towers, these stairs connect individual corridors,
// the split entrance, and a detached two-storey building. No inference is
// made from the proximity of the other stair icon across a wall.
export const sitePairs = [
  [
    5784,
    "tr-XZmjRu3x_",
    [0, 39, "878384b6", 1.8185, 56.2185],
    [1, 37, "9a161d20", 1.6495, 61.5305],
  ],
  [
    5785,
    "tr-pd8Y-q0GS",
    [0, 64, "fd770c8c", 27.7745, 55.3065],
    [1, 27, "07670bb8", 26.6085, 55.3455],
  ],
  [
    5786,
    "tr-aWD_duRZP",
    [0, 82, "e3fbfa4b", -74.9516, 4.0063],
    [1, 405, "98466b8e", -74.6706, 3.1622],
  ],
  [
    5787,
    "tr-_iw59Rsgw",
    [0, 13, "508d30aa", 29.0205, 26.8585],
    [1, 44, "f139d8a5", 28.4295, 27.0555],
  ],
  [
    5788,
    "tr-gUNXKsb64",
    [0, 65, "b2b72873", 48.2445, 59.7655],
    [1, 29, "49f62196", 47.9075, 59.9335],
  ],
  [
    5789,
    "tr-UAMdeZFbM",
    [0, 82, "e3fbfa4b", -46.1995, 6.7755],
    [1, 285, "b236a8ab", -46.1995, 6.7755],
  ],
  [
    5792,
    "tr-jy43gAe0t",
    [1, 286, "d2a9de2d", -25.9925, 56.0895],
    [2, 11, "d14d4ff4", -25.1175, 54.8465],
  ],
  [
    5795,
    "tr-F7zzryJH6",
    [1, 405, "98466b8e", -76.0063, 4.686],
    [2, 223, "ef4530d4", -75.3036, 4.0998],
  ],
  [
    5796,
    "tr-RJb0oF1mR",
    [1, 405, "98466b8e", -83.8815, 4.8499],
    [2, 221, "4f8cb4d1", -84.5848, 3.9359],
  ],
  [
    5798,
    "tr-8buNGKvkL",
    [1, 27, "07670bb8", 29.6425, 55.2945],
    [2, 87, "0f6968ff", 29.0335, 55.0915],
  ],
];

// Lower and upper wings (a blank is intentional), location on each plan,
// direction of travel, and the short names used above the two end markers.
export const siteLinks = {
  5784: {
    wings: [null, "К"],
    name: "у турникетов",
    at: ["Нижний холл · боковые лестницы", "Площадка у турникетов"],
    to: ["в нижний холл", "к турникетам"],
    short: ["Нижний холл", "Турникеты"],
    info: "Из нижнего холла поднимитесь по боковым ступеням. Широкая лестница в центре ведёт от турникетов к музею.",
  },
  5785: {
    wings: [null, "К"],
    name: "у Л-101",
    at: ["Нижний холл со стороны Л-001", "У Л-101 · со стороны нижнего холла"],
    to: ["в нижний холл со стороны Л-001", "на 1 этаж к Л-101"],
    short: ["Нижний холл", "1 этаж · Л-101"],
    info: "На первом этаже в этой же клетке есть отдельный подъём к К-222.",
    series: "east",
  },
  5786: {
    wings: [null, null],
    name: "у строения 2",
    at: [
      "Нижний переход со стороны строения 2",
      "Строение 2 · холл у нижнего перехода",
    ],
    to: ["в нижний переход к блоку М", "на 1 этаж строения 2"],
    short: ["Переход к М", "Стр. 2 · 1 этаж"],
    info: "На другом конце нижнего перехода лестница к М-113. Уточните на месте, открыт ли проход.",
  },
  5787: {
    wings: ["Л", "Л"],
    name: "у Л-116",
    at: ["Нижняя площадка у Л-021", "У Л-116 со стороны Л-117"],
    to: ["на нижнюю площадку у Л-021", "на 1 этаж к Л-116"],
    short: ["Уровень 0 · Л-021", "1 этаж · Л-116"],
    info: "Для медпункта Л-036 это последний проверенный участок. Выход с нижней площадки в коридор на плане не отмечен.",
  },
  5788: {
    wings: ["Л", "Л"],
    name: "между Л-104 и Л-105",
    at: ["Между Л-015 и Л-016", "Между Л-104 и Л-105"],
    to: ["на нижний уровень к Л-015 и Л-016", "на 1 этаж к Л-104 и Л-105"],
    short: ["Уровень 0 · Л-015", "1 этаж · Л-104"],
    info: "Лестница со стороны читального зала. Отсюда нет отмеченного прохода к площадке у Л-021.",
  },
  5789: {
    wings: [null, "М"],
    name: "у М-113",
    at: ["Нижний переход со стороны блока М", "Блок М · у М-113"],
    to: ["в нижний переход к строению 2", "на 1 этаж блока М к М-113"],
    short: ["Переход в стр. 2", "М · 1 этаж"],
    info: "Вход в переход находится рядом с М-113. Уточните на месте, открыт ли проход.",
  },
  5792: {
    wings: ["К", "К"],
    name: "у К-105",
    at: ["Между К-105 и Р-119", "Площадка у К-205"],
    to: ["на 1 этаж между К-105 и Р-119", "на 2 этаж к коридору у К-205"],
    short: ["1 этаж · К-105", "2 этаж · у К-205"],
    info: "На первом этаже два выхода в галерею. С верхней площадки можно выйти к переходу в О.",
  },
  5795: {
    wings: [null, null],
    name: "строения 2 со стороны 108",
    at: [
      "Строение 2 · лестница со стороны 108",
      "Строение 2 · справа от входов в 200",
    ],
    to: [
      "в холл строения 2 со стороны 108",
      "на 2 этаж строения 2 у аудитории 200",
    ],
    short: ["1 этаж · у 108", "2 этаж · у 200"],
    info: "На первом этаже ближе к выходу из нижнего перехода. На втором этаже справа, если смотреть из коридора на двери 200.",
  },
  5796: {
    wings: [null, null],
    name: "строения 2 со стороны 104",
    at: [
      "Строение 2 · лестница со стороны 104",
      "Строение 2 · слева от входов в 200",
    ],
    to: [
      "в холл строения 2 со стороны 104",
      "на 2 этаж строения 2 у аудитории 200",
    ],
    short: ["1 этаж · у 104", "2 этаж · у 200"],
    info: "На первом этаже дальше от выхода из нижнего перехода. На втором этаже слева, если смотреть из коридора на двери 200.",
  },
  5798: {
    wings: ["К", "К"],
    name: "к К-222",
    at: ["У Л-101 · со стороны подъёма к К-222", "Площадка у К-222"],
    to: ["на 1 этаж к Л-101", "на 2 этаж к К-222"],
    short: ["1 этаж · Л-101", "2 этаж · К-222"],
    info: "На первом этаже в этой же клетке есть отдельный спуск в нижний холл.",
    series: "east",
  },
};

// 405 is an entire lobby. The two stairs to floor 2 and the stair to
// the passage have distinct entrances. Similarly 82 spans the passage.
export function siteMarker(marker, link, here, up) {
  const { site, number } = link;
  const action = up ? "Подъём" : "Спуск";
  const direction = action + " " + site.to[up ? 1 : 0];
  const inset = [5786, 5795, 5796].includes(number);
  const passage = number === 5786 || number === 5789;
  const rooms = [...new Set(site.at.join(" ").match(/[КЛМР]-\d+/gu) || [])];
  const aliases = [
    ...(inset
      ? ["лестница строение 2", "лестницы строения 2", "лестница 86с2"]
      : []),
    ...(passage
      ? [
          "нижний переход",
          "переход к строению 2",
          "переход в строение 2",
          "лестницы перехода",
          "переход к М",
        ]
      : []),
    ...rooms.flatMap((room) => [
      "лестница " + room,
      "лестница у " + room,
      "лестница к " + room,
    ]),
  ];
  return {
    ...marker,
    siteId: number,
    localLanding: here.areaId,
    localCluster: here.areaId + "/" + link.group,
    siteLocation: site.at[up ? 0 : 1],
    siteTarget: site.short[up ? 1 : 0],
    building: here.building,
    physicalLevel: here.level,
    // At the turnstiles, the paired photo layout and its graph anchors
    // are used instead of the single point in the source.
    ...(number === 5784
      ? {}
      : { shaftId: link.group, stairDirection: up ? 1 : -1 }),
    label: "Лестница " + site.name + " · " + (up ? "подъём" : "спуск"),
    destinationLabel: direction,
    searchAliases: aliases,
    note: site.info,
  };
}

// The round marker on the arrival plan names where the walk came
// from. In particular 5785 is not the descent at the main vestibule.
const sourceNames = {
  5785: ["С уровня 0", "От Л-101"],
  5786: ["Из перехода", "Из стр. 2"],
  5787: ["От Л-021", "От Л-116"],
  5788: ["От Л-015", "От Л-104"],
  5789: ["Из перехода", "Из блока М"],
  5792: ["От К-105", "От К-205"],
  5795: ["С 1 этажа · у 108", "Со 2 этажа · у 200"],
  5796: ["С 1 этажа · у 104", "Со 2 этажа · у 200"],
  5798: ["От Л-101", "От К-222"],
};
export function siteTransition(link, here, up) {
  const { site } = link;
  return {
    siteStep: link.number,
    stairDirection: up ? 1 : -1,
    localLanding: here.areaId,
    label:
      (up ? "Поднимитесь " : "Спуститесь ") +
      site.to[up ? 1 : 0] +
      (!up && [5786, 5789].includes(link.number) ? ", если проход открыт" : ""),
    mapLabel: (up ? "↑ " : "↓ ") + site.short[up ? 1 : 0],
    arrivalLabel: sourceNames[link.number][up ? 0 : 1],
  };
}

const lowerHall = "v-86-floor0-area-82";
const annexHall = "v-86-floor1-area-405";
const firstSide = "v-86-floor1-area-27";

export function siteDirections(segments, steps, transitions, i, areas) {
  const segment = segments[i],
    incoming = transitions[i - 1],
    outgoing = transitions[i];
  const a = incoming?.siteStep,
    b = outgoing?.siteStep;
  if (!a && !b) return;
  const ns = segment.nodes;
  const first = ns[0];
  const walk = steps.find(
    (s) => s.kind === "walk" && s.position === first.position,
  );
  segment.nodes = ns.map((n) => {
    const p = areas.get(n.areaId);
    return n.kind === "stairs" && p && p.floorId === n.floorId
      ? { ...n, building: p.building, physicalLevel: p.level }
      : n;
  });
  const oneArea = (id) => ns.every((n) => n.areaId === id);
  if (oneArea(lowerHall)) {
    segment.towerVisit = "Переход";
    if (walk && a === 5789 && b === 5786)
      walk.text = "Идите по нижнему переходу до поворота направо";
    if (walk && a === 5786 && b === 5789)
      walk.text = "От лестницы пройдите до поворота налево";
    const turn = steps.find((s) => s.kind === "turn");
    if (turn && a === 5789 && b === 5786 && turn.direction === "right")
      turn.text += " к подъёму в строение 2";
    if (turn && a === 5786 && b === 5789 && turn.direction === "left") {
      turn.text += " в сторону блока М";
    }
    return;
  }
  if (a === 5789 || b === 5789) {
    const tag = "М·1";
    segment.towerVisit = segment.towerVisit
      ? (a === 5789
          ? [tag, segment.towerVisit]
          : [segment.towerVisit, tag]
        ).join(" → ")
      : tag;
    if (
      walk &&
      a === 5789 &&
      ns.some((n) => n.areaId === "v-86-floor1-area-354")
    )
      walk.text = "Выйдите в коридор у М-113";
    if (b === 5789) {
      const turn = steps.findLast(
        (s) =>
          s.kind === "turn" &&
          ns.some(
            (n) =>
              n.areaId === "v-86-floor1-area-354" && n.position === s.position,
          ),
      );
      if (
        turn &&
        Math.hypot(turn.position[0] + 38.9, turn.position[1] - 7.15) < 0.05
      )
        turn.text += " у М-113 к спуску в нижний переход";
    }
    return;
  }
  if ([a, b].some((n) => [5786, 5795, 5796].includes(n))) {
    const level = segment.floorId === "v-86-floor1" ? 1 : 2;
    segment.towerVisit = "Стр. 2 · " + level;
    if (level === 2) annexTurns(ns, steps, a || b);
    if (!walk || !a) return;
    if (level === 2) {
      if (ns.some((n) => n.areaId === "v-86-floor2-area-218"))
        walk.text = "Выйдите с площадки в коридор у аудитории 200";
    } else if (oneArea(annexHall) && b === 5786) {
      walk.text = "В холле пройдите к спуску в нижний переход";
    } else if (oneArea(annexHall) && a === 5786 && (b === 5795 || b === 5796)) {
      walk.text =
        "В холле выберите " +
        (b === 5795
          ? "ближнюю лестницу со стороны 108"
          : "дальнюю лестницу со стороны 104");
    } else walk.text = "Пройдите через холл первого этажа строения 2";
    return;
  }
  if ((a === 5787 || b === 5787) && segment.floorId === "v-86-floor1")
    lCorridor(ns, steps);
  if (!walk || !a) return;
  if (
    oneArea(firstSide) &&
    ((a === 5785 && b === 5798) || (a === 5798 && b === 5785))
  ) {
    walk.text =
      a === 5785
        ? "На той же площадке пройдите к подъёму на 2 этаж"
        : "На той же площадке пройдите к спуску в нижний холл";
    return;
  }
  const exit = ns.find((n) => n.areaId !== first.areaId);
  if (!exit || exit.kind !== "door") return;
  const up = incoming.stairDirection > 0;
  if (a === 5785 || a === 5798) {
    if (first.areaId === firstSide) walk.text = "Выйдите в галерею у Л-101";
    else walk.text = up ? "Выйдите в галерею у К-222" : "Выйдите в нижний холл";
  }
  if (a === 5792)
    walk.text = up
      ? "Выйдите с площадки к коридору у К-205"
      : "Выйдите в галерею между К-105 и Р-119";
  if (a === 5787 && up) walk.text = "Выйдите к Л-116 и Л-117";
  if (a === 5788)
    walk.text = up
      ? "Выйдите в коридор между Л-104 и Л-105"
      : "Выйдите в коридор между Л-015 и Л-016";
}

// Follow the paired door nodes, not a compass heading. The wall west
// of Л-116 separates this walk from the two doors of the K lecture lobby.
const lDoors = new Map([
  ["37/31", " к Л-101"],
  ["31/37", " в галерею к музею"],
  ["51/54", " перед Л-104"],
  ["54/51", " к читальному залу"],
  ["12/4", " в сторону Л-117"],
  ["3/4", " в длинный коридор к Л-104"],
  ["3/44", " за Л-116 к лестнице"],
  ["44/3", " в сторону Л-117"],
]);
function lCorridor(ns, steps) {
  const area = (n) => n?.areaId?.split("-area-")[1];
  for (const s of steps) {
    if (s.kind !== "turn") continue;
    const i = ns.findIndex((n) => n.position === s.position);
    if (i === -1) continue;
    const n = ns[i],
      prev = ns[i - 1],
      next = ns[i + 1];
    if (n.id === "v-86:floor-3:2ng:n2" && prev && next) {
      if (prev.id.endsWith(":2gh") && next.id.endsWith(":2fs"))
        s.text += " к читальному залу";
      if (prev.id.endsWith(":2fs") && next.id.endsWith(":2gh"))
        s.text += " у Л-101";
    }
    if (n.kind !== "door") continue;
    for (const [a, b] of [
      [prev, n],
      [n, next],
    ]) {
      if (
        a?.kind !== "door" ||
        b?.kind !== "door" ||
        a.id.split(":").at(-1) !== b.id.split(":").at(-1)
      )
        continue;
      s.text += lDoors.get(area(a) + "/" + area(b)) || "";
    }
  }
}

function annexTurns(ns, steps, stair) {
  const room = "v-86--floor-4--4jx";
  const hall = "v-86-floor2-area-218";
  const cell = stair === 5795 ? "v-86-floor2-area-223" : "v-86-floor2-area-221";
  const entering = ns.at(-1).areaId === room;
  if (!entering && ns[0].areaId !== room) return;
  // Only for the two doors off this hallway, not the third entrance
  // on the other side of 200 or an alternative itinerary during a closure.
  if (!ns.every((n) => [room, hall, cell].includes(n.areaId))) return;
  for (const s of steps) {
    if (s.kind !== "turn") continue;
    const j = ns.findIndex((n) => n.position === s.position);
    const n = ns[j];
    if (!n) continue;
    if (
      n.areaId === cell ||
      (n.kind === "door" &&
        [ns[j - 1]?.areaId, ns[j + 1]?.areaId].includes(cell))
    ) {
      s.text += entering ? " при выходе с площадки" : " на лестничную площадку";
    } else if (n.areaId === hall) {
      s.text += entering ? " к двери 200" : " к лестнице";
    }
  }
}

// Inset rooms have no letter in Pulse. Preserve that fact for filters and
// walking levels. Resolving a bare number on the main plan is ambiguous.
const annexRooms = new Map();
for (const [level, entries] of [
  [
    1,
    [
      ["2x0", "Туалет М"],
      ["2x9", "105"],
      ["2xc", "Туалет инвалидный"],
      ["2xe", "108"],
      ["2xh", "103"],
      ["2xk", "104"],
      ["2xl", "Туалет Ж"],
    ],
  ],
  [
    2,
    [
      ["4jr", "204"],
      ["4ju", "203"],
      ["4jx", "200"],
      ["4k0", "201"],
      ["4k2", "206"],
      ["4k5", "205"],
      ["4k7", "210"],
      ["4ka", "202"],
      ["4kd", "212"],
    ],
  ],
]) {
  for (const [suffix, label] of entries)
    annexRooms.set("v-86--floor-" + (level + 2) + "--" + suffix, {
      label,
      level,
      floorId: "v-86-floor" + level,
    });
}
function annexRoom(room, floor) {
  const item = annexRooms.get(room?.roomId || room?.id);
  if (
    !item ||
    item.label !== room.label ||
    room.building ||
    (room.campusId && room.campusId !== "v-86") ||
    (room.floorId && room.floorId !== item.floorId) ||
    (floor && floor.id !== item.floorId) ||
    (!floor && !room.floorId)
  )
    return null;
  return item;
}

export function annexPlace(room, floor) {
  const item = annexRoom(room, floor);
  if (!item) return null;
  return {
    ...room,
    floorId: item.floorId,
    physicalLevel: item.level,
    searchAliases: [
      ...new Set([
        ...(room.searchAliases || []),
        ...["86с2", "строение 2", "стр. 2", "Вернадского 86с2"].flatMap(
          (label) => [label + " " + room.label, room.label + " " + label],
        ),
      ]),
    ],
  };
}

export function siteLocation(room, floor) {
  const stair =
    room?.kind === "stairs" &&
    room.campusId === "v-86" &&
    room.siteId &&
    siteLinks[room.siteId]?.at.includes(room.siteLocation) &&
    (!floor || floor.id === room.floorId);
  const item = stair ? null : annexRoom(room, floor);
  if (!stair && !item) return null;
  const level = stair ? room.physicalLevel : item.level;
  return {
    building: stair ? room.building : null,
    physicalLevel: level,
    sourceLabel: "Уровень " + level + " плана",
    summary: stair ? room.siteLocation : "Строение 2 · " + level + " этаж",
    landmark: null,
    approach: stair
      ? null
      : "Из блока М по нижнему переходу у М-113. Доступ уточните на месте.",
  };
}
