// A closer look at the same plan. This control is not a route or a choice
// of where the user is standing.
export function roomOpeningControls(card, scene, getPadding) {
  const marks = scene.selectedOpenings;
  if (!marks?.length) return;
  const printed = marks[0].printed;
  const section = document.createElement("details");
  section.className = "room-openings";
  const label = document.createElement("summary");
  const names = printed
    ? ["Знак входа на схеме", "Знаки входа на схеме"]
    : ["Проём на плане", "Проёмы на плане"];
  label.textContent =
    marks.length > 1 ? names[1] + " · " + marks.length : names[0];
  const note = document.createElement("p");
  note.className = "room-note";
  note.textContent = printed
    ? "Оранжевым выделены условные обозначения со стороны коридора. Положение дверей приблизительное."
    : "Оранжевым выделены проёмы по плану. Возможность прохода уточните на месте.";
  const controls = document.createElement("div");
  function add(text, title, action, id) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", title);
    button.className = "secondary-button";
    if (id) {
      button.dataset.opening = id;
      button.setAttribute("aria-pressed", "false");
    }
    button.onclick = () => {
      if (!section.isConnected || card.hidden) return;
      for (const other of controls.querySelectorAll("[data-opening]"))
        other.setAttribute("aria-pressed", String(other === button));
      action();
    };
    controls.append(button);
  }
  for (const [i, d] of marks.entries()) {
    const name = printed ? "знак входа" : "проём";
    const title =
      "Приблизить " +
      name +
      (marks.length > 1 ? " " + (i + 1) + " из " + marks.length : "");
    add(
      marks.length === 1 ? "Приблизить" : String(i + 1),
      title,
      () => scene.focusOpening(d.id, getPadding()),
      d.id,
    );
  }
  add("Целиком", "Показать помещение целиком", () => {
    if (scene.selectedRoom)
      scene.selectRoom(scene.selectedRoom, { padding: getPadding() });
  });
  section.append(label, note, controls);
  card.append(section);
}
