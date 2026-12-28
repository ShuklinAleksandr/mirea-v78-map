// Confirmed at the scale of an existing destination, not of individual
// studio doors. Only the small set of display attributes ships in the app.
// Survey log and the original tour URLs live in docs/vr-audit.
function gLab(
  label,
  node,
  center,
  scene,
  typeLabel,
  description,
  front = false,
) {
  const name = "медицинской радиологии и дозиметрии";
  const aliases = front
    ? [
        "НОЦ " + name,
        "Научно-образовательный центр " + name,
        "Медицинская радиология",
        "Дозиметрия",
      ]
    : [];
  return {
    campusId: "v-78",
    floorId: "v-78-floor2",
    building: "Г",
    level: 2,
    physicalLevel: 3,
    label: "Г-322-" + label,
    kind: "room",
    nodeId: "v-78:floor-2:" + node + ":anchor",
    center,
    typeLabel,
    aliases,
    description,
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 3,
      scene: "mirea-" + scene,
    },
  };
}
function digital(label, center, node, description, aliases = []) {
  return {
    campusId: "v-78",
    floorId: "v-78-floor2",
    building: "Г",
    level: 2,
    physicalLevel: 3,
    label,
    center,
    nodeId: "v-78:floor-2:" + node + ":anchor",
    kind: "room",
    aliases,
    typeLabel: aliases.length
      ? "Диджитал-центр Росатома"
      : "Помещение по плану",
    description,
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 3,
      scene: "mirea-289",
    },
  };
}
export const techCentre = "v-78--floor-1--6je";
function cosmosPlace(label, center, node, scene, description, hall = false) {
  return {
    campusId: "v-78",
    floorId: "v-78-floor3",
    building: "Б",
    level: 3,
    physicalLevel: 4,
    label,
    center,
    kind: "room",
    nodeId: "v-78:floor-3:" + node + ":anchor",
    typeLabel: hall ? "Холл" : "Космоцентр",
    aliases: hall ? ["Космоцентр", "Холл космоцента", "Космоцентр Б4"] : [],
    description,
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 4,
      scene: "mirea-0" + scene,
    },
    ...(hall ? { sourceLabel: "Холл космоцента" } : {}),
  };
}
function stromynkaOffice(
  k,
  label,
  center,
  scene,
  cue,
  description,
  aliases = [],
) {
  return {
    campusId: "s-20",
    building: "Основной",
    floorId: "s-20-floor3",
    level: 3,
    physicalLevel: 3,
    label,
    kind: "room",
    center,
    nodeId: "s-20:floor-2:" + k + ":anchor",
    typeLabel: "Административный корпус",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 3,
      scene: "strominka-0" + scene,
    },
    cue,
    description,
    aliases,
  };
}

