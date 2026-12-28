// On MP-1 only a printed approach which branches off the actual walk
// can be a landmark. Distances below are drawing units. Never connect
// the route to a classroom or use a nearby room centre as a sign.
import drawings from "./pirogovskaya-navigation.json" with { type: "json" };
// Routing geometry hashes differ from the raw SVG hashes. Check the
// latter against the actual floor files in the survey regression.
const geometry = {
  "mp-1-floor0":
    "0334f1322a66fea3d3589059167874e159beb5e8ffb45b100d546fe382104b57",
  "mp-1-floor1":
    "fade8f3e0ee225516c5a4cd24d451109d0e41255ec4660c5e9a9f4ba85fb40fa",
  "mp-1-floor2":
    "9903b344e60510240bfe5f1702ae781325655f2c6b78c2e6f9ae13158fc60d4a",
  "mp-1-floor3":
    "23a6294b961413ceace24018aac722602848969a968d6c221a6061ea70ea163a",
  "mp-1-floor4":
    "f2280dffef4ddcfc4a0e3a4971c0fc2169b2c9f430f818107e6010e24ea0122d",
  "mp-1-floor5":
    "3b3d7264f750a1f1e7a0581f8279071bd06f731101fd95a59fbee4b6e4eccc2d",
};
const cache = new WeakMap();
const same = (a, b) => a?.length === 2 && a[0] === b[0] && a[1] === b[1];
const numbered = /^[АБ]-\d{2,3}[а-я]?$/u;
function signposts(g) {
  if (
    g?.campusId !== "mp-1" ||
    g.units !== "map-units" ||
    g.source?.thresholdsSha256 !==
      "57c9001e2070326cc0c795c164c3d4f5d09e527add0c8787731c24592c1afdf3" ||
    g.source.approachesSha256 !==
      "9bf23878d1120739d8a56ccfccf85aa037a27e4a0ce97d37c761f052e390b56e"
  )
    return;
  if (cache.has(g)) return cache.get(g);
  const points = new Map(g.nodes.map((n) => [n.id, n]));
  const links = new Map();
  for (const e of g.edges)
    if (e.printedApproach) {
      if (!links.has(e.sourceId)) links.set(e.sourceId, []);
      links.get(e.sourceId).push(e);
    }
  const signs = new Map(),
    landings = new Map();
  for (const [floorId, f] of Object.entries(drawings)) {
    if (
      !geometry[floorId] ||
      geometry[floorId] !== g.source.geometrySha256?.[floorId]
    )
      continue;
    for (const { roomId, stroke, point, stop } of f.thresholds || []) {
      const room = g.rooms[roomId];
      const mark = room?.thresholds?.find((m) => m.stroke === stroke);
      const n = points.get(mark?.nodeId);
      if (
        !n ||
        n.kind !== "waypoint" ||
        !same(n.position, stop) ||
        !same(point, mark.point) ||
        n.floorId !== floorId ||
        room.floorId !== floorId ||
        room.building !== n.building ||
        room.endpointKind !== "schematic-approach" ||
        !numbered.test(room.label)
      )
        continue;
      // Some strokes have a bend before the threshold. Only use direct
      // branches (or a stop that is already on the through corridor).
      const branch = links.get(stroke);
      if (
        branch &&
        (branch.length !== 1 ||
          branch[0].to !== n.id ||
          !branch[0].eligible ||
          !branch[0].bidirectional ||
          branch[0].kind !== "corridor" ||
          branch[0].ephemeral)
      )
        continue;
      if (!branch && n.id.includes(":threshold")) continue;
      const at = branch ? points.get(branch[0].from) : n;
      if (
        !at ||
        at.floorId !== floorId ||
        n.areaId !== at.areaId ||
        at.building !== room.building ||
        at.kind !== "waypoint" ||
        at.id.includes(":joint")
      )
        continue;
      const [x, z] = at.position;
      if (Math.hypot(point[0] - x, point[1] - z) > 3) continue;
      if (
        branch &&
        Math.abs(Math.hypot(x - stop[0], z - stop[1]) - branch[0].cost) > 1e-5
      )
        continue;
      const record = {
        roomId,
        stroke,
        label: room.label,
        nodeId: at.id,
        thresholdId: n.id,
        position: at.position,
        point,
      };
      // A shared junction does not identify a unique side room.
      signs.set(at.id, signs.has(at.id) ? null : record);
    }
  }
  for (const [roomId, p] of Object.entries(g.rooms)) {
    if (p.endpointKind !== "schematic-stairs") continue;
    const n = points.get(p.nodeId);
    if (
      n?.kind === "landing" &&
      n.floorId === p.floorId &&
      n.building === p.building &&
      n.shaftId === p.shaftId &&
      numbered.test(n.landmark) &&
      p.label === "Лестница у " + n.landmark &&
      geometry[n.floorId] &&
      geometry[n.floorId] === g.source.geometrySha256?.[n.floorId]
    )
      landings.set(n.id, {
        roomId,
        label: n.landmark,
        nodeId: n.id,
        position: n.position,
      });
  }
  const result = { signs, landings };
  cache.set(g, result);
  return result;
}

