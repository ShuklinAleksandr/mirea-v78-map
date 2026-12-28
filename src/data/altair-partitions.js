// Second storey of Altair. Source pairs (door index, edge index, node
// suffix, original opening, revised axis and clear width). Values estimated
// from the 207 and 200 camera bundles. Never stretch a gap across a corner.
import { nearPortal } from "./standard-stairs.js";
import { fitWalkingSurface } from "./walk-surface.js";
import { planOutlineKey } from "./plan-guard.js";
const storey = "v-86-floor2";
const area = (n) => storey + "-area-" + n;
export const upperId = (s) =>
  typeof s === "number" ? area(s) : "v-86--floor-4--" + s;
export const upperLabel = [
  ["4jx", "200", "52eb5b2c", 22],
  ["4k2", "206", "ed16b6ca", 28],
  ["4k0", "201", "057b1fd7", 34],
  ["4ka", "202", "f03ea694", 35],
  ["4ju", "203", "85cf9bc5", 38],
  ["4jr", "204", "db98b813", 32],
  ["4kd", "212", "3a914f23", 31],
];
const fitted = [
  [
    171,
    3961,
    "4d3",
    [-89.5077, 6.7095],
    [-88.7078, 6.7143],
    -87.724,
    0.832,
    215,
    225,
  ],
  [
    177,
    3974,
    "4d9",
    [-89.6648, 2.0063],
    [-88.8649, 2.0111],
    -87.801,
    0.845,
    220,
    225,
  ],
  [
    186,
    3975,
    "4di",
    [-94.4506, -2.7171],
    [-93.6507, -2.7123],
    -87.808,
    0.834,
    220,
    226,
  ],
  [
    175,
    3960,
    "4d7",
    [-87.0418, 9.6132],
    [-87.0276, 8.8133],
    7.469,
    0.84,
    215,
    218,
  ],
  [
    188,
    3968,
    "4dk",
    [-86.9964, 4.0975],
    [-86.9947, 4.8974],
    5.934,
    0.84,
    218,
    225,
  ],
  [
    173,
    3970,
    "4d5",
    [-72.8919, -8.185],
    [-72.8887, -8.9849],
    -9.28,
    0.884,
    "4jx",
    234,
  ],
  [
    181,
    3972,
    "4dd",
    [-72.9296, 0.8355],
    [-72.9264, 0.0356],
    -0.244,
    1.437,
    "4jx",
    234,
  ],
  [
    187,
    3977,
    "4dj",
    [-70.9263, -0.0875],
    [-70.9241, -0.8874],
    -4.974,
    0.872,
    "4k2",
    234,
  ],
  [
    174,
    3969,
    "4d6",
    [-71.6967, 4.5586],
    [-70.8968, 4.5653],
    -71.716,
    1.527,
    218,
    234,
  ],
  [
    178,
    3971,
    "4da",
    [-86.1921, -11.2157],
    [-85.7921, -11.2107],
    -85.957,
    1.136,
    "4jx",
    234,
  ],
  [
    182,
    3973,
    "4de",
    [-73.8975, -11.1811],
    [-73.0984, -11.1481],
    -73.59,
    1.135,
    "4jx",
    234,
  ],
].map(([n, e, code, a, b, m, w, from, to]) => {
  const index = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 0 : 1;
  const t = (m - a[index]) / (b[index] - a[index]);
  const half = (0.5 * w) / Math.hypot(a[0] - b[0], a[1] - b[1]);
  const at = (d) => a.map((v, i) => v + (b[i] - v) * (t + d));
  return {
    id: storey + "-door-" + n,
    edge: "v-86:edge:" + e,
    code: ":door:" + code,
    from: upperId(from),
    to: upperId(to),
    original: { a, b },
    opening: { a: at(-half), b: at(half) },
    centre: at(0),
  };
});
const windows = [
  [
    [-86.9565, -22.0293],
    [-91.5229, -22.0733],
  ],
  [
    [-77.4064, -21.9776],
    [-86.9565, -22.0293],
  ],
  [
    [-62.9754, -12.1223],
    [-62.9198, -21.5525],
  ],
  [
    [-96.5314, 6.6678],
    [-96.6051, 11.6021],
  ],
  [
    [-96.6051, 11.6021],
    [-87.078, 11.6587],
  ],
  [
    [-96.5369, 1.9651],
    [-96.5314, 6.6678],
  ],
  [
    [-96.544, -2.7294],
    [-96.5369, 1.9651],
  ],
  [
    [-96.4731, -7.3354],
    [-96.544, -2.7294],
  ],
  [
    [-63.0282, 2.2202],
    [-62.9957, -7.1512],
  ],
];
// Each side is checked against the archive outline. Assign finishes only
// to the corresponding cut segments, including the two new jambs.
const strips = [
  [[-91.5262, -16.7953], [-86.9246, -16.7519], "frosted"],
  [[-86.9246, -16.7519], [-77.4179, -16.6419], "frosted"],
  [[-77.4179, -16.6419], [-69.2195, -16.5567], "frosted"],
  [[-69.2195, -16.5567], [-69.2899, -14.1184], "frosted"],
  [[-74.1977, -14.6518], [-74.2494, -11.1957], "mosaic", 1],
  [[-77.3437, -14.66], [-74.1977, -14.6518], "mosaic"],
  [[-86.9246, -16.7519], [-86.9565, -22.0293], "navy", 1],
  [[-77.4064, -21.9776], [-77.4179, -16.6419], "navy", 1],
  [[-67.8849, -21.6185], [-68.0119, -16.5726], "navy", 1],
  [[-69.3333, -12.1201], [-62.9754, -12.1223], "lemon", 1],
  [[-67.9377, -21.9154], [-77.4064, -21.9776], "split", 1],
  [[-86.9906, 6.7245], [-96.5314, 6.6678], "fold"],
  [[-87.0011, 2.0223], [-96.5369, 1.9651], "fold"],
  [[-86.8685, -2.6722], [-96.544, -2.7294], "fold"],
  [[-87.078, 11.6587], [-86.9906, 6.7245], "fold"],
  [[-86.9906, 6.7245], [-87.0011, 2.0223], "fold"],
  [[-86.8685, -2.6722], [-87.0011, 2.0223], "mosaic"],
  [[-86.78, -7.2991], [-86.8685, -2.6722], "mosaic", 1],
  [[-72.8796, -11.139], [-72.9357, 2.2824], "mosaic", 3],
  [[-72.8488, 4.5491], [-65.2998, 4.6117], "mosaic"],
  [[-70.906, -7.1495], [-70.933, 2.2125], "frosted"],
  ...windows.map((r) => [...r, "window", 1]),
];
export function registerPartitions(f, patch) {
  for (const [suffix, label, outline] of upperLabel) {
    const p = f.polygons.find((p) => p.id === upperId(suffix));
    if (
      p?.label !== label ||
      p.inset !== "v86-building-2" ||
      planOutlineKey(p) !== outline
    )
      return null;
  }
  const { walls, doors } = patch;
  for (const { id, original, opening } of fitted) {
    const i = doors.findIndex((d) => d.id === id),
      d = doors[i];
    if (!d || d.source !== "source-svg-door-opening") return null;
    for (const end of ["a", "b"]) {
      const p = original[end];
      if (!nearPortal(d[end], p)) return null;
      const matches = [];
      for (const [j, w] of walls.entries())
        for (const k of ["a", "b"])
          if (Math.hypot(w[k][0] - p[0], w[k][1] - p[1]) < 0.00016)
            matches.push([j, k]);
      if (matches.length !== 1) return null;
      const [[j, k]] = matches;
      const w = walls[j],
        far = w[k === "a" ? "b" : "a"];
      if (
        w.source !== "source-svg-boundary" ||
        Math.hypot(far[0] - opening[end][0], far[1] - opening[end][1]) < 0.05
      )
        return null;
      walls[j] = { ...w, [k]: opening[end] };
    }
    doors[i] = {
      ...d,
      ...opening,
      sourceEndpoints: [original.a, original.b],
      source: "registered-plan-opening",
      confidence: "approximate-plan-registration",
    };
  }
  for (const [a, b, type, count = 2] of strips) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz);
    const on = ([x, z]) => {
      const r = ((x - a[0]) * dx + (z - a[1]) * dz) / l;
      return (
        r >= -0.001 &&
        r <= l + 0.001 &&
        Math.abs((x - a[0]) * dz - (z - a[1]) * dx) < 0.001 * l
      );
    };
    let seen = 0;
    for (const [j, w] of walls.slice().entries()) {
      if (!on(w.a) || !on(w.b)) continue;
      seen++;
      if (type === "split") {
        // Frame 39: the west half is yellow, the east half has blinds.
        const joint = w.a.map((x, i) => x + 0.518 * (w.b[i] - x));
        walls[j] = { ...w, b: joint, altairGlass: "window" };
        walls.push({ ...w, a: joint, altairFold: "lemon" });
      } else
        walls[j] = ["fold", "navy", "lemon"].includes(type)
          ? { ...w, altairFold: type }
          : { ...w, altairGlass: type };
    }
    if (seen !== count) return null;
  }
  return patch;
}
export function fitPartitions(g, ns, es, galleryBlocks) {
  const positions = new Map(),
    barriers = new Map([[area(218), galleryBlocks]]);
  for (const { edge, original, centre, code, from, to } of fitted) {
    const e = es.get(edge);
    if (
      !e?.eligible ||
      !e.bidirectional ||
      !e.from.endsWith(code) ||
      !e.to.endsWith(code)
    )
      return null;
    const r = ns.get(e.from),
      s = ns.get(e.to);
    if (
      r?.areaId !== from ||
      s?.areaId !== to ||
      r.floorId !== storey ||
      s.floorId !== storey
    )
      return null;
    const mid = r.position.map((x, i) => (x + s.position[i]) / 2);
    if (
      !nearPortal(
        mid,
        original.a.map((x, i) => (x + original.b[i]) / 2),
      )
    )
      return null;
    for (const n of [r, s]) {
      positions.set(
        n.id,
        n.position.map((x, i) => x + centre[i] - mid[i]),
      );
      if (!barriers.has(n.areaId)) barriers.set(n.areaId, []);
    }
  }
  return fitWalkingSurface(g, {
    reason: "altair-partitions",
    positions,
    barriers,
  });
}