function stromynkaClass(
  k,
  label,
  center,
  scene,
  typeLabel,
  description,
  aliases,
  level = 2,
) {
  return {
    campusId: "s-20",
    building: "Основной",
    floorId: "s-20-floor" + level,
    level,
    physicalLevel: level,
    label,
    kind: "room",
    center,
    nodeId: "s-20:floor-" + (level - 1) + ":" + k + ":anchor",
    typeLabel,
    description,
    aliases,
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: level,
      scene: "strominka-" + String(scene).padStart(3, "0"),
    },
  };
}
const observations = {
  "s-20--floor-2--2v8": stromynkaClass(
    "2v8",
    "329",
    [-40.3587, -62.609],
    4,
    "Лаборатория электроники",
    "У двери деревянный шкаф, за ним экран и зелёная доска. Зелёные стены, столы вдоль окон и два ряда приборов по центру.",
    [
      "Лаборатория электроники 329",
      "Кафедра электроники 329",
      "Электроника 329",
    ],
    3,
  ),
  "s-20--floor-2--2u1": stromynkaClass(
    "2u1",
    "331",
    [-32.6432, -62.5855],
    6,
    "Лаборатория электроники",
    "Между 329 и 333. Стол преподавателя сразу справа. За ним длинный стенд с синими электродвигателями, у четырёх окон свободный проход к радиатору.",
    [
      "Лаборатория электроники 331",
      "Кафедра электроники 331",
      "Электроника 331",
      "Электродвигатели",
    ],
    3,
  ),
  "s-20--floor-2--2tb": stromynkaClass(
    "2tb",
    "333",
    [-24.8799, -63.188],
    8,
    "Лаборатория электроники",
    "Между 331 и 333а. Вход из коридора у огнетушителя. Светлая боковая дверь между двумя шкафами ведёт в сторону 333а. Проход через неё не подтверждён.",
    [
      "Лаборатория электроники 333",
      "Кафедра электроники 333",
      "Электроника 333",
    ],
    3,
  ),
  "s-20--floor-2--2wh": stromynkaClass(
    "2wh",
    "399б",
    [24.5803, 68.389],
    51,
    "Криминалистика по экскурсии",
    "Напротив 372, между 399а и 399в. В экскурсии лаборатория криминалистики снята в 399б. В перечне оборудования она указана в 385. Перед занятием сверьтесь с расписанием.",
    [
      "Криминалистическая лаборатория по экскурсии",
      "Криминалистика",
      "Лаборатория криминалистики в туре",
    ],
    3,
  ),
  "s-20--floor-1--204": stromynkaClass(
    "204",
    "254б",
    [47.0915, -15.1995],
    46,
    "Зал с VR-платформами",
    "Серая дверь между 248 и 252, по другую сторону коридора — 269. Внутри пять VR-платформ и три окна. В экскурсии у зала номер 250, на плане 254б. Сверьте номер на месте.",
    [
      "Зал VR",
      "VR 250",
      "Виртуальная реальность",
      "Модуль цифровых и VR-технологий",
      "VR-платформы",
      "KAT Walk",
      "Цифровые и аддитивные технологии",
    ],
  ),
  "s-20--floor-1--1zt": stromynkaClass(
    "1zt",
    "№6",
    [29.666, 67.024],
    75,
    "Компьютерный класс",
    "Вход напротив аудитории 13. От двери до окон идёт двойной ряд мониторов, за ним два окна с жалюзи. На плане №6 занимает один класс.",
    ["6", "Компьютерный класс 6", "Учебная аудитория 6"],
  ),
  "s-20--floor-1--20j": stromynkaClass(
    "20j",
    "№9",
    [19.0866, 67.0265],
    76,
    "Лаборатория",
    "Вход рядом с №8, напротив 10. У двери два серых шкафа, за ними приборы и синие стулья. В экскурсии здесь лаборатория технической защиты информации. Название на месте может отличаться.",
    [
      "9",
      "Лаборатория технической защиты информации",
      "Техническая защита информации",
      "Защита информации",
      "Технической защиты информации",
      "Защиты информации",
    ],
  ),
  "s-20--floor-1--1xu": stromynkaClass(
    "1xu",
    "13",
    [29.1642, 56.7065],
    79,
    "Лаборатория безопасности вычислительных сетей",
    "Вход напротив класса №6. Между дверью и центральным рядом столов стоит сетевая стойка. Пройдите сбоку от неё.",
    [
      "№13",
      "Лаборатория безопасности вычислительных сетей",
      "Безопасность вычислительных сетей",
      "Сетевая стойка",
    ],
  ),
  "s-20--floor-0--12a": {
    campusId: "s-20",
    building: "Основной",
    floorId: "s-20-floor1",
    level: 1,
    physicalLevel: 1,
    label: "185",
    kind: "room",
    center: [46.756, -23.544],
    nodeId: "s-20:floor-0:12a:anchor",
    typeLabel: "Мегалаборатория цифровых и аддитивных технологий",
    aliases: [
      "Аддитивные технологии в машиностроении",
      "3D-печать",
      "3D-принтеры",
      "Мегалаборатория цифровых и аддитивных технологий в машиностроении",
    ],
    description:
      "В торце зала с 3D-принтерами две ступени ведут к тёмной двери. Светлая боковая дверь со стороны компьютерного класса скрыта за экраном. Подход от главного входа уточните на месте.",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "strominka-082",
    },
  },
  "s-20--floor-0--108": {
    campusId: "s-20",
    building: "Основной",
    floorId: "s-20-floor1",
    level: 1,
    physicalLevel: 1,
    label: "188.2",
    kind: "room",
    center: [50.8377, 66.192],
    nodeId: "s-20:floor-0:108:anchor",
    typeLabel: "Лаборатория системной интеграции",
    aliases: [
      "Системная интеграция",
      "Управляющие системы",
      "Лаборатория системной интеграции и управляющих систем",
    ],
    description:
      "В блоке 188 идите прямо до средней двери. У доски одинарная белая дверь. В глубине лаборатории поворотная лестница. Куда ведёт верхняя дверь, неизвестно.",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "strominka-069",
    },
  },
  "s-20--floor-2--2sp": stromynkaOffice(
    "2sp",
    "306",
    [-48.0775, -14.172],
    29,
    "напротив 307а",
    "Напротив входа в 307а. Светлая табличка справа от двери 306.",
  ),
  "s-20--floor-2--2te": stromynkaOffice(
    "2te",
    "307а",
    [-55.8105, -13.5015],
    29,
    "возле доски объявлений",
    "Напротив 306. Слева от двери доска объявлений и табличка «Учебно-методическое управление».",
    ["Учебно-методическое управление", "Учебно методическое управление"],
  ),
  "s-20--floor-2--2td": stromynkaOffice(
    "2td",
    "309",
    [-58.289, -25.344],
    30,
    "с тремя табличками справа",
    "Справа от двери в коридоре две золотистые таблички, под ними жёлтая.",
  ),
  "s-20--floor-2--2u9": stromynkaOffice(
    "2u9",
    "311",
    [-58.3265, -33.1855],
    31,
    "напротив ряда портретов",
    "Над дверью ряд светильников. На противоположной стене девять портретов под надписью «Руководители университета».",
    ["Галерея портретов", "Портреты руководителей университета"],
  ),
  "s-20--floor-2--2wd": stromynkaOffice(
    "2wd",
    "312",
    [-48.0694, -40.132],
    32,
    "с жёлтой табличкой «Ректорат»",
    "Справа от двери две светлые таблички и жёлтая «Ректорат». Напротив стенд с фотографиями.",
    ["Ректорат", "Ректорат Стромынка"],
  ),
  "s-20--floor-2--2ti": stromynkaOffice(
    "2ti",
    "315",
    [-58.3315, -40.8665],
    32,
    "рядом с аркой со стороны 317",
    "За белой аркой, если идти от 313 к 317. Дверь 312 по другую сторону арки на противоположной стене.",
  ),
  // The university's accessibility video shows a yellow room plaque
  // (00:58) and the tactile diagram at the entrance to А2 (01:07).
  // Keep the plan's composite number, even with its former search name.
  "v-78--floor-2--9zg": {
    campusId: "v-78",
    floorId: "v-78-floor2",
    building: "А",
    level: 2,
    physicalLevel: 2,
    label: "А-211",
    kind: "room",
    nodeId: "v-78:floor-2:a0r:anchor",
    center: [128.4849, 16.1244],
    typeLabel: "Аудитория для самостоятельной работы",
    aliases: [
      "Аудитория для самостоятельной работы",
      "Самостоятельная работа",
      "Самостоятельной работы",
      "Самоподготовка А-211",
    ],
    description:
      "В коридоре второго этажа между А-4 и А-3. У двери ищите две жёлтые таблички с номером А-211 и назначением аудитории.",
    evidence: { type: "campus-video-and-plan", physicalLevel: 2, seconds: 58 },
  },
  "v-78--floor-2--9z8": {
    campusId: "v-78",
    floorId: "v-78-floor2",
    building: "А",
    level: 2,
    physicalLevel: 2,
    label: "А-214.1, А-214.2",
    kind: "room",
    nodeId: "v-78:floor-2:a0j:anchor",
    center: [18.7332, -2.8116],
    typeLabel: "Аудитория",
    aliases: ["Переговорная № 2", "Переговорная 2", "Вторая переговорная"],
    description:
      "Между буфетом и А-214. На тактильной схеме здесь обозначена переговорная № 2 с двумя входами из одного коридора. На плане оба номера объединены.",
    evidence: {
      type: "campus-video-and-plan",
      physicalLevel: 2,
      seconds: 67.6,
    },
  },
  "v-78--floor-3--css": cosmosPlace(
    "Холл Космоцентра",
    [183.653, -41.5276],
    "cu2",
    40,
    "Между двумя парами наклонных опор — ряды бежевых кресел. Со стороны Б-418 обойдите белую колонну. Со стороны Б-402 вход через тёмную дверь.",
    true,
  ),
  "v-78--floor-3--cs6": cosmosPlace(
    "Б-420",
    [176.9995, -48.5886],
    "ctg",
    34,
    "Дверь в стеклянной стене с волнами. Если идти от Б-418, она слева перед наклонной опорой.",
  ),
  "v-78--floor-3--csj": cosmosPlace(
    "Б-421",
    [185.3999, -46.6566],
    "ctt",
    40,
    "Белая дверь в расширении холла со стороны проекционного экрана. Напротив — Б-424.",
  ),
  "v-78--floor-3--csv": cosmosPlace(
    "Б-422",
    [192.9422, -42.2046],
    "cu5",
    43,
    "Стекло с рисунком из вертикальных полос. Если войти от Б-402, дверь справа перед наклонной опорой.",
  ),
  "v-78--floor-3--cse": cosmosPlace(
    "Б-423",
    [190.375, -34.5971],
    "cto",
    43,
    "Вход из холла Космоцентра. Если войти от Б-402 через тёмную дверь, Б-423 сразу слева. На стекле мелкий узор из ромбов.",
  ),
  "v-78--floor-3--csm": cosmosPlace(
    "Б-424",
    [181.6918, -35.6621],
    "ctw",
    40,
    "Белая дверь за рядами кресел в широкой части холла. Напротив — Б-421.",
  ),
  "v-78--floor-3--ct1": cosmosPlace(
    "Б-425",
    [173.921, -39.6626],
    "cub",
    34,
    "Стеклянная дверь с точками возле белой колонны. Если идти от Б-418, это первая дверь справа.",
  ),
  [techCentre]: {
    campusId: "v-78",
    floorId: "v-78-floor1",
    label: "А-128 Техноковоркинг",
    kind: "room",
    building: "А",
    level: 1,
    physicalLevel: 1,
    nodeId: "v-78:floor-1:6kp:anchor",
    center: [62.94, 3.0014],
    typeLabel: "Центр молодёжного техноковоркинга",
    aliases: [
      "Центр молодёжного техноковоркинга",
      "Лекторий техноковоркинга",
      "Брифинг-центр техноковоркинга",
      "Компьютерные классы техноковоркинга",
      "Техноковоркинг А-128",
    ],
    description:
      "Маршрут ведёт к двери А-128 по плану. У входа в классы на антресоли низкий потолок.",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "mirea-294",
    },
  },
  "v-78--floor-2--a1m": {
    campusId: "v-78",
    floorId: "v-78-floor2",
    building: "Б",
    level: 2,
    physicalLevel: 3,
    label: "Б-313",
    center: [159.6253, 1.5829],
    nodeId: "v-78:floor-2:a2x:anchor",
    kind: "room",
    aliases: [],
    typeLabel: "Аудитория",
    description:
      "Из перехода со стороны А дверь Б-313 слева, перед лестницей. На панораме видны лиловые стенды и макет у окна напротив них.",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 3,
      scene: "mirea-004",
    },
  },
  "v-78--floor-2--a3c": digital(
    "Г-302-1",
    [8.9061, -74.5741],
    "a4n",
    "В экскурсии центр обозначен как Г-302. По форме зала и положению входа ему соответствует вторая дверь справа от лестницы, на плане Г-302-1. Внутри видны видеостена, цветной рисунок и три шестигранных стола.",
    [
      "Диджитал-центр Росатома",
      "Диджитал центр Госкорпорации Росатом",
      "Диджитал центр",
      "Цифровой центр Росатома",
      "Г-302 Росатом",
      "Росатом Г-302",
    ],
  ),
  "v-78--floor-2--a3z": digital(
    "Г-302",
    [11.0559, -67.9831],
    "a5a",
    "От лестницы это первая дверь справа. Для Диджитал-центра Росатома ориентируйтесь на соседний вход Г-302-1. Номер на самой двери в экскурсии не читается.",
  ),
  "v-78--floor-2--a4u": digital(
    "Г-302(2)",
    [4.7075, -74.0526],
    "a65",
    "Отдельный вход в торце короткого коридора. Назначение помещения за этой дверью и доступ для посетителей требуют уточнения.",
  ),
  "v-78--floor-2--a46": gLab(
    "а",
    "a5h",
    [-31.2105, -59.6296],
    141,
    "Компьютерный класс",
    "Через тёмную дверь войдите в блок Г-322. Первая стеклянная дверь слева ведёт в класс с оранжевыми стульями и большим экраном.",
    true,
  ),
  "v-78--floor-2--a4x": gLab(
    "б",
    "a68",
    [-23.3847, -62.7676],
    149,
    "Учебная лаборатория",
    "Идите вдоль окон с голубыми жалюзи. Вторая стеклянная дверь слева, рядом с изображением сердца. Справа от столов стоят голубые кушетки.",
    true,
  ),
  "v-78--floor-2--a50": gLab(
    "в",
    "a6b",
    [-14.5281, -62.6701],
    144,
    "Учебная лаборатория",
    "Стеклянная дверь прямо в конце коридора Г-322. За ней два ряда парных белых столов, слева вытяжные шкафы.",
    true,
  ),
  "v-78--floor-2--a4a": gLab(
    "б1",
    "a5l",
    [-23.527, -67.8276],
    150,
    "Внутренняя секция",
    "Через Г-322-б пройдите между столами и кушетками к раздвижной перегородке. За стеклом видна беговая дорожка. Номер секции указан на плане. Уточните доступ у сотрудников.",
  ),
  "v-78--floor-2--a4d": gLab(
    "г",
    "a5o",
    [-14.25, -71.0836],
    146,
    "Внутренняя секция",
    "В Г-322-в идите вдоль вытяжных шкафов до дальней стеклянной перегородки. За ней столы у окон. Номер секции указан на плане. Уточните доступ у сотрудников.",
  ),
  "v-78--floor-2--a5r": {
    campusId: "v-78",
    floorId: "v-78-floor2",
    label: "Д-313",
    kind: "room",
    typeLabel: "Компьютерный класс",
    aliases: [
      "Кафедра информационных технологий в атомной энергетике",
      "ИТ в атомной энергетике",
      "Информационных технологий в атомной энергетике",
      "Атомная энергетика Д-313",
      "Росатом Д-313",
    ],
    center: [222.887, 17.3474],
    nodeId: "v-78:floor-2:a72:anchor",
    building: "Д",
    level: 2,
    physicalLevel: 3,
    evidence: {
      type: "virtual-tour-and-plan",
      scene: "mirea-286",
      physicalLevel: 3,
    },
    description:
      "Вход из коридора через тёмную полуторную дверь. В классе три ряда компьютеров, синяя перегородка с жалюзи и большой экран у флагов.",
  },
  "v-78--floor-1--6h2": {
    campusId: "v-78",
    floorId: "v-78-floor1",
    label: "Киберзона",
    kind: "room",
    typeLabel: "Киберспортивный центр",
    aliases: [
      "Киберспортивный центр",
      "Киберспорт",
      "Кибер зона",
      "Киберспортивный клуб",
    ],
    center: [-19.577, 58.1684],
    nodeId: "v-78:floor-1:6id:anchor",
    building: "И",
    level: 1,
    physicalLevel: 1,
    evidence: {
      type: "virtual-tour-and-campus-photo",
      scene: "mirea-238",
      physicalLevel: 1,
    },
    description:
      "Из холла корпуса И пройдите под лестничной площадкой. У входа в Киберзону видны стеклянные двери и витрина с кубками. В залах — розовая сакура, ряды компьютеров и подсветка в форме шестиугольников.",
  },
};
const near = (a, b) =>
  a?.length === 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.001;
