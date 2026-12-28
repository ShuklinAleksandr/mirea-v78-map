// Only the two circulation surfaces from the reviewed plan infill.
// Match a turn and its outgoing edge. The same corner can lead to
// either wing, a stair, or a nearby room in the opposite direction.
function basement(x, z, dx, dz, passage) {
  if (!passage) return;
  if (x === -8.24 && z === -8.02) {
    if (dx < 0) return "от А-001 к А-012";
    if (dz < 0) return "к лестнице у А-001";
  }
  if (x === -9.28 && z === -8.02) {
    if (dz > 0) return "вдоль ряда А-012, А-011, А-010";
    if (dx > 0) return "у А-012, в сторону А-001";
  }
  if (x === -9.28 && z === 5.64) {
    if (dx < 0) return "у А-010 к переходу в корпус Б";
    if (dz < 0) return "из перехода в коридор у А-010";
  }
  if (x === -17.23 && z === 5.64) {
    if (dz > 0) return "на изгибе перехода в сторону корпуса Б";
    if (dx > 0) return "к коридору корпуса А у А-010";
  }
  if (x === -20.99 && z === 12.02) {
    if (dx < 0) return "в сторону лестницы у Б-012";
    if (dz < 0) return "на изгибе перехода в сторону корпуса А";
  }
  if (x === -29.1 && z === 12.02) {
    if (dz < 0) return "к лестничной площадке";
    if (dx > 0) return "к переходу в корпус А";
  }
  if (x === -29.1 && z === 10.3) {
    if (dx < 0) return "от лестницы к коридору корпуса Б";
    if (dz > 0) return "от площадки у Б-012 к переходу";
  }
  if (x === -36.2 && z === 10.3) {
    if (dx > 0) return "у Б-008, к площадке перед переходом";
    if (dz > 0) return "в сторону Б-013";
    if (dz < 0) return "к торцу с Б-010";
  }
}

function gallery(x, z, dx, dz) {
  if (x !== -6.07 && x !== 5.76) return;
  const left = x < 0;
  if (z === -40.61) {
    if (dz > 0)
      return `на галерею. Проём над холлом останется ${left ? "слева" : "справа"}`;
    if (dx < 0)
      return left ? "в коридор к А-220" : "к лестнице со стороны А-210";
    if (dx > 0)
      return left ? "к лестнице со стороны А-220а" : "в коридор к А-210";
  }
  if (z === -19.91) {
    if (dz < 0)
      return `вдоль ограждения к лестнице у ${left ? "А-220а" : "А-210"}`;
    if (Math.abs(dz) < 0.01 && (left ? dx > 0 : dx < 0))
      return "вдоль короткой стороны галереи";
    if (dz > 0) return left ? "с галереи к А-260" : "с галереи к А-201";
  }
}

export function pirogovskayaTurns(route) {
  for (const step of route.steps) {
    if (
      step.kind !== "turn" ||
      (step.floorId !== "mp-1-floor0" && step.floorId !== "mp-1-floor2")
    )
      continue;
    const i = route.graphNodes.findIndex((n) => n.position === step.position);
    if (i < 0) continue;
    const [x, z] = step.position;
    let next = i + 1;
    while (next < route.graphNodes.length && route.edges[next - 1].cost < 1e-6)
      next++;
    const n = route.graphNodes[next];
    if (n?.floorId !== step.floorId) continue;
    const dx = n.position[0] - x,
      dz = n.position[1] - z;
    const cue =
      step.floorId === "mp-1-floor0"
        ? basement(x, z, dx, dz, route.passage)
        : gallery(x, z, dx, dz);
    if (cue) step.text += " " + cue;
  }
}
