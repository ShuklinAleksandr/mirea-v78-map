import { getJSON, resolveAssetUrl } from "../data/client.js";
import { resolveInitialView } from "../data/navigation.js";
import { replaceMapView } from "../mobile.js";
import "./plan-fallback.css";

export async function openPlanFallback() {
  const view = document.querySelector("#error");
  const shell = document.querySelector(".map-shell");
  // Remove controls whose handlers require the renderer. Keep the existing
  // offline status node alive for service-worker messages.
  const offline = document.querySelector("#offline-status");
  view.classList.add("plan-fallback");
  view.innerHTML = `
    <h1>Поэтажные планы РТУ МИРЭА</h1>
    <p>Графический режим недоступен. Здесь можно открыть исходную схему этажа.</p>
    <div id="fallback-controls" hidden>
      <label>Кампус<select id="fallback-campus"></select></label>
      <label>Этаж<select id="fallback-floor"></select></label>
      <a id="fallback-plan-link">Открыть схему целиком</a>
    </div>
    <p id="fallback-load-status" role="status">Загружаем список этажей…</p>
    <img id="fallback-plan" hidden alt="">
    <button type="button">Перезапустить карту</button>`;
  view.querySelector("button").onclick = () => location.reload();
  if (offline) view.append(offline);
  for (const child of document.querySelector("#app").children) {
    if (child !== shell) child.hidden = true;
  }
  for (const child of shell.children) {
    if (child !== view) child.hidden = true;
  }
  view.hidden = false;
  const campusSelect = view.querySelector("#fallback-campus");
  const floorSelect = view.querySelector("#fallback-floor");
  const message = view.querySelector("#fallback-load-status");
  const image = view.querySelector("#fallback-plan");
  const link = view.querySelector("#fallback-plan-link");
  try {
    const manifest = await getJSON("/data/manifest.json");
    const campuses = manifest.campuses.filter((campus) =>
      campus.floors.some((floor) => floor.sourcePlanUrl),
    );
    const initial = resolveInitialView(location.hash, { campuses });
    if (!initial) throw new Error("No floor plans");
    campusSelect.replaceChildren(
      ...campuses.map(({ title, id }) => new Option(title, id)),
    );

    function showPlan(persist = true) {
      const campus = campuses.find(({ id }) => id === campusSelect.value);
      const floor = campus.floors.find(({ id }) => id === floorSelect.value);
      const url = resolveAssetUrl(floor.sourcePlanUrl);
      image.hidden = true;
      message.textContent = "Загружаем схему…";
      image.onload = () => {
        image.hidden = false;
        message.textContent = "";
      };
      image.onerror = () => {
        message.textContent =
          "Схема пока недоступна. Проверьте подключение и перезапустите карту.";
      };
      image.alt = `Схема · ${campus.title} · ${floorSelect.selectedOptions[0].textContent}`;
      link.href = url;
      image.src = url;
      const params = new URLSearchParams({
        campus: campus.id,
        floor: floor.id,
        view: "floor",
        projection: "2d",
      });
      if (persist) replaceMapView("#" + params, history.state);
    }

    function showFloors(initialId) {
      const campus = campuses.find(({ id }) => id === campusSelect.value);
      const floors = campus.floors.filter(({ sourcePlanUrl }) => sourcePlanUrl);
      floorSelect.replaceChildren(
        ...floors.map(
          ({ id, level, title }) =>
            new Option(
              title || (level === -1 ? "Цоколь" : `Уровень ${level}`),
              id,
            ),
        ),
      );
      floorSelect.value =
        floors.find(({ id }) => id === initialId)?.id ||
        floors.find(({ level }) => level === 1)?.id ||
        floors[0].id;
      showPlan(!initialId);
    }

    campusSelect.value = initial.campusId;
    campusSelect.onchange = () => showFloors();
    floorSelect.onchange = () => showPlan();
    view.querySelector("#fallback-controls").hidden = false;
    showFloors(initial.floorId);
  } catch {
    message.textContent =
      "Не удалось загрузить список этажей. Для первого открытия понадобится интернет.";
  }
}
