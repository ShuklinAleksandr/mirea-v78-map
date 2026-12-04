import { campusDirectory, campusSources } from "../data/campus-directory.js";
import { $, escape } from "./dom.js";
import { icon } from "./icons.js";

// Geometry uses CSS pixels in the same coordinate system as the trigger rect.
// Bounds already exclude system bars, keyboard and the outer page margin.
export function campusMenuPlacement(anchor, bounds, contentHeight) {
  const width = Math.max(
    0,
    Math.min(bounds.right - bounds.left, Math.max(260, anchor.width), 410),
  );
  const above = Math.max(0, anchor.top - 4 - bounds.top);
  const below = Math.max(0, bounds.bottom - anchor.bottom - 4);
  const side = below >= contentHeight || below >= above ? "below" : "above";
  const maxHeight = side === "below" ? below : above;
  const height = Math.min(contentHeight, maxHeight);
  return {
    left: Math.max(bounds.left, Math.min(anchor.left, bounds.right - width)),
    top:
      side === "below"
        ? Math.max(anchor.bottom + 4, bounds.top)
        : Math.min(bounds.bottom, anchor.top - 4) - height,
    width,
    maxHeight,
    side,
  };
}

function mapLink(entry, state, projection) {
  const campus = state.manifest.campuses.find((item) => item.id === entry.id);
  if (!campus?.floors.length) return null;
  const entrance =
    entry.entranceId &&
    state.searchCatalog?.find((place) => place.id === entry.entranceId);
  const floor =
    campus.floors.find((item) => item.id === entrance?.floorId) ||
    campus.floors.find((item) => item.level === 1) ||
    campus.floors[0];
  const params = new URLSearchParams({
    campus: entry.id,
    view: projection === "building" ? "overview" : "floor",
    floor: floor.id,
    projection,
  });
  if (projection === "building" && state.floorProjection === "2d")
    params.set("floorProjection", "2d");
  return "#" + params;
}

function externalLink(url, label) {
  return `<a role="menuitem" tabindex="-1" href="${escape(url)}" target="_blank" rel="noopener noreferrer"><span>${escape(label)}</span><span aria-hidden="true">↗</span></a>`;
}

