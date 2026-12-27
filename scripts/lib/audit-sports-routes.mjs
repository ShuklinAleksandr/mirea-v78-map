import fs from "node:fs";
import path from "node:path";
import {
  SPORTS_HALLS,
  SPORTS_LOBBY,
  sportsHallTitle,
  sportsSupport,
} from "../../src/data/sports-complex.js";
import {
  hallDimensions,
  sportB,
  bayObstacles,
} from "../../src/data/sports-bays.js";
import { toLocal } from "../../src/data/standard-stairs.js";
import { segmentCrossesSurveyInterior as crosses } from "../../src/data/survey-routing.js";
import { HALL_STAIR_EDGE } from "../../src/data/sports-stair.js";
import { SPORTS_EDGE, SPORTS_PLAN } from "../../src/data/sports-passage.js";
import { hasRouteEndpoint } from "../../src/data/route-endpoint-availability.js";

// Verify two cross sections on the actual walking polyline. A name such
// as ":aisle" does not prove that the line passes below the landing
// or that it clears both stair flights in the correct direction.
const obstacles = bayObstacles(sportB, false);
export function throughSportsAisle(segment, entering) {
  if (
    segment.floorId !== SPORTS_PLAN ||
    !segment.nodes.some((n) => n.sportsPassage && n.areaId === SPORTS_LOBBY)
  )
    return false;
  const { width, turn, lip } = hallDimensions;
  const gates = entering ? [turn, lip] : [lip, turn],
    step = entering ? 1 : -1;
  for (let i = 1; i < segment.points.length; i++) {
    const a = segment.points[i - 1],
      b = segment.points[i];
    if (obstacles.some((o) => crosses(a, b, o))) return false;
    const [x0, z0] = toLocal(sportB.frame, a),
      [x1, z1] = toLocal(sportB.frame, b);
    // One long segment can cross both lines. Count a point on a
    // threshold once, when its outgoing edge continues through it.
    while (gates.length) {
      const z = gates[0];
      if ((z - z0) * step < 0 || (z1 - z) * step <= 0) break;
      const u = x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
      if (u <= width || u >= 1 - width) break;
      gates.shift();
    }
  }
  return !gates.length;
}

const csv = (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"';
const table = (rows) =>
  "\ufeff" + rows.map((row) => row.map(csv).join(";")).join("\r\n") + "\r\n";

// Exercise the same worker path and chain/shortcut checks as the full audit.
// Keep both directions, including both alternatives for eligible И trips.
export function auditSportsRoutes(
  places,
  floors,
  auditRow,
  dir = ".native-build/web-sports",
) {
  const entry = (p) =>
    hasRouteEndpoint(
      p,
      p.auditSources.includes("search") ? p : null,
      floors.find((f) => f.id === p.floorId),
    );
  const usable = places.filter(entry);
  const summary = {
    selectable: usable.length,
    search: usable.filter((p) => p.auditSources.includes("search")).length,
    excluded: places.length - usable.length,
    checks: [],
    errors: [],
  };
  const rows = [
    [
      "Откуда",
      "Идентификатор начала",
      "Куда",
      "Идентификатор конца",
      "Результат",
      "Начало линии",
      "Конец линии",
      "Пояснение",
      "Переходы",
      "Вариантов",
    ],
  ];
  for (const [id, title] of Object.entries({
    [SPORTS_LOBBY]: "Спорткомплекс",
    ...SPORTS_HALLS,
  })) {
    const index = places.findIndex((p) => p.id === id);
    if (index < 0 || !entry(places[index]))
      throw Error("Missing destination " + id);
    const others = usable.filter((p) => p.id !== id);
    for (const direction of ["to", "from"]) {
      const counts = {
        id,
        title,
        direction,
        exact: 0,
        partial: 0,
        failed: 0,
        alternatives: 0,
      };
      const collect = (from, to, code, r, error) => {
        const sportEndpoint = direction === "to" ? r?.end : r?.start;
        if (
          !["partial", "exact"].includes(code) ||
          sportEndpoint?.roomId !== id
        ) {
          counts.failed++;
          summary.errors.push({
            from: from.id,
            to: to.id,
            code,
            error: error || r?.message || "Missed sports endpoint",
          });
        } else counts[code]++;
        if (r?.routeOptions?.length > 1) counts.alternatives++;
        rows.push([
          sportsHallTitle(from.id) || from.label,
          from.id,
          sportsHallTitle(to.id) || to.label,
          to.id,
          code === "exact"
            ? "До точки"
            : code === "partial"
              ? "Через ориентир"
              : code,
          r?.start?.label,
          r?.end?.label,
          r?.firstLeg?.message || r?.lastLeg?.message || r?.message || error,
          r?.transitions?.map((t) => t.label).join(" → "),
          r?.routeOptions?.length || Number(Boolean(r?.ok)),
        ]);
      };
      if (direction === "from") auditRow(index, others, collect);
      else
        for (const p of others)
          auditRow(places.indexOf(p), [places[index]], collect);
      summary.checks.push(counts);
    }
  }
  // The straight path to the changing rooms must pass UNDER the landing.
  // A route that climbs to the court then comes back down is not a success.
  const entrance = usable.find((p) => p.id === "v-78--floor-2--9yb");
  const lower = usable.filter(
    (p) =>
      p.floorId === SPORTS_PLAN && (sportsSupport(p) || SPORTS_HALLS[p.id]),
  );
  if (!entrance || !lower.some((p) => p.label === "Раздевалка"))
    throw Error("Missing entrance or changing rooms");
  const viaLobby = [
    [
      "Откуда",
      "Куда",
      "Помещение на плане",
      "Результат",
      "Точка у помещения",
      "Проход под площадкой",
      "Подсказка",
    ],
  ];
  const lobbyCounts = (summary.lowerFloor = {
    rooms: lower.length,
    to: { exact: 0, partial: 0 },
    from: { exact: 0, partial: 0 },
    underpass: 0,
  });
  const collectLower = (from, to, code, r, error) => {
    const entering = from === entrance;
    const place = entering ? to : from;
    const transitions = r?.transitions ?? [];
    const under =
      transitions.filter((t) => t.sourceEdgeId === SPORTS_EDGE).length === 1 &&
      !transitions.some((t) => t.sourceEdgeId === HALL_STAIR_EDGE) &&
      r.segments.some((s) => throughSportsAisle(s, entering));
    const hint = r?.steps?.find((s) => s.text.includes("под площадкой"))?.text;
    if (under && hint && (code === "exact" || code === "partial")) {
      lobbyCounts[entering ? "to" : "from"][code]++;
      lobbyCounts.underpass++;
    } else {
      summary.errors.push({
        from: from.id,
        to: to.id,
        code,
        error: error || r?.message || "Missing underpass or direction",
      });
    }
    viaLobby.push([
      from.label,
      to.label,
      place.id,
      code === "exact"
        ? "До точки"
        : code === "partial"
          ? "Через ориентир"
          : code,
      entering ? r?.end?.label : r?.start?.label,
      under ? "Да" : "Нет",
      hint,
    ]);
  };
  auditRow(places.indexOf(entrance), lower, collectLower);
  for (const p of lower) auditRow(places.indexOf(p), [entrance], collectLower);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "sports-routes.csv"), table(rows));
  fs.writeFileSync(path.join(dir, "sports-lower-floor.csv"), table(viaLobby));
  fs.writeFileSync(
    path.join(dir, "sports-summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  console.table(summary.checks);
  console.log("Lower floor", lobbyCounts);
  if (summary.errors.length)
    throw Error(
      summary.errors.length + " failures, see " + dir + "/sports-summary.json",
    );
}
