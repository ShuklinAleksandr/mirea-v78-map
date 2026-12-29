// 29 Dec 2026. Preserve the actual scene order, including the gallery
// whose three relevant views are separated by a visit to Г-201-3.
// Columns are mirea scene numbers, map ID and file in docs/vr-audit.
export const roomViews = [
  [[14, 15, 16], "v-78--floor-1--6bm", "radio-labs"],
  [[17, 18, 19], "v-78--floor-1--6bt", "b217"],
  [[20, 21, 22], "v-78--floor-1--6bx", "radio-labs"],
  [[31, 32, 33], "v-78--floor-1--6be", "radio-labs"],
  [[66, 67, 68, 69, 70, 71, 72], "v-78--floor-3--ct2", "radio-labs"],
  [[197, 198, 199], "v-78--floor-3--cux", "g-labs"],
  [[202, 203, 204, 205], "v-78--floor-1--6e0", "g-labs"],
  [[206, 211, 212], "v-78--floor-1--6eh", "g201"],
  [[207, 208, 209, 210], "v-78--floor-1--6dt", "g201"],
  [[213, 214, 215, 216], "v-78--floor-1--6ef", "g201"],
  [[217, 218, 219, 220, 221, 222], "v-78--floor-1--6eo", "g201"],
];
export const viewRef = (i) => "mirea-" + String(i).padStart(3, "0");
export const reviewedRefs = new Set(
  roomViews.flatMap(([ids]) => ids.map(viewRef)),
);
