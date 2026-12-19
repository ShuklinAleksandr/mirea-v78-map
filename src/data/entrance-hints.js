// User confirmed the whole G-424 group is inside G-424 on 2026-11-08.
// These are catalogue IDs, not interchangeable native graph-area suffixes.
const g424Rooms = new Set([
  "v-78--floor-3--cux",
  "v-78--floor-3--cv0",
  "v-78--floor-3--cv1",
  "v-78--floor-3--cvf",
  "v-78--floor-3--cv6",
]);
export function entranceHint(room) {
  if (isClinicAnnex(room))
    return {
      label: "Медпункт у гардероба",
      note: "Дверь в коридор отмечена в соседней части медпункта. Проход между комнатами на плане не показан.",
      viaRoomId: clinicEntry,
      viaLabel: "вход в медпункт",
    };
  if (![room?.id, room?.roomId].some((id) => g424Rooms.has(id))) return null;
  return {
    label: "Вход через Г-424",
    note: "Сначала найдите Г-424. Точное положение внутренней двери ещё уточняется.",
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
export function facilityDestinations(records) {
  return hasClinicEntrance(records)
    ? records.filter((r) => !isClinicAnnex(r))
    : records;
}
