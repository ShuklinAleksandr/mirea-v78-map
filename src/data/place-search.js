import { distinctStairLandings } from "./stair-search.js";
import {
  hasUnmarkedDoor,
  numberedDestinations,
  numberedRank,
} from "./numbered-rooms.js";
import { toiletPlan } from "./toilet-plans.js";
export const PLACE_CATEGORIES = [
  {
    id: "cafeteria",
    label: "Еда",
    terms: "столовая столовые кафе еда буфет буфеты поесть перекусить кофе",
  },
  {
    id: "toilet",
    label: "Туалеты",
    terms: "туалет туалеты санузел санузлы уборная уборные wc",
  },
  { id: "cloakroom", label: "Гардероб", terms: "гардероб гардеробы одежда" },
  { id: "medical", label: "Медпункт", terms: "медпункт врач помощь" },
  { id: "entrance", label: "Входы", terms: "вход входы выход выходы" },
];

export const PLACE_CATEGORY_COLORS = {
  cafeteria: "#f1bc72",
  medical: "#ef9a99",
  toilet: "#baabed",
  cloakroom: "#89c7d6",
  entrance: "#a0d699",
};

export const normalizePlaceQuery = (value) =>
  String(value || "")
    .toLocaleLowerCase("ru")
    // Drop a spoken room prefix only before a number, including wing names.
    .replace(
      /^\s*(?:аудитори[яю]|кабинет|ауд\.?|каб\.?)\s*(?:№\s*)?(?=(?:[а-яa-z]{1,2}[\s‐‑−–—._-]*)?\d)/u,
      "",
    )
    .replace(/[\s‐‑−–—·._-]/g, "")
    .replace(
      /[abceghkmoptxy]/g,
      (letter) =>
        ({
          a: "а",
          b: "в",
          c: "с",
          e: "е",
          g: "г",
          h: "н",
          k: "к",
          m: "м",
          o: "о",
          p: "р",
          t: "т",
          x: "х",
          y: "у",
        })[letter],
    );

// Keep typo recovery local to long sports terms. Never approximate a room
// number, or silently change the target chosen from the results.
const sportTerms = [
  "спорткомплекс",
  "спортивныйкомплекс",
  "спортзал",
  "спортивныйзал",
];
function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length
      ? a.slice(i + 1) === b.slice(i)
      : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
function sportsQuery(key) {
  const name = key
    .replace(/^(?:до|к|в)(?=спорт)/u, "")
    .replace(/^спортивн(?:ого|ому|ом)/u, "спортивный")
    .replace(/(комплекс|зал)(?:а|у|е|ом|ы)?(?:в78|мирэа)?$/u, "$1");
  if (name.length < 7 || /[0-9]/u.test(name)) return key;
  return sportTerms.find((t) => oneEdit(name, t)) || key;
}

export const foodBrand = (value) =>
  /(?:unifood|унифуд|юнифуд)/iu.test(String(value || ""));
const nearbyWords = new Set([
  "рядом",
  "поблизости",
  "ближайший",
  "ближайшая",
  "ближайшее",
  "ближайшие",
  "где",
  "найти",
  "найди",
  "покажи",
  "мне",
  "к",
  "ко",
  "со",
  "мной",
  "сейчас",
]);

function searchWords(query, keepK = false) {
  return String(query || "")
    .toLocaleLowerCase("ru")
    .split(/[\s!?.,:;]+/u)
    .filter(
      (word) => word && (!nearbyWords.has(word) || (keepK && word === "к")),
    );
}

// A nearby ATM can be part of a food stop's name. It is not the stop itself.
export function atmQuery(query) {
  return /^(?:банкоматы?|atm)$/u.test(searchWords(query).join(" "));
}

// Separate queries for an actual machine from "банкомат", "кафедра" and
// "автоматизация". A request for coffee can also be met by a café.
export function vendingQuery(query) {
  const phrase = searchWords(query).join(" ");
  return [
    /^автомат(?:ы|а|ов)?(?: (?:с )?(?:ед(?:а|ой)|кофе|сн[еэ]ками|напитками|сладостями|водой))?$/u,
    /^(?:вендингов|сн[еэ]ков|кофейн|торгов)(?:ый|ые) автомат(?:ы)?$/u,
    /^(?:вендинг|сн[еэ]к(?:и|ов)?|кофеавтомат(?:ы)?|vending(?: machines?)?)$/u,
  ].some((pattern) => pattern.test(phrase));
}

