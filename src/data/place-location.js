import { pirogovskayaRoom, pirogovskayaListing } from "./pirogovskaya-labs.js";
import {
  SPORTS_LOBBY,
  sportsLobby,
  sportsSupport,
  lockerPosition,
} from "./sports-complex.js";
import stairLandmarks from "./stair-landmarks.json" with { type: "json" };
import { annexPlace, siteLocation } from "./itht-links.js";
import { conferenceNote, isConference } from "./conference.js";
import { suiteLandmark } from "./stromynka-suites.js";
import { vrObservation } from "./vr-places.js";
import { tHall, tHallListing } from "./t-corridor.js";
import { numberedChoice } from "./numbered-rooms.js";
import { getStairBlockedEdges } from "./stair-partition-routing.js";
import { getSurveyBlockedEdges } from "./survey-routing.js";
import {
  buildingLabel,
  physicalLabel,
  sharedPhysicalLevel,
} from "./wayfinding-labels.js";
import { publicStop } from "./hall-stops.js";
import { v86Observation, v86DisplayPlace } from "./vernadsky86-places.js";
import {
  pairedToiletBuilding,
  toiletPlan,
  toiletEvidence,
} from "./toilet-plans.js";
import { physicalLevel } from "./utils.js";
import { entranceStairPortals } from "./entrance-stair-portals.js";
import { sportsHallLevel } from "./entrance-hints.js";
import { planOutlineKey } from "./plan-guard.js";
import { withRoomSubject } from "./room-subjects.js";

const amenityKinds = new Set([
  "cafeteria",
  "toilet",
  "cloakroom",
  "medical",
  "entrance",
]);

const hallPlaces = {
  "v-78--floor-2--9yb": {
    kind: "entrance",
    physicalLevel: 2,
    description:
      "Главный вход и холл сразу после него находятся на 2 этаже. Холл соединяется с корпусом А через группу из четырёх больших дверей, которые по уточнению пользователя открыты настежь.",
  },
  "v-78-floor2-area-6": {
    kind: "unclassified",
    displayKind: "hall",
    label: "Главный холл",
    physicalLevel: 2,
    description:
      "Холл после главного входа на 2 этаже, соединённый с корпусом А через четыре большие открытые двери. Принадлежность самого холла к корпусу ещё уточняется.",
  },
  "v-78--floor-2--9yc": {
    kind: "cloakroom",
    physicalLevel: 2,
    description:
      "Слева от главного входа, за длинной стойкой. Рядом спуск к коридору с библиотекой и соединением с корпусом И. Первый марш идёт к стене главного входа, затем площадка и разворот на 180°.",
  },
  "v-78--floor-1--6ap": {
    kind: "cafeteria",
    label: "Unifood у А-127",
    building: "А",
    physicalLevel: 1,
    confirmedAt: "2026-12-26",
    searchAliases: [
      "Юнифуд",
      "Унифуд",
      "Столовая",
      "Столовая у А-127",
      "Буфет у А-127",
      "Кафе у А-127",
      "Кафе у главной лестницы",
    ],
    description:
      "Спуститесь по главной лестнице на первый этаж. Стойка напротив круглых столиков у А-127 обращена к центру зала.",
  },
  "v-78--floor-2--9y7": {
    kind: "cafeteria",
    physicalLevel: 2,
    confirmedAt: "2026-12-25",
    searchAliases: ["Unifood", "Унифуд", "Юнифуд"],
    description:
      "Справа от главного входа. Со стороны холла виден большой синий экран. Стойка Unifood и столики находятся с другой стороны, у окон.",
  },
  ...Object.fromEntries(
    ["v-78--floor-2--9z2", "v-78--floor-2--a05"].map((id) => [
      id,
      {
        kind: "cafeteria",
        label: "Буфет",
        location: "У главной лестницы",
        physicalLevel: 2,
        description:
          "Открытый буфет у главной лестницы: со стороны коридора проход без стены, со стороны кабинетов и входного холла перегородки сохраняются. Внутри столы и стойка. Уточнено пользователем; часы работы и меню пока не указаны.",
      },
    ]),
  ),
};

