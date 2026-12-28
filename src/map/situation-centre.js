import { situationRoom as room } from "../data/situation-centre.js";
import {
  localFrame,
  chair,
  ink,
  iron,
  porcelain,
} from "./interior-furniture.js";
import { fixtureFrame, labFixturesPlan } from "./lab-furniture.js";
import { planFixture } from "./equipment-plan.js";

const walnut = 0x473535,
  leather = 0x874c46,
  beige = 0xe0c795,
  beam = 0x262832,
  graphite = 0x343744,
  slate = 0x9dacc1,
  lcd = 0x6593bf;
const visible = (f) =>
  f.situationCentre &&
  f.polygons.some((p) => p.id === room.id && p.situationCentre);
const side = (p) =>
  p.type === "west" ? Math.PI / 2 : p.type === "blinds" ? Math.PI : 0;
// mirea-252/255. Eight terminals face the video wall. The outside
// positions wrap around the ends of the desk. Use the same centres in
// the plan and the 3D model.
function row(fn) {
  for (let i = 0; i < 8; i++) {
    const k = i - 3.5;
    fn(k * 0.582, -0.265 - 0.0205 * k * k, k * 0.078);
  }
}
function wallSeats(d, fn) {
  const n = 13;
  for (let i = 0; i < n; i++) fn(((i - (n - 1) / 2) * (d - 0.52)) / (n - 1));
}

export function situationPlan(floor) {
  return visible(floor) ? labFixturesPlan(room.fixtures) : null;
}
export function situationDetail(floor) {
  const lines = [];
  if (!visible(floor)) return lines;
  for (const p of room.fixtures) {
    const f = planFixture(lines, room, p, side(p));
    const { w, d, rect, line, circle, monitor, subframe } = f;
    switch (p.type) {
      case "aisle-console":
        row((x, z, turn) => {
          const local = subframe(x, z, turn);
          local.rect(0, 0, 0.573, 0.706);
          local.monitor(0, -0.165, 0.473, 0.284, 0.319, 0.108);
          local.rect(0, 0.733, 0.45, 0.428);
          local.line(-0.205, 0.9, 0.205, 0.9);
        });
        break;
      case "arc":
        for (const sign of [-1, 1]) {
          subframe(sign * 0.45, -0.347, sign * 0.402).rect(0, 0, 0.468, 0.069);
          line(sign * 0.258, 0.077, sign * 0.258, 0.612);
        }
        rect(0, -0.445, 0.465, 0.067);
        rect(0, 0.26, 0.467, 0.552);
        rect(0, -0.017, 0.552, 0.115);
        circle(0, 0.325, 0.203);
        break;
      case "desk":
      case "quad":
        rect(0, -0.369, w - 0.036, 0.751);
        for (const s of [-1, 1])
          monitor(s * 0.292, -0.528, 0.538, 0.289, 0.378, 0.132);
        rect(0, 0.355, 0.493, 0.488);
        break;
      case "waiting":
        wallSeats(d, (z) => {
          rect(0, z, 0.411, 0.435);
          line(0.158, z - 0.192, 0.158, z + 0.192);
        });
        break;
      case "video":
        rect(-0.64, 0.103, 6.93, 0.152);
        for (let i = -2; i <= 2; i++)
          line(-0.64 + i * 1.155, 0.029, -0.64 + i * 1.155, 0.174);
        break;
      case "printer":
        rect(0, 0, 0.42, 0.366);
        line(-0.187, 0, 0.187, 0);
        break;
      case "pier":
        rect(0, -0.025, 0.43, 0.42);
        line(-0.255, 0.268, 0.255, 0.268);
        break;
      case "west":
      case "blinds":
        for (let x = 0.245 - w * 0.5; x < w * 0.5 - 0.135; x += 0.338)
          line(x, -d * 0.343, x, d * 0.343);
        break;
      case "panels":
        for (let z = 0.32 - d / 2; z < d / 2; z += 0.532)
          line(-0.086, z, 0.086, z);
        break;
    }
  }
  return lines;
}

// Local +Z points towards the seated visitor. Keep the display faces
// abstract. No contents from the filmed screens are reproduced.
function monitor({ box }, x, z, w, y = 1.066, h = 0.296, casing = beam) {
  box(x, y, z, w, h, 0.043, casing);
  box(x, y, z + 0.024, w - 0.03, h - 0.03, 0.01, lcd);
}
function seat({ box }, z, color = leather) {
  box(0, 0.467, z, 0.453, 0.111, 0.437, color);
  box(0, 0.793, z + 0.168, 0.441, 0.601, 0.09, color);
  box(0, 1.103, z + 0.179, 0.367, 0.127, 0.107, color);
  for (const a of [-0.192, 0.192]) {
    box(a, 0.228, z - 0.169, 0.029, 0.452, 0.031, iron);
    box(a, 0.023, z, 0.029, 0.036, 0.376, iron);
    box(a, 0.564, z + 0.083, 0.027, 0.134, 0.028, iron);
    box(a, 0.626, z + 0.023, 0.055, 0.044, 0.309, walnut);
  }
}
function terminal(kit, x, z, turn) {
  const frame = localFrame(kit, x, z, turn);
  const { box } = frame;
  box(0, 0.728, 0, 0.62, 0.066, 0.716, walnut);
  box(0, 0.347, -0.233, 0.605, 0.689, 0.143, walnut);
  box(0, 0.773, 0.153, 0.345, 0.015, 0.118, beam);
  box(0, 0.772, -0.192, 0.249, 0.021, 0.138, iron);
  box(0, 0.844, -0.193, 0.047, 0.179, 0.037, iron);
  monitor(frame, 0, -0.157, 0.503, 1.03, 0.281, porcelain);
  seat(frame, 0.734);
}