// Determine the side using the direction along the corridor, never
// the final short turn towards its wall. Skip oblique branches.
function abeam(signs, n, previous) {
  const sign = signs.get(n.id);
  if (
    !sign ||
    !same(n.position, sign.position) ||
    previous.floorId !== n.floorId
  )
    return;
  const [x, z] = n.position;
  const dx = x - previous.position[0],
    dz = z - previous.position[1];
  if (Math.hypot(dx, dz) < 0.1) return;
  const tx = sign.point[0] - x,
    tz = sign.point[1] - z;
  const cross = dx * tz - dz * tx;
  if (Math.abs(cross) <= 1.6 * Math.abs(dx * tx + dz * tz)) return;
  return { ...sign, side: cross > 0 ? "справа" : "слева" };
}

export function pirogovskayaSignposts(route, g) {
  const index = signposts(g);
  if (!index || route.sharedApproach) return route;
  const { signs, landings } = index;
  const path = route.graphNodes;
  const bends = new Set(
    route.steps
      .filter((s) => s.kind === "turn" || s.kind === "passage")
      .map((s) => s.position),
  );
  for (const step of route.steps) {
    if (
      step.kind !== "turn" ||
      !/^Поверните (?:направо|налево)$/u.test(step.text)
    )
      continue;
    const i = path.findIndex(
      (n) => n.position === step.position && n.floorId === step.floorId,
    );
    if (i < 0) continue;
    for (let j = i + 1; j < path.length; j++) {
      const n = path[j];
      if (n.floorId !== step.floorId || bends.has(n.position)) break;
      const landing = landings.get(n.id);
      if (
        landing &&
        same(n.position, landing.position) &&
        route.edges[j]?.kind === "stairs" &&
        route.edges[j].eligible
      ) {
        step.text += " к лестнице у " + landing.label;
        step.planCue = landing;
        break;
      }
      const door = signs.get(n.id);
      if (
        door &&
        same(n.position, door.position) &&
        door.thresholdId === path.at(-1).id &&
        (door.roomId === route.end.roomId ||
          door.roomId === route.lastLeg?.viaRoomId)
      ) {
        step.text += " в сторону " + door.label;
        step.planCue = door;
        break;
      }
      const sign = abeam(signs, n, path[j - 1]);
      if (
        !sign ||
        [
          route.start.roomId,
          route.end.roomId,
          route.firstLeg?.viaRoomId,
          route.lastLeg?.viaRoomId,
        ].includes(sign.roomId)
      )
        continue;
      step.text += ". По схеме дальше " + sign.side + " — " + sign.label;
      step.planCue = sign;
      break;
    }
  }
  return route;
}

// For a long straight leg, bind the instruction to the travelled length
// within this visit. A parallel corridor, or a later visit to the same floor,
// cannot contribute a landmark. The VR gallery has its own instructions.
export function pirogovskayaCheckpoint(step, route, g) {
  const part = route.segments?.[step.checkpoint?.sectionIndex];
  const index = signposts(g);
  if (
    !index ||
    part?.floorId !== step.floorId ||
    !part.nodes?.length ||
    route.sharedApproach
  )
    return step;
  const skip = new Set([
    route.start.roomId,
    route.end.roomId,
    route.firstLeg?.viaRoomId,
    route.lastLeg?.viaRoomId,
  ]);
  let best,
    nearest = 2.5,
    distance = 0;
  for (let i = 1; i < part.nodes.length - 1; i++) {
    const n = part.nodes[i],
      prior = part.nodes[i - 1];
    distance += Math.hypot(
      n.position[0] - prior.position[0],
      n.position[1] - prior.position[1],
    );
    const gap = Math.abs(step.checkpoint.distance - distance);
    if (gap >= nearest) continue;
    const sign = abeam(index.signs, n, prior);
    if (
      !sign ||
      skip.has(sign.roomId) ||
      route.steps.some((s) => s.planCue?.roomId === sign.roomId)
    )
      continue;
    best = sign;
    nearest = gap;
  }
  if (!best) return step;
  return {
    ...step,
    text: "Продолжайте прямо. По схеме " + best.side + " — " + best.label,
    planCue: best,
  };
}