const libraryDescent = {
  kind: "stairs",
  label: "Спуск к библиотеке · корпус И",
  physicalLevel: 2,
  note: "По описанию пользователя: от гардероба первый марш спускается к стене главного входа с улицы, затем промежуточная площадка и разворот на 180°. Дальше коридор с библиотекой и связь с корпусом И. И и ИВЦ — разные корпуса. Размеры, число ступеней, физический этаж и точная привязка нижнего выхода ещё не подтверждены; схема не создаёт нового плана или маршрута.",
};
const rightEntranceDescent = {
  kind: "stairs",
  label: "Спуск справа от главного входа",
  physicalLevel: 2,
  confirmedAt: "2026-11-12",
  note: "Правый спуск из главного холла на 2 этаже, аналогичный левому: два марша и разворот на промежуточной площадке. Размеры и высота схемы приблизительные; номер физического этажа нижнего коридора и точное совмещение планов уточняются.",
};
const nearLibraryPoint = (value, expected) =>
  Array.isArray(value) &&
  value.length >= 2 &&
  Math.hypot(value[0] - expected[0], value[1] - expected[1]) < 0.0001;
function isEntranceDescent(room, layoutId) {
  const reference = entranceStairPortals.find(
    (portal) => portal.layoutId === layoutId,
  );
  const destination = entranceStairPortals.find(
    (portal) =>
      portal.sourceEdgeId === reference.sourceEdgeId &&
      portal.floorId === "v-78-floor1",
  );
  const sourceId = reference.sourceEdgeId;
  const id = String(room?.id || "");
  const positions = [room?.center, room?.position].filter(Array.isArray);
  if (
    room?.kind !== "stairs" ||
    !(
      id === sourceId ||
      id.startsWith(`${sourceId}@`) ||
      room.sourceIds?.includes(sourceId)
    ) ||
    !positions.length ||
    !positions.every((point) => nearLibraryPoint(point, reference.position))
  )
    return false;
  if (
    room.targetFloorId &&
    (room.targetFloorId !== "v-78-floor1" ||
      !nearLibraryPoint(room.targetPosition, destination.position))
  )
    return false;
  return true;
}

function confirmedHallPlace(room, floor) {
  const correction = isEntranceDescent(room, "v-78-floor2-user-stair-library")
    ? libraryDescent
    : isEntranceDescent(room, "v-78-floor2-user-stair-entrance-right")
      ? rightEntranceDescent
      : hallPlaces[room?.roomId || room?.id];
  if (
    !correction ||
    (room?.kind !== correction.kind && room?.kind !== correction.displayKind)
  )
    return null;
  const floorId = floor?.id || room?.floorId;
  if (floorId !== "v-78-floor" + correction.physicalLevel) return null;
  return correction;
}

/** User-confirmed display names and physical floor, without changing source data.
 * A connection to A does not establish that the entrance hall belongs to A.
 */
