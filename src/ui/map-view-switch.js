import { $ } from "./dom.js";

export const mapViews = {
  "2d": "2D",
  "3d": "3D",
  building: "Трёхмерное здание",
};

export function bindMapViewSwitch(onSelect) {
  const host = $("#map-view-switch");
  const trigger = $("#mode-toggle");
  const menu = $("#map-view-options");
  const label = $("#map-view-label");
  const options = [...menu.querySelectorAll("[data-map-view]")];
  let current = "3d";
  let gesture = null;
  let highlighted = null;
  let suppressClick = false;

  function highlight(option, force = false) {
    const target =
      option || options.find((item) => item.dataset.mapView === current);
    if (!target || (target === highlighted && !force) || menu.hidden) return;
    highlighted = target;
    menu.style.setProperty("--map-view-highlight-y", `${target.offsetTop}px`);
    menu.style.setProperty(
      "--map-view-highlight-height",
      `${target.offsetHeight}px`,
    );
  }

  function open(focus = true) {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    highlight(null, true);
    if (focus)
      options.find((item) => item.dataset.mapView === current)?.focus();
  }

  function close(focus = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    highlighted = null;
    if (focus) trigger.focus({ preventScroll: true });
  }

  function select(option) {
    close(true);
    onSelect(option.dataset.mapView);
  }

  function optionAt(event) {
    const option = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-map-view]");
    return options.includes(option) ? option : null;
  }

  host.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.isPrimary === false) return;
    event.target.closest("button")?.setPointerCapture(event.pointerId);
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  host.addEventListener("pointermove", (event) => {
    if (gesture?.id !== event.pointerId) {
      if (!menu.hidden && event.pointerType === "mouse")
        highlight(optionAt(event));
      return;
    }
    if (!gesture.dragging) {
      if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 6)
        return;
      gesture.dragging = true;
      open(false);
    }
    highlight(optionAt(event));
  });
  host.addEventListener("pointerleave", () => {
    if (!gesture) highlight(null);
  });
  host.addEventListener("focusin", (event) => {
    if (options.includes(event.target)) highlight(event.target);
  });
  host.addEventListener("pointerup", (event) => {
    if (gesture?.id !== event.pointerId) return;
    const dragging = gesture.dragging;
    gesture = null;
    if (!dragging) return;
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 0);
    const option = optionAt(event);
    if (option) select(option);
    else {
      highlight(null);
      if (
        !host.contains(document.elementFromPoint(event.clientX, event.clientY))
      )
        close(true);
    }
  });
  for (const type of ["pointercancel", "lostpointercapture"])
    host.addEventListener(type, () => {
      gesture = null;
      highlight(null);
    });

  host.addEventListener("click", (event) => {
    if (suppressClick) return;
    const option = event.target.closest("[data-map-view]");
    if (option && options.includes(option)) select(option);
    else if (trigger.contains(event.target)) {
      if (menu.hidden) open();
      else close(true);
    }
  });

  host.addEventListener("keydown", (event) => {
    const index = options.indexOf(document.activeElement);
    if (event.key === "Escape" && !menu.hidden) {
      event.stopPropagation();
      close(true);
    } else if (event.key === "Tab") {
      close(true);
      return;
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const next = event.key === "ArrowDown" ? 1 : -1;
      event.stopPropagation();
      if (menu.hidden) open();
      else if (index < 0) options[next > 0 ? 0 : options.length - 1].focus();
      else options[(index + next + options.length) % options.length].focus();
    } else if (!menu.hidden && ["Home", "End"].includes(event.key)) {
      options[event.key === "Home" ? 0 : options.length - 1].focus();
    } else return;
    event.preventDefault();
  });

  for (const type of ["pointerdown", "focusin"])
    document.addEventListener(type, (event) => {
      if (!host.contains(event.target)) close();
    });
  window.addEventListener("atlas:back", (event) => {
    if (menu.hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    close(true);
  });

  return {
    update(view) {
      current = view;
      label.textContent = mapViews[view];
      trigger.dataset.mapViewSelected = view;
      trigger.setAttribute("aria-label", `Вид карты: ${mapViews[view]}`);
      for (const option of options)
        option.setAttribute(
          "aria-checked",
          String(option.dataset.mapView === view),
        );
    },
  };
}
