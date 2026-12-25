import { $ } from "./dom.js";
import { icon } from "./icons.js";
import { isV78Lecture } from "../data/wayfinding-labels.js";
import { presentPlaceIdentity } from "../data/place-location.js";
import "./destination-picker.css";

export function bindDestinationPicker({ scene, state, validate, setContext }) {
  const title = $("#location-pick-banner-text"),
    subtitle = $("#location-pick-validity");
  const heading = $("#destination-heading"),
    symbol = $("#destination-symbol");
  const confirm = $("#location-pick-confirm"),
    reticle = $("#location-crosshair");
  const marker = $("#map-destination-pin");
  let active = false,
    revision = 0,
    timer,
    lastKey,
    accepted = null,
    saved = null,
    trailingCheck;
  $("#destination-back").onclick = () => $("#location-pick-cancel").click();

  function renderPin(endpoint, dot = false) {
    const screen = endpoint && scene.projectMapPin(endpoint.location);
    marker.hidden = !screen;
    if (!screen) return;
    marker.classList.toggle("projected-dot", dot);
    marker.style.left = screen[0] + "%";
    marker.style.top = screen[1] + "%";
  }
  function display(kind, label, detail) {
    const ready = kind === "ready";
    confirm.disabled = !ready;
    reticle.dataset.valid = String(ready);
    if (reticle.dataset.pinState !== kind) {
      reticle.dataset.pinState = kind;
      symbol.dataset.kind = kind;
      symbol.innerHTML = icon(kind === "blocked" ? "info" : "pin", 22);
    }
    title.textContent = label;
    subtitle.textContent = detail;
  }
  function preview(pick) {
    if (!active) return null;
    const floor = state.floorData.find((f) => f.id === pick?.floorId);
    // Re-read the current ground point even on the confirm tap. A response
    // for a previous frame, campus or floor must never enable this button.
    const key = pick
      ? [
          pick.campusId,
          pick.floorId,
          pick.kind,
          pick.areaId,
          ...pick.point.map((n) => n.toFixed(5)),
        ].join(":")
      : "outside";
    if (lastKey === key) return accepted;
    lastKey = key;
    const version = ++revision;
    clearTimeout(timer);
    accepted = null;
    renderPin(null);
    const hint = "Сдвиньте карту до коридора";
    if (!pick || !floor || pick.campusId !== state.campus?.id) {
      display("blocked", "Здесь нет прохода", hint);
      return null;
    }
    const room = pick.room && presentPlaceIdentity(pick.room, floor);
    if (room?.building) setContext(pick.floorId, room.building);
    if (
      pick.roomId ||
      !["unclassified", "corridor", "circulation", "hall"].includes(pick.kind)
    ) {
      const label = room?.label;
      const text =
        label && room?.kind === "room"
          ? "Внутри " +
            (isV78Lecture(room) ? "лектория " : "аудитории ") +
            label
          : pick.kind === "stairs"
            ? "На лестнице"
            : "Выберите место в проходе";
      display("blocked", text, hint);
      return null;
    }
    display("pending", "Выберите точку", "Передвиньте карту под меткой");
    const { campusId, floorId, kind, point, roomId } = pick;
    timer = setTimeout(async () => {
      let result;
      try {
        result = await validate({ campusId, floorId, point, kind, roomId });
      } catch {
        result = { ok: false };
      }
      if (!active || version !== revision) return;
      if (!result?.ok) {
        display(
          "blocked",
          result?.message
            ? "Не удалось выбрать место"
            : "Не удалось проверить точку",
          result?.message?.startsWith("Сдвиньте")
            ? result.message
            : "Проверьте сеть и сдвиньте карту",
        );
        return;
      }
      accepted = result.endpoint;
      setContext(floorId, accepted.building);
      display("ready", accepted.label, result.detail);
      if (result.adjusted) renderPin(accepted, true);
    }, 90);
    return null;
  }
  return {
    get active() {
      return active;
    },
    start() {
      active = true;
      document.body.dataset.destinationPicking = "true";
      heading.hidden = symbol.hidden = false;
      renderPin(null);
      $("#viewport").focus({ preventScroll: true });
    },
    reset() {
      active = false;
      revision++;
      clearTimeout(timer);
      clearTimeout(trailingCheck);
      lastKey = accepted = null;
      delete reticle.dataset.pinState;
      delete document.body.dataset.destinationPicking;
      heading.hidden = symbol.hidden = true;
      renderPin(saved);
    },
    showPin(pin) {
      saved = pin;
      if (!active) renderPin(saved);
    },
    cameraChanged() {
      if (!active) {
        if (saved) renderPin(saved);
        return;
      }
      // The scene samples a moving map every 100ms. Check once after the
      // last change instead of repeating the full floor hit-test every frame.
      clearTimeout(trailingCheck);
      trailingCheck = setTimeout(() => {
        if (active) preview(scene.getCenterLocationPick());
      }, 45);
    },
    preview,
  };
}
