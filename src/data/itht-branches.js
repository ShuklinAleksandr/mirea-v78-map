// First-floor door sequences read from the Pulse plan, see
// docs/vr-audit/itht-branches.md. Sides refer to the current approach.
const first = (k) => "v-86--floor-3--" + k;
const side = new Map(
  [
    ["2nk", "слева в дальнем конце зала"],
    ["2t0", "справа"],
    ["2t5", "справа в глубине комнаты"],
    ["2t6", "справа у дальней стены"],
    ["2tk", "справа у дальней стены"],
    ["2tv", "слева у дальней стены"],
    ["2u1", "справа рядом со входом"],
    ["2u6", "справа сразу за входом"],
    ["2u7", "справа в глубине комнаты"],
    ["2u8", "справа рядом со входом"],
  ].map(([key, text]) => [first(key), text]),
);
const m126 = [first("2wi"), first("2vh"), first("2w8")];
const ord = ["первая", "вторая", "третья"];
const m127 = new Map(
  [
    ["2uo", "первая дверь слева"],
    ["2vn", "первая дверь справа"],
    ["2v5", "вторая дверь справа"],
    ["2wo", "третья дверь справа"],
    ["2va", "вторая дверь слева, перед перегородкой"],
    ["2ug", "дверь прямо в конце прохода"],
    ["2vw", "слева за дальней перегородкой"],
    ["2vx", "справа за дальней перегородкой"],
    ["2uc", "прямо в дальнем торце"],
  ].map(([id, text]) => [first(id), text]),
);
const distant = new Map(
  [
    ["2vw", "слева"],
    ["2vx", "справа"],
    ["2uc", "прямо в торце"],
  ].map(([id, text]) => [first(id), text]),
);
const o112 = first("2tu"),
  mMain = first("2ud"),
  mBack = first("2ug"),
  k109 = first("2vy");
const store = first("2sh"),
  t405 = "v-86--floor-6--5xn";
const aliases = (label) => label.match(/^(О-\d+)\s*-\s*(?:О-)?(\d+)$/u);
const numbers = (label) => {
  const match = aliases(label);
  return match ? [match[1], "О-" + match[2]] : [];
};

