export function isV78Lecture(room) {
  return (
    room?.kind === "room" &&
    (room.roomId || room.id)?.startsWith("v-78--floor-") &&
    /^А-(?:[1-9]|1[0-8])$/u.test(room.label?.trim())
  );
}

// "Основной" is an identifier in the source. Keep it in links and data,
// and use the same name as the street view throughout the interface.
export function buildingLabel(building, form = "title") {
  const main = building === "Основной";
  if (form === "of") return main ? "главного корпуса" : "корпуса " + building;
  if (form === "inline") return main ? "главный корпус" : "корпус " + building;
  return main ? "Главный корпус" : "Корпус " + building;
}

export const physicalLabel = (value) =>
  value === -1 ? "Цоколь" : value === 0 ? "Уровень 0" : value + " этаж";

// Only В-78 combines wings whose physical floors have different numbers.
// Its neutral picker stays in source levels until the user picks a wing.
export function sharedPhysicalLevel(floor) {
  const levels = Object.values(floor?.buildingLevels || {});
  if (!Number.isFinite(floor?.level)) return null;
  if (
    floor.campusId !== "v-78" &&
    !floor.id?.startsWith("v-78-") &&
    levels.length &&
    levels.every((n) => n === floor.level)
  )
    return floor.level;
  return null;
}

export function planLabel(floor, short = false) {
  if (!floor) return "Уровень плана";
  const level = sharedPhysicalLevel(floor);
  if (level != null) return physicalLabel(level);
  return (short ? "Уровень " : "Уровень плана ") + floor.level;
}
