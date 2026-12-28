// Locations on the seven reviewed Stromynka entrance chains. Sides
// below are relative to a person coming through the outer doorway.
// Keep the original label in search, saved selections and shared links.
import { planOutlineKey } from "./plan-guard.js";
import entries from "./inner-approaches.json" with { type: "json" };
const first = (k) => "s-20--floor-0--" + k;
// The long central strip by the canteen and the route into the
// laboratory hall are not rooms for generic rows of desks.
const passages = new Map(
  [
    ["12q", "8892103b"],
    ["12n", "8f33695b"],
    ["11s", "ff764e36"],
    ["13c", "833328d3"],
    ["11z", "c745d6b9"],
  ].map(([k, h]) => [first(k), h]),
);
export function suiteVestibule(p) {
  const hash = passages.get(p?.id);
  return !!hash && hash === planOutlineKey(p);
}
const data = new Map();
const hints = {
  "12q": "Общий вход у бета-лестницы",
  "14s": "Комната напротив входа в 188",
  "12n": "Коридор перед лабораториями",
  "12v": "По плану в конце бокового коридора. Сверьте номер с табличкой",
  108: "Через 188, напротив прохода к лабораториям",
  "10p": "По плану слева в конце прохода. Сверьте номер с табличкой",
  147: "Через 188 со стороны бета-лестницы",
  "13w": "Через 188 и 186",
  "10c": "К лабораториям 188, первая дверь справа",
  153: "К лабораториям 188, вторая дверь справа",
  "11s": "Общий вход у вкусной лестницы",
  "13c": "Средняя часть, между двумя дверями",
  "11z": "Дальняя часть, к 183/2",
  "11f": "Через 183, в конце прохода",
  "10x": "Первый зал со стороны 183",
  "12y": "Второй зал со стороны 183",
  "14n": "За вторым залом столовой у 183",
  "1x8": "В 200 первая дверь слева",
  "20p": "В 200 вторая дверь слева",
  "20d": "В 200 прямо до конца",
  "20x": "В 200 дверь справа",
  208: "Вход из коридора у 218а",
  205: "Слева внутри 231",
  "1xz": "Справа внутри 231",
  206: "Дальняя комната за правой дверью 231",
  "3bh": "Вход в 407 из коридора",
  "3br": "Внутри 407, справа от входа",
  "3bb": "Вход в 432 из коридора",
  "3dh": "Внутри 432, справа от входа",
  "3cy": "Внутри 430, слева от входа",
};
for (const g of entries) {
  if (g.campus !== "s-20") continue;
  for (const [id, label] of Object.entries(g.labels)) {
    const hint = hints[id.slice(-3)];
    if (!hint) continue;
    const kind =
      label === "Туалет"
        ? "toilet"
        : label === "Столовая"
          ? "cafeteria"
          : "room";
    data.set(id, { label, kind, floor: g.floor, hint });
  }
}
// On floor 1 behind the second dining room, two adjacent polygons
// carry the same generic label. Only 14n has the observed door (6).
// Verify both plan anchors before offering an explicit change of goal.
const toilets = new Map([
  [
    first("126"),
    {
      center: [56.8207, -64.0885],
      hint: "У столовой · вход не указан",
      alternative: first("14n"),
    },
  ],
  [
    first("14n"),
    {
      center: [55.219, -59.647],
      hint: hints["14n"],
      title: "Туалет за вторым залом столовой",
    },
  ],
]);
export function diningToilet(p) {
  const item = toilets.get(p?.roomId || p?.id);
  if (
    !item ||
    p.campusId !== "s-20" ||
    p.floorId !== "s-20-floor1" ||
    p.building !== "Основной" ||
    p.kind !== "toilet" ||
    p.label !== "Туалет" ||
    !item.center.every((v, i) => Math.abs(v - p.center?.[i]) < 0.001)
  )
    return;
  return item;
}

export function suiteLandmark(p, floor) {
  if (!p) return;
  const toilet = diningToilet(p);
  if ((!floor || floor.id === p.floorId) && toilet?.alternative)
    return toilet.hint;
  const item = data.get(p.roomId || p.id);
  if (
    !item ||
    item.kind !== p.kind ||
    item.label !== p.label ||
    (p.floorId || floor?.id) !== item.floor ||
    (floor && floor.id !== item.floor) ||
    (p.campusId && p.campusId !== "s-20") ||
    (p.building && p.building !== "Основной")
  )
    return;
  return item.hint;
}

