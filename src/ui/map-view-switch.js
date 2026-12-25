import { $ } from "./dom.js";

export function bindMapViewSwitch(onSelect) {
  const projectionToggle = $("#mode-toggle");
  const buildingToggle = $("#building-view-toggle");
  const label = projectionToggle.querySelector("span");
  let current = "3d";
  let buildingAction = "building";

  projectionToggle.addEventListener("click", () =>
    onSelect(current === "3d" ? "2d" : "3d"),
  );
  buildingToggle.addEventListener("click", () => onSelect(buildingAction));

  return {
    update(view, showBuilding, exteriorLocked = false) {
      if (view !== current) {
        current = view;
        label.textContent = view.toUpperCase();
        projectionToggle.title =
          view === "3d" ? "Переключить на 2D" : "Переключить на 3D";
        projectionToggle.dataset.changed = "true";
      }
      projectionToggle.dataset.mapViewSelected = view;
      projectionToggle.setAttribute("aria-checked", String(view === "3d"));
      const locked = showBuilding && exteriorLocked;
      buildingAction = locked
        ? current
        : showBuilding
          ? "lock-exterior"
          : "building";
      const description = locked
        ? "Вид снаружи закреплён. Вернуться внутрь"
        : showBuilding
          ? "Снаружи. Закрепить вид при приближении"
          : "Внутри. Показать здание снаружи";
      buildingToggle.title = description;
      buildingToggle.setAttribute("aria-description", description);
      buildingToggle.setAttribute("aria-pressed", String(showBuilding));
      buildingToggle.toggleAttribute("data-locked", locked);
    },
  };
}