export function presentPlaceIdentity(room, floor = null) {
  const local = pirogovskayaListing(room, floor);
  if (local) return local;
  if ((room?.roomId || room?.id) === tHall) return tHallListing(room, floor);
  const wing = pairedToiletBuilding(room, floor);
  if (wing)
    return { ...room, floorId: floor?.id || room.floorId, building: wing };
  const toilet = toiletPlan(room, floor);
  if (toilet)
    return {
      ...room,
      floorId: floor?.id || room.floorId,
      building: "А",
      label: "Туалет " + toilet.type,
      placeEvidence: toiletEvidence(toilet),
    };
  if (room?.id === SPORTS_LOBBY && floor?.sportsJunction && floor.sportsPassage)
    return { ...room, ...sportsLobby };
  if (isConference(room) && (!floor || floor.id === "v-78-floor1"))
    return {
      ...room,
      placeType: "Купольный зал",
      photoHint: conferenceNote,
      searchAliases: [
        ...new Set([
          ...(room.searchAliases || []),
          "Конгресс-центр",
          "Черепаха",
          "Купольный зал",
          "Иммерсивный зал",
          "Конференц-зал Черепаха",
        ]),
      ],
    };
  if (isRoomTwoOppositeThree(room, floor))
    return {
      ...room,
      placeType: "Напротив 3",
      entranceLandmark: "Напротив 3 · подход от главного входа не подтверждён",
      searchAliases: [
        ...new Set([
          ...(room.searchAliases || []),
          "№2",
          "2 напротив 3",
          "2 у 3",
        ]),
      ],
    };
  const vr = vrObservation(room, floor);
  if (vr)
    return {
      ...room,
      label: vr.label,
      floorId: vr.floorId,
      building: vr.building,
      physicalLevel: vr.physicalLevel,
      placeEvidence: vr.evidence,
      placeType: vr.typeLabel,
      ...(vr.entrance ? { entranceLandmark: vr.entrance } : {}),
      photoHint: vr.description,
      searchAliases: [
        ...new Set([
          ...(withRoomSubject(room, floor).searchAliases || []),
          ...(vr.aliases || []),
        ]),
      ],
    };
  const annex = annexPlace(room, floor);
  if (annex) return annex;
  const observation = v86Observation(room, floor);
  if (observation) {
    if (observation.evidence?.type === "floor-plan" && !observation.label) {
      const suite = withRoomSubject(room, floor);
      if (suite.placeEvidence?.inventoryRows)
        return {
          ...v86DisplayPlace(suite, observation),
          placeEvidence: { ...observation.evidence, ...suite.placeEvidence },
        };
    }
    return v86DisplayPlace(room, observation);
  }
  const correction = confirmedHallPlace(room, floor);
  if (!correction) return withRoomSubject(room, floor);
  return {
    ...room,
    floorId: floor?.id || room.floorId,
    kind: correction.displayKind || room.kind,
    label: correction.label || room.label,
    ...(correction.building && { building: correction.building }),
    ...(correction.searchAliases && {
      searchAliases: correction.searchAliases,
    }),
    ...([libraryDescent, rightEntranceDescent].includes(correction)
      ? {
          building: null,
          note:
            ["user-confirmed-schematic", "user-authorized-schematic"].includes(
              room.shapeReviewStatus,
            ) && room.note
              ? room.note
              : correction.note,
        }
      : {}),
    placeEvidence: {
      type: "user-confirmed",
      date: correction.confirmedAt || "2026-10-25",
      physicalLevel: correction.physicalLevel,
    },
  };
}

/** A source label such as «Медпункт А-109» provides its own building.
 * Unlabelled facilities never borrow a building from a nearby point.
 */
export function placeBuilding(room, floor) {
  if (toiletPlan(room, floor)) return "А";
  const wing = pairedToiletBuilding(room, floor);
  if (wing) return wing;
  if (
    (room?.roomId || room?.id) === "v-78--floor-1--6ap" &&
    confirmedHallPlace(room, floor)
  )
    return "А";
  const known =
    vrObservation(room, floor)?.building ||
    v86Observation(room, floor)?.building;
  if (known) return known;
  if (room?.building) return room.building;
  const label = String(room?.label || "");
  return (
    Object.keys(floor?.buildingLevels || {})
      .sort((a, b) => b.length - a.length)
      .find((building) => {
        const escaped = building.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(
          `(?:^|[\\s(])${escaped}[-−–—]\\d{3}(?:$|[^\\d])`,
          "u",
        ).test(label);
      }) || null
  );
}

/** Distinguishes an object's own location from a graph-derived landmark.
 * A landmark describes where to look on the plan, not a surveyed entrance.
 */
