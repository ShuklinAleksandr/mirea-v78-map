// The SVG gives door locations, not public access or the current use
// of a room. Left/right below is relative to entering the outer door.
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

const inner608 = "v-86--floor-8--6uf";
titles.set(inner608, "О-608");
const sides = {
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
export function ithtSuiteCue(id, via, arrive) {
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
