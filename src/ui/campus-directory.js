import { campusDirectory, campusSources } from "../data/campus-directory.js";
import { $, escape } from "./dom.js";

function externalLink(url, label) {
  return `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a>`;
}

function campusEntry(entry, manifest, currentId, places) {
  const campus = manifest?.campuses.find((item) => item.id === entry.id);
  const entrance = places?.find((place) => place.id === entry.entranceId);
  const floor =
    campus?.floors.find((item) => item.id === entrance?.floorId) ||
    campus?.floors.find((item) => item.level === 1) ||
    campus?.floors[0];
  const current = currentId === entry.id;
  const address = `${entry.city}, ${entry.address}`;
  const links = [];
  if (floor) {
    const parameters = new URLSearchParams({
      campus: entry.id,
      view: "floor",
      floor: floor.id,
      projection: "2d",
    });
    links.push(
      `<a data-open-campus="${entry.id}" href="#${parameters}" ${current ? 'aria-current="location"' : ""}>${current ? "Вернуться к карте" : "Открыть этажи"}</a>`,
    );
    const overview = new URLSearchParams({
      campus: entry.id,
      view: "overview",
      projection: "building",
    });
    links.push(
      `<a data-campus-exterior="${entry.id}" href="#${overview}">Осмотреть здание в 3D</a>`,
    );
  }
  if (entry.plan)
    links.push(externalLink(entry.plan, "Схема Студсоюза · PDF, 2023"));
  links.push(
    externalLink(
      `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`,
      "На городской карте",
    ),
  );
  if (entry.officialMap)
    links.push(externalLink(entry.officialMap, "Официальная карта · Пульс"));
  if (entry.source) links.push(externalLink(entry.source, "Сайт филиала"));
  const details = [
    entry.name,
    entry.metro && `м. ${entry.metro}`,
    floor && `Уровней на карте: ${campus.floors.length}`,
    entry.id === "mp-1" && "Схематические планы без маршрутов",
    entry.plan && "Схема этажей 1, 2, 3 и 6",
    !floor && !entry.plan && "Городская карта",
  ].filter(Boolean);
  return `<li data-directory-campus="${entry.id}"><b>${escape(address)}</b>${details.length ? `<p>${escape(details.join(" · "))}</p>` : ""}<div class="campus-links">${links.join("")}</div></li>`;
}

export function bindCampusDirectory(state) {
  const dialog = $("#campus-directory-dialog");
  const trigger = $("#campus-directory-open");
  // Keep the compact search sheet in place until the click opens the dialog.
  trigger.addEventListener("mousedown", (event) => {
    if (event.button === 0 && document.activeElement === $("#search"))
      event.preventDefault();
  });
  trigger.onclick = () => {
    trigger.focus({ preventScroll: true });
    const group = (title, rows, source, linkLabel) =>
      `<section><h3>${title}</h3><ul>${rows.map((entry) => campusEntry(entry, state.manifest, state.campus?.id, state.searchCatalog)).join("")}</ul>${externalLink(source, linkLabel)}</section>`;
    $("#campus-directory-list").innerHTML =
      group(
        "Москва",
        campusDirectory.filter((campus) => campus.city === "Москва"),
        campusSources.moscow,
        "Кампусы на сайте РТУ МИРЭА",
      ) +
      group(
        "Филиалы",
        campusDirectory.filter((campus) => campus.city !== "Москва"),
        campusSources.branches,
        "Адреса и контакты РТУ МИРЭА",
      );
    dialog.showModal();
    trigger.setAttribute("aria-expanded", "true");
  };
  dialog.addEventListener("close", () =>
    trigger.setAttribute("aria-expanded", "false"),
  );
  $("#campus-directory-close").onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    const link = event.target.closest(
      "[data-open-campus], [data-campus-exterior]",
    );
    if (link?.dataset.openCampus === state.campus?.id) event.preventDefault();
    if (link || event.target === dialog) dialog.close();
  });
}
