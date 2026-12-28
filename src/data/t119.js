// Biotechnology, ITHT 35–42. Coordinates in the room start at the common
// corner of the corridor wall and the west end with two illuminated benches.
// The internal door (x=6.83) and the upper frame BEHIND it are different.
// No edge through the room boundary has been established.
import { registeredRoom } from "./room-registration.js";
import { labLayout } from "./itht-lab-layout.js";
import { nearPortal } from "./standard-stairs.js";

export const t119 = "v-86--floor-3--2oq";
const floor = "v-86-floor1",
  corridor = floor + "-area-68";
const hash = "f2d67e8c57a0b88f73cdcdd257b68967d65f95b8c438d01aa589e4f3dac151a3";
const start = [67.6095, 10.9155],
  prefix = "v-86:floor-3:2oq:";
export const bioRoom = registeredRoom(
  "t119",
  t119,
  prefix,
  start,
  0,
  [
    // Window wall, three bays and two short piers.
    ["window", 0.554, 3.682, 3.694, 3.749, 0],
    ["window", 4.308, 3.698, 7.665, 3.778, 1],
    ["window", 8.342, 3.725, 11.525, 3.797, 2],
    ["pier", 3.827, 3.451, 4.163, 3.746],
    ["pier", 7.825, 3.473, 8.162, 3.779],
    ["pier", 0.084, 0.092, 0.777, 0.536],
    ["glass", 0.886, 0.086, 3.086, 0.16],
    ["micro", 0.891, 0.165, 2.964, 0.628],
    ["cold", 2.977, 0.169, 3.383, 0.687, 0],
    ["chest", 3.477, 0.19, 4.028, 0.721],
    ["cold", 4.046, 0.175, 4.764, 0.755, 1],
    ["light", 0.117, 0.543, 0.693, 1.649, 0],
    ["shelving", 0.104, 1.674, 0.632, 2.392, 0],
    ["light", 0.116, 2.405, 0.677, 3.517, 1],
    ["instruments", 0.854, 3.112, 2.433, 3.633],
    ["reactors", 2.548, 2.931, 3.742, 3.579],
    ["side", 3.789, 2.931, 4.588, 3.409],
    // Glazed partition, a separate internal door, and two rows of worktops.
    ["return", 4.803, 0.082, 4.881, 1.41],
    ["screen", 4.803, 1.412, 6.53, 1.489, 0],
    ["screen", 7.13, 1.412, 7.801, 1.489, 1],
    ["return", 7.721, 0.082, 7.801, 1.41],
    ["rack", 4.9, 0.213, 5.236, 1.306],
    ["steel", 5.25, 0.251, 6.052, 0.749],
    ["coats", 5.399, 0.81, 5.812, 1.195],
    ["sink", 7.169, 0.145, 7.602, 0.696],
    ["shelf", 4.872, 1.943, 5.879, 3.649],
    ["seat", 4.665, 2.489, 4.866, 2.775],
    ["seat", 5.889, 2.493, 6.087, 2.778],
    ["chiller", 7.816, 0.135, 8.225, 0.798],
    ["tall", 8.244, 0.14, 8.676, 0.791],
    ["machine", 8.72, 0.13, 9.697, 0.677],
    ["shelving", 9.724, 0.132, 10.74, 0.679, 1],
    ["counter", 10.774, 0.128, 11.951, 0.693],
    ["shelving", 11.428, 0.849, 11.954, 1.864, 2],
    ["vent", 11.387, 1.902, 11.953, 2.846],
    ["light", 11.393, 2.864, 11.953, 3.624, 2],
    ["carrel", 8.302, 3.159, 11.34, 3.674],
    ["fire", 7.85, 3.224, 8.018, 3.428],
    ["monitors", 8.394, 1.599, 10.457, 2.433],
    ...[1.387, 2.438].flatMap((z) =>
      [8.507, 8.902, 9.297, 9.692, 10.087].map((x) => [
        "chair",
        x,
        z,
        x + 0.275,
        z + 0.21,
        z < 2 ? 0 : 1,
      ]),
    ),
  ],
  [
    ["n0", [69.5095, 12.8155], [2.083, 1.733]],
    ["n1", [77.7095, 12.8155], [7.638, 1.721]],
    ["anchor", [73.6705, 12.8475], [6.816, 1.742]],
  ],
  [
    [0.942, 1.083],
    [0.96, 2.823],
    [2.76, 0.964],
    [3.859, 1.722],
    [4.595, 1.722],
    [5.324, 1.722],
    [6.232, 1.722],
    [4.119, 2.655],
    [4.572, 2.147],
    [6.35, 2.583],
    [6.546, 3.316],
    [7.35, 3.001],
    [7.938, 2.218],
    [6.82, 1.16],
    [6.417, 0.606],
    [6.831, 0.439],
    [6.312, 1.074],
    [9.63, 1.107],
    [8.102, 1.115],
    [8.982, 1.11],
    [10.822, 1.119],
    [10.857, 2.029],
    [10.87, 2.885],
    [9.856, 2.891],
    [8.811, 2.898],
    [8.105, 2.894],
  ],
);
export const { view: withBioFloor, access: withBioAccess } = labLayout({
  floor,
  building: "Т",
  hash,
  reason: "t119",
  flag: "bioLab",
  areaFlag: "bioLab",
  sillFlag: "bioSill",
  rooms: [bioRoom],
  doors: [],
  corridors: [[corridor, "db8913ae"]],
  records: [[t119, "Т-119", "58565f6c"]],
  windows: [
    [
      [67.6095, 14.7365],
      [79.6875, 14.8215],
    ],
    [start, [79.6875, 10.9155]],
  ],
});

// Preserve the room search ID. This is a separate, non-searchable stop on
// the verified main corridor at its blind spur, west of the triple glazing.
const stop = "v-86-t119-corridor";
export function bioApproach(g) {
  const room = g.rooms?.[t119];
  if (
    g.campusId !== "v-86" ||
    g.source?.geometrySha256?.[floor] !== hash ||
    room?.floorId !== floor ||
    room.kind !== "room" ||
    room.label !== "Т-119" ||
    room.building !== "Т" ||
    room.physicalLevel !== 1
  )
    return null;
  const n = g.nodes.find((n) => n.id === "v-86:floor-3:2oh:n4");
  if (
    n?.kind !== "waypoint" ||
    n.areaId !== corridor ||
    n.floorId !== floor ||
    n.roomId ||
    !nearPortal(n.position, [66.6235, 9.2725])
  )
    return null;
  return {
    via: stop,
    scope: "same-floor",
    building: "Т",
    physicalLevel: 1,
    corridor: {
      id: stop,
      kind: "plan-landmark-point",
      label: "Коридор у Т-119",
      campusId: "v-86",
      building: "Т",
      physicalLevel: 1,
      floorId: floor,
      nodeId: n.id,
      position: n.position,
      endpointKind: "corridor",
    },
  };
}
export function bioEndpoint(g, value) {
  if (value?.kind !== "plan-landmark-point" || value.id !== stop) return [];
  const trusted = bioApproach(g)?.corridor;
  return trusted && value.nodeId === trusted.nodeId ? [trusted] : [];
}
