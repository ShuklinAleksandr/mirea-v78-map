import { chair, ink, iron, maple, walnut } from "./interior-furniture.js";

// A1–A18, V-78. The arrangement follows on-site descriptions. Riser
// heights, desk sizes and row counts are illustrative cutaway dimensions.
export function furnishedLectureHall(room, layout) {
  const {
    sign,
    screen,
    desk,
    first,
    count,
    back,
    end,
    pitch,
    left,
    right,
    aisle,
    rise,
  } = layout;
  const box = (x, y, v, w, h, d, color) =>
    room.box(x, y, sign * v, w, h, d, color);
  const oak = 0xe0b17a,
    seat = 0x416887,
    nosing = 0xe5d2ac;
  const deck = 0xa7adb3,
    centre = (left + right) / 2;
  const edge = right - aisle,
    mid = (left + edge) / 2;
  const span = edge - left - 0.18;

  // Wall-mounted screen, casing, pull bar and short-throw projector.
  const { width: w, v } = screen;
  box(0, 1.22, v - 0.27, w, 2.44, 0.11, 0x354858);
  box(0, 1.48, v - 0.2, w - 0.18, 1.63, 0.046, 0xeaf0f2);
  box(0, 2.4, v - 0.2, w, 0.125, 0.15, ink);
  box(0, 0.64, v - 0.17, w - 0.1, 0.05, 0.095, iron);
  box(0, 2.51, v - 0.03, 0.092, 0.087, 0.48, iron);
  box(0, 2.46, v + 0.184, 0.415, 0.145, 0.286, 0xced8de);
  box(0.099, 2.46, v + 0.332, 0.117, 0.082, 0.015, ink);

  // Long instructor's desk with a recessed knee space, a chair and a
  // small monitor. The audience sees the panelled front of the desk.
  const t = desk.v;
  room.shade(0, sign * t, desk.width, 0.86);
  box(0, 0.784, t, desk.width, 0.093, 0.86, oak);
  box(0, 0.446, t + 0.328, desk.width - 0.19, 0.62, 0.075, walnut);
  box(0, 0.493, t + 0.373, desk.width - 0.32, 0.405, 0.028, maple);
  for (const side of [-1, 1]) {
    const u = side * (desk.width / 2 - 0.402);
    box(u, 0.393, t - 0.02, 0.566, 0.7, 0.66, 0xbd8452);
    box(u, 0.064, t - 0.02, 0.49, 0.122, 0.58, iron);
  }
  chair(room, 0, sign * (t - 0.687), sign > 0 ? Math.PI : 0, ink);
  box(-0.7, 0.935, t, 0.08, 0.22, 0.076, iron);
  box(-0.7, 1.115, t, 0.57, 0.343, 0.061, ink);
  box(-0.7, 1.115, t - 0.034, 0.524, 0.298, 0.014, 0x719aba);
  box(-0.7, 0.852, t - 0.218, 0.438, 0.042, 0.147, 0x495966);

  // Each step runs right across the side aisle. There is one uninterrupted
  // writing surface and one bench per tier, with a clear landing at the back.
  const supports = Math.ceil(span / 2.5) + 1;
  for (let i = 0; i < count; i++) {
    const start = first + pitch * i;
    const height = rise * (i + 1);
    const length = i === count - 1 ? end - start : pitch;
    box(
      centre,
      height / 2,
      start + length / 2,
      right - left,
      height,
      length,
      deck,
    );
    box(
      edge + aisle / 2,
      height + 0.008,
      start + 0.045,
      aisle - 0.066,
      0.016,
      0.086,
      nosing,
    );
    const table = start + 0.316,
      bench = start + pitch - 0.284;
    box(mid, height + 0.737, table, span, 0.074, 0.524, oak);
    box(
      mid,
      height + 0.541,
      table - 0.19,
      span - 0.063,
      0.325,
      0.058,
      0xb47d4d,
    );
    box(mid, height + 0.438, bench, span, 0.09, 0.364, seat);
    box(mid, height + 0.325, bench, span - 0.09, 0.14, 0.086, ink);
    for (let j = 0; j < supports; j++) {
      const u = mid + (j / (supports - 1) - 0.5) * (span - 0.39);
      box(u, height + 0.352, table, 0.064, 0.704, 0.239, iron);
      box(u, height + 0.203, bench, 0.068, 0.406, 0.232, iron);
    }
  }
}