export function placeLocation(room, floor, landmarks = null) {
  const site = siteLocation(room, floor);
  if (site) return site;
  if (
    room?.id === SPORTS_LOBBY &&
    (floor?.sportsJunction || room.label === sportsLobby.label)
  )
    return {
      building: null,
      physicalLevel: null,
      sourceLabel: "Вход в спорткомплекс",
      summary: "Вход со стороны корпуса Д",
      landmark:
        "Со 2 этажа между Д-225 и Д-201, затем вниз по крытому переходу.",
    };
  if (room?.geometrySource === "sports-stair-a")
    return {
      building: null,
      physicalLevel: null,
      sourceLabel: "Спорткомплекс",
      summary:
        (room.floorId || floor?.id) === "v-78-floor1"
          ? "Спорткомплекс · у большого зала"
          : "Спорткомплекс · у нижнего зала",
      landmark: "Доступ по лестнице А не проверен",
    };
  if (room?.geometrySource === "sports-hall-flight")
    return {
      building: null,
      physicalLevel: null,
      sourceLabel: "Спорткомплекс",
      summary:
        (floor?.id || room.floorId) === "v-78-floor1"
          ? "Спорткомплекс · верхний зал"
          : "Спорткомплекс · у входа из корпуса Д",
      landmark: null,
    };
  if (sportsSupport(room))
    return {
      building: null,
      physicalLevel: null,
      sourceLabel: "Спорткомплекс",
      summary: "Спорткомплекс · нижний этаж",
      landmark: lockerPosition(room)?.landmark || null,
    };
  const hall = sportsHallLevel(room);
  if (hall || room?.geometrySource === "sports-gallery") {
    return {
      building: null,
      physicalLevel: null,
      sourceLabel: hall ? "Спорткомплекс" : "Переход",
      summary: hall
        ? `Спорткомплекс · ${hall}`
        : (floor?.id || room.floorId) === "v-78-floor1"
          ? "Переход между Д-225 и Д-201"
          : "Переход из спорткомплекса",
      landmark: hall ? "Вход через корпус Д, 2 этаж" : null,
    };
  }
  const stop = publicStop(room);
  if (stop && (!floor || floor.id === stop.floorId)) {
    const level = stop.physicalLevel ?? stop.level;
    return {
      building: stop.building,
      physicalLevel: level,
      sourceLabel: "Уровень " + stop.level,
      summary: stop.hallLabel
        ? `${stop.hallLabel} · ${level} этаж`
        : stop.level === 0
          ? "Нижний холл · уровень 0"
          : stop.building
            ? `Корпус ${stop.building} · 1 этаж`
            : "Переход к корпусу Л · 1 этаж",
      landmark: stop.landmark + ". Место указано примерно.",
      landmarkEvidence: null,
      locationEvidence: stop.placeEvidence,
    };
  }
  const toilet = toiletPlan(room, floor);
  if (toilet)
    return {
      building: "А",
      physicalLevel: toilet.level,
      sourceLabel: "Уровень " + toilet.level + " плана",
      summary: "Корпус А · " + physicalLabel(toilet.level),
      landmark: toilet.landmark,
      locationEvidence: toiletEvidence(toilet),
      landmarkEvidence: toiletEvidence(toilet),
    };
  const building = placeBuilding(room, floor);
  const confirmed = confirmedHallPlace(room, floor);
  const observed = vrObservation(room, floor) || v86Observation(room, floor);
  const level = observed
    ? (observed.evidence?.physicalLevel ?? 1)
    : (confirmed?.physicalLevel ??
      (building ? physicalLevel(floor, building) : sharedPhysicalLevel(floor)));
  const sourceLabel = Number.isFinite(floor?.level)
    ? `Уровень ${floor.level} плана`
    : "Уровень плана не указан";
  const summary = building
    ? `${buildingLabel(building)} · ${level == null ? `этаж уточняется · ${sourceLabel.toLocaleLowerCase("ru")}` : physicalLabel(level)}`
    : confirmed
      ? `${confirmed.location || "Главный холл"} · ${physicalLabel(level)}`
      : level != null
        ? `Корпус уточняется · ${physicalLabel(level)}`
        : `Корпус и этаж уточняются · ${sourceLabel.toLocaleLowerCase("ru")}`;
  const key = room?.roomId || room?.id;
  const hint = room?.kind === "stairs" && stairLandmarks[key];
  const landing =
    hint && hint[0] === room.floorId && (!floor || hint[0] === floor.id)
      ? {
          floorId: hint[0],
          label: hint[1],
          distanceMeters: hint[2],
          evidence: "source-horizontal-graph",
        }
      : null;
  const landmark = building
    ? null
    : landmarks instanceof Map
      ? landmarks.get(key)
      : landmarks?.[key];
  return {
    building,
    physicalLevel: level,
    sourceLabel,
    summary,
    landmark: landing
      ? `До двери ${landing.label} около ${landing.distanceMeters} м`
      : landmark
        ? `Ориентир: ${landmark.label} · ${buildingLabel(landmark.building, "inline")} · ${physicalLabel(landmark.physicalLevel).toLocaleLowerCase("ru")}`
        : room?.entranceLandmark ||
          suiteLandmark(room, floor) ||
          numberedChoice(room),
    landmarkEvidence: landing || landmark || null,
    locationEvidence: observed
      ? observed.evidence || { type: "campus-photo", date: "2026-12-19" }
      : confirmed
        ? {
            type: "user-confirmed",
            date: confirmed.confirmedAt || "2026-10-25",
          }
        : null,
  };
}

