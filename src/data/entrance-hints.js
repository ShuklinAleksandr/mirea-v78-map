import { planNeighbourHint } from "./itht-neighbours.js";
import { industryHint } from "./g201.js";
import { withAltairCatalog } from "./altair-rooms.js";
import { withClassSearch } from "./stromynka-classes.js";
import {
  SPORTS_HALLS,
  sportsLobby,
  sportsSupport,
  lockerPosition,
} from "./sports-complex.js";
// User confirmed the whole G-424 group is inside G-424 on 2026-11-08.
// These are catalogue IDs, not interchangeable native graph-area suffixes.
const g424Rooms = new Set([
  "v-78--floor-3--cux",
  "v-78--floor-3--cv0",
  "v-78--floor-3--cv1",
  "v-78--floor-3--cvf",
  "v-78--floor-3--cv6",
]);
export function entranceHint(room, floor) {
  if (isClinicAnnex(room))
    return {
      label: "Медпункт у гардероба",
      note: "Дверь в коридор отмечена в соседней части медпункта. Проход между комнатами на плане не показан.",
      viaRoomId: clinicEntry,
      viaLabel: "вход в медпункт",
    };
  if (![room?.id, room?.roomId].some((id) => g424Rooms.has(id)))
    return industryHint(room, floor) || planNeighbourHint(room, floor);
  return {
    label: "Вход через Г-424",
    note: floor?.observedDoors?.includes(room.id || room.roomId)
      ? "Войдите в Г-424. Дверь слева по ходу движения, положение на карте приблизительное."
      : "Сначала найдите Г-424. Точное положение внутренней двери ещё уточняется.",
    viaRoomId: "v-78--floor-3--cvi",
    viaLabel: "Г-424",
  };
}

// Two adjacent polygons carry one facility name on Stromynka. The plan
// shows a corridor door only at 14q. Keep both rooms (and old links), but
// show the facility once when the door-bearing room is present.
const clinicInner = "s-20--floor-0--11l";
const clinicEntry = "s-20--floor-0--14q";
export function isClinicAnnex(room) {
  return (
    (room?.id === clinicInner || room?.roomId === clinicInner) &&
    room.kind === "medical" &&
    room.label === "Медпункт 103"
  );
}
export function hasClinicEntrance(records) {
  return records?.some(
    (r) =>
      r.id === clinicEntry &&
      r.kind === "medical" &&
      r.label === "Медпункт 103",
  );
}
// Both source halls have the same name. The plan order establishes which
// one is lower. It doesn't establish the floor numbers on the signs.
export function sportsHallLevel(room) {
  const id = room?.roomId || room?.id;
  if (!["Спортивный зал", "Физкультурный зал"].includes(room?.label))
    return null;
  return SPORTS_HALLS[id] || null;
}
export function facilityDestinations(records, floors = []) {
  const places = hasClinicEntrance(records)
    ? records.filter((r) => !isClinicAnnex(r))
    : records;
  const result = places.map((room) => {
    const level = sportsHallLevel(room);
    if (!level) {
      if (
        !sportsSupport(room) ||
        !["Душевая", "Раздевалка"].includes(room.label)
      )
        return room;
      const name = room.label === "Душевая" ? "душ" : "раздевалка";
      const plural = room.label === "Душевая" ? "душевые" : "раздевалки";
      const locker = lockerPosition(room);
      return {
        ...room,
        ...(locker ? { lockerOrder: locker.order } : {}),
        searchAliases: [
          ...(room.searchAliases || []),
          plural,
          plural + " спорткомплекса",
          name + " спорткомплекса",
          name + " спортзала",
          name + " в спорткомплексе",
          room.label + " спорткомплекса",
        ],
      };
    }
    const aliases = [
      "спортзал",
      "спортивный зал",
      "зал физкультуры",
      "физра",
      "физкультура",
      "зал для физкультуры",
      "спортзалы",
      "спорткомплекс",
      "спортивный комплекс",
      "спортивные залы",
      "спортзал мирэа",
      "спорт зал в78",
      level,
    ];
    if (room.id === "v-78--floor-1--6kk")
      aliases.push(
        "игровой зал",
        "большой зал",
        "большой спортзал",
        "большой спортивный зал",
        "бадминтон",
        "волейбол",
        "волейбольный зал",
        "баскетбол",
        "баскетбольный зал",
        "мини-футбол",
        "футбол",
        "футзал",
        "верхний спортзал",
      );
    if (room.id === "v-78--floor-0--24v") aliases.push("нижний спортзал");
    if (room.id === "v-78--floor-0--24d")
      aliases.push(
        "малый зал",
        "малый спортзал",
        "физкультурный",
        "физкультурно спортивный зал",
        "физкультурный спортзал",
      );
    return {
      ...room,
      searchAliases: [...new Set([...(room.searchAliases || []), ...aliases])],
    };
  });
  if (
    floors.some(
      (f) =>
        f.id === sportsLobby.floorId && f.sportsJunction && f.sportsPassage,
    ) &&
    !result.some((r) => r.id === sportsLobby.id)
  )
    result.push(sportsLobby);
  return withAltairCatalog(withClassSearch(result, floors), floors);
}
