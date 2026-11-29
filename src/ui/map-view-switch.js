import { $ } from "./dom.js";

export function bindMapViewSwitch(onSelect) {
  const projectionToggle = $("#mode-toggle");
  const buildingToggle = $("#building-view-toggle");
  const label = projectionToggle.querySelector("span");
  let current = "3d";
  let buildingActive = false;

  projectionToggle.addEventListener("click", () =>
    onSelect(current === "3d" ? "2d" : "3d"),
  );
  buildingToggle.addEventListener("click", () =>
    onSelect(buildingActive ? current : "building"),
  );

  return {
    update(view, showBuilding) {
      if (view !== current) {
        current = view;
        label.textContent = view.toUpperCase();
        projectionToggle.title =
          view === "3d" ? "Переключить на 2D" : "Переключить на 3D";
        projectionToggle.dataset.changed = "true";
      }
      buildingActive = showBuilding;
      projectionToggle.dataset.mapViewSelected = view;
      projectionToggle.setAttribute("aria-checked", String(view === "3d"));
      buildingToggle.setAttribute("aria-pressed", String(buildingActive));
    },
  };
}
