// The labels below were read in the linked gallery views. Use them only
// at these MP-1 corridor stops, never to infer a room on a different floor.
const level = "mp-1-floor5";
const museum = "Музей войск связи";
const cues = new Map([
  ["Б-501", [17.84, "Светлая дверь рядом с высокой витриной"]],
  ["Б-502", [27.82, "Тёмная дверь между двумя рядами верхних окон"]],
  ["Б-504", [46.25, "Дверь в торце зелёного холла"]],
  ["Б-505", [44.3, "Коричневая дверь напротив белой остеклённой перегородки"]],
  ["Б-506", [39.63, "Тёмная дверь напротив высокой витрины"]],
  ["Б-507", [30.28, "Рядом с дверью манекен в форме"]],
  ["Б-508", [26.71, "Средняя из трёх тёмных дверей напротив витрин"]],
  ["Б-509", [23.14, "Тёмная дверь у стендов с историей связи"]],
  ["Б-510", [10.3, "Сбоку от пары дверей Б-511 и Б-512, напротив лестницы"]],
  ["Б-511", [8.3, "Левая дверь, если смотреть в торец зелёного холла"]],
  ["Б-512", [8.3, "Правая дверь, если смотреть в торец зелёного холла"]],
]);

function museumStop(source, point) {
  if (
    point?.floorId !== level ||
    source.building !== "Б" ||
    source.endpointKind !== "schematic-approach"
  )
    return;
  const [x, z] = point.point;
  if (x === -32.4 && z === 10.3 && source.label === museum) return museum;
  const info = cues.get(source.label);
  if (x === -36.2 && info?.[0] === z) return info[1];
}

export function galleryDirections(route, from, to) {
  if (
    ![route.start, route.end].some(
      (p) => p?.floorId === level && p.point?.[1] > 0,
    )
  )
    return route;
  const start = route.steps[0],
    finish = route.steps.at(-1);
  const first = museumStop(from, route.start),
    last = museumStop(to, route.end);
  const title = first === museum || last === museum;
  const entry =
    "Музей войск связи · остеклённая дверь у Б-511. Уточните режим посещения";
  const both = route.sharedApproach;
  if (!both) {
    if (first)
      start.text =
        first === museum
          ? "Начните у входа в музей рядом с Б-511"
          : `Начните у ${from.label}. ${first}`;
    if (last) finish.text = last === museum ? entry : `${to.label} · ${last}`;
    for (const s of route.steps) {
      if (s.floorId !== level || s.kind !== "turn" || s.position[0] !== -36.2)
        continue;
      if (s.position[1] === 10.3) {
        const i = route.graphNodes.findIndex(
          (n) =>
            n.floorId === level &&
            n.position[0] === -36.2 &&
            n.position[1] === 10.3,
        );
        const next = i >= 0 && route.graphNodes[i + 1];
        if (next?.floorId !== level) continue;
        const where =
          next.position[0] > -36.2
            ? "к остеклённой двери у Б-511"
            : next.position[1] < 10.3
              ? "к паре дверей в торце"
              : "вдоль витрин";
        s.text =
          "Поверните " +
          (s.direction === "left" ? "налево" : "направо") +
          " " +
          where;
      }
    }
  } else if (
    first &&
    last &&
    ["Б-511", "Б-512"].includes(from.label) &&
    ["Б-511", "Б-512"].includes(to.label)
  ) {
    route.commonLabel = "Б-511 и Б-512";
    finish.text =
      "Посмотрите на две двери в торце зелёного холла. Б-511 слева, Б-512 справа";
  } else if (title) {
    finish.text = entry;
  } else if (first || last) {
    const name = first ? from.label : to.label;
    finish.text = name + " · " + (first || last) + ". Вы у ориентира";
  }
  for (const [leg, step, point, depart] of [
    [route.firstLeg, start, route.start, true],
    [route.lastLeg, finish, route.end, false],
  ]) {
    if (!leg || point.floorId !== level || point.point[0] !== -36.2) continue;
    const { label, viaLabel } = leg;
    let note;
    if (label === "Б-503" && viaLabel === "Б-506")
      note = "Дверь Б-503 на панораме загорожена витриной";
    if (label === "Б-504а" && viaLabel === "Б-505")
      note = "Вход в Б-504а на схеме не подтверждён";
    if (!note) continue;
    leg.message = both
      ? `Общий ориентир у ${viaLabel}. ${note}`
      : depart
        ? `Начните у ${viaLabel}. ${note}`
        : `Остановитесь у ${viaLabel}. ${note}. Уточните проход на месте`;
    step.text = leg.message;
    leg.approachNote = note + ".";
  }
  if (
    both &&
    (first ||
      last ||
      route.firstLeg?.approachNote ||
      route.lastLeg?.approachNote)
  )
    route.approachNote = finish.text;
  return route;
}

export function galleryCheckpoint(s) {
  const [x, z] = s.position;
  if (s.floorId !== level || Math.abs(x + 36.2) > 0.15 || z < 13 || z > 41.7)
    return s;
  let name,
    dist = 1.5;
  for (const [label, [at]] of cues) {
    const d = Math.abs(z - at);
    if (d < dist) {
      dist = d;
      name = label;
    }
  }
  return {
    ...s,
    text: name
      ? "Продолжайте вдоль витрин. Ориентир — дверь " + name
      : "Пройдите дальше вдоль витрин",
  };
}
