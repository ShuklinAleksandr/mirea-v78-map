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
  note: "У главного входа ищите «Столовую» за синим экраном. Ещё две стойки есть у А-127 и у главной лестницы корпуса И.",
  areas: [
    {
      level: 1,
      label: "А · 1 этаж · у А-127",
      bounds: [46, -17, 66, 0],
    },
    { level: 2, label: "2 этаж · главный вход", bounds: [28, 4, 80, 40] },
    {
      level: 1,
      label: "И · 1 этаж · у главной лестницы",
      bounds: [-64, 40, -44, 54],
    },
  ],
};
const cyberHall = {
  level: 1,
  label: "1 этаж · перед Киберзоной",
  bounds: [-61.8, 39.4, -39.5, 58.2],
  direction: [-0.38, 1.14, 1],
};

const machines = {
  title: "Автоматы с едой",
  note: "В корпусе И у стеклянных дверей в холле перед Киберзоной. С момента съёмки автоматы могли переставить.",
  areas: [cyberHall],
};

const billiards = {
  title: "Бильярд в корпусе И",
  note: "Стол стоит рядом с библиотекой на втором этаже. Место указано примерно.",
  areas: [
    {
      level: 2,
      label: "2 этаж · у библиотеки",
      bounds: [-53.4, 53.6, -34.2, 70.7],
      direction: [-0.31, 1.08, -1],
    },
  ],
};

// The university locates the museum on И2. The eleven views of a
// single hall do not identify a room number. Frame the whole wing.
const universityMuseum = {
  title: "Музей РТУ МИРЭА",
  survey: "university",
  note: "Корпус И, второй этаж. На фото университета слева от входа виден стенд «Немые свидетели войны». Внутри у бордовой двери синие флаги и сенсорный экран. Номер двери на плане не подтверждён.",
  areas: [
    { level: 2, label: "Показать корпус И · 2 этаж", bounds: [-98, 36, 2, 93] },
  ],
};

// mirea-004 links to 005–008 in the tour. This does not establish a
// physical connection to that hall or even the same floor.
const radioMuseum = {
  title: "Музей радио",
  survey: "radio",
  note: "В экскурсии выставка открывается из холла ИРИ. Этаж и номер самого музея не подтверждены. На панораме видны белая стеклянная дверь и витрина с кубками.",
  areas: [
    {
      level: 2,
      label: "Показать холл ИРИ · Б, 3 этаж",
      bounds: [157, -7, 179, 15],
    },
  ],
};

const readingRoom = {
  title: "Читальный зал",
  note: "На втором этаже корпуса И, в библиотеке. На плане показана часть корпуса, где искать зал.",
  areas: [{ level: 2, label: "2 этаж · библиотека", bounds: [-57, 34, 3, 73] }],
};