export function describeBranches(group, describe, titles, notes) {
  const [outside, inside, final] = group.links;
  const main = outside.inner,
    id = inside.inner;
  const label = group.labels[main];
  if (final?.inner === t405) {
    describe(group, final, {
      entrance: "Через Т-403 и промежуточную комнату",
      description:
        "Войдите в Т-403. Справа недалеко от входа дверь в небольшое помещение без номера на плане. Пройдите через него ко второй двери прямо перед вами. Уточните доступ на месте.",
    });
    return true;
  }
  if (group.floor !== "v-86-floor1") return false;
  if (main === mMain) {
    describe(group, outside, {
      label: "М-127/16 · входная часть",
      aliases: ["М-127/16", "М-127 вход"],
      entrance: "Из коридора рядом с лестницей",
      description:
        "За дверью длинный проход М-127/16. Слева помещения 1 и 6, справа 15, 14 и 13. Прямо дверь в дальнюю часть М-127/16 к комнатам 7, 9 и 10.",
    });
    for (const link of group.links.slice(1)) {
      const k = link.inner,
        spot = m127.get(k);
      if (k === mBack) {
        describe(group, link, {
          label: "М-127/16 · дальняя часть",
          aliases: ["М-127/16 вторая часть"],
          entrance: "В конце прохода М-127/16",
          description:
            "Войдите в М-127/16 и пройдите прямо до перегородки. За дверью вторая часть с тем же номером. Слева М-127/7, справа М-127/10, прямо М-127/9.",
        });
      } else if (spot) {
        describe(group, link, {
          entrance: "Через М-127/16, " + spot,
          description: distant.has(k)
            ? "Пройдите до конца М-127/16. За дверью в перегородке нужная комната " +
              distant.get(k) +
              ". Уточните доступ на месте."
            : "При входе из коридора в М-127/16 вам нужна " +
              spot +
              ". Уточните доступ на месте.",
        });
      }
    }
    return true;
  }
  if (main === k109) {
    describe(group, outside, {
      building: "К",
      aliases: ["К-109, М-126/5", "М-126/5", "Вход в М-126"],
      entrance: "Смежная часть К-109 и М-126/5",
      description:
        "На плане два номера, К-109 и М-126/5. Со стороны М три двери слева ведут в М-126/2, М-126/3 и М-126/4. Прямо в конце есть внутренняя дверь в К-109. Режим доступа уточните на месте.",
    });
    for (const link of group.links.slice(1)) {
      const i = m126.indexOf(link.inner);
      if (i >= 0)
        describe(group, link, {
          entrance: "Через М-126/5, " + ord[i] + " слева",
          description:
            "Войдите из коридора М в М-126/5. Вам нужна " +
            ord[i] +
            " дверь слева. Если входите через внутреннюю дверь из К-109, это " +
            ord[2 - i] +
            " дверь справа.",
        });
    }
    return true;
  }
  if (main === o112) {
    describe(group, outside, {
      aliases: [...numbers(label), label + " вход"],
      entrance: "Вход с двумя внутренними дверями",
      description:
        "У трёх частей на плане одно обозначение О-112-113. Из коридора пройдите в первую комнату. Отсюда две двери, прямо и слева.",
    });
    titles.set(main, label + " · входная часть");
    for (const [link, spot] of [
      [inside, "прямо"],
      [final, "слева"],
    ]) {
      describe(group, link, {
        label: label + " · дверь " + spot,
        aliases: numbers(label).map((n) => n + " " + spot),
        entrance: "Через " + label + ", дверь " + spot,
        description:
          "Смотрите от входа из коридора. Из двух дверей в О-112-113 вам нужна та, что " +
          spot +
          ". Раздельные номера на плане не указаны.",
      });
    }
    return true;
  }
  if (id === first("2u2")) {
    notes[first("2tb")] = {
      label: "О-135 · вход из коридора",
      sourceLabel: "О-135",
      aliases: ["О-135", "О-135 прямой вход"],
      floorId: group.floor,
      kind: "room",
      building: "О",
      evidence: { type: "floor-plan", physicalLevel: 1, opening: 119 },
      entrance: "Прямой вход у О-133-134",
      description:
        "Одна из двух частей О-135. Со стороны коридора у неё отдельная дверь. В соседнюю часть вход через О-136.",
    };
    describe(group, inside, {
      label: "О-135 · через О-136",
      aliases: ["О-135 вторая комната"],
      entrance: "Внутренняя дверь О-136",
      description:
        "Для этой части О-135 войдите в О-136. Дверь в перегородке в глубине комнаты, со стороны О-133-134. У второй части О-135 отдельный вход со стороны коридора.",
    });
    return true;
  }
  if (id === store) {
    const info = {
      building: null,
      entrance: "Служебное помещение, доступ уточните заранее",
    };
    describe(group, outside, {
      ...info,
      label: "Химический склад · вход",
      aliases: [label],
      description:
        "Тамбур склада на 1 этаже у лестничной площадки С. Служебное помещение. Доступ уточните заранее.",
    });
    describe(group, inside, {
      ...info,
      label: "Химический склад · за тамбуром",
      aliases: [label + " 1 этаж"],
      description:
        "По плану за тамбуром есть внутренняя дверь. Служебное помещение. Доступ уточните заранее.",
    });
    return true;
  }
  if (!side.has(id)) return false;
  const position = side.get(id);
  const same = group.labels[id] === label;
  if (same) {
    describe(group, outside, {
      aliases: [...numbers(label), label + " вход"],
      entrance: "Вход со стороны коридора",
      description:
        "На плане у обеих комнат один номер. У первой вход из коридора. Внутренняя дверь " +
        position +
        ".",
    });
    titles.set(main, label + " · со стороны коридора");
  }
  describe(group, inside, {
    ...(same
      ? {
          label: label + " · внутренняя комната",
          aliases: [
            label + " вторая комната",
            ...numbers(label).map((n) => n + " внутренняя"),
          ],
        }
      : {}),
    entrance: "Через " + label,
    description:
      id === first("2nk")
        ? "Рядом с автоматами войдите в Л-101. Пройдите в дальнюю часть зала. Дверь в Л-101а слева. Уточните доступ на месте."
        : "Войдите из коридора в " +
          label +
          ". Внутренняя дверь " +
          position +
          ". Уточните доступ на месте.",
  });
  return true;
}

