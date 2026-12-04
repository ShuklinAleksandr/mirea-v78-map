const storageKey = "campus-project-theme";
const select = document.querySelector("#theme");
const pictureSource = document.querySelector("#optics-dark");
const themes = new Set(["light", "dark", "system"]);

function applyTheme(value) {
  if (value === "system") {
    delete document.documentElement.dataset.theme;
    pictureSource.media = "(prefers-color-scheme: dark)";
  } else {
    document.documentElement.dataset.theme = value;
    pictureSource.media = value === "dark" ? "all" : "not all";
  }
  select.value = value;
}

let initial = "system";
try {
  const saved = localStorage.getItem(storageKey);
  if (themes.has(saved)) initial = saved;
} catch {
  // The theme control also works when browser storage is unavailable.
}
applyTheme(initial);
select.closest("label").hidden = false;
select.addEventListener("change", () => {
  applyTheme(select.value);
  try {
    if (select.value === "system") localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, select.value);
  } catch {
    // The choice still applies to this visit.
  }
});