const library = {
  title: "Библиотека в корпусе И",
  note: "На первом этаже пройдите по галерее мимо теннисных столов к аудитории 103. Читальный зал на втором этаже. На плане показаны примерные зоны.",
  areas: [
    { level: 1, label: "1 этаж · у И-103", bounds: [-29, 23, 3, 54] },
    { ...readingRoom.areas[0], label: "2 этаж · читальный зал" },
  ],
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

// Views from the street, without adding speculative outdoor routing edges.
// Both routes serve both platforms. Keep their two directions distinct.
const busPlatforms = {
  title: "Остановки на улице Коштоянца",
  note: "«РТУ МИРЭА и Академия при Президенте РФ». Остановки смещены друг относительно друга. Через дорогу ведёт переход у проходной.",
  areas: [
    {
      outdoor: true,
      label: "Со стороны МИРЭА",
      bounds: [136, 105, 149, 115],
      direction: [-0.94, 0.41, 0.74],
    },
    {
      outdoor: true,
      label: "Через дорогу от МИРЭА",
      bounds: [75, 120, 88, 130],
      direction: [0.97, 0.46, -0.82],
    },
  ],
};
const checkpoint = {
  title: "Проходная на Вернадского, 78",
  note: "Если стоять лицом к проходной со стороны улицы, бюро пропусков внутри справа. За проходной начинается аллея к главному входу.",
  areas: [
    {
      outdoor: true,
      label: "Проходная с улицы",
      bounds: [40, 104, 59, 111.5],
      direction: [0.19, 0.32, 1],
    },
    {
      outdoor: true,
      label: "Бюро пропусков",
      bounds: [53, 105.3, 58.55, 107.4],
      direction: [-0.19, 0.19, 1],
    },
  ],
};

// Two VR views of one classroom, and a terminal lab at a disputed
// partition. Both have a reproducible neighbourhood but no reliable pin.
// See docs/vr-audit/stromynka-rooms.md, strominka-003/093 and 054–058.
export function unlocatedClass(campusId, query) {
  if (campusId !== "s-20") return null;
  const key = query.toLocaleLowerCase("ru").replace(/\s+/gu, "");
  if (
    /^(?:(?:аудитори[яю]|кабинет|ауд\.?|каб\.?)?№?)322(?:[.,/][12])?$/u.test(
      key,
    )
  )
    return {
      title: "Класс 322.1 и 322.2",
      survey: "class322",
      note: "В экскурсии оба номера показывают один класс с двумя дверями. На старой схеме 322 находится между 320а и 324. На текущей схеме такого номера нет. Уточните вход на месте.",
      areas: [
        {
          level: 3,
          label: "3 этаж · показать ряд от 320а до 324а",
          bounds: [-21, -58, 1, -44],
        },
      ],
    };
  if (
    /^(?:(?:терминальный)?класс(?:терминальныхстанций)?sun|sun(?:ray)?|терминальныйкласс|класстерминальныхстанций)$/u.test(
      key,
    )
  )
    return {
      title: "Терминальный класс Sun",
      survey: "sun",
      note: "В перечне кабинетов указан номер 459. По окнам на панораме класс ближе к границе с 457. Точная дверь не установлена. Сверьтесь с расписанием.",
      areas: [
        {
          level: 4,
          label: "4 этаж · показать 457 и 459",
          bounds: [17, 54, 46, 71],
        },
      ],
    };
  return null;
}

export function areaGuide(
  campusId,
  { category, query = "", brand = false, vending = false } = {},
) {
  if (category === "cafeteria") return foodGuide(campusId, { brand, vending });
  if (category === "cloakroom") return wardrobes[campusId] ?? null;
  if (category) return null;
  const classroom = unlocatedClass(campusId, query);
  if (classroom) return classroom;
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
  if (campusId === "v-78") {
    if (
      /^(?:музей(?:истории)?(?:университета|рту(?:мирэа)?|мирэа)?|немыесвидетеливойны|музейвкорпусеи)$/u.test(
        key,
      )
    )
      return universityMuseum;
    if (/^(?:(?:музей|выставка)(?:истории)?радио|радиомузей)$/u.test(key))
      return radioMuseum;
    if (
      /^(?:остановк[аиу]|автобус(?:ы|наяостановка)?|остановкаавтобуса|остановкамирэа|(?:автобус|остановка|маршрут)?(?:667|[мm]27))$/u.test(
        key,
      )
    )
      return busPlatforms;
    if (/^(?:проходн(?:ая|ую)|кпп)$/u.test(key)) return checkpoint;
    // Enter opens the first result. Put the office itself first when the
    // visitor asked for a pass, but keep the street approach as an option.
    if (/^(?:бюропропусков|пропуск(?:а|ов)?)$/u.test(key))
      return { ...checkpoint, areas: checkpoint.areas.slice().reverse() };
    if (/^(?:кафе|буфет|кофе)(?:в|возле|у|рядомс)?киберзон[аеыой]*$/u.test(key))
      return {
        title: "Кафе у Киберзоны",
        note: "Стойка Unifood вдоль стены между главной лестницей и проходом к И-107.",
        areas: [cyberHall],
      };
    if (
      /^(?:(?:русский|американский)?бил(?:ь|л?и)ярд(?:н(?:ая|ые|ый)(?:столы?)?)?|(?:американский)?пул|стол(?:ы)?длябильярда)$/u.test(
        key,
      )
    )
      return billiards;
    if (
      /^(?:библиотек[ау]?|библа|ибц|информационнобиблиотечныйцентр|library)$/u.test(
        key,
      )
    )
      return library;
    if (/^(?:читальн(?:ый(?:зал)?|я)|читалка)$/u.test(key)) return readingRoom;
  }
  if (campusId === "v-86") {
    if (/^(?:студ(?:енческий)?союз)(?:мирэа)?$/u.test(key))
      return {
        title: "Студенческий союз",
        note: "В памятке Студсоюза указан кабинет К-115. От бюста Ломоносова идите направо и у лестницы поверните налево. На плане показана группа помещений с этим номером.",
        areas: [
          {
            level: 1,
            label: "1 этаж · у К-115",
            bounds: [13.5, -11, 32, 12.5],
          },
        ],
      };
    if (/^(?:пианино|фортепиано)$/u.test(key)) return piano;
    if (atmQuery(query)) return atm;
  }
  if (campusId === "s-20") {
    if (/^(?:студ(?:енческий)?союз)(?:мирэа)?$/u.test(key)) return students;
    if (/^(?:профсоюз|профком)(?:мирэа)?$/u.test(key)) return tradeUnion;
  }
  return null;
}
