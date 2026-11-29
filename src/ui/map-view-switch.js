import { $ } from "./dom.js";

export const mapViews = {
  "2d": "2D",
  "3d": "3D",
};

export function bindMapViewSwitch(onSelect) {
  const host = $("#map-view-switch");
  const trigger = $("#mode-toggle");
  const buildingToggle = $("#building-view-toggle");
  const menu = $("#map-view-options");
  const options = [...menu.querySelectorAll("[data-map-view]")];
  const reducedEffects = matchMedia(
    "(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)",
  );
  const useGlassMotion = () =>
    !reducedEffects.matches &&
    document.documentElement.dataset.reducedMotion !== "true" &&
    document.documentElement.dataset.mapQuality !== "low";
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
    resetLens();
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

  function resetLens() {
    delete host.dataset.dragging;
    menu.style.removeProperty("--map-view-lens-y");
    menu.style.removeProperty("--map-view-lens-x");
  }
  document.addEventListener("atlas:motion-change", resetLens);

  function followFinger(event, option) {
    if (!option || !useGlassMotion()) {
      resetLens();
      return;
    }
    // Keep the lens on the menu track while its highlight follows the contact.
    const rect = option.getBoundingClientRect();
    const first = options[0];
    const last = options[options.length - 1];
    const y = option.offsetTop + event.clientY - rect.top - rect.height / 2;
    const x = Math.max(
      0,
      Math.min(1, (event.clientX - rect.left) / rect.width),
    );
    host.dataset.dragging = "true";
    menu.style.setProperty("--map-view-lens-x", `${Math.round(x * 100)}%`);
    menu.style.setProperty(
      "--map-view-lens-y",
      `${Math.round(Math.max(first.offsetTop, Math.min(last.offsetTop, y)))}px`,
    );
  }

  host.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.isPrimary === false) return;
    const button = event.target.closest("button");
    button?.setPointerCapture(event.pointerId);
    if (button === trigger && useGlassMotion()) {
      const rect = trigger.getBoundingClientRect();
      trigger.style.setProperty(
        "--map-view-glint-x",
        `${Math.round(((event.clientX - rect.left) / rect.width) * 100)}%`,
      );
    }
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
    const option = optionAt(event);
    highlight(option);
    followFinger(event, option);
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
    resetLens();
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
      resetLens();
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
  buildingToggle.addEventListener("click", () => {
    close();
    onSelect(
      buildingToggle.getAttribute("aria-pressed") === "true"
        ? current
        : "building",
    );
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
    update(view, buildingActive) {
      current = view;
      trigger.dataset.mapViewSelected = view;
      trigger.setAttribute(
        "aria-label",
        `Вид карты 2D/3D (выбрано ${mapViews[view]})`,
      );
      buildingToggle.setAttribute("aria-pressed", String(buildingActive));
      for (const option of options)
        option.setAttribute(
          "aria-checked",
          String(option.dataset.mapView === view),
        );
    },
  };
}
