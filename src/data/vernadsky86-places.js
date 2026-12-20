// Display annotations only. Coordinates, source labels and route node IDs
// are retained so existing shared links and route calculations stay valid.
const observations = {
  "v-86--floor-0--hz": {
    kind: "room",
    displayKind: "medical",
    sourceLabel: "Л-036",
    label: "Медпункт Л-036",
    floorId: "v-86-floor0",
    building: "Л",
    aliases: ["Л-036", "медицинский кабинет", "здравпункт"],
    evidence: {
      type: "university-announcement",
      url: "https://t.me/rtumirea_official/3526",
      physicalLevel: 0,
    },
    description:
      "Кабинет Л-036 на нижнем уровне корпуса Л. По памятке Студсоюза спуститесь по лестнице у К-8, пройдите прямо и ищите дверь справа.",
  },
  "v-86--floor-3--2r3": {
    kind: "cafeteria",
    description:
      "В зале круглые столики и длинные мягкие скамьи вдоль стен. Проход из коридора к столовой на плане не отмечен.",
  },
  "v-86--floor-3--2ni": {
    kind: "entrance",
    description:
      "После проходной идите к белому зданию с широкой лестницей и колоннами. За входом в холле — мраморная лестница и галерея с окнами.",
  },
  "v-86--floor-3--2np": {
    kind: "toilet",
    building: "К",
    label: "К-119 · Туалет М",
    aliases: ["К-119", "мужской туалет", "мужской санузел"],
    description:
      "Мужской туалет. Номер К-119 над тёмной дверью, рядом с К-120. У дверей жёлтые тактильные указатели.",
  },
  "v-86--floor-3--2mm": {
    kind: "toilet",
    building: "К",
    label: "К-120 · Туалет Ж",
    aliases: ["К-120", "женский туалет", "женский санузел"],
    description:
      "Женский туалет. Номер К-120 над тёмной дверью, рядом с К-119. У дверей жёлтые тактильные указатели.",
  },
  "v-86--floor-3--2nu": {
    kind: "room",
    aliases: ["профсоюз", "профсоюзная организация", "профком"],
    description:
      "Профсоюзная организация работников и обучающихся. Табличка на светло-коричневой двери Л-117.",
  },
};

export function v86Observation(room, floor) {
  const item = observations[room?.roomId || room?.id];
  if (
    !item ||
    (item.kind !== room.kind &&
      (!item.displayKind || item.displayKind !== room.kind)) ||
    (item.sourceLabel &&
      ![item.sourceLabel, item.label].includes(room.label)) ||
    (floor?.id || room.floorId) !== (item.floorId || "v-86-floor1") ||
    (room.campusId && room.campusId !== "v-86")
  )
    return null;
  return item;
}

export function v86DisplayPlace(room, item) {
  return {
    ...room,
    floorId: item.floorId || "v-86-floor1",
    kind: item.displayKind || item.kind,
    label: item.label || room.label,
    building: item.building || room.building,
    searchAliases: [
      ...new Set([...(room.searchAliases || []), ...(item.aliases || [])]),
    ],
    ...(!item.evidence ? { photoHint: item.description } : {}),
    placeEvidence: item.evidence || {
      type: "campus-photo",
      date: "2026-12-19",
      physicalLevel: 1,
    },
  };
}