// A number on a tour, a room on a plan and a photographed sign can
// disagree. Never use the disputed number as an alias or a route target.
const cautions = new Map([
  [
    "s-20--floor-1--1zv",
    [
      "s-20-floor2",
      "250",
      "Ищете зал из экскурсии? Выберите «Зал VR» между 248 и 252. На плане это 254б.",
    ],
  ],
  [
    "s-20--floor-1--204",
    [
      "s-20-floor2",
      "254б",
      "В экскурсии этот зал подписан «250». На плане 250 и 254б находятся в разных местах.",
    ],
  ],
  [
    "s-20--floor-2--2sw",
    [
      "s-20-floor3",
      "385",
      "В перечне оборудования лаборатория криминалистики указана в 385, в экскурсии она в 399б. Сверьтесь с расписанием.",
    ],
  ],
  [
    "s-20--floor-2--2wh",
    [
      "s-20-floor3",
      "399б",
      "В перечне оборудования лаборатория указана в 385. Сверьтесь с расписанием.",
    ],
  ],
  [
    "s-20--floor-3--3dd",
    [
      "s-20-floor4",
      "459",
      "В перечне кабинетов здесь указан класс Sun. Панорамы не позволяют определить дверь у границы с 457. Сверьте табличку.",
    ],
  ],
  [
    "s-20--floor-3--3d9",
    [
      "s-20-floor4",
      "457",
      "Если ищете терминальный класс Sun, в перечне указан номер 459. Точное положение класса по панорамам не подтверждено.",
    ],
  ],
  [
    "mp-1-floor1--room--5de407f74b904bde",
    [
      "mp-1-floor1",
      "А-110",
      "В экскурсии этот интерьер подписан и как А-152. Сверьте номер на двери.",
    ],
  ],
  [
    "mp-1-floor1--room--4708afcd3c038be8",
    [
      "mp-1-floor1",
      "А-152",
      "В экскурсии этот интерьер подписан и как А-110. Сверьте номер на двери.",
    ],
  ],
  [
    "mp-1-floor1--room--d0b152b7af460ee8",
    [
      "mp-1-floor1",
      "А-111",
      "В экскурсии этот интерьер подписан и как А-151. Сверьте номер на двери.",
    ],
  ],
  [
    "mp-1-floor1--room--8725d165ac490b68",
    [
      "mp-1-floor1",
      "А-151",
      "В экскурсии этот интерьер подписан и как А-111. Сверьте номер на двери.",
    ],
  ],
  [
    "mp-1-floor2--room--f4ee31029414545a",
    [
      "mp-1-floor2",
      "А-63",
      "В экскурсии похожий зал подписан «А-60». Это совпадение не подтверждено.",
    ],
  ],
]);

export function placeCaution(room, floor) {
  if (room?.kind !== "room") return "";
  const floorId = floor?.id || room.floorId;
  if (room.floorId && room.floorId !== floorId) return "";
  const id = room.roomId || room.id;
  if (
    id === "v-86--floor-5--58q" &&
    floorId === "v-86-floor3" &&
    room.label === "223"
  ) {
    const contour = floor.polygons?.find((p) => p.id === id);
    if (contour && planOutlineKey(contour) === "60009bac")
      return "На плане номер 223 стоит на узкой полосе. Границы помещения и вход не подтверждены. Сверьте номер и корпус на месте.";
  }
  const item = cautions.get(id);
  if (item && floorId === item[0] && room.label === item[1]) return item[2];
  if (
    floorId === "mp-1-floor5" &&
    room.corridorSign &&
    room.galleryNote &&
    /^Б-5(?:0[5-9]|1[01])$/u.test(room.label)
  )
    return "На карте отмечена табличка в коридоре. Границы помещения за дверью требуют проверки.";
  return "";
}

