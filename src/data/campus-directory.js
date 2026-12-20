// Addresses checked against the university campus and contact directories on 2026-12-20.
export const campusSources = {
  moscow: "https://www.mirea.ru/about/infrastructure/kampusy-rtu-mirea/",
  branches: "https://www.mirea.ru/contacts/address/",
  gallery: "https://www.mirea.ru/mediapage/photo-gallery/",
};

export const campusDirectory = [
  {
    id: "v-78",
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
    gallery: "s22",
    facade: "Вход под широким белым козырьком с коричневыми дверями",
    metro: "Шоссе Энтузиастов",
    city: "Москва",
    address: "5-я улица Соколиной Горы, 22",
    note: "По схеме Студсоюза 2023 года буфет находится на 2-м этаже у лифта, гардероб — на 3-м.",
    plan: "https://sumirea.ru/wp-content/uploads/2023/08/Методичка-первокурсника-2023.pdf#page=86",
  },
  {
    id: "sh-23",
    gallery: "college",
    facade: "Стеклянные двери под гербом и вывеской колледжа",
    metro: "Серпуховская",
    city: "Москва",
    address: "1-й Щипковский переулок, 23",
    name: "Колледж программирования и кибербезопасности",
  },
  {
    id: "u-7",
    gallery: "vuc",
    facade: "Красный кирпичный фасад с узким окном над входом",
    metro: "Фрунзенская",
    city: "Москва",
    address: "улица Усачёва, 7/1",
    name: "Военный учебный центр",
  },
  {
    id: "stavropol",
    gallery: "stavropol",
    facade: "Светлый кирпичный фасад с белыми дверями и елями перед входом",
    city: "Ставрополь",
    address: "проспект Кулакова, 8, квартал 601",
    source: "https://stavropol.mirea.ru/addres",
  },
  {
    id: "fryazino",
    gallery: "istok",
    facade: "Стеклянный фасад технопарка «Исток» с широким светлым козырьком",
    city: "Фрязино",
    address: "Вокзальная улица, 2а",
    note: "На иллюстрации — технопарк «Исток». У филиала и технопарка могут быть разные входы.",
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