export function bindCampusDirectory(state, getView) {
  const trigger = $("#campus-directory-open");
  const menu = $("#campus-switcher-menu");
  const layer = $("#campus-menu-layer");
  const visual = window.visualViewport;
  let level, entry;

  function position() {
    if (menu.hidden) return;
    const anchor = trigger.getBoundingClientRect();
    if (!anchor.width || !anchor.height) {
      close(false);
      return;
    }
    const rect = layer.getBoundingClientRect();
    const bounds = {
      left: Math.max(rect.left, (visual?.offsetLeft || 0) + 6),
      right: Math.min(
        rect.right,
        (visual?.offsetLeft || 0) + (visual?.width || innerWidth) - 6,
      ),
      top: Math.max(rect.top, (visual?.offsetTop || 0) + 6),
      bottom: Math.min(
        rect.bottom,
        (visual?.offsetTop || 0) + (visual?.height || innerHeight) - 6,
      ),
    };
    const { width } = campusMenuPlacement(anchor, bounds, 0);
    menu.style.width = width + "px";
    const box = campusMenuPlacement(anchor, bounds, menu.scrollHeight + 2);
    menu.style.left = box.left - rect.left + "px";
    menu.style.top = box.top - rect.top + "px";
    menu.style.maxHeight = box.maxHeight + "px";
    menu.dataset.placement = box.side;
  }

  function focusItem(item) {
    if (!item) return;
    item.focus({ preventScroll: true });
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
    else if (
      item.offsetTop + item.offsetHeight >
      menu.scrollTop + menu.clientHeight
    )
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
  }

  const back =
    '<button type="button" id="campus-menu-back" role="menuitem" tabindex="-1"><span aria-hidden="true">‹</span> Назад</button>';
  function render(next, focus) {
    level = next;
    if (level === "quick") {
      const projection = getView();
      const rows = campusDirectory
        .filter((item) => item.indoor)
        .map((item) => {
          const href = mapLink(item, state, projection);
          if (!href) return "";
          const current = item.id === state.campus?.id;
          return `<a role="menuitemradio" aria-checked="${current}" tabindex="-1" data-switch-campus="${escape(item.id)}" href="${escape(href)}"><span>${escape(item.address)}</span>${current ? icon("check", 18) : ""}</a>`;
        })
        .join("");
      menu.setAttribute("aria-label", "Выбрать кампус");
      menu.innerHTML =
        rows +
        `<button role="menuitem" type="button" id="campus-directory-all" tabindex="-1"><span>Все кампусы и схемы</span>${icon("arrow", 16)}</button>`;
    } else if (level === "all") {
      menu.setAttribute("aria-label", "Все кампусы и схемы");
      menu.innerHTML =
        back +
        campusDirectory
          .map(
            (item) =>
              `<button role="menuitem" type="button" data-directory-campus="${escape(item.id)}" tabindex="-1"><span>${item.city === "Москва" ? "" : escape(item.city) + ", "}${escape(item.address)}</span>${icon("arrow", 15)}</button>`,
          )
          .join("");
    } else {
      const campus = state.manifest.campuses.find(
        (item) => item.id === entry.id,
      );
      const address = entry.city + ", " + entry.address;
      const indoorLinks = campus
        ? `<a role="menuitem" tabindex="-1" data-open-campus="${entry.id}" href="${escape(mapLink(entry, state, "2d"))}">Открыть этажи</a><a role="menuitem" tabindex="-1" data-campus-exterior="${entry.id}" href="${escape(mapLink(entry, state, "building"))}">Осмотреть здание в 3D</a>`
        : "";
      const description = [
        entry.name,
        entry.metro && "м. " + entry.metro,
        campus && "Уровней на карте: " + campus.floors.length,
        entry.id === "mp-1" && "Схематические планы без маршрутов",
        entry.plan && "Схема этажей 1, 2, 3 и 6",
      ]
        .filter(Boolean)
        .join(" · ");
      menu.setAttribute("aria-label", address);
      menu.innerHTML =
        back +
        `<div class="campus-menu-description" role="presentation"><strong>${escape(address)}</strong>${description ? "<small>" + escape(description) + "</small>" : ""}</div>` +
        indoorLinks +
        (entry.plan
          ? externalLink(entry.plan, "Схема Студсоюза · PDF, 2023")
          : "") +
        (entry.officialMap
          ? externalLink(entry.officialMap, "Официальная карта · Пульс")
          : "") +
        externalLink(
          "https://yandex.ru/maps/?text=" + encodeURIComponent(address),
          "На городской карте",
        ) +
        (entry.source ? externalLink(entry.source, "Сайт филиала") : "") +
        externalLink(
          entry.city === "Москва"
            ? campusSources.moscow
            : campusSources.branches,
          "Адрес на сайте РТУ МИРЭА",
        );
    }
    menu.scrollTop = 0;
    position();
    focusItem(
      menu.querySelector(
        focus ||
          (level === "quick" ? '[aria-checked="true"]' : "#campus-menu-back"),
      ) || menu.firstElementChild,
    );
  }

  function close(restoreFocus = true) {
    if (menu.hidden) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }
  function open() {
    if (trigger.disabled) return;
    // Release the on-screen keyboard first; viewport events keep the menu
    // attached to the row while the phone restores the normal search panel.
    trigger.focus({ preventScroll: true });
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    render("quick");
  }
  function goBack() {
    if (level === "detail")
      render("all", `[data-directory-campus="${entry.id}"]`);
    else render("quick", "#campus-directory-all");
  }

  trigger.onmousedown = (event) => {
    if (event.button === 0 && document.activeElement === $("#search"))
      event.preventDefault();
  };
  trigger.onclick = () => (menu.hidden ? open() : close());
  trigger.onkeydown = (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    open();
  };
  menu.onclick = (event) => {
    const item = event.target.closest("a,button");
    if (!item) return;
    if (item.id === "campus-directory-all") render("all");
    else if (item.id === "campus-menu-back") goBack();
    else if (item.dataset.directoryCampus) {
      entry = campusDirectory.find(
        (candidate) => candidate.id === item.dataset.directoryCampus,
      );
      render("detail");
    } else {
      if (item.dataset.switchCampus === state.campus?.id)
        event.preventDefault();
      close();
    }
  };
  menu.onkeydown = (event) => {
    // A menu consumes its own keys before the map's document shortcuts.
    event.stopPropagation();
    if (event.key === "Tab") {
      close();
      return;
    }
    const items = [...menu.querySelectorAll("button,a")];
    const index = items.indexOf(document.activeElement);
    switch (event.key) {
      case "Escape":
        close();
        break;
      case "ArrowLeft":
        if (level !== "quick") goBack();
        break;
      case "Home":
        focusItem(items[0]);
        break;
      case "End":
        focusItem(items.at(-1));
        break;
      case "ArrowDown":
        focusItem(items[(index + 1) % items.length]);
        break;
      case "ArrowUp":
        focusItem(items[(index - 1 + items.length) % items.length]);
        break;
      case " ":
        if (document.activeElement?.tagName === "A")
          document.activeElement.click();
        else return;
        break;
      default:
        return;
    }
    event.preventDefault();
  };
  const outside = (event) => {
    if (
      !menu.hidden &&
      !menu.contains(event.target) &&
      !trigger.contains(event.target)
    )
      close(false);
  };
  document.addEventListener("pointerdown", outside, true);
  document.addEventListener("focusin", outside, true);
  window.addEventListener(
    "atlas:back",
    (event) => {
      if (menu.hidden) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    },
    true,
  );
  new ResizeObserver(position).observe(trigger);
  window.addEventListener("resize", position);
  visual?.addEventListener("resize", position);
  visual?.addEventListener("scroll", position);
}