export function placeDescription(room, { generic = true } = {}) {
  const mp = pirogovskayaRoom(room);
  if (mp) return mp.hint;
  if (room?.floorId === "mp-1-floor5" && room.galleryNote)
    return room.galleryNote;
  if (room?.campusId === "mp-1" && room.restrictedExit === 5 && room.note)
    return room.note;
  if (room?.id === tHall && room.corridorAnchor)
    return "Проход между двумя рядами дверей. На исходной схеме коридор и аудитория Т-316 подписаны одинаково. Выход к лестнице на этом плане не отмечен.";
  if (isConference(room)) return conferenceNote;
  const toilet = toiletPlan(room);
  if (toilet) return toilet.description;
  const stop = publicStop(room);
  if (stop) return stop.description;
  if (isRoomTwoOppositeThree(room))
    return "На плане эта комната 2 находится напротив 3 в отдельном коридоре. Путь от главного входа не подтверждён. Другая комната 2 находится рядом с 151.";
  const vr = vrObservation(room);
  if (vr) return vr.description;
  if (
    (room?.roomId || room?.id) === "s-20--floor-2--2sw" &&
    room.label === "385" &&
    room.floorId === "s-20-floor3"
  )
    return "В перечне оборудования криминалистическая лаборатория указана в 385. В туре показана другая комната с номером 399б. Сверьте номер занятия с расписанием.";
  if (
    (room?.roomId || room?.id) === "s-20--floor-1--1zv" &&
    room.label === "250" &&
    room.floorId === "s-20-floor2"
  )
    return "На плане 250 расположена рядом с 254А. В экскурсии номером 250 обозначен зал с VR-платформами между 248 и 252. Чтобы найти этот зал, наберите «Зал VR». Уточните номер на месте.";
  if (room?.id === "s-20--floor-0--10a")
    return "За турникетами на первом этаже. Напротив — медпункт 103.";
  if (room?.id === "s-20--floor-0--14q")
    return "На первом этаже, напротив гардероба. Маршрут ведёт к отмеченной на плане двери в коридор.";
  const observed = v86Observation(room);
  if (observed) return observed.description;
  const confirmed = confirmedHallPlace(room);
  if (confirmed) return confirmed.description || confirmed.note;
  switch (room?.kind) {
    case "toilet":
      if (/\sЖ$/u.test(room.label)) return "Женский санузел по подписи плана.";
      if (/\sМ$/u.test(room.label)) return "Мужской санузел по подписи плана.";
      if (/\sМЖ$/u.test(room.label))
        return "Санузел с обозначением «МЖ» в исходном плане.";
      return "Санузел по исходному плану. Тип санузла в подписи не указан.";
    case "cafeteria":
      return "Место питания по исходному плану. Часы работы и меню пока не указаны.";
    case "cloakroom":
      return "Гардеробная по подписи исходного плана.";
    case "medical":
      return "Медпункт по подписи исходного плана.";
    case "entrance":
      return "Вход по подписи исходного плана.";
    default:
      if (!generic) return "";
      return room?.label
        ? "Занятость аудитории не отслеживается."
        : "Назначение помещения пока не уточнено.";
  }
}

class MinHeap {
  values = [];
  push(value) {
    let i = this.values.length;
    this.values.push(value);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.values[parent].distance <= value.distance) break;
      this.values[i] = this.values[parent];
      i = parent;
    }
    this.values[i] = value;
  }
  pop() {
    const first = this.values[0];
    const last = this.values.pop();
    if (this.values.length) {
      let i = 0;
      while (i * 2 + 1 < this.values.length) {
        let child = i * 2 + 1;
        if (
          child + 1 < this.values.length &&
          this.values[child + 1].distance < this.values[child].distance
        )
          child++;
        if (this.values[child].distance >= last.distance) break;
        this.values[i] = this.values[child];
        i = child;
      }
      this.values[i] = last;
    }
    return first;
  }
}

/** Finds useful numbered landmarks along short, existing horizontal passages.
 * No Euclidean nearest-room guess, stair edge, rejected edge, or shortcut
 * through another named room can supply an association. The input is unchanged.
 */
