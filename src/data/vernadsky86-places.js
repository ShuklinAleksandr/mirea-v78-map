// Display annotations only. Coordinates, source labels and route node IDs
// are retained so existing shared links and route calculations stay valid.
import { ithtSuiteNotes } from "./itht-suites.js";
const observations = {
  ...ithtSuiteNotes,
  "v-86--floor-4--4fe": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor2",
    sourceLabel: "О-225",
    aliases: [
      "Лаборатория физико-химических методов анализа",
      "Физико-химические методы анализа",
      "Наноматериалы и сенсорные методы анализа",
    ],
    entrance: "Справа от лестницы О, в дальнем конце стены класса",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-167",
      confidence: "B",
    },
    description:
      "От лестницы О идите прямо по коридору мимо О-203. Справа, ближе к концу следующего большого зала после О-226, вход в О-225. Внутри справа от входа вдоль стены стоят вытяжные шкафы.",
  },
  "v-86--floor-4--4eo": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor2",
    sourceLabel: "О-225а",
    aliases: [
      "О-225а",
      "Лаборатория хроматографии О-225а",
      "Хроматография О-225а",
    ],
    entrance: "Через О-225",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-172",
      confidence: "B",
    },
    description:
      "Войдите в О-225 и поверните направо. Идите между вытяжными шкафами и длинным столом к белой двери со стеклом. Это О-225а. Отдельного входа из коридора на плане нет. Уточните доступ на месте.",
  },
  "v-86--floor-7--6gv": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor5",
    sourceLabel: "О-511",
    aliases: [
      "Компьютерный класс 511",
      "Лаборатория моделирования химико-технологических процессов О-511",
      "Класс с синими сиденьями",
      "синие сиденья",
      "синими сиденьями",
      "Моделирование химико-технологических процессов",
      "Моделирования химико-технологических процессов",
    ],
    entrance: "Вторая дверь справа от лестницы О, после О-512",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 5,
      scene: "itht-086",
    },
    description:
      "От лестницы О пройдите прямо через небольшой холл и мимо О-512. Вход в конце следующей аудитории справа. Если смотреть из класса на доску, серая дверь справа от неё.",
  },
  "v-86--floor-7--6gf": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor5",
    sourceLabel: "О-512",
    aliases: [
      "Компьютерный класс 512",
      "Лаборатория моделирования химико-технологических процессов О-512",
      "Класс с оранжевыми сиденьями",
      "оранжевые сиденья",
      "оранжевыми сиденьями",
      "Моделирование химико-технологических процессов",
      "Моделирования химико-технологических процессов",
    ],
    entrance: "Первая дверь справа за холлом лестницы О",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 5,
      scene: "itht-090",
    },
    description:
      "От лестницы О идите прямо через небольшой холл. Сразу за ним справа вход в О-512. Если смотреть из класса на доску, серая дверь слева от неё.",
  },
  "v-86--floor-4--4j4": {
    kind: "room",
    building: "С",
    floorId: "v-86-floor2",
    sourceLabel: "С-227",
    aliases: [
      "Учебно-научный центр каталитических и массообменных процессов",
      "УНЦ катализа",
      "Центр катализа",
      "Каталитические и массообменные процессы",
    ],
    entrance: "Следующая дверь за С-227а от лестницы С",
    evidence: {
      type: "university-inventory-and-plan",
      physicalLevel: 2,
      scene: "itht-145",
    },
    description:
      "В перечне университета центр указан под номером С-227. От лестницы С идите прямо по коридору второго этажа. Справа сначала будет большой зал С-227а, за ним отдельный вход С-227.",
  },
  "v-86--floor-4--4j7": {
    kind: "room",
    building: "С",
    floorId: "v-86-floor2",
    sourceLabel: "С-227а",
    aliases: ["Зал с мостками С-227а", "Лабораторный зал центра катализа"],
    entrance: "Первая дверь справа в коридоре после лестницы С",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-151",
    },
    description:
      "На втором этаже от лестницы С пройдите прямо через небольшой холл. Первая дверь справа за холлом ведёт в длинный зал с голубыми мостками. К С-227 пройдите дальше по коридору. Лестница внутри зала служит для доступа к оборудованию.",
  },
  "v-86--floor-4--4i6": {
    kind: "room",
    building: "Т",
    floorId: "v-86-floor2",
    sourceLabel: "Т-216",
    aliases: ["Лаборатория Т-216"],
    entrance: "Слева по пути от лестницы Т, почти напротив Т-228",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-191",
    },
    description:
      "На втором этаже от лестницы Т идите прямо по коридору. Т-216 слева, почти напротив Т-228. Сразу за коричневой дверью двойная мойка, у окна стол с пятью белыми креслами.",
  },
  "v-86--floor-4--4hx": {
    kind: "room",
    building: "Т",
    floorId: "v-86-floor2",
    sourceLabel: "Т-228",
    aliases: ["Лаборатория Т-228"],
    entrance: "Справа по пути от лестницы Т, почти напротив Т-216",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-193",
    },
    description:
      "На втором этаже от лестницы Т идите по коридору до Т-216. Чуть дальше справа Т-228. Внутри островной стол со срезанными углами. Двойная мойка у боковой стены, монитор на белом столе у окна.",
  },
  "v-86--floor-3--2oq": {
    kind: "room",
    building: "Т",
    floorId: "v-86-floor1",
    sourceLabel: "Т-119",
    aliases: [
      "Лаборатория общей биотехнологии Т-119",
      "Общая биотехнология Т-119",
      "Биотехнология Т-119",
    ],
    entrance: "До ниши между Т-120 и Т-119",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-035",
    },
    description:
      "От площадки корпуса Т пройдите прямо по коридору первого этажа до ниши между Т-120 и Т-119. Ищите справа три окна с микроскопами за стеклом. Вход на плане не показан, уточните его на месте.",
  },
  "v-86--floor-3--2tg": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor1",
    sourceLabel: "О-101",
    aliases: [
      "Лаборатория физической химии О-101",
      "Физическая химия О-101",
      "Физхимия О-101",
    ],
    entrance: "У выхода с площадки корпуса О",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-021",
    },
    description:
      "От лестницы корпуса О войдите в коридор первого этажа. О-101 сразу слева. Внутри бежевые стены, у двери высокий белый шкаф. У окон четыре стола с двойными мойками.",
  },
  "v-86--floor-3--2tf": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor1",
    sourceLabel: "О-137",
    aliases: [
      "Лаборатория физической химии О-137",
      "Физическая химия О-137",
      "Физхимия О-137",
    ],
    entrance: "Справа перед О-136, если идти от лестницы",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-028",
    },
    description:
      "От лестницы корпуса О пройдите по коридору около 10 м. Справа перед О-136 будет О-137. Внутри голубые стены, рядом с дверью вытяжной шкаф.",
  },
  "v-86--floor-8--6ur": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor6",
    sourceLabel: "О-604",
    aliases: [
      "Лаборатория наноразмерных систем и поверхностных явлений О-604",
      "Наноразмерные системы О-604",
      "Наноразмерных систем О-604",
      "Поверхностных явлений О-604",
      "Поверхностные явления О-604",
    ],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 6,
      scene: "itht-102",
    },
    entrance: "У проекционного экрана",
    description:
      "В О-604 у двери экран и передвижная доска, вдоль стены коридора — вытяжной шкаф. В аудитории синие и оранжевые стулья. Проход с лестницы до коридора уточните на месте.",
  },
  "v-86--floor-8--6uo": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor6",
    sourceLabel: "О-607",
    aliases: [
      "Лаборатория наноразмерных систем и поверхностных явлений О-607",
      "Наноразмерные системы О-607",
      "Наноразмерных систем О-607",
      "Поверхностных явлений О-607",
      "Поверхностные явления О-607",
    ],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 6,
      scene: "itht-104",
    },
    entrance: "Из коридора, у огнетушителя",
    description:
      "Напротив окон двойная вытяжка. Вдоль окон три лабораторных стола с мойками. От входа поверните направо вдоль стены коридора к серой двери О-608. Проход с лестницы до коридора уточните на месте.",
  },
  "v-86--floor-8--6uf": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor6",
    sourceLabel: "О-607, О-608",
    label: "О-608",
    aliases: ["О-607, О-608", "О-608 через О-607"],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 6,
      scene: "itht-105",
    },
    entrance: "Через О-607",
    description:
      "Войдите из коридора в О-607. Справа в торце у стены коридора серая дверь с номером О-608. Внутреннюю комнату в туре не показывают. Уточните доступ у сотрудников.",
  },
  "v-86--floor-4--4fb": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor2",
    sourceLabel: "О-203",
    aliases: [
      "Лаборатория основ химического анализа О-203",
      "Основы химического анализа О-203",
      "Химический анализ О-203",
      "Весы",
      "Комната с весами",
    ],
    entrance: "Малая лаборатория с весами",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-175",
    },
    description:
      "Лаборатория основ химического анализа. По обеим сторонам по четыре места с весами. При входе из коридора справа, до ряда весов, боковая дверь в О-204. Доступ уточните у сотрудников.",
  },
  "v-86--floor-4--4fg": {
    kind: "room",
    building: "О",
    floorId: "v-86-floor2",
    sourceLabel: "О-204",
    aliases: [
      "Лаборатория основ химического анализа О-204",
      "Основы химического анализа О-204",
      "Химический анализ О-204",
      "Лабораторные столы с мойками",
    ],
    entrance: "Большая лаборатория с пятью столами",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 2,
      scene: "itht-159",
    },
    description:
      "Лаборатория основ химического анализа. Пять столов с мойками, вытяжные шкафы и жёлтые жалюзи. От входа из коридора поверните налево к крайнему столу с высоким цилиндром. В торце боковая дверь в О-203. Доступ уточните у сотрудников.",
  },
  "v-86--floor-3--2rh": {
    kind: "room",
    building: "К",
    sourceLabel: "К-112",
    aliases: ["Общая учебная аудитория К-112"],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-018",
    },
    entrance: "Со стороны К-111, перед лестничной площадкой",
    description:
      "Если идти от К-111, дверь слева до выходов на лестничную площадку. Внутри три ряда светлых парт. Экран на стене рядом с дверью, высокие окна напротив входа.",
  },
  "v-86--floor-3--2qh": {
    kind: "room",
    building: "К",
    sourceLabel: "К-113",
    aliases: ["Общая учебная аудитория К-113", "Компьютерный класс К-113"],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-015",
    },
    entrance: "На углу рядом с мужским туалетом",
    description:
      "Из коридора со скамейками поверните к К-113. Дверь на углу сразу за мужским туалетом. На панораме в среднем ряду и со стороны входа стоят компьютеры, вдоль окон стоят обычные парты.",
  },
  "v-86--floor-3--2v0": {
    kind: "room",
    building: "Р",
    sourceLabel: "Р-105",
    aliases: ["Дирекция ИТХТ", "Дирекция МИТХТ", "двойная дверь Р-105"],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-080",
    },
    entrance: "Двойная деревянная дверь напротив Р-117",
    description:
      "В коридоре к галерее портретов перед золотистыми табличками. Слева от двойной двери несколько табличек одна под другой. Маршрут ведёт к двери, доступ в кабинеты уточните на месте.",
  },
  "v-86--floor-3--2vb": {
    kind: "room",
    building: "Р",
    sourceLabel: "Р-116",
    aliases: ["Вехи истории", "Стенд Вехи истории"],
    entrance: "Дверь рядом с изогнутым стендом «Вехи истории»",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-083",
    },
    description:
      "В расширении коридора, у стенда «Вехи истории». Если смотреть на дверь, слева продолжается ряд небольших портретов в два яруса. Напротив — витрина с золотистыми табличками.",
  },
  "v-86--floor-3--2w9": {
    kind: "room",
    building: "Р",
    sourceLabel: "Р-117",
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-080",
    },
    entrance: "Тёмная дверь напротив Р-105",
    description:
      "Со стороны галереи это тёмная дверь слева, напротив двойной деревянной двери Р-105.",
  },
  "v-86--floor-3--2wu": {
    kind: "room",
    building: "Р",
    sourceLabel: "Р-103",
    evidence: { type: "plan-conflict", physicalLevel: 1, scene: "itht-080" },
    entrance: "Положение входа требует проверки",
    description:
      "На плане вход в торце коридора возле Р-104. На панораме на этом месте видна стена. Уточните вход на месте.",
  },
  "v-86--floor-3--2us": {
    kind: "room",
    building: "Р",
    sourceLabel: "Р-106",
    evidence: { type: "plan-conflict", physicalLevel: 1, scene: "itht-085" },
    entrance: "Проверьте номер боковой двери перед Р-107",
    description:
      "Боковая дверь за подсвеченными портретами. На панораме она ближе к торцу, чем на плане. Номер на снимке не читается.",
  },
  "v-86--floor-5--5bi": {
    kind: "room",
    building: "Т",
    sourceLabel: "Т-310",
    floorId: "v-86-floor3",
    aliases: [
      "Лаборатория разработки и трансфера микрофлюидных технологий",
      "микрофлюидные технологии",
      "микрофлюидика",
    ],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 3,
      scene: "itht-141",
    },
    description:
      "Лаборатория разработки и трансфера микрофлюидных технологий. Коричневая дверь, внутри у окон островной стол, слева синий вытяжной шкаф.",
  },
  "v-86--floor-3--2n8": {
    kind: "room",
    building: "К",
    sourceLabel: "К-101",
    aliases: [
      "Музей истории МИТХТ",
      "Музей ИТХТ имени М. В. Ломоносова",
      "Исторический зал",
      "Исторический зал музея ИТХТ",
    ],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-002",
    },
    description:
      "Исторический зал музея ИТХТ. Поднимитесь от турникетов по широкой лестнице. Белая дверь слева от бюста М. В. Ломоносова.",
  },
  "v-86--floor-3--2nd": {
    kind: "room",
    building: "К",
    sourceLabel: "К-124",
    aliases: [
      "Зал сменных экспозиций",
      "Выставочный зал музея ИТХТ",
      "Музей истории МИТХТ · зал сменных экспозиций",
    ],
    evidence: {
      type: "virtual-tour-and-plan",
      physicalLevel: 1,
      scene: "itht-002",
    },
    description:
      "Зал сменных экспозиций музея ИТХТ. Если смотреть с широкой лестницы, белая дверь справа от бюста М. В. Ломоносова.",
  },
  "v-86--floor-0--hz": {
    kind: "room",
    displayKind: "medical",
    sourceLabel: "Л-036",
    label: "Медпункт Л-036",
    floorId: "v-86-floor0",
    building: "Л",
    aliases: ["Л-036", "медицинский кабинет", "здравпункт"],
    evidence: {
      type: "university-announcement",
      url: "https://t.me/rtumirea_official/3526",
      physicalLevel: 0,
    },
    description:
      "Кабинет Л-036 на нижнем уровне корпуса Л. По памятке Студсоюза спуститесь по лестнице у К-8, пройдите прямо и ищите дверь справа.",
  },
  "v-86--floor-3--2ob": {
    kind: "room",
    building: "Л",
    sourceLabel: "Л-101",
    aliases: ["Л-101 читальный зал", "Читальный зал Л-101"],
    evidence: {
      type: "university-announcement",
      url: "https://t.me/rtumirea_official/4126",
      physicalLevel: 1,
    },
    description:
      "Вход в Л-101 рядом с автоматами, до белых дверей по пути от музея. В объявлениях РТУ МИРЭА 2019–2022 годов читальным залом называли Л-101. На плане отдельно отмечен зал за белыми дверями.",
  },
  "v-86--floor-3--2mt": {
    kind: "room",
    sourceLabel: "Зал Читательный",
    building: "Л",
    label: "Читальный зал",
    aliases: [
      "Зал Читательный",
      "Читальный зал ИТХТ",
      "Читальный зал за белыми дверями",
    ],
    evidence: {
      type: "source-plan",
      physicalLevel: 1,
      url: "https://t.me/sumirea/259",
    },
    description:
      "От автоматов пройдите через белые двери к блоку Л. Вход в зал справа, до поворота к Л-104. Если в приглашении указана Л-101, выберите Л-101 у автоматов. На плане это отдельная дверь.",
  },
  "v-86--floor-3--2r3": {
    kind: "cafeteria",
    sourceLabel: "Столовая",
    building: "Н",
    aliases: ["столовая блока Н", "столовая ИТХТ"],
    evidence: {
      type: "campus-photo",
      date: "2026-12-19",
      physicalLevel: 1,
      url: "https://t.me/sumirea/259",
    },
    description:
      "Столовая на первом этаже блока Н. Внутри круглые столики и длинные мягкие скамьи вдоль стен. На плане показана дверь в зал. Подход к коридору столовой со стороны корпуса К не отмечен.",
  },
  "v-86--floor-3--2ni": {
    kind: "entrance",
    description:
      "После проходной идите к белому зданию с широкой лестницей и колоннами. За турникетами прямо по широкой лестнице — к галерее и музею. По боковым лестницам вниз — к гардеробу и буфету.",
  },
  "v-86--floor-3--2np": {
    kind: "toilet",
    building: "К",
    label: "К-119 · Туалет М",
    aliases: ["К-119", "мужской туалет", "мужской санузел"],
    description:
      "Мужской туалет. Номер К-119 над тёмной дверью, рядом с К-120. У дверей жёлтые тактильные указатели.",
  },
  "v-86--floor-3--2mm": {
    kind: "toilet",
    building: "К",
    label: "К-120 · Туалет Ж",
    aliases: ["К-120", "женский туалет", "женский санузел"],
    description:
      "Женский туалет. Номер К-120 над тёмной дверью, рядом с К-119. У дверей жёлтые тактильные указатели.",
  },
  "v-86--floor-3--2nu": {
    kind: "room",
    aliases: ["профсоюз", "профсоюзная организация", "профком"],
    description:
      "Профсоюзная организация работников и обучающихся. Табличка на светло-коричневой двери Л-117.",
  },
};

