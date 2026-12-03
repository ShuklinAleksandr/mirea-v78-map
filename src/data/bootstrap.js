import { indoorCampusIds } from "./campus-directory.js";
import { getJSON } from "./client.js";

const OPTIONAL = [
  ["photos", "/data/photo-index.json", { images: [] }],
  ["exterior", "/data/exterior-shells.json", { campuses: {} }],
  ["nearbyRoads", "/data/exterior-context.json", []],
  ["facadeStyle", "/data/facade-style.json", {}],
  ["hall", "/data/exterior-hall.json", null],
  ["special", "/data/exterior-special.json", null],
];

const record = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const point = (value) =>
  Array.isArray(value) &&
  value.length >= 2 &&
  value.slice(0, 2).every(Number.isFinite);
const ring = (value) =>
  Array.isArray(value) && value.length >= 3 && value.every(point);
const polygon = (value) =>
  record(value) &&
  ring(value.points) &&
  (value.holes == null ||
    (Array.isArray(value.holes) && value.holes.every(ring)));

function validGrounds(data) {
  const rows = (list, size) =>
    Array.isArray(list) &&
    list.every(
      (row) =>
        Array.isArray(row) && row.length === size && row.every(Number.isFinite),
    );
  if (!polygon(data?.gate) || !rows(data.trees, 3) || !rows(data.spaces, 4))
    return false;
  const gate = data.gate.points;
  const heights = gate.map((p) => p[1]);
  const middle = (Math.min(...heights) + Math.max(...heights)) / 2;
  const front = gate.filter((p) => p[1] < middle);
  return (
    front.length >= 2 &&
    front.some((p) => p[0] !== front[0][0]) &&
    data.trees.every(([, , s]) => s > 0) &&
    data.spaces.every(([, , , c]) => Number.isInteger(c) && c >= -1 && c < 7) &&
    ["lawn", "streets", "parking", "paths"].every(
      (k) =>
        Array.isArray(data.surfaces?.[k]) && data.surfaces[k].every(polygon),
    )
  );
}

function validOptional(key, value) {
  if (key === "photos")
    return (
      Array.isArray(value) ||
      (record(value) &&
        (Array.isArray(value.photos) || Array.isArray(value.images)))
    );
  if (!record(value)) return false;
  if (key === "exterior")
    return (
      record(value.campuses) &&
      Object.values(value.campuses).every(
        (campus) =>
          record(campus) &&
          Array.isArray(campus.displayShells || campus.shells) &&
          (campus.displayShells || campus.shells).every(
            (shell) =>
              polygon(shell) &&
              Number.isFinite(shell.height) &&
              shell.height > 0 &&
              (shell.base == null || Number.isFinite(shell.base)),
          ) &&
          Array.isArray(campus.displayFacadeBands || campus.facadeBands),
      )
    );
  if (key === "hall")
    return (
      typeof value.campusId === "string" &&
      polygon(value.lowPolygon) &&
      (value.volumePolygons == null ||
        (Array.isArray(value.volumePolygons) &&
          value.volumePolygons.every(polygon)))
    );
  if (key === "nearbyRoads")
    return value.campusId === "v-78" && Array.isArray(value.roads);
  if (key === "special")
    return typeof value.campusId === "string" && Array.isArray(value.features);
  return value.roofFeatures == null || Array.isArray(value.roofFeatures);
}

function boundedLoad(load, url, timeoutMs, signal) {
  return new Promise((resolve, reject) => {
    let finished = false;
    const finish = (settle, value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      settle(value);
    };
    const cancel = () => finish(reject, new Error("Startup cancelled"));
    const timer = setTimeout(
      () => finish(reject, new Error("Optional asset timed out")),
      timeoutMs,
    );
    signal.addEventListener("abort", cancel, { once: true });
    Promise.resolve()
      .then(() => load(url))
      .then(
        (value) => finish(resolve, value),
        (error) => finish(reject, error),
      );
  });
}

/** Optional imagery and facade details must never disable the indoor map. */
export async function loadBootstrapData(
  load = getJSON,
  { optionalTimeoutMs = 4000 } = {},
) {
  if (!Number.isFinite(optionalTimeoutMs) || optionalTimeoutMs < 0)
    throw new RangeError(
      "optionalTimeoutMs must be a nonnegative finite number",
    );
  const optionalController = new AbortController();
  try {
    const optional = Promise.all(
      OPTIONAL.map(async ([key, url, fallback]) => {
        try {
          const value = await boundedLoad(
            load,
            url,
            optionalTimeoutMs,
            optionalController.signal,
          );
          if (!validOptional(key, value))
            throw new Error("Invalid optional asset");
          return key === "nearbyRoads"
            ? {
                key,
                value: value.roads,
                grounds: validGrounds(value.grounds) ? value.grounds : null,
              }
            : { key, value };
        } catch {
          return { key, value: fallback, unavailable: true };
        }
      }),
    );
    const [sourceManifest, sourceSearch, assumptions] = await Promise.all([
      load("/data/manifest.json"),
      load("/data/search-index.json"),
      load("/data/assumptions.json"),
    ]);
    const campus = sourceManifest.campuses?.find((c) => c.id === "v-78");
    if (!campus?.floors?.length)
      throw new Error("В данных карты отсутствует площадка Вернадского, 78.");
    if (
      !Number.isFinite(assumptions.floorHeight) ||
      assumptions.floorHeight <= 0 ||
      !Number.isFinite(assumptions.wallHeight) ||
      assumptions.wallHeight <= 0
    )
      throw new Error("Параметры модели повреждены. Повторите загрузку карты.");
    const records = Array.isArray(sourceSearch)
      ? sourceSearch
      : sourceSearch.rooms;
    if (!Array.isArray(records))
      throw new Error("Каталог помещений повреждён. Повторите загрузку карты.");
    const campuses = sourceManifest.campuses.filter(
      (entry) => indoorCampusIds.includes(entry.id) && entry.floors?.length,
    );
    const floorCampuses = new Map(
      campuses.flatMap((entry) =>
        entry.floors.map((floor) => [floor.id, entry.id]),
      ),
    );
    const extra = await optional;
    return {
      manifest: { ...sourceManifest, campuses },
      search: records.filter(
        (room) =>
          floorCampuses.has(room.floorId) &&
          floorCampuses.get(room.floorId) === room.campusId,
      ),
      assumptions,
      campusGrounds: extra.find((item) => item.key === "nearbyRoads")?.grounds,
      ...Object.fromEntries(extra.map(({ key, value }) => [key, value])),
      unavailable: extra
        .filter((item) => item.unavailable)
        .map((item) => item.key),
    };
  } finally {
    // Also clears optional deadlines when essential data fails first.
    optionalController.abort();
  }
}
