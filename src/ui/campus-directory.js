import { campusDirectory, campusSources } from "../data/campus-directory.js";
import { $, escape } from "./dom.js";
import { campusGuide } from "./directory-guides.js";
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
  // A new 3D visit starts with the whole campus and its entrance.
  // Explicit floor links and a user's 2D preference keep their own view.
  if (projection === "3d" && state.campus?.id !== entry.id)
    projection = "building";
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

function campusMaterials(entry, campus, inMenu) {
  const address = entry.city + ", " + entry.address;
  const description = [
    entry.name,
    entry.metro && "м. " + entry.metro,
    campus?.floors.length && "Уровней на карте: " + campus.floors.length,
    entry.id === "mp-1" && "Маршруты по схеме, без расчёта времени",
    entry.plan && "Схема этажей 1, 2, 3 и 6",
  ]
    .filter(Boolean)
    .join(" · ");
  const links = [
    [entry.plan, "Схема Студсоюза · PDF, 2023"],
    ...(entry.id === "mp-1"
      ? [
          [
            "https://www.openstreetmap.org/copyright",
            "Проходы · © OpenStreetMap contributors (ODbL)",
          ],
          [
            "https://sumirea.ru/wp-content/uploads/2023/08/Методичка-первокурсника-2023.pdf#page=85",
            "Схема Студсоюза · PDF, 2023",
          ],
          [
            "https://t.me/sumirea/10475",
            "Аудитории и галерея · фото Студсоюза",
          ],
        ]
      : []),
    [entry.officialMap, "Официальная карта · Пульс"],
    ...(entry.tours || []).map(([url, label]) => [url, "360° · " + label]),
    [
      "https://yandex.ru/maps/?text=" + encodeURIComponent(address),
      entry.id === "fryazino"
        ? "Филиал на городской карте"
        : "На городской карте",
    ],
    [campusSources.gallery + "#" + entry.gallery, "Фотографии РТУ МИРЭА"],
    [entry.source, "Сайт филиала"],
    [
      entry.city === "Москва" ? campusSources.moscow : campusSources.branches,
      "Адрес на сайте РТУ МИРЭА",
    ],
    ...(entry.references || []),
  ];
  const facade =
    entry.facade && inMenu
      ? `<img class="campus-facade" src="${escape(new URL(`./directory/${entry.id}.webp`, import.meta.url).href)}" width="960" height="344" alt="Иллюстрация. ${escape(entry.facade)}">`
      : "";
  const note =
    entry.note && inMenu ? "<small>" + escape(entry.note) + "</small>" : "";
  const menuItem = inMenu ? ' role="menuitem" tabindex="-1"' : "";
  return (
    `<div class="campus-menu-description"><strong>${escape(address)}</strong>${description ? "<small>" + escape(description) + "</small>" : ""}${facade}${inMenu ? campusGuide(entry.id) : ""}${note}</div>` +
    links
      .filter(([url]) => url)
      .map(
        ([url, label]) =>
          `<a${menuItem} href="${escape(url)}" target="_blank" rel="noopener noreferrer"><span>${escape(label)}</span><span aria-hidden="true">↗</span></a>`,
      )
      .join("")
  );
}

export function updateCampusDirectory(campus) {
  const entry = campusDirectory.find((item) => item.id === campus.id);
  const address =
    entry?.address ||
    campus.address?.replace(/^Москва,\s*/u, "") ||
    campus.title;
  const trigger = $("#campus-directory-open");
  $("#campus-directory-label").textContent = address;
  $("#campus-address-short").textContent = entry?.shortAddress || address;
  $("#campus-code").textContent = entry?.code || campus.title;
  trigger.setAttribute("aria-label", "Выбрать кампус, " + address);
  trigger.title = address;
  trigger.disabled = false;
  $("#settings-campus-links").hidden = !entry;
  $("#settings-campus-materials").innerHTML = entry
    ? campusMaterials(entry, campus, false)
    : "";
}

export function bindCampusDirectory(state, getView) {
  const trigger = $("#campus-directory-open");
  const menu = $("#campus-switcher-menu");
  const layer = $("#campus-menu-layer");
  const visual = window.visualViewport;
  let detailEntry;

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

  function finishRender(focus) {
    menu.scrollTop = 0;
    position();
    focusItem(menu.querySelector(focus) || menu.firstElementChild);
  }

  function renderList(focus = '[aria-checked="true"]') {
    detailEntry = null;
    const projection = getView();
    menu.setAttribute("aria-label", "Выбрать кампус");
    menu.innerHTML = campusDirectory
      .map((entry) => {
        const title = escape(
          entry.city === "Москва"
            ? entry.address
            : entry.city + ", " + entry.address,
        );
        const id = escape(entry.id);
        const href = entry.indoor && mapLink(entry, state, projection);
        if (href) {
          const current = entry.id === state.campus?.id;
          return `<a role="menuitemradio" aria-checked="${current}" tabindex="-1" data-switch-campus="${id}" href="${escape(href)}"><span>${title}</span><small class="campus-item-kind">${current ? icon("check", 16) : ""}Карта</small></a>`;
        }
        return `<button role="menuitem" type="button" data-directory-campus="${id}" tabindex="-1"><span>${title}</span><small class="campus-item-kind">${entry.plan || entry.id === "sh-23" ? "Схема" : "Справка"}</small></button>`;
      })
      .join("");
    finishRender(focus);
  }

  function renderDetails(entry) {
    detailEntry = entry;
    menu.setAttribute("aria-label", entry.city + ", " + entry.address);
    menu.innerHTML =
      '<button type="button" id="campus-menu-back" role="menuitem" tabindex="-1"><span aria-hidden="true">‹</span> Назад</button>' +
      campusMaterials(entry, null, true);
    finishRender("#campus-menu-back");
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
    renderList();
  }
  function goBack() {
    if (detailEntry) renderList(`[data-directory-campus="${detailEntry.id}"]`);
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
    if (item.id === "campus-menu-back") goBack();
    else if (item.dataset.directoryCampus) {
      renderDetails(
        campusDirectory.find(
          (entry) => entry.id === item.dataset.directoryCampus,
        ),
      );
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
        goBack();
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
  // Label widths also change with font loading and phone text scaling.
  // Read them only on a resize, independently of the 3D render loop.
  const labels = [...trigger.querySelectorAll(".campus-choice > span")];
  const pin = trigger.querySelector(".campus-pin");
  const chevron = trigger.querySelector(".campus-chevron");
  const resize = new ResizeObserver(() => {
    const space = trigger.clientWidth - 8;
    const widths = labels.map((label) => label.offsetWidth);
    const arrow = 16 + 5;
    const marker = 17 + 5;
    const index = widths.findIndex((width) => width && width + arrow <= space);
    const current = index < 0 ? labels.length - 1 : index;
    labels.forEach((label, i) =>
      label.toggleAttribute("data-current", i === current),
    );
    pin.toggleAttribute("hidden", widths[current] + marker + arrow > space);
    chevron.toggleAttribute("hidden", index < 0);
    position();
  });
  resize.observe(trigger);
  for (const label of labels) resize.observe(label);
  window.addEventListener("resize", position);
  visual?.addEventListener("resize", position);
  visual?.addEventListener("scroll", position);
  return { close: () => close(false) };
}