export function buildPlaceLandmarks(
  graph,
  records,
  { maxDistance = 25, numberedDoorIds = null, stairPortals = null } = {},
) {
  const result = new Map();
  if (
    graph?.status !== "source-graph" ||
    !Number.isFinite(maxDistance) ||
    maxDistance < 0
  )
    return result;
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const rooms = new Map(
    records
      .filter((room) => room.campusId === graph.campusId)
      .map((room) => [room.id, room]),
  );
  const adjacency = new Map(graph.nodes.map((node) => [node.id, []]));
  const blocked = getStairBlockedEdges(graph);
  for (const id of getSurveyBlockedEdges(graph)) blocked.add(id);
  for (const edge of graph.edges) {
    const from = nodes.get(edge.from),
      to = nodes.get(edge.to);
    if (
      !edge.eligible ||
      blocked.has(edge.id) ||
      !["corridor", "door"].includes(edge.kind) ||
      !from ||
      !to ||
      from.floorId !== to.floorId ||
      !Number.isFinite(edge.distanceMeters) ||
      edge.distanceMeters < 0
    )
      continue;
    adjacency.get(from.id).push({ to: to.id, edge });
    if (edge.bidirectional) adjacency.get(to.id).push({ to: from.id, edge });
  }
  // For identically named rooms, measure from the doors, not the room
  // centroids. Do not synthesize a starting point for an unmarked entrance.
  const startsByRoom = new Map();
  if (numberedDoorIds)
    for (const node of nodes.values()) {
      if (node.kind !== "door" || !numberedDoorIds.has(node.areaId)) continue;
      if (!startsByRoom.has(node.areaId)) startsByRoom.set(node.areaId, []);
      startsByRoom.get(node.areaId).push(node.id);
    }
  for (const room of rooms.values()) {
    if (
      stairPortals
        ? room.kind !== "stairs" || !stairPortals.has(room.id)
        : numberedDoorIds
          ? !numberedDoorIds.has(room.id)
          : !amenityKinds.has(room.kind)
    )
      continue;
    const source = graph.rooms?.[room.id];
    const starts = stairPortals
      ? stairPortals
          .get(room.id)
          .filter((id) => nodes.get(id)?.floorId === room.floorId)
      : numberedDoorIds
        ? startsByRoom.get(room.id)
        : source && nodes.has(source.nodeId)
          ? [source.nodeId]
          : null;
    if (!starts?.length) continue;
    const distances = new Map(starts.map((id) => [id, 0]));
    const previous = new Map();
    const queue = new MinHeap();
    for (const id of starts) queue.push({ id, distance: 0 });
    while (queue.values.length) {
      const { id, distance } = queue.pop();
      if (distance > distances.get(id) || distance > maxDistance) continue;
      const node = nodes.get(id);
      if (node.floorId !== room.floorId) continue;
      const target = rooms.get(node.areaId);
      if (target && target.id !== room.id) {
        const floor = graph.floors?.[target.floorId];
        const building = placeBuilding(target, floor);
        const level = building ? physicalLevel(floor, building) : null;
        if (
          target.kind === "room" &&
          building &&
          level != null &&
          (!stairPortals ||
            (node.kind === "door" && /\d/u.test(target.label))) &&
          (!numberedDoorIds ||
            (node.kind === "door" &&
              building === room.building &&
              target.label !== room.label &&
              /\d/u.test(target.label)))
        ) {
          const edgeIds = [];
          let cursor = id;
          while (previous.has(cursor)) {
            const step = previous.get(cursor);
            edgeIds.push(step.edgeId);
            cursor = step.from;
          }
          result.set(room.id, {
            roomId: target.id,
            label: target.label,
            building,
            physicalLevel: level,
            floorId: target.floorId,
            distanceMeters: distance,
            edgeIds: edgeIds.reverse(),
            evidence: "source-horizontal-graph",
          });
          break;
        }
        // Entering another named destination never turns it into a passage.
        continue;
      }
      for (const step of adjacency.get(id)) {
        const distanceTo = distance + step.edge.distanceMeters;
        if (
          distanceTo <= maxDistance &&
          distanceTo < (distances.get(step.to) ?? Infinity)
        ) {
          distances.set(step.to, distanceTo);
          previous.set(step.to, { from: id, edgeId: step.edge.id });
          queue.push({ id: step.to, distance: distanceTo });
        }
      }
    }
  }
  return result;
}

function isRoomTwoOppositeThree(room, floor) {
  return (
    (room?.roomId || room?.id) === "s-20--floor-0--143" &&
    room.kind === "room" &&
    room.label === "2" &&
    (room.floorId || floor?.id) === "s-20-floor1" &&
    (!floor?.id || floor.id === "s-20-floor1") &&
    (!room.center ||
      Math.hypot(room.center[0] - 46.605, room.center[1] + 1.981) < 0.001)
  );
}
