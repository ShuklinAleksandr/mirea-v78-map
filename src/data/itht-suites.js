// The SVG gives door locations, not public access or the current use
// of a room. Left/right below is relative to entering the outer door.
import { describeBranches, branchCue } from "./itht-branches.js";
import entries from "./inner-approaches.json" with { type: "json" };

const titles = new Map(),
  notes = {};
const plate = (label) => label.replace(/^\(([^()]+)\)$/u, "$1");
const entrance213 = "v-86--floor-4--4el";
const main213 = "v-86--floor-4--4et";
const small213 = "v-86--floor-4--4es";

function describe(group, link, fields) {
  const name = group.labels[link.inner];
  notes[link.inner] = {
    kind: "room",
    building: plate(name).split("-")[0],
    sourceLabel: name,
    floorId: group.floor,
    evidence: {
      type: "floor-plan",
      physicalLevel: Number(group.floor.split("floor")[1]),
      opening: link.opening,
    },
    ...fields,
  };
}

function add213(group) {
  const [outside, main, inner] = group.links;
  if (main.inner !== main213 || inner.inner !== small213) return;
  describe(group, outside, {
    label: "О-213 · тамбур",
    entrance: "Вход в О-213 из коридора",
    aliases: ["О-213 вход"],
    description:
      "Сразу за дверью небольшой тамбур. Вторая дверь прямо ведёт в основную комнату О-213.",
  });
  describe(group, main, {
    aliases: ["О-213 основная комната", "О-213 основная аудитория"],
    entrance: "Основная комната за тамбуром",
    description:
      "Войдите в тамбур О-213 и пройдите прямо через вторую дверь. На плане одним номером отмечены тамбур, основная и внутренняя комнаты.",
  });
  describe(group, inner, {
    label: "О-213 · внутренняя комната",
    aliases: ["О-213 малая комната"],
    entrance: "Через тамбур и основную комнату О-213",
    description:
      "Пройдите через тамбур в основную комнату О-213. Внутренняя дверь на той же стене слева от вас, если смотреть от входа в комнату. Уточните доступ на месте.",
  });
  titles.set(main213, "О-213 · основная комната");
}

// The three subrooms of О-308 open onto the same long side. Order
// by distance from the entrance, not by the exported polygon index.
const order308 = new Map([
  ["v-86--floor-5--591", "первая"],
  ["v-86--floor-5--59b", "вторая"],
  ["v-86--floor-5--58v", "третья"],
]);
function add308(group) {
  const [entry, ...parts] = group.links;
  describe(group, entry, {
    aliases: ["О-308 вход", "О-308 основная комната"],
    entrance: "Вход с тремя дверями справа",
    description:
      "У четырёх частей один номер. Из коридора войдите в основную комнату О-308. Три боковые двери справа, считайте от входа.",
  });
  titles.set(entry.inner, "О-308 · основная комната");
  for (const link of parts) {
    const n = order308.get(link.inner);
    if (!n) continue;
    describe(group, link, {
      label:
        "О-308 · " +
        ([...order308.keys()].indexOf(link.inner) + 1) +
        "-я справа",
      aliases: [
        "О-308 " + n + " комната",
        "О-308 " + n + " справа",
        "О-308 " + n + " дверь",
      ],
      entrance: "Через О-308, " + n + " справа",
      description:
        "В О-308 три боковые комнаты. Если смотреть от входа из коридора, нужна " +
        n +
        " дверь справа. Отдельных номеров частей на плане нет.",
    });
  }
}
const main309 = "v-86--floor-5--58y",
  inner418 = "v-86--floor-6--5wq",
  inner607 = "v-86--floor-8--6vd";