const titles = {
  "12q": "общий вход у бета-лестницы",
  "14s": "комната напротив общего входа",
  "12n": "коридор у лабораторий",
  "11s": "общий вход у вкусной лестницы",
  "13c": "средняя часть",
  "11z": "дальняя часть",
  "10x": "первый зал со стороны 183",
  "12y": "второй зал со стороны 183",
  "14n": "за вторым залом столовой",
  "10c": "первая дверь от входа в блок 188",
  153: "вторая дверь от входа в блок 188",
  208: "вход из коридора",
  205: "левая комната",
  "1xz": "правая комната",
  206: "дальняя комната справа",
  "3bh": "вход из коридора",
  "3br": "внутренняя комната",
  "3bb": "вход из коридора",
  "3dh": "внутренняя комната",
};
export function stromynkaSuiteLabel(graph, id) {
  if (
    graph.campusId !== "s-20" ||
    !data.has(id) ||
    (!graph.innerApproaches?.links[id] && !graph.innerApproaches?.exits[id])
  )
    return;
  const mark = titles[id.slice(-3)];
  if (mark) return graph.rooms[id].label + " · " + mark;
}

export function throughSecondFloor(g, nodes, to) {
  if (!g.stromynkaUpper || !data.has(to) || !to.startsWith("s-20--floor-0--"))
    return;
  const exits = g.innerApproaches;
  const outer = exits?.links[to]?.door || to;
  if (!exits?.exits[outer] || ![first("12q"), first("11s")].includes(outer))
    return;
  return (
    nodes.some((n) => n.floorId === "s-20-floor2") &&
    nodes.at(-1)?.floorId === "s-20-floor1"
  );
}

// Attach the choice inside the vestibule *after* entering it. A standard
// turn into a nearby room would otherwise point away from the first gate.
export function suiteCrossing(segment, steps, id, entrance, arrive, at, index) {
  const k = id.slice(-3),
    outer = entrance.inner;
  const beta = outer === first("12q"),
    dining = outer === first("11s");
  if (!beta && !dining) return false;
  const { floorId, points, nodes } = segment;
  const right = beta
    ? ["108", "12v", "10p", "153", "10c", "12n"].includes(k)
    : ["13c", "11z", "11f"].includes(k);
  const straight = k === "14s";
  let text;
  if (arrive) {
    const branch = beta
      ? straight
        ? "Идите прямо к двери напротив"
        : right
          ? "За входом поверните направо к лабораториям"
          : "За входом поверните налево к 186"
      : right
        ? "За входом поверните направо в проход к 183/2"
        : "За входом поверните налево в столовую";
    text = "Войдите в блок " + (beta ? "188" : "183") + ". " + branch;
    if (k === "13w")
      text = "Войдите в блок 188. Поверните налево и пройдите через 186";
  } else {
    const back = straight
      ? "идите прямо"
      : right
        ? "поверните налево"
        : "поверните направо";
    text =
      "В блоке " +
      (beta ? "188" : "183") +
      " " +
      back +
      (beta ? " к бета-лестнице" : " к лестнице «Вкусная»");
  }
  const from = Math.min(index, at),
    to = at + 1;
  // Suppress only the generic turns belonging to these two thresholds.
  // Preserve the actual last turn toward an individual room.
  for (let i = steps.length - 1; i >= 0; i--) {
    const s = steps[i];
    if (s.kind !== "turn") continue;
    if (
      points
        .slice(from, to + 1)
        .some(
          (p) => Math.hypot(s.position[0] - p[0], s.position[1] - p[1]) < 0.15,
        )
    )
      steps.splice(i, 1);
  }
  steps.push({
    kind: "walk",
    floorId,
    environment: "indoor",
    position: points[index],
    text,
  });
  if (arrive && beta && ["12v", "108", "10p", "10c", "153"].includes(k)) {
    const q = nodes.findIndex((n, i) => i > at && n.areaId === first("12n"));
    if (q >= 0) {
      const turn = steps.find(
        (s) => s.kind === "turn" && points.indexOf(s.position) >= q,
      );
      const tip = {
        "12v":
          "После двух дверей поверните направо и идите до конца к 188.1 по плану",
        108: "Дверь 188.2 в конце прохода перед вами",
        "10p": "В конце прохода держитесь левее к 188.3 по плану",
        "10c": "Нужна первая дверь справа",
        153: "Нужна вторая дверь справа",
      }[k];
      if (turn && k === "12v" && turn.direction === "right") turn.text = tip;
      else if (!turn || !["153", "10c"].includes(k))
        steps.push({
          kind: "walk",
          floorId,
          environment: "indoor",
          position: points[q],
          text: tip,
        });
    }
  }
  return true;
}
