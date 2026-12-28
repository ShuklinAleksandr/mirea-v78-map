const storageKey = "campus-project-theme";
const select = document.querySelector("#theme");
const darkSources = document.querySelectorAll(
  "picture source[data-theme-dark]",
);
const themeMedia = new Map([
  ["system", "(prefers-color-scheme: dark)"],
  ["light", "not all"],
  ["dark", "all"],
]);

function applyTheme(value) {
  if (value === "system") {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = value;
  }
  for (const source of darkSources) source.media = themeMedia.get(value);
  select.value = value;
}

let initial = "system";
try {
  const saved = localStorage.getItem(storageKey);
  if (themeMedia.has(saved)) initial = saved;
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

const optics = document.querySelector(".optics");
const motionAllowed = window.matchMedia(
  "(prefers-reduced-motion: no-preference)",
);

function watchGlassMotion() {
  let frame = 0;
  function updateHighlight() {
    frame = 0;
    const bounds = optics.getBoundingClientRect();
    const distance = Math.max(1, window.scrollY + bounds.bottom);
    const progress = Math.max(0, Math.min(1, window.scrollY / distance));
    optics.style.setProperty(
      "--glint-position",
      (84 - 68 * progress).toFixed(2) + "%",
    );
    optics.style.setProperty("--route-offset", (-0.95 * progress).toFixed(4));
  }
  function scheduleHighlight() {
    if (!frame) frame = requestAnimationFrame(updateHighlight);
  }
  function stopTracking() {
    window.removeEventListener("scroll", scheduleHighlight);
    window.removeEventListener("resize", scheduleHighlight);
    cancelAnimationFrame(frame);
    frame = 0;
  }
  const heroObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      stopTracking();
      return;
    }
    window.addEventListener("scroll", scheduleHighlight, { passive: true });
    window.addEventListener("resize", scheduleHighlight);
    scheduleHighlight();
  });
  heroObserver.observe(optics);
  optics.classList.add("glass-in-motion");

  const cards = document.querySelectorAll(".flagship, .campus-card, .feature");
  const cardObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("glass-enter");
        cardObserver.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  for (const card of cards) cardObserver.observe(card);

  return () => {
    heroObserver.disconnect();
    cardObserver.disconnect();
    stopTracking();
    optics.classList.remove("glass-in-motion");
    optics.style.removeProperty("--glint-position");
    optics.style.removeProperty("--route-offset");
    for (const card of cards) card.classList.remove("glass-enter");
  };
}

if ("IntersectionObserver" in window) {
  let stopMotion;
  function syncMotion() {
    stopMotion?.();
    stopMotion = motionAllowed.matches ? watchGlassMotion() : null;
  }
  motionAllowed.addEventListener("change", syncMotion);
  syncMotion();
}

// All four routes remain available when scripting is disabled.
const picker = document.querySelector(".place-picker");
const choices = [...picker.querySelectorAll("button")];
function showPlace(selected) {
  for (const choice of choices) {
    const active = selected === choice;
    document.getElementById(choice.getAttribute("aria-controls")).hidden =
      !active;
    choice.setAttribute("aria-pressed", String(active));
  }
}
function selectLocation() {
  const match = choices.find(
    (choice) => choice.getAttribute("aria-controls") === location.hash.slice(1),
  );
  if (!match) return;
  showPlace(match);
  // Firefox may have jumped to the anchor while all four articles were
  // stacked. Align it again once the other three no longer take up space.
  const id = match.getAttribute("aria-controls");
  requestAnimationFrame(() => {
    if (location.hash === "#" + id)
      document.getElementById(id).scrollIntoView({ behavior: "instant" });
  });
}
for (const choice of choices) {
  choice.addEventListener("click", () => {
    showPlace(choice);
    const anchor = "#" + choice.getAttribute("aria-controls");
    history.replaceState(history.state, "", anchor);
  });
}
showPlace(choices[0]);
picker.hidden = false;
selectLocation();
window.addEventListener("hashchange", selectLocation);
// WebKit can restore the old scroll position after the module ran on reload.
// Respect the saved position when a user actually navigates back.
window.addEventListener("pageshow", ({ persisted }) => {
  if (!persisted) selectLocation();
});
