// "Основной" is an identifier in the source. Keep it in links and data,
// and use the same name as the street view throughout the interface.
export function buildingLabel(building, form = "title") {
  const main = building === "Основной";
  if (form === "of") return main ? "главного корпуса" : "корпуса " + building;
  if (form === "inline") return main ? "главный корпус" : "корпус " + building;
  return main ? "Главный корпус" : "Корпус " + building;
}

export const physicalLabel = (value) =>
  value === -1 ? "Цоколь" : value + " этаж";

// Only В-78 combines wings whose physical floors have different numbers.
// Its neutral picker stays in source levels until the user picks a wing.
export function planLabel(floor, short = false) {
  const levels = Object.values(floor?.buildingLevels || {});
  if (!floor) return "Уровень плана";
  if (
    floor.campusId !== "v-78" &&
    !floor.id?.startsWith("v-78-") &&
    levels.length &&
    levels.every((n) => n === floor.level)
  )
    return physicalLabel(floor.level);
  return (short ? "Уровень " : "Уровень плана ") + floor.level;
}
