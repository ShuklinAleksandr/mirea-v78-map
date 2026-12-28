// The standard 80 cm SVG mark runs past the return of a wall. Fit the
// *drawing* to the actual edge of the polygon. These are not measurements
// of clear width. The original symbols and routing anchors keep their IDs.
// Each row holds the door, both original ends, then each reviewed corner
// and the wall endpoints which terminate at it.
const corners = {
  "v-78-floor0": [
    [
      69,
      [101.9091, -22.2901],
      [102.6575, -22.0074],
      ["a", [101.929, -22.2826], [101.9355, -22.3015], [101.9223, -22.2637]],
    ],
  ],
  "v-78-floor1": [
    [
      189,
      [138.7907, 5.6127],
      [138.937, 4.8262],
      ["a", [138.841, 5.3424], [138.8216, 5.3374]],
      ["b", [138.937, 4.8264], [138.9562, 4.8324]],
    ],
  ],
  "v-78-floor2": [
    [
      17,
      [74.2355, -8.9032],
      [74.9867, -8.6282],
      ["a", [74.248, -8.8986], [74.234, -8.899]],
    ],
  ],
  "v-78-floor4": [
    [
      32,
      [52.7295, -14.918],
      [53.5295, -14.9237],
      ["b", [53.516, -14.9236], [53.5295, -14.9221]],
    ],
  ],
  "v-86-floor1": [
    [
      129,
      [-35.4085, 43.4088],
      [-35.4075, 42.6088],
      ["a", [-35.4085, 43.3945], [-35.4285, 43.3946], [-35.4088, 43.4088]],
      ["b", [-35.4075, 42.6065], [-35.4075, 42.6065]],
    ],
  ],
  "v-86-floor4": [
    [
      76,
      [39.7355, 4.5475],
      [40.5355, 4.5475],
      ["b", [40.5205, 4.5475], [40.5355, 4.5475], [40.5208, 4.5275]],
    ],
    [
      81,
      [41.154, 13.5147],
      [41.1707, 14.3145],
      ["b", [41.1705, 14.3055], [41.1905, 14.3054], [41.1704, 14.3145]],
    ],
  ],
  "v-86-floor5": [
    [
      5,
      [-35.4347, 44.2589],
      [-35.4227, 43.459],
      [
        "a",
        [-35.4345, 44.2425],
        [-35.4346, 44.2589],
        [-35.4545, 44.2421],
        [-35.4145, 44.2427],
      ],
      ["b", [-35.4225, 43.4465], [-35.4225, 43.4465]],
    ],
    [
      12,
      [-77.932, 46.1579],
      [-77.1324, 46.1831],
      ["b", [-77.1515, 46.1825], [-77.151, 46.2025]],
    ],
  ],
};

const same = (p, q) => p?.[0] === q[0] && p[1] === q[1];
export function frameReturns(walls, doors, floorId) {
  const rules = corners[floorId];
  if (!rules) return { walls, doors };
  const ends = new Map(),
    fixed = new Map();
  for (const [number, a, b, ...returns] of rules) {
    const door = doors.find((d) => d.id === floorId + "-door-" + number);
    if (
      door?.source !== "source-svg-door-opening" ||
      !same(door.a, a) ||
      !same(door.b, b)
    )
      continue;
    const item = { ...door, cornerJamb: true },
      edits = [];
    let valid = true;
    for (const [key, corner, ...refs] of returns) {
      item[key] = corner;
      for (const ref of refs) {
        const touched = [];
        for (const w of walls) {
          if (
            w.source !== "source-svg-boundary" ||
            w.sourceWing !== door.sourceWing
          )
            continue;
          for (const end of ["a", "b"])
            if (same(w[end], ref)) touched.push([w, end, corner]);
        }
        if (!touched.length || (touched.length > 1 && !same(ref, corner)))
          valid = false;
        if (!same(ref, corner)) edits.push(...touched);
      }
    }
    if (!valid) continue;
    fixed.set(door, item);
    for (const [w, end, point] of edits)
      ends.set(w, { ...(ends.get(w) || w), [end]: point });
  }
  if (!fixed.size) return { walls, doors };
  return {
    walls: walls.map((w) => ends.get(w) || w),
    doors: doors.map((d) => fixed.get(d) || d),
  };
}
