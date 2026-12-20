import { Vector3 } from "three";
import { groupPlacePins, placeBounds } from "../map/place-pins.js";
import { PLACE_CATEGORIES } from "../data/place-search.js";
import { planLabel } from "../data/wayfinding-labels.js";
import { placeLocation, presentPlaceIdentity } from "../data/place-location.js";
import placeLandmarks from "../data/place-landmarks.json" with { type: "json" };
import { viewportLayout } from "./map-viewport.js";
import { $, escape } from "./dom.js";
import { icon } from "./icons.js";
import "./place-map.css";

const pinIcon = (category) => (category === "stairs" ? "stair" : category);
const toiletChoices = [
  ["", "Все обозначения"],
  ["Ж", "Женский"],
  ["М", "Мужской"],
  ["МЖ", "М и Ж"],
  ["инвалидный", "Для маломобильных"],
  ["unknown", "Без обозначения"],
];
const foodChoices = [
  ["", "Все места"],
  ["dining", "Столовые и буфеты"],
  ["vending", "Автоматы"],
];
const placeType = (room) =>
  room.kind === "vending"
    ? "vending"
    : room.kind === "cafeteria"
      ? "dining"
      : /Туалет (МЖ|М|Ж|инвалидный)$/u.exec(room.label)?.[1] || "unknown";

