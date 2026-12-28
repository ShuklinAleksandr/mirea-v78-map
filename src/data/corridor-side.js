// The last metre inside the same corridor must provide a clear heading.
// In the map's x,z plane a positive cross product points to the right.
// Do not guess a side from a short snap, a doorway, or a head-on approach.
function wallSide(route, areaId, [nx, nz]) {
  const segment = route.segments.at(-1),
    [x, z] = route.end.point;
  for (let i = segment.points.length - 2; i >= 0; i--) {
    if (segment.nodes[i].areaId !== areaId) break;
    const dx = x - segment.points[i][0],
      dz = z - segment.points[i][1];
    const d = Math.hypot(dx, dz);
    if (d < 1) continue;
    const turn = (dx * nz - dz * nx) / (d * Math.hypot(nx, nz));
    if (Math.abs(turn) > 0.88) return turn > 0 ? "справа" : "слева";
    break;
  }
}

export function adjacentDirections(route, label, atStart, areaId, normal) {
  if (atStart)
    return `Путь из ${label} в коридор не подтверждён. Уточните выход на месте.`;
  const side = wallSide(route, areaId, normal);
  return `По плану ${label} ${side ? side + " по ходу движения" : "рядом с коридором"}. Точное место двери неизвестно.`;
}
