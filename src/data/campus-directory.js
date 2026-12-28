// Addresses checked against the university campus and contact directories on 2026-12-20.
export const campusSources = {
  moscow: "https://www.mirea.ru/about/infrastructure/kampusy-rtu-mirea/",
  branches: "https://www.mirea.ru/contacts/address/",
  gallery: "https://www.mirea.ru/mediapage/photo-gallery/",
};

export const campusDirectory = [
  {
    id: "v-78",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/mirea/index.html",
        "Кампус на Вернадского, 78",
      ],
      [
        "https://virtual-excursions.mirea.ru/museum/index.html",
        "Музей РТУ МИРЭА, корпус И, 2 этаж",
      ],
    ],
    code: "В-78",
    shortAddress: "Вернадского, 78",
    gallery: "v78",
    entranceId: "v-78--floor-2--9yb",
    officialMap:
      "https://pulse.mirea.ru/services/maps?campus=019f9340-d2cc-7c8a-8472-2cbcc2dd3de3",
    metro: "Юго-Западная",
    city: "Москва",
    address: "проспект Вернадского, 78",
    indoor: true,
  },
  {
    id: "v-86",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/itht/index.html",
        "Главный вход ИТХТ",
      ],
      [
        "https://virtual-excursions.mirea.ru/altair/index.html",
        "«Альтаир», строение 2",
      ],
      [
        "https://virtual-excursions.mirea.ru/museum-itht/index.html",
        "Музей ИТХТ, корпус К, 1 этаж",
      ],
    ],
    code: "В-86",
    shortAddress: "Вернадского, 86",
    gallery: "v86",
    entranceId: "v-86--floor-3--2ni",
    officialMap:
      "https://pulse.mirea.ru/services/maps?campus=01a023a4-e394-7f10-a979-16f396473e1e",
    metro: "Юго-Западная",
    city: "Москва",
    address: "проспект Вернадского, 86",
    indoor: true,
  },
  {
    id: "s-20",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/strominka/index.html",
        "Входной холл на Стромынке",
      ],
    ],
    code: "С-20",
    shortAddress: "Стромынка, 20",
    gallery: "s20",
    entranceId: "s-20--floor-0--11j",
    officialMap:
      "https://pulse.mirea.ru/services/maps?campus=01a038f2-df0e-7324-9c5a-73b1766851af",
    metro: "Преображенская площадь",
    city: "Москва",
    address: "улица Стромынка, 20",
    indoor: true,
  },
  {
    id: "mp-1",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/itht/28-07-2025/index.html#state_af0bd54c-6f18-4a69-93ed-ba99ae42bd8f",
        "Амфитеатр А-61",
      ],
      [
        "https://virtual-excursions.mirea.ru/itht/28-07-2025/index.html#state_d5661895-807d-4890-bc6f-0a60383fc88d",
        "Лаборатория А-150",
      ],
      [
        "https://virtual-excursions.mirea.ru/military/31-10-2026/index.html#state_26312",
        "Музей войск связи, корпус Б",
      ],
    ],
    code: "МП-1",
    shortAddress: "М. Пироговская, 1",
    gallery: "mp5",
    entranceId: "mp-1-main-entrance",
    metro: "Фрунзенская",
    city: "Москва",
    address: "Малая Пироговская улица, 1, стр. 5",
    indoor: true,
  },
  {
    id: "sg-22",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/mirea/04-12-2025/index.html#state_848c96e9-ea25-4aa1-96d6-4ba1b066aacd",
        "Компьютерный класс 606",
      ],
      [
        "https://virtual-excursions.mirea.ru/mirea/04-12-2025/index.html#state_a7b3dcd2-849a-454d-b11a-7db6f6e1b953",
        "Компьютерный класс 629",
      ],
      [
        "https://virtual-excursions.mirea.ru/mirea/04-12-2025/index.html#state_aac491c8-6df0-4bba-abe4-2c39217b7ffb",
        "Витражная мастерская",
      ],
    ],
    gallery: "s22",
    facade: "Вход под широким белым козырьком с коричневыми дверями",
    metro: "Шоссе Энтузиастов",
    city: "Москва",
    address: "5-я улица Соколиной Горы, 22",
    note: "По схеме Студсоюза 2023 года буфет находится у лифта на 2-м этаже, гардероб на 3-м. Классы 606 и 629 находятся на 6-м этаже.",
    references: [
      [
        "https://sumirea.ru/wp-content/uploads/2022/09/Методичка-первокурсника-2022.pdf#page=19",
        "Группы аудиторий · PDF, 2022",
      ],
    ],
    plan: "https://sumirea.ru/wp-content/uploads/2023/08/Методичка-первокурсника-2023.pdf#page=86",
  },
  {
    id: "sh-23",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/college/index.html",
        "Главный вход колледжа",
      ],
      [
        "https://virtual-excursions.mirea.ru/college/31-10-2026/index.html#state_14364",
        "Поворот у мемориала",
      ],
      [
        "https://virtual-excursions.mirea.ru/college/31-10-2026/index.html#state_14572",
        "Переход у двери 250",
      ],
    ],
    gallery: "college",
    facade: "Стеклянные двери под гербом и вывеской колледжа",
    metro: "Серпуховская",
    city: "Москва",
    address: "1-й Щипковский переулок, 23",
    name: "Колледж программирования и кибербезопасности",
    note: "За турникетами рядом с дверью 104 видна лестница. На 2-м этаже от кабинетов 202–204 у мемориала поверните налево в остеклённый переход. За дверью 250 коридор ведёт к холлу у 261А. Обратно у мемориала поверните направо. Связь перехода с лестницей у 104 не проверена.",
  },
  {
    id: "u-7",
    tours: [
      [
        "https://virtual-excursions.mirea.ru/military/index.html",
        "Вход с улицы Усачёва",
      ],
      [
        "https://virtual-excursions.mirea.ru/military/31-10-2026/index.html#state_26724",
        "Лестница у входа",
      ],
    ],
    gallery: "vuc",
    facade: "Красный кирпичный фасад с узким окном над входом",
    metro: "Фрунзенская",
    city: "Москва",
    address: "улица Усачёва, 7/1",
    name: "Военный учебный центр",
    note: "От входной двери справа подъём на 1-й этаж, слева спуск в цоколь к гардеробу 009. Ориентиры у лестницы на первых трёх этажах — двери 116, 216 и 310.",
  },
  {
    id: "stavropol",
    gallery: "stavropol",
    facade: "Светлый кирпичный фасад с белыми дверями и елями перед входом",
    city: "Ставрополь",
    address: "проспект Кулакова, 8, квартал 601",
    note: "Остановка «Малая Химия». На каждом этаже есть тактильная схема со шрифтом Брайля.",
    references: [
      ["https://stavropol.mirea.ru/22072", "Аудитории 3А и 513 · 2025"],
      ["https://stavropol.mirea.ru/16263", "Аудитория 2А · 2023"],
      ["https://stavropol.mirea.ru/sveden/objects", "Доступная среда филиала"],
    ],
    source: "https://stavropol.mirea.ru/addres",
  },
  {
    id: "fryazino",
    gallery: "istok",
    facade: "Стеклянный фасад технопарка «Исток» с широким светлым козырьком",
    city: "Фрязино",
    address: "Вокзальная улица, 2а",
    note: "На иллюстрации — технопарк «Исток». У филиала и технопарка могут быть разные входы.",
    references: [
      ["https://adm-fryazino.ru/news/15423", "Адрес технопарка · 2025"],
      [
        "https://yandex.ru/maps/?text=" +
          encodeURIComponent(
            "Фрязино, территория Восточная Заводская промышленная, 16",
          ),
        "Технопарк на городской карте",
      ],
    ],
    source: "https://f.mirea.ru/",
  },
];

export const indoorCampusIds = campusDirectory
  .filter((campus) => campus.indoor)
  .map((campus) => campus.id);

export function campusEntrance(campusId, places) {
  const id = campusDirectory.find((entry) => entry.id === campusId)?.entranceId;
  return id
    ? places.find(
        (place) =>
          place.id === id &&
          place.campusId === campusId &&
          place.kind === "entrance",
      )
    : null;
}

export function campusHasRoutes(campusId) {
  return indoorCampusIds.includes(campusId);
}
