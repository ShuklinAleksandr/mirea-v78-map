// The campus photographs locate the machines relative to the windows, doors,
// stairs and benches. Pins and directions refer to the public walking area
// in front of each bank, not a measured machine footprint or a new room.
const vernadsky86 = [
  {
    id: "v-86-vending-k",
    label: "Автоматы у скамеек",
    building: "К",
    center: [23.6745, 30.5055],
    machine: [22.36, 30.75],
    machineAngle: Math.PI / 2,
    approach: {
      area: "v-86-floor1-area-32",
      edge: "v-86:edge:695",
      fraction: 0.5,
    },
    landmark: "У скамеек вдоль окон внутреннего двора",
    description:
      "От К-119 и К-120 пройдите через стеклянные двери. Автоматы стоят у окон со стороны двора, в ряду скамеек. Метка показывает примерное место в коридоре.",
  },
  {
    id: "v-86-vending-l",
    label: "Автоматы у банкомата",
    building: null,
    center: [30.0555, 60.7965],
    machine: [30.39, 62.36],
    machineAngle: Math.PI,
    approach: {
      area: "v-86-floor1-area-31",
      node: "v-86:floor-3:2ng:n5",
    },
    landmark: "У белых дверей рядом с Л-101",
    description:
      "Ищите автоматы с едой и кофе напротив банкомата, у белых дверей в переходе к корпусу Л. Метка показывает примерное место в коридоре.",
  },
].map((stop) => ({
  ...stop,
  campusId: "v-86",
  floorId: "v-86-floor1",
  level: 1,
  kind: "vending",
  placeEvidence: { type: "campus-photo", date: "2026-12-19", physicalLevel: 1 },
}));

// ИИТ, «Бильярдный стол, корпус И, 1 этаж». The glazed entrance to the
// gallery, stairs and pair of machines are in the same shot. Route only
// to an existing public waypoint in this hall, several metres from the bank.
export const cyberVending = {
  id: "v-78-vending-i",
  campusId: "v-78",
  floorId: "v-78-floor1",
  level: 1,
  kind: "vending",
  building: "И",
  label: "Автоматы в холле И",
  center: [-49.291, 45.23843],
  machine: [-45.787, 47.329],
  machineAngle: 0.303 - Math.PI / 2,
  approach: { area: "v-78-floor1-area-466", node: "v-78:floor-1:6jm:n3" },
  landmark: "У стеклянных дверей между галереей и лестницей",
  description:
    "Ищите автоматы у стеклянных дверей перед Киберзоной, рядом с бильярдным столом. Маршрут ведёт в холл. С момента съёмки автоматы могли переставить.",
  placeEvidence: {
    type: "campus-photo",
    physicalLevel: 1,
    url: "https://vika-it.rtuitlab.dev/infrastructure",
  },
};

export const vendingStops = [...vernadsky86, cyberVending];
const byId = new Map(vendingStops.map((place) => [place.id, place]));
export function vendingStop(place) {
  return byId.get(
    typeof place === "string" ? place : place?.roomId || place?.id,
  );
}