function special(group, outer, inner) {
  if (outer.inner === "v-86--floor-5--59s") {
    add308(group);
    return true;
  }
  if (inner.inner === main309) {
    describe(group, outer, {
      label: "О-309 · тамбур",
      aliases: ["О-309 вход"],
      entrance: "Небольшой тамбур",
      description:
        "Войдите из коридора в тамбур О-309. Дверь прямо ведёт в основную комнату.",
    });
    describe(group, inner, {
      aliases: ["О-309 основная комната"],
      entrance: "Через тамбур О-309",
      description: "От входа в О-309 пройдите прямо через вторую дверь.",
    });
    titles.set(inner.inner, "О-309 · основная комната");
    return true;
  }
  if (inner.inner === inner418) {
    describe(group, outer, {
      aliases: ["С-418", "С-419", "С-418-419 вход"],
      entrance: "Общий вход со стороны коридора",
      description:
        "У четырёх частей на плане один номер. От входа поверните направо, обойдите угол слева. Дверь во внутреннюю комнату будет слева.",
    });
    describe(group, inner, {
      label: "С-418-419 · за поворотом",
      aliases: ["С-418 внутренняя", "С-419 внутренняя"],
      entrance: "Через общий вход С-418-419",
      description:
        "Войдите в С-418-419 и поверните направо вдоль перегородки. За углом поверните налево. Внутренняя дверь слева.",
    });
    titles.set(outer.inner, "С-418-419 · общий вход");
    return true;
  }
  if (inner.inner === inner607) {
    describe(group, outer, {
      aliases: ["С-607 основная комната", "С-607 вход"],
      entrance: "Два входа из коридора",
      description:
        "В основную комнату С-607 ведут две двери. Дверь напротив С-603 ближе к боковой комнате С-607.",
    });
    describe(group, inner, {
      label: "С-607 · внутренняя комната",
      aliases: ["С-607 вторая комната"],
      entrance: "Через основную комнату С-607",
      description:
        "Подойдите к входу напротив С-603. Внутренняя дверь слева в глубине комнаты. Уточните доступ на месте.",
    });
    titles.set(outer.inner, "С-607 · основная комната");
    return true;
  }
  if (outer.inner === "v-86--floor-7--6hj") {
    describe(group, outer, {
      label: "С-506 · вход из коридора",
      aliases: ["С-506", "С-506 вход"],
      entrance: "Небольшая комната при входе",
      description:
        "Из коридора войдите в С-506. Слева дверь в С-505. Для соседней части С-506 на плане проём не отмечен.",
    });
  }
  return false;
}
const inner608 = "v-86--floor-8--6uf";
titles.set(inner608, "О-608");
const sides = {
  "v-86--floor-5--595": "справа, ближе к дальней стене",
  "v-86--floor-5--5av": "справа в глубине комнаты",
  "v-86--floor-6--5vy": "слева рядом со входом",
  "v-86--floor-6--5w3": "справа рядом со входом",
  "v-86--floor-6--5xl": "справа недалеко от входа",
  "v-86--floor-7--6gr": "справа в глубине комнаты",
  "v-86--floor-7--6gw": "слева рядом со входом",
  "v-86--floor-7--6hb": "слева в небольшой входной комнате",
  "v-86--floor-7--6hg": "справа рядом со входом",
  "v-86--floor-7--6ik": "справа",
  "v-86--floor-8--6uz": "справа в глубине комнаты",
  "v-86--floor-8--6v0": "справа за серединой комнаты",
  "v-86--floor-8--6ug": "слева",
  "v-86--floor-4--4f8": "справа",
  "v-86--floor-4--4ek": "справа",
  "v-86--floor-4--4en": "слева",
  "v-86--floor-4--4eo": "справа",
  "v-86--floor-4--4fn": "справа",
  "v-86--floor-4--4hi": "слева",
  "v-86--floor-4--4i2": "справа",
  "v-86--floor-4--4j9": "слева",
  "v-86--floor-4--4jk": "справа",
  "v-86--floor-4--4jn": "справа",
};