/** A named food kiosk may be a point or a room in the source. Its existing
 * record is grouped with food; this never invents a kiosk or changes the map. */
export function placeCategory(room) {
  return room?.kind === "cafeteria" ||
    room?.kind === "vending" ||
    foodBrand(room?.label)
    ? "cafeteria"
    : room?.kind;
}

// A single М or Ж can be a room prefix. Only recognise it alongside WC.
function toiletQualifier(query) {
  const words = searchWords(query);
  if (!words.length || words.length > 2) return null;
  const qualifiers = words.filter(
    (word) =>
      !/^(?:wc|туалет(?:ы|а)?|сануз(?:ел|лы)|уборн(?:ая|ые))$/u.test(word),
  );
  if (qualifiers.length !== 1) return null;
  const name = qualifiers[0];
  if (/^мужск(?:ой|ая|ие|ого)$/u.test(name)) return "М";
  if (/^женск(?:ий|ая|ие|ого)$/u.test(name)) return "Ж";
  if (words.length === 1) return null;
  if (/^[мm]$/u.test(name)) return "М";
  if (name === "ж") return "Ж";
  return /^м\/?ж$/u.test(name) ? "МЖ" : null;
}

export function categoryForPlaceQuery(query) {
  if (foodBrand(query) || vendingQuery(query)) return "cafeteria";
  if (toiletQualifier(query)) return "toilet";
  const words = searchWords(query);
  if (words.length !== 1) return null;
  const q = normalizePlaceQuery(words[0]);
  if (!q) return null;
  return (
    PLACE_CATEGORIES.find((item) =>
      item.terms.split(" ").some((term) => {
        const normalized = normalizePlaceQuery(term);
        return normalized === q || (q.length >= 3 && normalized.startsWith(q));
      }),
    )?.id || null
  );
}

// A full facility name such as "Туалет Ж" still requests its map labels,
// while the results themselves retain the qualifier supplied by the user.
export function requestedMapCategory(query, category) {
  return (
    category ||
    categoryForPlaceQuery(query) ||
    (/^(?:туалет|уборная|санузел|wc)\s/iu.test(String(query || "").trim())
      ? "toilet"
      : null)
  );
}

export function stairQuery(query) {
  return /^лестниц(?:а|ы|у)?$/u.test(searchWords(query).join(" "));
}

export function towerStairQuery(query) {
  const words = normalizePlaceQuery(searchWords(query, true).join(" "));
  const match = words.match(
    /^(?:лестниц[аыу]?(?:корпус[ае]?)?([костлм])|([костлм])лестниц[аыу]?)$/u,
  );
  return (match?.[1] || match?.[2])?.toLocaleUpperCase("ru");
}

export function siteStairQuery(query) {
  return /^(?:лестниц[аыу]?(?:у|к|из|с|между|в)?(?:[клмр]\d|строен|86с2|переход|турникет|альтаир)|нижнийпереход|переход[кв](?:строени|м$))/u.test(
    normalizePlaceQuery(query),
  );
}

export function localStairQuery(query) {
  const phrase = normalizePlaceQuery(searchWords(query, true).join(" "));
  const match = phrase.match(/^лестниц[аыу]?(?:к|у)?к([2-8])$/u);
  return match && "лестницак" + match[1];
}

// A room may display its purpose before its number. Match its original
// number before a longer neighbour (Л-036 precedes Л-036.1).
export function exactPlaceName(place, key) {
  if (!key) return 0;
  if (
    (place.roomId || place.id) === "v-78--floor-1--6kk" &&
    ["спортзал", "спортивныйзал"].includes(sportsQuery(key))
  )
    return 3;
  if (normalizePlaceQuery(place.label) === key) return 2;
  if (
    place.kind === "entrance" &&
    place.label === "Спорткомплекс" &&
    ["спорт", "спорткомплекс", "спортивныйкомплекс"].includes(sportsQuery(key))
  )
    return 2;
  // Prefer existing names and observed classroom signs when an inventory
  // lists additional rooms under the same topic. Keep all exact matches
  // in the suggestion list, including rooms from the inventory.
  if (!place.searchAliases?.length) return 0;
  if (place.searchAliases.some((alias) => normalizePlaceQuery(alias) === key))
    return place.placeEvidence?.inventoryRows ? 0.5 : 1;
  if (
    place.placeEvidence?.scene &&
    !/\d/u.test(key) &&
    /\d/u.test(place.label)
  ) {
    // A qualified sign is stronger than an inventory alias, but weaker
    // than a whole existing name (e.g. 244 before “... 242”).
    const qualified = key + normalizePlaceQuery(place.label);
    if (
      place.searchAliases.some(
        (alias) => normalizePlaceQuery(alias) === qualified,
      )
    )
      return 0.75;
  }
  return 0;
}

