import { sitePairs, siteLinks } from "./itht-links.js";

// The K lecture landings: two separate approaches can reach the same
// upper corridor. Conversely, stairs in the same lower lobby can lead to
// separate upper galleries. Do not equate an area ID with a flight.
const theatres = {
  5790: [2, 3, "со стороны К-112"],
  5791: [2, 3, "со стороны главного входа"],
  5793: [4, 5, "у К-112"],
  5794: [5, 6, "у К-113"],
  5797: [7, 8, "со стороны главного входа"],
  5799: [7, 8, "со стороны К-113"],
};
const pairs = [
  [
    5790,
    "tr-llh3nuLVW",
    [1, 284, "56bacbd5", -25.1095, 25.9895],
    [2, 23, "fed24307", -25.1095, 29.6405],
  ],
  [
    5791,
    "tr-UVW-N-_IH",
    [1, 309, "49673568", -25.1095, 32.6465],
    [2, 23, "fed24307", -21.5655, 29.6935],
  ],
  [
    5793,
    "tr-nopMPjd9a",
    [1, 166, "c0e37cee", -3.1845, 2.5595],
    [2, 75, "b629676d", -2.9525, 2.4435],
  ],
  [
    5794,
    "tr-Uyqau-ZNt",
    [1, 166, "c0e37cee", 8.5285, 2.5015],
    [2, 77, "c174734c", 8.5285, 2.5015],
  ],
  [
    5797,
    "tr-P_2zwpVGu",
    [1, 11, "de954c08", 28.7925, 33.3345],
    [2, 101, "ea894e9a", 28.8605, 29.5055],
  ],
  [
    5799,
    "tr-4rGgVUgwQ",
    [1, 15, "ac5201e6", 28.4405, 24.0335],
    [2, 101, "ea894e9a", 25.5445, 29.5055],
  ],
];
function landing([level, area, key, x, z], building) {
  const floorId = "v-86-floor" + level;
  return {
    level,
    areaId: floorId + "-area-" + area,
    key,
    floorId,
    position: [x, z],
    building,
  };
}
export const localStairs = new Map();
export const localAreas = new Map();
for (const [number, sourceId, a, b] of pairs) {
  const [first, second, side] = theatres[number];
  const rooms = ["К-" + first, "К-" + second];
  const pair = rooms.join(" и ");
  const lower = landing(a, "К"),
    upper = landing(b, "К");
  const link = {
    number,
    sourceId,
    lower,
    upper,
    start: lower.position,
    end: upper.position,
    rooms,
    pair,
    side,
    group: "v-86-k-" + number,
  };
  localStairs.set("v-86:edge:" + number, link);
  for (const p of [lower, upper]) localAreas.set(p.areaId, p);
}

for (const [number, sourceId, a, b] of sitePairs) {
  const site = siteLinks[number];
  const lower = landing(a, site.wings[0]);
  const upper = landing(b, site.wings[1]);
  const link = {
    number,
    sourceId,
    lower,
    upper,
    site,
    group: "v-86-site-" + (site.series || number),
    start: lower.position,
    end: upper.position,
  };
  localStairs.set("v-86:edge:" + number, link);
  // The split entrance has a surveyed model, not an ordinary landing.
  if (number !== 5784)
    for (const p of [lower, upper]) localAreas.set(p.areaId, p);
}

export function localMarker(marker, link, here, there, up) {
  const { pair, rooms, side, number } = link;
  const action = up ? "Подъём" : "Спуск";
  const direction = "на " + there.level + " этаж";
  const short = number === 5797 || number === 5799;
  return {
    ...marker,
    localLanding: here.areaId,
    shaftId: link.group,
    building: here.building,
    physicalLevel: here.level,
    stairDirection: up ? 1 : -1,
    label:
      "Лестница к " +
      pair +
      " · " +
      side +
      " · " +
      action.toLowerCase() +
      " " +
      direction,
    destinationLabel: action + " " + side + " · " + pair,
    searchAliases: rooms.flatMap((r) => [
      "лестница " + r,
      "лестница к " + r,
      "лестница у " + r,
      "лестницы " + r,
    ]),
    note:
      (short
        ? "На первом этаже со стороны галереи есть короткие ступени. "
        : "") +
      "Двери " +
      pair +
      " выходят на площадку второго этажа. Форма межэтажного марша уточняется.",
  };
}

export function localTransition(link, here, there, up) {
  const { pair, side, number } = link;
  const direction = "на " + there.level + " этаж";
  return {
    localStep: number,
    stairDirection: up ? 1 : -1,
    localLanding: here.areaId,
    label: up
      ? "Поднимитесь " + direction + " к " + pair
      : "Спуститесь " + direction + " по лестнице " + side,
    mapLabel: (up ? "↑ 2 этаж · " : "↓ 1 этаж · ") + pair,
    arrivalLabel: up ? "Площадка " + pair : "1 этаж · " + side,
  };
}

export function localInstructions(segments, steps, transitions, i) {
  const incoming = transitions[i - 1],
    outgoing = transitions[i];
  if (!incoming?.localStep && !outgoing?.localStep) return;
  const s = segments[i],
    ns = s.nodes;
  s.nodes = ns.map((n) => {
    const cell = localAreas.get(n.areaId);
    return cell && n.kind === "stairs"
      ? { ...n, physicalLevel: cell.level, building: cell.building }
      : n;
  });
  if (incoming?.localStep) {
    const link = localStairs.get(incoming.sourceEdgeId);
    const walk = steps.find(
      (a) => a.kind === "walk" && a.position === ns[0].position,
    );
    if (walk) {
      if (incoming.stairDirection > 0)
        walk.text = "На площадке двери аудиторий друг напротив друга";
      else if (link.number === 5793 || link.number === 5794)
        walk.text = "Пройдите к выходу между К-112 и К-113";
      else
        walk.text =
          link.number === 5797 || link.number === 5799
            ? "Идите к коротким ступеням у перил"
            : "Пройдите к выходу в галерею";
    }
  }
  if (!outgoing?.localStep || outgoing.stairDirection === -1) return;
  const link = localStairs.get(outgoing.sourceEdgeId);
  if (link.number === 5797 || link.number === 5799) return; // separate short run
  const j = ns.findIndex((n) => n.areaId === link.lower.areaId);
  if (j <= 0 || ns[j].kind !== "door" || ns[j - 1].kind !== "door") return;
  const [x, z] = ns[j - 1].position,
    prior = ns[j - 2]?.position;
  const at = ns[j].position;
  const rotation = prior
    ? (x - prior[0]) * (at[1] - z) - (z - prior[1]) * (at[0] - x)
    : 0;
  const turn = Math.abs(rotation) > 0.6;
  const fork = link.number === 5793 || link.number === 5794;
  const first = turn
    ? "Поверните " + (rotation > 0 ? "направо" : "налево")
    : "Войдите";
  const text = fork
    ? first +
      " в холл. Выберите " +
      (link.number === 5793 ? "левую" : "правую") +
      " лестницу"
    : (turn ? first : "Идите") + " к лестнице " + link.pair;
  const start = ns[j - 1];
  const before = steps.filter((step) => {
    const k = ns.findIndex((n) => n.position === step.position);
    return k < j - 1;
  });
  before.push({
    kind: turn ? "turn" : "walk",
    environment: "indoor",
    position: start.position,
    floorId: s.floorId,
    text,
    ...(turn ? { direction: rotation > 0 ? "right" : "left" } : {}),
    kApproach: link.number,
  });
  steps.splice(0, steps.length, ...before);
}