export function v86Observation(room, floor) {
  const item = observations[room?.roomId || room?.id];
  if (
    !item ||
    (item.kind !== room.kind &&
      (!item.displayKind || item.displayKind !== room.kind)) ||
    (item.sourceLabel &&
      ![item.sourceLabel, item.label].includes(room.label)) ||
    (floor?.id || room.floorId) !== (item.floorId || "v-86-floor1") ||
    (room.campusId && room.campusId !== "v-86")
  )
    return null;
  return item;
}

export function v86DisplayPlace(room, item) {
  return {
    ...room,
    floorId: item.floorId || "v-86-floor1",
    kind: item.displayKind || item.kind,
    label: item.label || room.label,
    building: item.building || room.building,
    searchAliases: [
      ...new Set([...(room.searchAliases || []), ...(item.aliases || [])]),
    ],
    ...(!item.evidence ||
    [
      "virtual-tour-and-plan",
      "university-inventory-and-plan",
      "plan-conflict",
      "campus-photo",
    ].includes(item.evidence.type)
      ? { photoHint: item.description }
      : {}),
    ...(item.entrance ? { entranceLandmark: item.entrance } : {}),
    placeEvidence: item.evidence || {
      type: "campus-photo",
      date: "2026-12-19",
      physicalLevel: 1,
    },
  };
}