// A short fragment may match hundreds of rooms. Keep that list bounded, but
// never cut a category or a run of exact names short on the upper floors.
export function placeSuggestions(matches, query, limit) {
  if (
    matches.length <= limit ||
    requestedMapCategory(query) ||
    stairQuery(query)
  )
    return matches;
  const key = normalizePlaceQuery(query);
  let end = limit;
  while (key && end < matches.length && exactPlaceName(matches[end], key))
    end++;
  return matches.slice(0, end);
}

export function findPlaces(
  records,
  { query = "", category = null, floorId } = {},
) {
  const raw = normalizePlaceQuery(query);
  const corrected = sportsQuery(raw);
  const queryCategory = categoryForPlaceQuery(query);
  const brand = foodBrand(query);
  const toilet = queryCategory === "toilet" && toiletQualifier(query);
  const stairsOnly = stairQuery(query);
  const tower = towerStairQuery(query);
  const local = localStairQuery(query);
  const machinesOnly = vendingQuery(query);
  const atmOnly = atmQuery(query);
  const venueOnly = /^(?:столов(?:ая|ые)|кафе|буфет(?:ы)?)$/u.test(
    searchWords(query).join(" "),
  );
  const matches = numberedDestinations(records).filter((room) => {
    const q = room.campusId === "v-78" ? corrected : raw;
    const kind = placeCategory(room);
    if (category && kind !== category) return false;
    if (!q) return Boolean(category);
    // Brand searches must not relabel every cafeteria as Unifood.
    if (brand)
      return foodBrand(room.label) || room.searchAliases?.some(foodBrand);
    if (tower && room.campusId === "v-86")
      return room.kind === "stairs" && room.building === tower;
    if (local && room.campusId === "v-86")
      return (
        room.kind === "stairs" &&
        room.searchAliases?.some((a) => normalizePlaceQuery(a) === local)
      );
    if (stairsOnly) return room.kind === "stairs";
    if (machinesOnly) return room.kind === "vending";
    if (atmOnly) return room.kind === "atm";
    if (toilet) {
      if (kind !== "toilet") return false;
      const designation =
        toiletPlan(room)?.type ?? room.label?.match(/\s(МЖ|Ж|М)$/u)?.[1];
      return designation === toilet || designation === "МЖ";
    }
    if (venueOnly && room.kind === "vending") return false;
    if (queryCategory) return kind === queryCategory;
    const terms = PLACE_CATEGORIES.find((item) => item.id === kind)?.terms;
    return (
      normalizePlaceQuery(room.label).includes(q) ||
      // A printed number can be a two-character exact alias (№2).
      // Never strip № globally. 3 and №3 are different rooms on Stromynka.
      ((q.length >= 3 || /^(?:№\d|[vв]к)$/u.test(q)) &&
        room.searchAliases?.some((alias) =>
          q.length < 3
            ? normalizePlaceQuery(alias) === q
            : normalizePlaceQuery(alias).startsWith(q),
        )) ||
      terms?.split(" ").some((term) => normalizePlaceQuery(term).includes(q))
    );
  });
  return distinctStairLandings(matches).sort(
    (a, b) =>
      exactPlaceName(b, b.campusId === "v-78" ? corrected : raw) -
        exactPlaceName(a, a.campusId === "v-78" ? corrected : raw) ||
      (b.floorId === floorId) - (a.floorId === floorId) ||
      Number(a.routingStatus === "display-only-no-source-transition") -
        Number(b.routingStatus === "display-only-no-source-transition") ||
      String(a.label).localeCompare(String(b.label), "ru", {
        numeric: true,
      }) ||
      Number(hasUnmarkedDoor(a)) - Number(hasUnmarkedDoor(b)) ||
      (a.lockerOrder || 0) - (b.lockerOrder || 0) ||
      numberedRank(a) - numberedRank(b),
  );
}
