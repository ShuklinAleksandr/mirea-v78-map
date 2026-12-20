import { atmQuery } from "./place-search.js";

// Floor-only evidence. These frames open a neighbourhood of a plan and
// never enter the room catalogue, distance list, pins or route graph.
const pirogovskaya = {
  title: "Где перекусить",
  note: "Столовая пока не отмечена на плане. На схеме Студсоюза 2023 года указаны две зоны питания. Входы и часы работы уточняются.",
  areas: [
    { level: 1, label: "1 этаж · у гардероба", bounds: [-22, -28, 23, 11] },
    {
      level: 2,
      label: "2 этаж · рядом с А-220 – А-225",
      bounds: [-43, -59, -4, -27],
    },
  ],
};
const vernadsky = {
  title: "Unifood на Вернадского, 78",
  note: "Внизу ищите кафе у центральной лестницы в корпусе А, вверху — в холле у главного входа. На плане показаны зоны без точных меток стоек.",
  areas: [
    {
      level: 1,
      label: "1 этаж · центральная лестница",
      bounds: [31, -8, 84, 31],
    },
    { level: 2, label: "2 этаж · главный вход", bounds: [28, 4, 80, 40] },
  ],
};
const machines = {
  title: "Автоматы с едой",
  note: "По описанию студенческой карты на В-78 автоматы со сладостями стоят у зон питания. Этажи и точные места пока не подтверждены.",
  areas: [],
};

export function foodGuide(campusId, { brand = false, vending = false } = {}) {
  if (vending) return campusId === "v-78" ? machines : null;
  if (brand) return campusId === "v-78" ? vernadsky : null;
  return campusId === "mp-1" ? pirogovskaya : null;
}

// These are camera frames, never route endpoints. In particular, the lower
// hall at В-86 is on plan 0 although event announcements call it floor 1.
const lowerHall = {
  level: 0,
  label: "Нижний холл · уровень 0 на плане",
  bounds: [-10, 52, 23, 64],
};
const byStairs = {
  level: 1,
  label: "1 этаж · у А-128",
  bounds: [37, -2, 70, 25],
};
const wardrobes = {
  "v-86": {
    title: "Гардероб",
    note: "В нижнем холле напротив зоны отдыха. Ориентиры — столы для настольного тенниса и пианино у окон. Точное место выдачи на плане не отмечено.",
    areas: [lowerHall],
  },
  "mp-1": {
    title: "Гардероб",
    note: "На первом этаже, рядом с зоной питания на схеме Студсоюза 2023 года. Точное место стойки уточняется.",
    areas: [
      { level: 1, label: "1 этаж · показать зону", bounds: [-22, -28, 23, 11] },
    ],
  },
};
const lounges = {
  "v-78": {
    title: "Зона отдыха",
    note: "Под главной лестницей, напротив Техноковоркинга А-128. В холле есть столы для настольного тенниса.",
    areas: [byStairs],
  },
  "s-20": {
    title: "Зона отдыха",
    note: "По сообщению университета, зона отдыха находится рядом с аудиторией 401. На плане этот номер есть у нескольких помещений.",
    areas: [
      { level: 4, label: "4 этаж · рядом с 401", bounds: [-66, 3, -38, 30] },
    ],
  },
  "v-86": {
    title: "Зона отдыха",
    note: "В нижнем холле напротив гардероба. У окон стоят столы для настольного тенниса и пианино.",
    areas: [lowerHall],
  },
};
const atm = {
  title: "Банкомат",
  note: "На снимке декабря 2026 года банкомат стоит у перехода в корпус Л, напротив автоматов с едой и кофе. Его могли перенести.",
  areas: [
    {
      level: 1,
      label: "1 этаж · рядом с Л-101",
      bounds: [25.2, 58, 31.7, 63.55],
      direction: [-0.65, 1.23, 1],
    },
  ],
};
const piano = {
  title: "Пианино",
  note: "У окон в нижнем холле, рядом со столами для настольного тенниса. Напротив — гардероб.",
  areas: [
    {
      level: 0,
      label: "Нижний холл · у окон",
      bounds: [15.2, 59, 22.7, 63.6],
      direction: [-0.46, 1.2, -1],
    },
  ],
};

// The student guide locates both offices on the fourth floor. Several
// separate polygons carry 401, and office assignments can change by year.
const students = {
  title: "Студенческий союз",
  note: "В памятке 2023 года указан кабинет 401 слева от главной лестницы. На плане этот номер есть у нескольких помещений.",
  areas: [
    { level: 4, label: "4 этаж · кабинеты 401", bounds: [-64, 4, -44, 24] },
  ],
};
const tradeUnion = {
  title: "Профсоюз",
  note: "По памятке 2023 года от главной лестницы нужно повернуть направо. Кабинет 411 будет слева.",
  areas: [
    { level: 4, label: "4 этаж · у кабинета 411", bounds: [-64, -24, -48, -7] },
  ],
};

export function areaGuide(
  campusId,
  { category, query = "", brand = false, vending = false } = {},
) {
  if (category === "cafeteria") return foodGuide(campusId, { brand, vending });
  if (category === "cloakroom") return wardrobes[campusId] ?? null;
  if (category) return null;
  const key = query.toLocaleLowerCase("ru").replace(/[\s\-‐‑–—]+/g, "");
  if (
    /^(?:зонаотдыха|отдых|чилл?(?:аут)?(?:зона)?|гдеотдохнуть|chillout)$/u.test(
      key,
    )
  )
    return lounges[campusId] ?? null;
  if (
    /^(?:настольныйтеннис|пингпонг|теннисн(?:ый|ые)стол(?:ы)?|столдлянастольноготенниса)$/u.test(
      key,
    ) &&
    ["v-78", "v-86"].includes(campusId)
  )
    return lounges[campusId];
  if (campusId === "v-86") {
    if (/^(?:пианино|фортепиано)$/u.test(key)) return piano;
    if (atmQuery(query)) return atm;
  }
  if (campusId === "s-20") {
    if (/^(?:студ(?:енческий)?союз)(?:мирэа)?$/u.test(key)) return students;
    if (/^(?:профсоюз|профком)(?:мирэа)?$/u.test(key)) return tradeUnion;
  }
  return null;
}
