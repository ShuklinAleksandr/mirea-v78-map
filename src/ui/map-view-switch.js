import { $ } from "./dom.js";

export function bindMapViewSwitch(onSelect) {
  const projectionToggle = $("#mode-toggle");
  const buildingToggle = $("#building-view-toggle");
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
      current = view;
      buildingActive = showBuilding;
      projectionToggle.dataset.mapViewSelected = view;
      projectionToggle.setAttribute("aria-checked", String(view === "3d"));
      buildingToggle.setAttribute("aria-pressed", String(buildingActive));
    },
  };
}
