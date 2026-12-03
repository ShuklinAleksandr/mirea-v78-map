// Addresses checked against the university campus and contact directories on 2026-12-04.
export const campusSources = {
  moscow: "https://www.mirea.ru/about/infrastructure/kampusy-rtu-mirea/",
  branches: "https://www.mirea.ru/contacts/address/",
};

export const campusDirectory = [
  {
    id: "v-78",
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
    metro: "Фрунзенская",
    city: "Москва",
    address: "Малая Пироговская улица, 1, стр. 5",
    indoor: true,
  },
  {
    id: "sg-22",
    metro: "Шоссе Энтузиастов",
    city: "Москва",
    address: "5-я улица Соколиной Горы, 22",
    plan: "https://sumirea.ru/wp-content/uploads/2023/08/Методичка-первокурсника-2023.pdf#page=86",
  },
  {
    id: "sh-23",
    metro: "Серпуховская",
    city: "Москва",
    address: "1-й Щипковский переулок, 23",
    name: "Колледж программирования и кибербезопасности",
  },
  {
    id: "u-7",
    metro: "Фрунзенская",
    city: "Москва",
    address: "улица Усачёва, 7/1",
    name: "Военный учебный центр",
  },
  {
    id: "stavropol",
    city: "Ставрополь",
    address: "проспект Кулакова, 8, квартал 601",
    source: "https://stavropol.mirea.ru/addres",
  },
  {
    id: "fryazino",
    city: "Фрязино",
    address: "Вокзальная улица, 2а",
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
  return campusId !== "mp-1";
}