export function branchCue(id, via, arrive, edge) {
  if (id === t405)
    return arrive
      ? "войдите в Т-403. Справа дверь в комнату без номера. Пройдите через неё прямо к Т-405"
      : "пройдите через комнату без номера в Т-403. Выход в коридор слева";
  if (id === first("2u2")) {
    const near = edge === "v-86:edge:2705";
    if (arrive)
      return near
        ? "войдите в О-136 со стороны О-133-134. Обойдите угол к двери слева"
        : "войдите в О-136 у О-137. Идите влево к двери в дальней перегородке";
    return near
      ? "обойдите перегородку О-136 к выходу рядом с другой О-135"
      : "пройдите через О-136 к выходу со стороны О-137";
  }
  if (id === store)
    return arrive
      ? "уточните доступ на склад. Вторая дверь прямо за входом"
      : "пройдите прямо через тамбур склада в коридор";
  if (m126.includes(id)) {
    const i = m126.indexOf(id),
      other = edge === "v-86:edge:2764";
    if (!arrive)
      return other
        ? "пройдите через М-126/5 к двери в К-109"
        : "пройдите через М-126/5 в коридор корпуса М";
    return (
      "войдите в М-126/5" +
      (other
        ? " из К-109. Вам нужна " + ord[2 - i] + " дверь справа"
        : ". Вам нужна " + ord[i] + " дверь слева")
    );
  }
  if (m127.has(id)) {
    if (!arrive) return "пройдите по М-127/16 до выхода в коридор";
    if (distant.has(id))
      return "войдите в М-127/16. Идите прямо до двери в конце прохода";
    return "войдите в М-127/16. Вам нужна " + m127.get(id);
  }
  if (id === first("2t7") || id === first("2tw"))
    return arrive
      ? "войдите в О-112-113. Из двух дверей выберите ту, что " +
          (id === first("2t7") ? "прямо" : "слева")
      : "выйдите через входную часть О-112-113 в коридор";
  if (id === first("2u7") && edge === "v-86:edge:2683")
    return arrive
      ? "войдите из О-106 в О-107. На противоположной стене слева дверь О-108"
      : "пройдите через О-107 к двери в О-106";
  if (id === first("2nk"))
    return arrive
      ? "войдите в Л-101 рядом с автоматами. Дверь в Л-101а слева в конце зала"
      : "пройдите через Л-101 к выходу у автоматов";
  if (side.has(id))
    return arrive
      ? "войдите в " + via + ". Внутренняя дверь " + side.get(id)
      : "пройдите через " + via + " в общий коридор";
}

// This cue is conditional on the actual middle crossing. A walk between
// the three final rooms never visits the corridor or the first long room.
export function branchCrossing(graph, segment, steps, fromId, toId) {
  if (
    segment.floorId !== "v-86-floor1" ||
    graph.innerApproaches?.links[mBack]?.entranceEdge !== "v-86:edge:2729"
  )
    return;
  const { nodes, points, floorId } = segment;
  for (const [a, b, id, forward] of [
    [mMain, mBack, toId, true],
    [mBack, mMain, fromId, false],
  ]) {
    const area = graph.rooms[id]?.originAreaId || id;
    if (!distant.has(area)) continue;
    const index = nodes.findIndex(
      (n, i) =>
        n.areaId === a &&
        nodes[i + 1]?.areaId === b &&
        n.kind === "door" &&
        nodes[i + 1].kind === "door",
    );
    if (index < 0) continue;
    const position = points[index];
    const text = forward
      ? "Пройдите в дверь в конце М-127/16. Дальше дверь " +
        graph.rooms[area].label +
        " " +
        distant.get(area)
      : "Пройдите через дверь в длинную часть М-127/16";
    if (
      !forward &&
      nodes.some(
        (n, i) =>
          n.areaId === mMain &&
          nodes[i + 1]?.areaId === graph.innerApproaches.exits[mMain].outer,
      )
    )
      continue;
    const turn = steps.find(
      (s) =>
        s.kind === "turn" &&
        Math.hypot(s.position[0] - position[0], s.position[1] - position[1]) <
          0.7,
    );
    if (turn) {
      turn.position = position;
      turn.text = text;
      turn.kind = "walk";
      delete turn.direction;
    } else
      steps.push({
        kind: "walk",
        floorId,
        position,
        environment: "indoor",
        text,
      });
  }
}