export function bindPlaceMap({
  state,
  scene,
  getPadding,
  openFloor,
  navigateRoom,
}) {
  const toolbar = $("#place-map-bar");
  const layer = document.createElement("div");
  layer.id = "place-pins";
  layer.setAttribute("role", "group");
  layer.setAttribute("aria-label", "Отметки на карте");
  $("#viewport").append(layer);
  const dialog = $("#place-map-dialog");
  const level = $("#place-map-level");
  const list = $("#place-map-items");
  const type = $("#place-map-type");
  const apply = $("#place-map-apply");
  const point = new Vector3();
  const buttons = new Map();
  let active = null;
  let visible = [];
  let frame;

  function clear({ focus = false } = {}) {
    if (!active) return;
    cancelAnimationFrame(frame);
    active = null;
    scene.setPlaceBackdrop();
    visible = [];
    if (dialog.open) dialog.close();
    buttons.clear();
    layer.replaceChildren();
    list.replaceChildren();
    list.scrollTop = 0;
    toolbar.hidden = true;
    delete document.body.dataset.placeMap;
    if (focus) $("#viewport").focus({ preventScroll: true });
    scene.invalidate();
  }

  function fit() {
    if (!active) return;
    const padding = getPadding();
    const width = scene.host.clientWidth;
    const height = scene.host.clientHeight;
    const landscape = viewportLayout() === "landscape";
    const desktop = viewportLayout() === "desktop";
    // Place the controls in the clear map area. A keyboard or a folding
    // display can change it without a device orientation event.
    const left = desktop ? padding.left : 8;
    const right = desktop || landscape ? padding.right : 8;
    toolbar.style.maxWidth = Math.max(140, width - left - right) + "px";
    toolbar.style.left = (width + left - right) / 2 + "px";
    const compact = !desktop && height <= 520;
    const bottom = desktop
      ? Math.max(82, padding.bottom)
      : compact
        ? 10
        : padding.bottom;
    toolbar.style.bottom =
      desktop || compact
        ? `calc(${bottom}px + var(--safe-bottom))`
        : bottom + "px";
    const barTop = toolbar.getBoundingClientRect().top;
    const insets = {
      left: padding.left + 23,
      right: padding.right + 23,
      top: padding.top + 23,
      bottom: height - barTop + 26,
    };
    const bounds = placeBounds(visible);
    const tall =
      width - insets.left - insets.right <
      (height - insets.top - insets.bottom) * 0.82;
    const wide = bounds[2] - bounds[0] > (bounds[3] - bounds[1]) * 1.7;
    scene.fit(bounds, false, insets, {
      direction: tall && wide ? [1, 2.8, 0.06] : [0.04, 2.8, 1],
      verticalBounds: [0, 0.4],
    });
  }
  function refit() {
    if (!active) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  }
  // A change in the sheet height can follow a viewport resize by one frame.
  const layoutObserver = new ResizeObserver(() => {
    if (active && !scene.manualCamera) refit();
  });
  layoutObserver.observe($(".sidebar"));
  layoutObserver.observe(toolbar);

  function choose(room) {
    clear();
    navigateRoom(room);
  }

  function showResults(items) {
    $("#place-map-title").textContent = `${active.title} · ${items.length}`;
    apply.disabled = !items.length;
    apply.textContent = items.length
      ? `На карте · ${items.length}`
      : "Нет отметок на этом уровне";
    list.replaceChildren();
    for (const room of items) {
      const floor = state.campus.floors.find((f) => f.id === room.floorId);
      const identity = presentPlaceIdentity(room, floor);
      const info = placeLocation(identity, floor, placeLandmarks.hints);
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `${icon(room.kind === "vending" ? "vending" : pinIcon(active.category), 19)}<span><b>${escape(identity.label)}</b><small>${escape(room.searchSummary || info.summary)}</small>${info.landmark ? `<small>${escape(info.landmark)}</small>` : ""}</span>${icon("arrow", 16)}`;
      button.onclick = () => choose(room);
      list.append(button);
    }
    // A replacement may still overflow. Start every new filter at its
    // first place instead of keeping the previous list's pixel offset.
    list.scrollTop = 0;
  }
  function filter(places, floorId, kind) {
    return places.filter(
      (r) =>
        (!floorId || r.floorId === floorId) && (!kind || placeType(r) === kind),
    );
  }
  function openList(items = visible, group = false) {
    if (!active) return;
    $("#place-map-level-label").hidden = group || active.plans.length < 2;
    $("#place-map-type-label").hidden = group || type.options.length < 3;
    level.value = active.floorId;
    type.value = active.kind;
    apply.hidden =
      $("#place-map-level-label").hidden && $("#place-map-type-label").hidden;
    showResults(items);
    dialog.showModal();
    list.scrollTop = 0;
    dialog.scrollTop = 0;
    $("#place-map-filters").scrollTop = 0;
  }
  function show(places, category, floorId = "", kind = "") {
    clear();
    const title =
      category === "cafeteria" && places.every((r) => r.kind === "vending")
        ? "Автоматы"
        : category === "stairs"
          ? "Лестницы"
          : PLACE_CATEGORIES.find((c) => c.id === category)?.label;
    const records = places.filter(
      (room) =>
        room.campusId === state.campus?.id &&
        room.center?.length === 2 &&
        room.center.every(Number.isFinite),
    );
    const plans = state.campus.floors.filter((f) =>
      records.some((r) => r.floorId === f.id),
    );
    if (!title || !plans.length) return;
    visible = filter(records, floorId, kind);
    if (!visible.length) return;
    const plan =
      plans.find(
        (f) =>
          f.id === state.floor?.id && visible.some((r) => r.floorId === f.id),
      ) || plans.find((f) => visible.some((r) => r.floorId === f.id));
    if (!openFloor(plan.id)) return;
    active = { places: records, category, title, floorId, kind, plans };
    scene.setPlaceBackdrop(visible.map((item) => item.floorId));
    document.body.dataset.placeMap = category;
    layer.dataset.kind = category;
    const choices =
      category === "toilet"
        ? toiletChoices
        : category === "cafeteria"
          ? foodChoices
          : [];
    const typeLabel = kind && choices.find(([id]) => id === kind)?.[1];
    $("#place-map-count").textContent =
      `${typeLabel || title} · ${visible.length}`;
    type.innerHTML = choices
      .filter(([id]) => !id || records.some((r) => placeType(r) === id))
      .map(([id, name]) => `<option value="${id}">${name}</option>`)
      .join("");
    $("#place-map-scope").textContent =
      floorId || plans.length === 1 ? planLabel(plan, true) : "Все уровни";
    $("#place-map-list").title = `Список мест и фильтры · ${title}`;
    level.innerHTML =
      '<option value="">Все уровни</option>' +
      plans
        .map(
          (f) =>
            `<option value="${escape(f.id)}">${escape(planLabel(f, true))} · ${records.filter((r) => r.floorId === f.id).length}</option>`,
        )
        .join("");
    toolbar.hidden = false;
    // Measure the bar before the tools' next layout pass. A frame at the
    // default (0,0) would force a temporary row that can cover a food pin.
    fit();
    $("#place-map-list").focus({ preventScroll: true });
  }

  // Reuse a button for each anchor so a pending tap and keyboard focus
  // survive map movement. Only update its contents if the group changes.
  function draw(camera, obstacles, width, height) {
    if (!active) return;
    const points = [];
    for (const item of visible) {
      point.set(item.center[0], 0.32, item.center[1]).project(camera);
      if (Math.abs(point.z) >= 1) continue;
      points.push({
        x: ((1 + point.x) * width) / 2,
        y: ((1 - point.y) * height) / 2,
        item,
      });
    }
    const groups = groupPlacePins(points, obstacles, width, height);
    const stale = new Set(buttons.keys());
    for (const { x, y, items } of groups) {
      const first = items[0];
      stale.delete(first.id);
      let button = buttons.get(first.id);
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "map-label place-map-pin";
        button.dataset.id = first.id;
        layer.append(button);
        buttons.set(first.id, button);
      }
      const key = items.map((room) => room.id).join("|");
      if (button.dataset.group !== key) {
        const floor = state.campus.floors.find((f) => f.id === first.floorId);
        const identity = presentPlaceIdentity(first, floor);
        const info = placeLocation(identity, floor, placeLandmarks.hints);
        const caption =
          items.length > 1
            ? `${active.title} · ${items.length}. Открыть список`
            : [
                identity.label,
                first.searchSummary || info.summary,
                info.landmark,
              ]
                .filter(Boolean)
                .join(". ");
        button.title = caption;
        button.setAttribute("aria-label", caption);
        button.dataset.group = key;
        button.innerHTML = `${icon(items.length === 1 && first.kind === "vending" ? "vending" : pinIcon(active.category), 20)}${items.length > 1 ? `<b>${items.length}</b>` : ""}`;
        button.onclick =
          items.length > 1 ? () => openList(items, true) : () => choose(first);
      }
      button.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`;
    }
    for (const id of stale) {
      buttons.get(id).remove();
      buttons.delete(id);
    }
  }

  $("#place-map-list").onclick = () => openList();

  $("#place-map-clear").onclick = () => clear({ focus: true });
  $("#place-map-close").onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  level.onchange = type.onchange = () => {
    if (active) showResults(filter(active.places, level.value, type.value));
  };
  apply.onclick = () => {
    if (active) show(active.places, active.category, level.value, type.value);
  };
  document.addEventListener("keydown", (event) => {
    if (
      active &&
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !$("dialog[open]") &&
      !event.target.matches("input,select,textarea")
    ) {
      event.preventDefault();
      clear({ focus: true });
    }
  });
  window.addEventListener("atlas:back", (event) => {
    if (active && !event.defaultPrevented && !$("dialog[open]")) {
      event.preventDefault();
      clear({ focus: true });
    }
  });
  return {
    show,
    clear,
    draw,
    fit,
    get active() {
      return Boolean(active);
    },
  };
}
