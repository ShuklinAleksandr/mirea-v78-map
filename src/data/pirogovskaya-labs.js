import { planOutlineKey } from "./plan-guard.js";

// ID and footprint of the archived drawing, not dimensions inferred from
// the number of ceiling modules. The conflicting views never become new
// destinations or alternate room numbers. See pirogovskaya-labs.md.
function site(
  label,
  key,
  outline,
  x,
  z,
  scene,
  type,
  hint,
  aliases = [],
  conflict = false,
) {
  const level = label.startsWith("А-6") ? 2 : 1;
  const floorId = "mp-1-floor" + level;
  return {
    label,
    id: floorId + "--room--" + key,
    outline,
    x,
    z,
    scene,
    type,
    hint,
    aliases,
    conflict,
    floorId,
    level,
  };
}
const rooms = new Map(
  [
    site(
      "А-110",
      "5de407f74b904bde",
      "06fbdc09",
      10.5072,
      -46.1957,
      194,
      "Испытания материалов",
      "В комнате с одним окном вдоль стен стоят зелёные прессы и приборы с красной окантовкой. Похожая съёмка в туре подписана иначе. Сверьте номер на двери.",
      [
        "Конструирование резиновых изделий",
        "Испытания резиновых изделий",
        "Винтовые прессы",
      ],
      true,
    ),
    site(
      "А-111",
      "d0b152b7af460ee8",
      "2e131523",
      14.8551,
      -46.1957,
      196,
      "Свойства резин",
      "Два ряда приборов с красной окантовкой. У окна два монитора. В экскурсии есть ещё одна подпись этого интерьера. Сверьте номер на двери.",
      ["Динамические свойства резин", "Свойства резины", "MonTech"],
      true,
    ),
    site(
      "А-150",
      "b0046d36ff7b14f6",
      "7382f071",
      14.7464,
      -13.1522,
      198,
      "Клеи и герметики",
      "Напротив входа два окна с голубыми жалюзи. В центре длинный стол, вдоль стены два вытяжных шкафа.",
      [
        "Клеи и герметики",
        "Испытания клеев",
        "Лаборатория клеев",
        "Изготовление герметиков",
      ],
    ),
    site(
      "А-153",
      "319abec3b4a03294",
      "ab9bc873",
      32.2283,
      -14.692,
      201,
      "Испытания резин",
      "Угловая лаборатория с окнами по двум стенам. Рабочие места у проекционного экрана, у окон зелёные машины с круглыми циферблатами.",
      [
        "Испытания резин",
        "Физико-механические испытания резин",
        "Разрывные машины",
      ],
    ),
    site(
      "А-154",
      "ef57f8334b2946c7",
      "f7245667",
      32.2283,
      -29.3116,
      204,
      "Вулканизация",
      "У торца стоят синие вальцы. Вдоль стен видны прессы и металлические вытяжные зонты, посередине длинный светлый стол.",
      [
        "Вулканизация",
        "Вулканизация резиновых смесей",
        "Резиносмеситель",
        "Лабораторные вальцы",
      ],
    ),
    site(
      "Б-105",
      "ac4796153831db12",
      "a119e8d1",
      -29.1065,
      50.9998,
      67,
      "Переработка полимеров",
      "В туре видны жёлтая линия и оранжевая установка с цифровой панелью. Над ними серебристые вытяжные рукава. В зале несколько тёмных дверей. Очертания зала отличаются от схемы. Уточните вход в коридоре.",
      ["Переработка полимеров", "Экструзия полимеров", "Экструдеры"],
      true,
    ),
    site(
      "Б-106",
      "1ac914e40301337d",
      "d23ae377",
      -40.667,
      50.9998,
      72,
      "Аудитория по схеме",
      "В экскурсии под этим номером показана узкая комната с белой дверью. Её границы и проход из Б-105 не подтверждены. Сверьте табличку в коридоре.",
      [],
      true,
    ),
    site(
      "Б-115",
      "c838ca6920eebd2a",
      "65808d4b",
      -33.5752,
      3.7451,
      65,
      "Класс 3D-печати",
      "Рядом с компьютерами стоят чёрные 3D-принтеры с открытой рамой и боковыми катушками. В торце проекционный экран. Расположение входа на схеме приблизительное.",
      [
        "3D-принтеры",
        "Класс 3D-печати",
        "3Д-печать",
        "Компьютерный класс с 3D-принтерами",
      ],
    ),
    site(
      "А-61",
      "518fb2e63c4f9e26",
      "866e2979",
      17.2645,
      -29.6196,
      57,
      "Амфитеатр",
      "У кафедры деревянные панели, две высокие доски, над ними широкий экран. По бокам зала белые галереи. Схема ведёт в коридор. Нужную дверь уточните по табличке.",
      ["Деревянная кафедра", "Амфитеатр А-61"],
    ),
    site(
      "А-63",
      "f4ee31029414545a",
      "5d64c4d5",
      -16.9746,
      -29.6196,
      null,
      "Амфитеатр",
      "На фотографии Студсоюза видны светлые панели, два раздельных стола и белые боковые галереи. В туре похожий зал подписан иначе. Ориентируйтесь по номеру на двери.",
      ["Белая кафедра", "Амфитеатр А-63"],
      true,
    ),
  ].map((r) => [r.id, r]),
);
export function pirogovskayaRoom(p, floor) {
  const meta = rooms.get(p?.roomId || p?.id);
  if (
    !meta ||
    p.kind !== "room" ||
    p.label !== meta.label ||
    // A standalone plan face can be classified by ID + checked outline.
    (p.floorId || floor?.id || (p.points && meta.floorId)) !== meta.floorId ||
    (floor?.id && floor.id !== meta.floorId) ||
    (p.campusId && p.campusId !== "mp-1") ||
    (p.building && p.building !== meta.label[0]) ||
    (p.level != null && p.level !== meta.level) ||
    !p.center ||
    Math.hypot(p.center[0] - meta.x, p.center[1] - meta.z) > 0.002 ||
    (p.points && planOutlineKey(p) !== meta.outline)
  )
    return null;
  return meta;
}
export function pirogovskayaListing(place, floor) {
  const info = pirogovskayaRoom(place, floor);
  if (!info) return null;
  return {
    ...place,
    placeType: info.type,
    photoHint: info.hint,
    searchAliases: [
      ...new Set([...(place.searchAliases || []), ...info.aliases]),
    ],
    placeEvidence: {
      type: info.conflict ? "plan-conflict" : "virtual-tour-and-plan",
      ...(info.scene
        ? { scene: "itht-" + String(info.scene).padStart(3, "0") }
        : { photo: "sumirea/10475" }),
    },
  };
}
