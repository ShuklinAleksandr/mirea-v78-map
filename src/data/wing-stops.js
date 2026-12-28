// The destination is an existing public waypoint beyond the crossing,
// on the wing side. Only the third floor of the destination wing is a
// selectable pin. It shares a sheet and a walking level with А2.
// See docs/vr-audit/a2-links.md, mirea-004, 073, 132 and the Д3 plan.
import { wingPassages } from "./wing-passages.js";
import { knownWingGeometry, nearPortal } from "./standard-stairs.js";

function landing(
  wing,
  key,
  node,
  center,
  scene,
  aliases,
  landmark,
  description,
  direction,
) {
  const link = wingPassages.find((p) => p.wing === wing);
  const x = center[0],
    z = center[1];
  const shortLabel = (scene ? "Холл " : "Переход А–") + wing;
  return {
    id: "v-78-passage-a-" + key,
    label: scene
      ? shortLabel + " у перехода из А"
      : shortLabel + " со стороны Д",
    shortLabel,
    campusId: "v-78",
    kind: "hall",
    floorId: "v-78-floor2",
    level: 2,
    physicalLevel: 3,
    building: wing,
    hallLabel: "Корпус " + wing,
    placeType: "Выход из перехода",
    center,
    approach: {
      area: link.b.hall,
      node: "v-78:floor-2:" + node,
      passage: link.id,
    },
    landmark,
    description:
      "Из корпуса А сюда ведёт переход со второго этажа. В корпусе " +
      wing +
      " это уже третий этаж. Лестницы в самом переходе нет. " +
      description,
    arrival: "Корпус " + wing + ", 3-й этаж. " + landmark + ".",
    searchAliases: [
      "Переходы между корпусами",
      "Переходы из А",
      "Переход А–" + wing,
      "Переход " + wing + "–А",
      "Переход в " + wing,
      "Переход в корпус " + wing,
      "Переход из А в " + wing,
      "Переход из " + wing + " в А",
      "Переход из корпуса А в корпус " + wing,
      ...aliases,
    ],
    view: {
      bounds: [x - 5.3, z - 5.1, x + 5.3, z + 5.1],
      direction,
      targetY: 0.94,
    },
    placeEvidence: scene
      ? { type: "virtual-tour-and-plan", physicalLevel: 3, scene }
      : { type: "source-plan", physicalLevel: 3 },
  };
}

export const wingStops = [
  landing(
    "Б",
    "b",
    "a26:anchor",
    [167.059, 4.05443],
    "mirea-004",
    [
      "Холл корпуса Б",
      "Холл ИРИ",
      "ИРИ",
      "Институт радиоэлектроники и информатики",
      "Стенды РТС",
    ],
    "Холл у Б-313, рядом с макетом у окна",
    "Если идти из А, слева будет Б-313, справа у окна стоят макет и стенды расписания. Напротив перехода находится лестница ЛК2.",
    [-0.34, 0.92, 1],
  ),
  landing(
    "В",
    "v",
    "a3i:anchor",
    [97.508, -23.69057],
    "mirea-073",
    [
      "Холл корпуса В",
      "Холл ИПТИП",
      "ИПТИП",
      "Институт перспективных технологий и индустриального программирования",
    ],
    "Холл между В-315 и остеклением В-316",
    "Переход можно узнать по жёлтой полосе пола. В холле видны стенды на колонне, табличка В-315 и стеклянная стена В-316 с матовой полосой.",
    [-0.38, 0.95, 1],
  ),
  landing(
    "Г",
    "g",
    "a5g:anchor",
    [-4.714, -22.34757],
    "mirea-132",
    [
      "Холл корпуса Г",
      "Холл ИИИ",
      "ИИИ",
      "Институт искусственного интеллекта",
      "Зелёный холл",
    ],
    "Холл у Г-308 с зелёными дверями",
    "В холле пол в крупную белую клетку и колонна со стендами. За ней две разные двери к лестнице ЛК2.",
    [0.34, 0.95, 1],
  ),
  landing(
    "Д",
    "d",
    "a7h:n89",
    [235.587, 31.56243],
    null,
    ["Выход в Д", "Выход из перехода в Д", "Коридор Д у перехода"],
    "Начало коридора Д у перехода из А",
    "Метка стоит в узкой части коридора, сразу после перехода. Дальше коридор выходит к поперечному проходу.",
    [-0.36, 1.05, 1],
  ),
];

// Both passage doors must still join the same areas. This validation is
// independent of temporary closures. A closed crossing cannot be traversed
// but someone already in this wing can still reach its own side.
export function confirmedWingStop(graph, stop, anchor) {
  const link = wingPassages.find((p) => p.id === stop.approach.passage);
  if (
    !link ||
    !knownWingGeometry(graph, 2) ||
    graph.units !== "meters" ||
    graph.source?.sha256 !==
      "6279e0c77ad3e70274aadc6622c64c17282a3e90e4cc5858c19975125c4f632b" ||
    anchor?.kind !== "waypoint" ||
    anchor.roomId ||
    anchor.sourceLevel !== 2 ||
    anchor.areaId !== link.b.hall ||
    stop.building !== link.wing ||
    (stop.placeEvidence.scene && !graph.landingClearance?.includes(link.b.hall))
  )
    return false;
  for (const end of [link.a, link.b]) {
    const edge = graph.edges.find((e) => e.id === end.edge);
    if (
      !edge?.eligible ||
      edge.kind !== "door" ||
      !edge.bidirectional ||
      !(
        (edge.from === end.outer && edge.to === end.inner) ||
        (edge.from === end.inner && edge.to === end.outer)
      )
    )
      return false;
    const inner = graph.nodes.find((n) => n.id === end.inner);
    const outer = graph.nodes.find((n) => n.id === end.outer);
    if (
      inner?.areaId !== link.id ||
      inner.floorId !== stop.floorId ||
      inner.kind !== "door" ||
      outer?.areaId !== end.hall ||
      outer.floorId !== stop.floorId ||
      outer.kind !== "door" ||
      !nearPortal(inner.position, end.point) ||
      !(
        Math.abs(
          Math.hypot(
            outer.position?.[0] - end.point[0],
            outer.position?.[1] - end.point[1],
          ) - 0.5,
        ) < 0.0001
      )
    )
      return false;
  }
  return true;
}
