import { sportsSupport } from "../data/sports-complex.js";
import { landmarkKit } from "./landmark-kit.js";
import { pointInLocationPolygon } from "../location.js";
import {
  assemblyHall,
  localFrame,
  withContactShadows,
  tileFinish,
  table,
  chair,
  porcelain,
  cornflower,
  maple,
} from "./interior-furniture.js";
import { stromynkaInterior } from "./stromynka-interior.js";
import { pirogovskayaInterior, labBench } from "./pirogovskaya-interior.js";
import { vernadsky78Interior } from "./vernadsky78-interior.js";
import { createV86Interior } from "./vernadsky86-interior.js";

// Derive a conservative rectangle in the room's own axes. The continuous
// aisle through its centre stays empty even in a long, skewed teaching wing.
// Rooms with angled partitions, shafts and small offices keep the plain plan.
export function studySpace(p) {
  if (
    sportsSupport(p) ||
    p.kind !== "room" ||
    !p.center ||
    !p.points?.length ||
    p.holes?.length
  )
    return null;
  // The student and trade union offices are not lecture rooms.
  if (p.id?.startsWith("s-20--floor-3--") && ["401", "411"].includes(p.label))
    return null;
  const lab = /^Лаборатория /iu.test(p.label);
  if (!lab && !/^[А-Я]*[- ]?\d{2,3}[а-я]?(, [А-Я]+-\d{2,3})?$/u.test(p.label))
    return null;
  let max = 0,
    angle = 0,
    area = 0;
  for (let i = 0; i < p.points.length; i++) {
    const [x, z] = p.points[i],
      [u, v] = p.points[(i + 1) % p.points.length];
    const length = Math.hypot(u - x, v - z);
    if (length > max) {
      max = length;
      angle = Math.atan2(u - x, v - z);
    }
    area += x * v - u * z;
  }
  if (Math.abs(area) / 2 < 34 || max < 4.4) return null;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const [x, z] = p.center;
  const local = p.points.map(([u, v]) => [
    (u - x) * c - (v - z) * s,
    (u - x) * s + (v - z) * c,
  ]);
  const xs = local.map((a) => a[0]),
    zs = local.map((a) => a[1]);
  const w = 2 * Math.min(-Math.min(...xs), Math.max(...xs)),
    d = 2 * Math.min(-Math.min(...zs), Math.max(...zs));
  if (
    w < 4.65 ||
    d < 5.88 ||
    w > 21 ||
    d > 26 ||
    Math.abs(area) / 2 < w * d * 0.949
  )
    return null;
  const rows = Math.min(4, Math.floor((d - 2) / 1.522));
  if (rows < 2) return null;
  const compact = w < 5.74;
  const offset = compact ? w * 0.274 : Math.min(w * 0.285, 2.726);
  const depth = (rows - 1) * 0.761 + 0.83;
  for (const u of [-offset - 0.91, offset + 0.91])
    for (const v of [-depth, depth]) {
      if (!pointInLocationPolygon([x + c * u + s * v, z - s * u + c * v], p))
        return null;
    }
  if (
    local.some(([u, v]) => Math.abs(u) < offset + 0.91 && Math.abs(v) < depth)
  )
    return null;
  return { x, z, angle, rows, offset, depth, lab, compact };
}

function desks(kit, p, layout) {
  const { x, z, angle, rows, offset, lab } = layout;
  const room = localFrame(kit, x, z, angle);
  if (lab || (p.id.startsWith("mp-1-") && rows === 4 && !layout.compact)) {
    for (const side of [-1, 1]) labBench(room, side * offset, 0, Math.PI / 2);
    return;
  }
  const warm = p.id.startsWith("s-20-") || p.id.startsWith("mp-1-");
  for (const side of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const v = (i - (rows - 1) / 2) * 1.522;
      const u = side * offset;
      table(
        room,
        u,
        v - 0.167,
        layout.compact ? 1.12 : 1.42,
        0.619,
        warm ? porcelain : maple,
      );
      for (const dx of layout.compact ? [-0.278, 0.278] : [-0.358, 0.358])
        chair(
          room,
          u + dx,
          v + 0.298,
          0,
          warm && (i + side + 1) % 2 ? 0xc07546 : cornflower,
        );
    }
  }
}

export function createCampusInterior(
  floor,
  flatGeometry,
  shapes = floor.polygons,
) {
  const id = floor.id?.split("-floor")[0];
  if (!["s-20", "mp-1", "v-78", "v-86"].includes(id)) return null;
  const kit = withContactShadows(
    landmarkKit("Ориентиры и обстановка · " + id, 0.14),
  );
  const areas = new Map(floor.polygons.map((p, i) => [p.id, shapes[i]]));
  const finishes = [];
  const tile = (ids, options) => {
    const surface = tileFinish(
      ids.map((i) => areas.get(i)).filter(Boolean),
      flatGeometry,
      options,
    );
    if (surface) {
      surface.position.y = -0.14;
      finishes.push(surface);
    }
  };
  if (id === "s-20") stromynkaInterior(kit, areas, floor, tile);
  if (id === "mp-1") pirogovskayaInterior(kit, areas, floor, tile);
  if (id === "v-78") vernadsky78Interior(kit, areas, floor, tile);
  if (areas.has("v-86--floor-4--4gb"))
    assemblyHall(kit, 1.88, 70.328, 18, 9, 10);
  const rooms = [];
  for (const p of floor.polygons) {
    if (
      id === "mp-1" &&
      floor.id === "mp-1-floor2" &&
      ["А-61", "А-63"].includes(p.label)
    )
      continue;
    const shape = areas.get(p.id);
    if (shape?.holes?.length) continue;
    const layout = studySpace(p);
    if (!layout) continue;
    desks(kit, p, layout);
    rooms.push(p.id);
  }
  // Pool the small lobby fixtures with the other furniture. Separate
  // surfaces and seasonal groups still keep independent visibility.
  const v86 =
    id === "v-86" ? createV86Interior(floor, flatGeometry, kit) : null;
  const group = kit.finish();
  for (const finish of finishes) group.add(finish);
  if (v86?.children.length) group.add(v86);
  group.userData = {
    approximate: true,
    roomIds: rooms,
    furnitureStatus: "schematic-arrangement-not-surveyed",
    routingStatus: "display-only",
  };
  return group.children.length ? group : null;
}