function workstation(f, quad) {
  const { w, box } = f,
    z = -0.364;
  box(0, 0.724, z, w - 0.027, 0.061, 0.752, walnut);
  for (const s of [-1, 1]) {
    box(s * (w / 2 - 0.078), 0.35, z, 0.089, 0.696, 0.688, graphite);
    const x = s * 0.291;
    box(x, 0.934, z - 0.125, 0.054, 0.352, 0.062, iron);
    monitor(f, x, z - 0.118, 0.561);
    if (quad) monitor(f, x, z - 0.118, 0.561, 1.382);
  }
  if (quad) box(0, 1.18, z - 0.188, 0.055, 0.846, 0.041, iron);
  box(-0.057, 0.773, z + 0.162, 0.42, 0.029, 0.153, graphite);
  seat(f, 0.396);
}

// The suspended displays curve inwards around the seat. A segmented
// vertical arc follows the profile visible in 251, 254 and 256.
export function arcTerminal(
  kit,
  { back = 0.108, radius = 0.661, casing = 0x939da9 } = {},
) {
  const { box, beam: bar } = kit;
  box(0, 0.034, 0.211, 0.591, 0.067, 0.955, ink);
  box(0, 0.135, 0.211, 0.574, 0.21, 0.926, graphite);
  bar([0, 0.164, 0.51], [0, 0.616, 0.633], 0.133, beam);
  box(0, 0.475, -0.085, 0.106, 0.544, 0.092, iron);
  box(0, 0.306, 0.322, 0.386, 0.266, 0.565, beam);
  seat(kit, 0.307, ink);
  const point = (i) => [
    0,
    1.067 + 0.77 * Math.sin((i * Math.PI) / 14),
    back + radius * Math.cos((i * Math.PI) / 14),
  ];
  for (let i = -3; i < 14; i++) bar(point(i), point(i + 1), 0.101, beam);
  box(0, 1.057, -0.483, 1.079, 0.089, 0.086, iron);
  for (const s of [-1, 1])
    box(s * 0.45, 1.08, -0.405, 0.112, 0.129, 0.114, iron);
  for (const s of [-1, 0, 1]) {
    monitor(
      localFrame(kit, s * 0.45, s === 0 ? -0.455 : -0.357, s * 0.402),
      0,
      0,
      0.479,
      1.13,
      0.321,
      casing,
    );
  }
  box(0, 0.752, -0.034, 0.717, 0.053, 0.284, graphite);
  box(0, 0.788, -0.021, 0.39, 0.022, 0.121, iron);
}

function video({ box, w }) {
  box(0, 1.42, -0.104, w, 2.84, 0.305, 0x908885);
  box(-0.64, 1.673, 0.094, 6.967, 2.04, 0.082, beam);
  for (let i = -3; i < 3; i++)
    for (let j = 0; j < 4; j++)
      box(
        -0.64 + (i + 0.5) * 1.155,
        0.921 + j * 0.5,
        0.141,
        1.142,
        0.49,
        0.023,
        [0x89b0d7, 0x9dbddd, 0xb6cde9, 0xc3d7ed][j],
      );
}

function blinds({ box, w }) {
  box(0, 0.806, 0, w, 0.055, 0.192, porcelain);
  // Low cutaway keeps the open hall readable from its window side.
  box(0, 1.223, -0.051, w, 0.772, 0.049, slate);
  for (let x = 0.098 - w / 2; x < w / 2 - 0.073; x += 0.187)
    box(x, 1.226, -0.012, 0.161, 0.755, 0.028, 0xc0c6d1, 0.127);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 4; j++)
      box(
        ((i - 0.5) * w) / 2,
        0.196 + j * 0.117,
        0.016,
        w * 0.41,
        0.096,
        0.126,
        graphite,
      );
}

function furnish(kit, p) {
  const f = fixtureFrame(kit, p, room.point, room.angle, side(p));
  const { box, w, d } = f;
  switch (p.type) {
    case "video":
      video(f);
      break;
    case "aisle-console":
      row((x, z, turn) => terminal(f, x, z, turn));
      break;
    case "arc":
      arcTerminal(f);
      break;
    case "quad":
    case "desk":
      workstation(f, p.type === "quad");
      break;
    case "waiting":
      wallSeats(d, (z) => chair(f, 0, z, Math.PI / 2, beige));
      break;
    case "pier":
      box(0, 1.334, -0.055, 0.422, 2.668, 0.425, porcelain);
      box(0, 2.673, -0.055, 0.554, 0.14, 0.548, porcelain);
      box(0, 1.177, 0.198, 0.087, 2.354, 0.066, beam);
      monitor(f, 0, 0.279, 0.616, 2.145, 0.362);
      break;
    case "panels":
      box(0, 1.16, 0, w - 0.034, 2.32, d, walnut);
      for (let i = 0; i < 6; i++)
        box(0.104, 1.172, ((i - 2.5) * d) / 6, 0.017, 2.311, 0.018, slate);
      break;
    case "printer":
      box(0, 0.428, 0, w - 0.076, 0.856, d - 0.052, porcelain);
      box(0, 0.726, d / 2 - 0.031, 0.421, 0.123, 0.039, iron);
      box(0, 0.913, 0, w - 0.045, 0.113, d - 0.104, graphite);
      break;
    case "west":
    case "blinds":
      blinds(f);
      break;
  }
}

export function situationInterior(kit, floor, tile) {
  if (!visible(floor)) return [];
  for (const p of room.fixtures) furnish(kit, p);
  if (!floor.stacked)
    tile([room.id], { repeat: 3.58, tint: 0xe6ded0, rotation: room.angle });
  return [room.id];
}
