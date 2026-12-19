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
  note: "По справочнику ИИТ нижняя точка находится на 1 этаже корпуса А, верхняя — в холле на 2 этаже. Можно открыть общий план зоны. Точные места стоек не подтверждены.",
  areas: [
    { level: 1, label: "1 этаж · корпус А", bounds: [27, -21, 156, 38] },
    { level: 2, label: "2 этаж · главный холл", bounds: [18, -16, 88, 45] },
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