for (const group of entries) {
  if (group.campus !== "v-86") continue;
  const [outer, inner] = group.links;
  if (outer.inner === entrance213) {
    add213(group);
    continue;
  }
  if (describeBranches(group, describe, titles, notes)) continue;
  if (special(group, outer, inner)) continue;
  if (group.links.length !== 2 || !sides[inner.inner]) continue;
  const label = plate(group.labels[outer.inner]);
  const equal = label === group.labels[inner.inner];
  const side = sides[inner.inner];
  const known201 = inner.inner === "v-86--floor-4--4f8";
  if (equal) {
    describe(group, outer, {
      aliases: [
        label + (known201 ? " основная аудитория" : " основная комната"),
        label + " вход из коридора",
      ],
      entrance: known201
        ? "Основная аудитория с входом из коридора"
        : "Основная комната с входом из коридора",
      description: known201
        ? "Вход с лестницы корпуса О через общий коридор. Чтобы попасть во вторую комнату О-201, пройдите через основную аудиторию к двери справа."
        : `На плане один номер у двух комнат. Войдя из коридора в ${label}, ищите внутреннюю дверь ${side}.`,
    });
  } else if (label !== group.labels[outer.inner]) {
    describe(group, outer, {
      label,
      aliases: [group.labels[outer.inner]],
      entrance: "Вход со стороны коридора",
      description: `На плане указано «${group.labels[outer.inner]}». Внутри ${side} дверь в ${group.labels[inner.inner]}.`,
    });
  }
  describe(group, inner, {
    ...(equal
      ? {
          label: label + " · внутренняя комната",
          aliases: [
            label + " вторая комната",
            ...(known201 ? [label + " малая комната"] : []),
          ],
        }
      : {}),
    entrance: equal
      ? (known201 ? "Через основную аудиторию " : "Через основную комнату ") +
        label
      : "Через " + label,
    description: `Войдите в ${label} из коридора. Внутренняя дверь ${side}. Уточните доступ на месте.`,
  });
}
// No aperture on these three outlines. Preserve separate searchable
// polygons and refer to the entry only as the last confirmed landmark.
for (const [id, level, name, part, nearby] of [
  ["5ww", 4, "С-418-419", "у коридора", "рядом с С-417 у стены коридора"],
  ["5wi", 4, "С-418-419", "дальняя часть", "рядом с С-417 за малой комнатой"],
  ["6hl", 5, "С-506", "дальняя часть", "за входной комнатой С-506"],
]) {
  notes["v-86--floor-" + (level + 2) + "--" + id] = {
    kind: "room",
    building: "С",
    sourceLabel: name,
    floorId: "v-86-floor" + level,
    label: name + " · " + part,
    aliases: level === 4 ? ["С-418 " + part, "С-419 " + part] : [],
    entrance: "Проём не отмечен на плане",
    evidence: { type: "floor-plan", physicalLevel: level },
    description:
      "Эта часть " +
      name +
      " находится " +
      nearby +
      ". Маршрут заканчивается у входа со стороны коридора. Дальше уточните проход на месте.",
  };
}
export const ithtSuiteNotes = notes;

// A duplicated number on a vestibule or an inner part does not identify
// another classroom. Honour this for a single polygon as well as a floor.
export function ithtSuitePart(p) {
  const record = notes[p?.roomId || p?.id];
  return (
    record?.label?.includes(" · ") &&
    [record.sourceLabel, record.label].includes(p.label)
  );
}

export function ithtSuiteLabel(graph, id) {
  const access = graph.innerApproaches;
  if (!access?.links[id] && !access?.exits[id]) return;
  return titles.get(id) || notes[id]?.label;
}
export function ithtSuiteCue(id, via, arrive, edge) {
  const prompt = branchCue(id, via, arrive, edge);
  if (prompt) return prompt;
  if (order308.has(id))
    return arrive
      ? "войдите в О-308. Вам нужна " +
          order308.get(id) +
          " дверь справа от входа"
      : "пройдите через основную комнату О-308 в коридор";
  if (id === main309)
    return arrive
      ? "войдите в тамбур О-309. Пройдите прямо через вторую дверь"
      : "пройдите прямо через тамбур О-309 в коридор";
  if (id === inner418)
    return arrive
      ? "войдите в С-418-419. Внутри поверните направо и обойдите угол. Дверь будет слева"
      : "обойдите перегородку к выходу из С-418-419 в коридор";
  if (id === inner607) {
    const near = edge === "v-86:edge:5665";
    if (arrive)
      return near
        ? "войдите в С-607 напротив С-603. Внутренняя дверь слева в глубине комнаты"
        : "войдите в С-607 со стороны лестницы. Внутренняя дверь слева, в дальнем торце";
    return near
      ? "пройдите через С-607 к выходу напротив С-603"
      : "пройдите через С-607 к дальней двери со стороны лестницы";
  }
  if (id === "v-86--floor-4--4eo")
    return arrive
      ? "войдите в О-225. Внутренняя дверь справа, в конце ряда вытяжных шкафов"
      : "идите вдоль вытяжных шкафов до серой двери в коридор";
  if (id === inner608)
    return arrive
      ? "войдите в О-607. Внутри поверните направо и идите вдоль стены коридора"
      : "пройдите через О-607 к двери у огнетушителя";
  if (id === small213 || id === main213)
    return arrive
      ? "пройдите через тамбур О-213 прямо в основную комнату" +
          (id === small213 ? ". Внутренняя дверь на той же стене слева" : "")
      : "выйдите через тамбур О-213 в коридор";
  if (!sides[id]) return;
  const door = plate(via);
  if (arrive) return `войдите в ${door}. Внутренняя дверь ${sides[id]}`;
  return (
    "пройдите через " +
    (notes[id]?.label
      ? id === "v-86--floor-4--4f8"
        ? "основную аудиторию "
        : "основную комнату "
      : "") +
    door +
    " в общий коридор"
  );
}
