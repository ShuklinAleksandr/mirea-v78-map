import { suggestionSubject } from "../data/room-subjects.js";
import { areaSurvey } from "./area-surveys.js";
import { areaGuide } from "../data/area-guides.js";
import { icon } from "./icons.js";
import { $, escape } from "./dom.js";
import { stairSearchRecords } from "../data/stair-search.js";
import {
  findPlaces,
  foodBrand,
  stairQuery,
  towerStairQuery,
  localStairQuery,
  siteStairQuery,
  placeSuggestions,
  vendingQuery,
  PLACE_CATEGORIES,
  categoryForPlaceQuery,
  placeCategory,
  requestedMapCategory,
} from "../data/place-search.js";
import { placeLocation, presentPlaceIdentity } from "../data/place-location.js";
import {
  nearbyFallback as rankNearbyPlaces,
  nearbyDistanceLabel,
  canRankNearbyRoutes,
} from "../data/nearby-results.js";
import placeLandmarks from "../data/place-landmarks.json" with { type: "json" };
import { isNextInterface } from "./variant.js";
import { findNextPlaces } from "../data/next-place-search.js";

export function bindSearch({
  state,
  navigateRoom,
  onOpen,
  onShowMap,
  onShowArea,
  onFinishEditing,
  onLabelCategoryChange,
  onLocate,
  getPosition,
}) {
  const nextInterface = isNextInterface();
  const interfaceMode = nextInterface ? "next" : "classic";
  let category = null,
    expanded = false,
    revision = 0,
    worker = null;
  const pending = new Map();
  const placeList = document.createElement("div");
  placeList.id = "search-options";
  placeList.setAttribute("role", "listbox");
  placeList.setAttribute("aria-label", "Найденные места");
  $("#results").append(placeList);

  function close() {
    revision++;
    $("#results").hidden = true;
    $("#search-status").textContent = "";
    $("#search").setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", (event) => {
    const insideSearch = event
      .composedPath()
      .some((element) =>
        element.matches?.(
          ".search-wrap, #place-categories, #sheet-toggle, #route-back-search, #desktop-search",
        ),
      );
    if (!insideSearch) close();
  });

  function requestNearby(records, position, id) {
    if (typeof Worker !== "function") return Promise.resolve(null);
    if (!worker) {
      try {
        worker = new Worker(
          new URL("../data/nearby-worker.js", import.meta.url),
          { type: "module" },
        );
      } catch {
        return Promise.resolve(null);
      }
      worker.onmessage = ({ data }) => {
        pending.get(data.id)?.(data.error ? null : data.result);
        pending.delete(data.id);
      };
      worker.onerror = () => {
        for (const resolve of pending.values()) resolve(null);
        pending.clear();
        worker.terminate();
        worker = null;
      };
    }
    return new Promise((resolve) => {
      const finish = (result) => {
        clearTimeout(timer);
        pending.delete(id);
        resolve(result);
      };
      const timer = setTimeout(() => finish(null), 15000);
      pending.set(id, finish);
      try {
        worker.postMessage({
          id,
          records,
          position,
          manifest: state.manifest,
          walkingFloorIds: state.floorData?.map((floor) => floor.id) || [],
          interfaceMode,
        });
      } catch {
        finish(null);
      }
    });
  }

  function placeButton(room, entry = null) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "place-result";
    button.setAttribute("role", "option");
    button.setAttribute("data-id", room.id);
    const campus = state.manifest?.campuses.find(
      (campus) => campus.id === room.campusId,
    );
    const floor = campus?.floors.find((floor) => floor.id === room.floorId);
    const identity = presentPlaceIdentity(room, floor);
    const subject = suggestionSubject(identity);
    const location = placeLocation(identity, floor, placeLandmarks.hints);
    button.innerHTML = `<span class="result-icon">${icon(room.kind === "stairs" ? "stair" : room.kind === "vending" ? "vending" : "pin", 17)}</span><span><b>${escape(identity.label)}</b>${subject ? `<small>${escape(subject)}</small>` : ""}<small>${escape(room.searchSummary || location.summary)}</small>${location.landmark ? `<small>${escape(location.landmark)}</small>` : ""}${entry ? `<small class="nearby-distance">${escape(nearbyDistanceLabel(entry, { compact: nextInterface }))}</small>` : ""}</span>${icon("arrow", 14)}`;
    button.onclick = () => {
      close();
      if (!onFinishEditing?.()) $("#search").blur();
      navigateRoom(room);
    };
    return button;
  }

  function showOnMap(matches, kind) {
    close();
    if (!onFinishEditing?.()) $("#search").blur();
    category = null;
    expanded = false;
    $("#search").value = "";
    renderCategories();
    syncField();
    onShowMap(matches, kind);
  }

  function mapButton(matches, kind) {
    const show = document.createElement("button");
    show.className = "nearby-map";
    show.type = "button";
    show.innerHTML = `${icon("map", 17)}На карте · ${matches.length}`;
    show.onclick = () => showOnMap(matches, kind);
    return show;
  }

  function showNearby(matches, ranking) {
    const results = $("#results");
    placeList.replaceChildren();
    const intro = document.createElement("div");
    intro.className = "nearby-intro";
    const positionKnown = ranking.mode !== "no-location";
    intro.innerHTML = `<b>${ranking.nearest ? (ranking.mode === "routes" ? "Ближайшие по маршруту" : "Ближайшие по прямой") : "Места на карте"}</b><p>${!positionKnown ? "Укажите, где вы сейчас, чтобы найти ближайшее место." : !ranking.nearest ? "Расстояние от вашей точки не подтверждено. Можно открыть места на карте." : ranking.mode === "routes" ? "Пути сравниваются по данным карты; доступность на месте уточняйте." : ranking.floorContext === "view" ? "На выбранном этаже карты. Проходы и лестницы в расстоянии не учтены." : "На вашем отмеченном этаже. Расстояние по прямой, проходы не учтены."}</p>`;
    if (nextInterface)
      intro.innerHTML = `<b>${ranking.nearest ? (ranking.mode === "routes" ? "Ближайшие по пути" : "Ближайшие по прямой") : "Места на карте"}</b><p>${!positionKnown ? "Укажите своё место, чтобы сравнить расстояния." : !ranking.nearest ? "Путь от этой точки не подтверждён." : ranking.mode === "routes" ? "С учётом проходов и лестниц на карте." : "По прямой на выбранном этаже; проходы не учтены."}</p>`;
    if (onShowMap) {
      const kind = category || categoryForPlaceQuery($("#search").value);
      intro.prepend(mapButton(matches, kind));
    }
    if (
      (!positionKnown || !ranking.nearest) &&
      typeof onLocate === "function"
    ) {
      const locate = document.createElement("button");
      locate.type = "button";
      locate.className = "nearby-locate";
      locate.textContent = positionKnown ? "Уточнить, где я" : "Указать, где я";
      locate.onclick = () => onLocate();
      intro.append(locate);
    }
    results.replaceChildren(intro, placeList);
    const entries = ranking.items;
    const shown = expanded ? entries : entries.slice(0, 5);
    for (const entry of shown)
      placeList.append(placeButton(entry.room, positionKnown ? entry : null));
    if (entries.length > 5) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "nearby-more";
      more.textContent = expanded
        ? "Скрыть другие места"
        : `Все места · ${entries.length}`;
      more.setAttribute("aria-expanded", String(expanded));
      more.onclick = () => {
        const focused = document.activeElement === more;
        expanded = !expanded;
        showNearby(matches, ranking);
        if (focused)
          (expanded
            ? placeList.children[5]
            : results.querySelector(".nearby-more")
          )?.focus();
      };
      results.append(more);
    }
    $("#search-status").textContent = ranking.nearest
      ? `Показано ${shown.length} из ${matches.length}${ranking.unreachableCount ? ` · для ${ranking.unreachableCount} путь не подтверждён` : ""}`
      : `Найдено: ${matches.length}`;
    results.hidden = false;
  }

  function syncField() {
    const query = $("#search").value;
    $("#search-clear").hidden = !query.length && !category;
    $("#search").placeholder =
      PLACE_CATEGORIES.find((item) => item.id === category)?.label ??
      "Аудитория или место";
    onLabelCategoryChange?.(requestedMapCategory(query, category));
  }

  async function searchRooms({ map = false } = {}) {
    const id = ++revision;
    const navigationRevision = state.loading;
    const results = $("#results");
    placeList.replaceChildren();
    results.replaceChildren(placeList);
    const query = $("#search").value;
    const active = Boolean(query.trim() || category);
    syncField();
    $("#search").setAttribute("aria-expanded", String(active));
    if (!active) {
      results.hidden = true;
      $("#search-status").textContent = "";
      return;
    }
    const options = {
      query,
      category,
      floorId: state.floor?.id,
    };
    const stairs =
      !category &&
      (stairQuery(query) ||
        (state.campus?.id === "v-86" &&
          (towerStairQuery(query) ||
            localStairQuery(query) ||
            siteStairQuery(query))));
    const index = stairs
      ? stairSearchRecords(state.search, state.floorData, state.campus?.id)
      : state.search;
    const matches = nextInterface
      ? findNextPlaces(index, {
          ...options,
          campusId: state.campus?.id,
          building: state.building,
          manifest: state.manifest,
        })
      : findPlaces(index, options);
    const nearbyCategory = category || categoryForPlaceQuery(query);
    const brand = foodBrand(query);
    const vending = vendingQuery(query);
    const guide =
      (!matches.length || brand) &&
      areaGuide(state.campus?.id, {
        category: nearbyCategory,
        query,
        brand,
        vending,
      });
    // A confirmed counter and a guide to other floors can coexist. Only
    // named records are selectable as route endpoints. Keep them first for
    // keyboard users and retain both overview links below the exact match.
    if (!matches.length || (brand && guide?.areas.length && onShowArea)) {
      const text = guide
        ? guide.note
        : brand
          ? "Unifood пока отдельно не отмечен на карте. Другие места питания — в разделе «Еда»."
          : vending
            ? "В этом кампусе пока нет подтверждённых отметок автоматов с едой."
            : "Ничего не найдено. Попробуйте номер аудитории или другую категорию.";
      if (matches.length) {
        for (const match of matches) placeList.append(placeButton(match));
        const heading = document.createElement("div");
        heading.className = "search-empty";
        heading.textContent = "Зоны Unifood на плане";
        results.append(heading);
      } else {
        results.innerHTML = `<div class="search-empty">${guide ? `<b>${escape(guide.title)}</b> ` : ""}${escape(text)}</div>`;
        results.append(placeList);
        $("#search").setAttribute("aria-expanded", "false");
      }
      if (guide?.areas.length && onShowArea) {
        for (const area of guide.areas) {
          const button = document.createElement("button");
          button.className = "place-result guide-area";
          button.type = "button";
          button.innerHTML = `${icon("map", 18)}<span>${escape(area.label)}</span>${icon("arrow", 16)}`;
          button.onclick = () => {
            close();
            if (!onFinishEditing?.()) $("#search").blur();
            category = null;
            expanded = false;
            $("#search").value = "";
            renderCategories();
            syncField();
            onShowArea(area);
          };
          results.append(button);
        }
      }
      if (guide?.survey) {
        const survey = document.createElement("figure");
        survey.className = "area-survey";
        survey.innerHTML = areaSurvey(guide.survey);
        results.append(survey);
      }
      $("#search-status").textContent = guide
        ? guide.title + ". " + guide.note
        : "Ничего не найдено";
      results.hidden = false;
      return;
    }
    if (nearbyCategory) {
      if (map && onShowMap) return showOnMap(matches, nearbyCategory);
      const position = getPosition ? getPosition() : state.userLocation;
      let ranking = rankNearbyPlaces(matches, {
        position,
        manifest: state.manifest,
        interfaceMode,
      });
      if (canRankNearbyRoutes(position, { interfaceMode })) {
        results.innerHTML =
          '<div class="search-empty">Ищем ближайшее место…</div>';
        results.append(placeList);
        results.hidden = false;
        $("#search-status").textContent = "Сравниваем пути…";
        ranking = (await requestNearby(matches, position, id)) || ranking;
        if (id !== revision || state.loading !== navigationRevision) return;
      }
      showNearby(matches, ranking);
      return;
    }
    if (stairs && onShowMap) {
      const intro = document.createElement("div");
      intro.className = "nearby-intro";
      intro.append(mapButton(matches, "stairs"));
      results.prepend(intro);
    }
    const shown = placeSuggestions(matches, query, 60);
    for (const room of shown) placeList.append(placeButton(room));
    $("#search-status").textContent =
      matches.length > shown.length
        ? `Найдено ${matches.length}. Показаны первые ${shown.length} — уточните запрос.`
        : `Найдено: ${matches.length}`;
    results.hidden = false;
  }

  function renderCategories() {
    $("#place-categories").innerHTML = PLACE_CATEGORIES.filter(
      (item) =>
        state.search.some((room) => placeCategory(room) === item.id) ||
        areaGuide(state.campus?.id, { category: item.id }),
    )
      .map(
        (item) =>
          `<button type="button" data-category="${item.id}" aria-pressed="${category === item.id}">${icon(item.id, 18)}${item.label}</button>`,
      )
      .join("");
    for (const button of $("#place-categories").querySelectorAll("button"))
      button.onclick = () => {
        category =
          category === button.dataset.category ? null : button.dataset.category;
        expanded = false;
        $("#search").value = "";
        onOpen?.();
        for (const option of $("#place-categories").querySelectorAll("button"))
          option.setAttribute(
            "aria-pressed",
            String(category === option.dataset.category),
          );
        searchRooms({ map: true });
      };
  }
  $("#search-clear").onclick = () => {
    category = null;
    expanded = false;
    $("#search").value = "";
    renderCategories();
    searchRooms();
    $("#search").focus();
  };
  $("#search").addEventListener("focus", () => {
    onOpen?.();
    searchRooms();
  });
  $("#search").addEventListener("input", () => {
    $("#results").scrollTop = 0;
    // A guide-only category has no catalogue rows to filter. Keep free
    // typing useful after a visitor opens a floor hint instead of a pin.
    if (
      category &&
      !state.search.some((room) => placeCategory(room) === category)
    ) {
      category = null;
      renderCategories();
    }
    expanded = false;
    searchRooms();
  });
  $("#search").addEventListener("atlas:input-editing-end", close);
  $("#search").addEventListener("keydown", (event) => {
    if (
      (event.key === "Enter" || event.key === "ArrowDown") &&
      !$("#results").hidden
    ) {
      event.preventDefault();
      if (event.key === "Enter")
        (
          (onShowMap && $("#results").querySelector(".nearby-map")) ||
          $("#results").querySelector('[role="option"]') ||
          $("#results").querySelector(".guide-area")
        )?.click();
      else
        (
          placeList.children[0] || $("#results").querySelector(".guide-area")
        )?.focus();
    }
    if (event.key === "Escape") {
      close();
      event.preventDefault();
    }
  });
  $("#results").onkeydown = (event) => {
    const buttons = [...$("#results").querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      buttons[Math.min(index + 1, buttons.length - 1)]?.focus();
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (index <= 0) $("#search").focus();
      else buttons[index - 1].focus();
    }
    if (event.key === "Escape") {
      $("#search").focus();
      close();
      event.preventDefault();
    }
  };
  return {
    renderCategories,
    getLabelCategory: () => requestedMapCategory($("#search").value, category),
    reset() {
      close();
      category = null;
      expanded = false;
      $("#search").value = "";
      state.searchSelectionLabel = "";
      syncField();
    },
    showSelection(room) {
      if (category && category !== placeCategory(room)) {
        category = null;
        renderCategories();
      }
      $("#search").value = room.label;
      syncField();
    },
    refresh: searchRooms,
    refreshPosition: () => {
      if (
        !$("#results").hidden &&
        (category || categoryForPlaceQuery($("#search").value))
      )
        return searchRooms();
    },
    close,
  };
}
