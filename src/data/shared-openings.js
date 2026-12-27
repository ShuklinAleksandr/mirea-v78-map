// Two overlapping SVG symbols describe the same uninterrupted wall
// opening in each of these four cases. Keep both original IDs for graph
// anchors and saved links. Do not combine merely close neighbouring doors.
const groups = [
  [
    "v-78-floor2",
    109,
    115,
    15397,
    15398,
    "9qk",
    "9qq",
    [179.0172, -38.7285],
    [179.962, -38.3861],
  ],
  [
    "v-78-floor2",
    284,
    291,
    15607,
    15608,
    "9vf",
    "9vm",
    [254.1336, 18.1568],
    [254.4079, 17.3543],
  ],
  [
    "v-78-floor3",
    213,
    224,
    19805,
    19806,
    "con",
    "coy",
    [260.8906, -0.5448],
    [261.1678, -1.3658],
  ],
  [
    "v-86-floor2",
    12,
    196,
    3794,
    3795,
    "48e",
    "4ds",
    [-19.3915, 0.9091],
    [-18.4191, 0.911],
  ],
];
export const sharedOpenings = groups.map(([floor, i, j, x, y, s, t, a, b]) => {
  const campus = floor.split("-floor")[0];
  return {
    floor,
    doors: [i, j].map((n) => floor + "-door-" + n),
    edges: [x, y].map((n) => campus + ":edge:" + n),
    sources: [s, t],
    a,
    b,
  };
});
const near = (p, q) => p && q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.0002;
function insideGap({ a, b }, p) {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    x = p[0] - a[0],
    z = p[1] - a[1];
  const t = (x * u + z * v) / (u * u + v * v);
  return (
    t >= -0.0002 && t <= 1.0002 && Math.hypot(x - u * t, z - v * t) < 0.0002
  );
}

export function sharedDoorFrames(walls, doors) {
  let frames = doors;
  for (const g of sharedOpenings) {
    const hits = doors.filter((d) => g.doors.includes(d.id));
    if (hits.length !== 2 || hits[0].id === hits[1].id) continue;
    const [first, second] = hits;
    const endpoints = hits.flatMap((d) => [d.a, d.b]);
    if (
      first.sourceWing !== second.sourceWing ||
      !hits.every(
        (d) =>
          d.source === "source-svg-door-opening" &&
          d.a &&
          d.b &&
          Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) > 0.79,
      ) ||
      !endpoints.every((p) => insideGap(g, p)) ||
      ![g.a, g.b].every(
        (p) =>
          endpoints.some((q) => near(q, p)) &&
          walls.some(
            (w) =>
              w.sourceWing === first.sourceWing &&
              (near(w.a, p) || near(w.b, p)),
          ),
      )
    )
      continue;
    const root = hits.find((d) => d.id === g.doors[0]);
    const gap = { ...root, a: g.a, b: g.b, sharedOpeningIds: g.doors };
    frames = frames.flatMap((d) =>
      d === root ? [gap] : hits.includes(d) ? [] : [d],
    );
  }
  return frames;
}

// A closure at the same opening applies to both parallel door edges.
// Require their original pair of adjoining areas and both projections
// inside the reviewed gap. Adjacency alone is insufficient.
export function sharedDoorClosures(index, blocked) {
  if (!blocked.size) return blocked;
  for (const g of sharedOpenings) {
    if (!g.edges.some((k) => blocked.has(k))) continue;
    const pair = g.edges.map((k) => index.edgesById.get(k));
    let sides;
    if (
      pair.every((e, i) => {
        if (
          e?.kind !== "door" ||
          !e.bidirectional ||
          e.sourceId !== g.sources[i]
        )
          return false;
        const a = index.nodes.get(e.from),
          b = index.nodes.get(e.to);
        if (
          a?.floorId !== g.floor ||
          b?.floorId !== g.floor ||
          a.areaId === b.areaId
        )
          return false;
        if (!sides) sides = [a.areaId, b.areaId];
        const mid = a.position.map((v, j) => (v + b.position[j]) / 2);
        return (
          a.areaId === sides[0] && b.areaId === sides[1] && insideGap(g, mid)
        );
      })
    )
      for (const id of g.edges) blocked.add(id);
  }
  return blocked;
}