export function vrObservation(room, floor) {
  const match = observations[room?.roomId || room?.id];
  if (
    !match ||
    room.kind !== match.kind ||
    (room.label !== match.label &&
      (!match.sourceLabel || room.label !== match.sourceLabel)) ||
    (room.floorId || floor?.id) !== match.floorId ||
    (floor?.id && floor.id !== match.floorId) ||
    (room.campusId && room.campusId !== match.campusId) ||
    (floor?.campusId && floor.campusId !== match.campusId) ||
    (room.center && !near(room.center, match.center)) ||
    (room.level != null && room.level !== match.level) ||
    (room.building && room.building !== match.building) ||
    (room.physicalLevel != null &&
      room.physicalLevel !== match.physicalLevel) ||
    (floor?.buildingLevels &&
      floor.buildingLevels[match.building] !== match.physicalLevel)
  )
    return null;
  return match;
}
const cache = new WeakMap();

// Restore the physical location on both the index and the graph. The route
// planner can be called with just IDs (deep links, history, favourites).
// Don't change access, any node's position, its cost or its room membership.
export function withVrLocations(graph) {
  if (!graph?.nodes || !graph.rooms || graph.vrLocations) return graph;
  if (cache.has(graph)) return cache.get(graph);
  const patches = new Map();
  for (const [id, match] of Object.entries(observations)) {
    if (match.campusId !== graph.campusId) continue;
    const r = graph.rooms[id];
    if (r?.nodeId !== match.nodeId || !vrObservation({ ...r, id })) continue;
    if (
      r.building === match.building &&
      r.physicalLevel === match.physicalLevel
    )
      continue;
    const n = graph.nodes.find((node) => node.id === r.nodeId);
    if (
      n?.areaId === id &&
      n.roomId === id &&
      n.floorId === match.floorId &&
      n.sourceLevel === match.level &&
      near(n.position, match.center)
    ) {
      patches.set(id, {
        building: match.building,
        physicalLevel: match.physicalLevel,
      });
    }
  }
  if (!patches.size) return graph;
  const rooms = { ...graph.rooms };
  for (const [id, p] of patches) rooms[id] = { ...rooms[id], ...p };
  const nodes = graph.nodes.map((n) => {
    const location = patches.get(n.areaId);
    return location && n.floorId === rooms[n.areaId].floorId
      ? { ...n, ...location }
      : n;
  });
  const result = { ...graph, rooms, nodes, vrLocations: true };
  cache.set(graph, result);
  return result;
}
