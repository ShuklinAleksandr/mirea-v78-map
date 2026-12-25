// Cross-checked with the signed evacuation plans and the earlier V-78 plan.
// One entrance at A-218 leads to two facilities. Keep the original route ID.
const observations = {
  "v-78--floor-2--9zh": {
    level: 2,
    type: "МЖ",
    photo: "IMG_3161",
    landmark: "Между А-218 и ЛК-3",
    description:
      "Общий вход. Мужской туалет со стороны А-218, женский со стороны ЛК-3.",
  },
  "v-78--floor-3--crf": {
    level: 3,
    type: "Ж",
    photo: "IMG_3224",
    landmark: "Между А-311 и ЛК-9",
    description: "Женский туалет между А-311 и лестницей ЛК-9.",
  },
  "v-78--floor-4--dft": {
    level: 4,
    type: "Ж",
    photo: "IMG_3222",
    landmark: "У ЛК-9 со стороны А-411",
    description:
      "Женский туалет у ЛК-9 со стороны А-411. Мужской за лестницей.",
  },
  "v-78--floor-4--dfx": {
    level: 4,
    type: "М",
    photo: "IMG_3222",
    landmark: "У ЛК-9 со стороны А-9-а",
    description:
      "Мужской туалет у ЛК-9 со стороны А-9-а. Женский за лестницей.",
  },
};

export function toiletPlan(room, floor) {
  if (room?.kind !== "toilet") return null;
  const found = observations[room.roomId || room.id];
  if (
    !found ||
    (room.campusId && room.campusId !== "v-78") ||
    (floor?.campusId && floor.campusId !== "v-78") ||
    (room.building && room.building !== "А") ||
    (room.label !== "Туалет" && room.label !== "Туалет " + found.type)
  )
    return null;
  const expected = "v-78-floor" + found.level;
  return (floor?.id || room.floorId) === expected &&
    (!room.floorId || room.floorId === expected)
    ? found
    : null;
}

export function toiletEvidence(plan) {
  return {
    type: "evacuation-plan",
    photo: plan.photo,
    physicalLevel: plan.level,
  };
}
