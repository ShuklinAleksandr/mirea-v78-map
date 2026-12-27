// Elevations of individual sight lines. They deliberately have neither map
// coordinates nor route endpoints. The published plan of А-128 cannot
// locate the mezzanine relative to its labelled door.
import { techCentre } from "../data/vr-places.js";

const blue = "#154883",
  ink = "#203854",
  pale = "#e8f4f9",
  dark = "#334252";
const rect = (x, y, w, h, fill, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path = (d, stroke, w = 2, fill = "none") =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
const repeated = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const group = (x, y, d, content) =>
  `<g transform="translate(${x} ${y}) scale(${d} 1)">${content}</g>`;

function door(x) {
  return (
    rect(x, 29, 39, 65, ink) +
    rect(x + 4, 33, 31, 59, "#bbd5e0") +
    rect(x + 8, 37, 23, 11, "#ffca4b", 1) +
    path(`M${x + 19} 39v4m0 2v.1`, ink) +
    rect(x + 29, 59, 2, 13, ink)
  );
}
function glazing() {
  return (
    rect(19, 22, 442, 148, "#bed5df") +
    repeated(10, (i) => rect(23 + i * 44, 26, 40, 139, "#f1f7f8")) +
    repeated(2, (j) =>
      repeated(9, (i) => {
        const x = 38 + 46 * i,
          y = 60 + j * 78;
        return (
          rect(x + 1, y, 29, 16, dark, 1) +
          rect(x + 4, y + 2, 23, 11, "#7996b6") +
          rect(x + 14, y + 16, 3, 7, dark) +
          rect(x - 2, y + 22, 37, 4, "#9fadb3")
        );
      }),
    ) +
    rect(17, 89, 446, 7, ink) +
    rect(17, 121, 446, 5, "#afcbd9") +
    rect(17, 128, 446, 2, "#b2d3e2")
  );
}
// Positive direction rises to the right as seen facing the glass.
function flight(x, d, run = 122) {
  const r = run / 12;
  return group(
    x,
    0,
    d,
    rect(run, 90, 44, 8, dark) +
      rect(run + 2, 96, 4, 80, dark) +
      path(`M0 176L${run} 94`, ink, 7) +
      repeated(12, (i) => rect(i * r, 170 - i * 6.8, r + 2, 3, dark)) +
      repeated(5, (i) =>
        path(`M${(run * i) / 4} ${174 - i * 20.5}v-30`, "#6d8597", 2.5),
      ) +
      path(`M0 144L${run} 62h42V89H${run}L0 173Z`, "#7a94a5", 1, "#86cce33b") +
      path(`M0 144L${run} 62h42`, ink, 3.8) +
      path(`M${run * 0.2} 119L${run * 0.8} 69h-21m21 0l-7 19`, "white", 13) +
      path(`M${run * 0.2} 119L${run * 0.8} 69h-21m21 0l-7 19`, "#195fe9", 6),
  );
}
function tables() {
  return (
    glazing() +
    rect(48, 20, 19, 151, blue) +
    rect(287, 20, 20, 151, blue) +
    door(241) +
    flight(105, 1, 135) +
    repeated(2, (i) => {
      const x = i ? 385 : 59;
      return (
        rect(x - 3, 174, 6, 28, dark) +
        rect(x - 20, 201, 40, 3, dark) +
        `<ellipse cx="${x}" cy="175" rx="38" ry="9" fill="${i ? "#ef9834" : "#2568b3"}"/>`
      );
    })
  );
}
function paired() {
  return (
    glazing() +
    rect(227, 19, 26, 155, blue) +
    rect(227, 128, 26, 23, "#f9fafb") +
    door(185) +
    door(256) +
    flight(64, 1, 117) +
    flight(416, -1, 117) +
    repeated(12, (i) => {
      const x = 15 + i * 37 + (i >= 6 ? 12 : 0);
      return (
        rect(x + 1, 189, 4, 19, dark) +
        rect(x + 25, 189, 4, 19, dark) +
        rect(x, 180, 30, 18, "#3476c1", 5)
      );
    })
  );
}
function crest() {
  return (
    rect(5, 184, 470, 26, "#486c9a", 12) +
    rect(102, 13, 276, 127, ink) +
    rect(106, 17, 132, 119, "#c0d7e5") +
    rect(242, 17, 132, 119, "#c0d7e5") +
    rect(94, 138, 292, 47, "#837769") +
    // Symbolic double-headed eagle on the glass. No embedded image.
    path(
      "M240 60l-10-13-15-2 12-10 13 11 13-11 12 10-15 2-10 13 M237 65l-45-24 13 39 22 5-9 10 14-1 8 15 8-15 14 1-9-10 22-5 13-39-45 24z",
      "#926025",
      2,
      "#c88a29",
    ) +
    rect(233, 66, 14, 18, blue, 4) +
    [0, 1]
      .map((i) =>
        group(
          i ? 480 : 0,
          0,
          i ? -1 : 1,
          rect(97, 95, 61, 42, "#a7c7d7a1") + path("M97 137V94h61v43", dark, 3),
        ),
      )
      .join("") +
    repeated(4, (i) => {
      const x = 75 + i * 22,
        y = 182 - i * 11;
      return (
        rect(x, y, 480 - 2 * x, 17, "#9a8b7b", 8) +
        rect(x, y, 480 - 2 * x, 9, "#d4c6b5", 5)
      );
    })
  );
}
function science() {
  return (
    rect(0, 0, 480, 172, "#f3efe9") +
    rect(110, 24, 49, 66, "#c9cfce") +
    rect(127, 101, 46, 71, "#b8c2c7") +
    rect(130, 104, 40, 68, pale) +
    rect(140, 113, 19, 5, blue) +
    rect(161, 134, 6, 2, ink) +
    rect(95, 90, 55, 7, dark) +
    flight(280, -1, 116) +
    rect(86, 12, 29, 163, blue) +
    '<text x="311" y="82" font-size="31" letter-spacing="3" fill="#334252">НАУКА</text>'
  );
}
const views = [
  [
    "Столики",
    tables,
    "Встаньте у круглых столиков лицом к стеклянной стене. Лестница поднимается вправо к двери у синей колонны.",
  ],
  [
    "Кресла",
    paired,
    "У синих кресел встаньте спиной к экранам. Левый марш поднимается вправо, правый — влево. У каждой двери своя площадка.",
  ],
  [
    "Герб",
    crest,
    "У стеклянных дверей с золотым гербом видны четыре закруглённые ступени и верхняя площадка. По бокам стоят стеклянные ограждения.",
  ],
  [
    "Наука",
    science,
    "У надписи «Наука» лестница поднимается влево за колонну. Под ней есть дверь. Доступ наверх уточните на месте.",
  ],
];
export function techStairs(card, room) {
  if (
    (room?.roomId || room?.id) !== techCentre ||
    room.placeEvidence?.scene !== "mirea-294"
  )
    return;
  const section = card.querySelector(".place-details");
  if (!section) return;
  section.querySelector("summary").textContent = "Лестницы внутри А-128";
  const diagram = document.createElement("div");
  diagram.className = "tech-stairs";
  const options = document.createElement("div");
  options.setAttribute("role", "group");
  options.setAttribute("aria-label", "Найти лестницу по ориентиру");
  const image = document.createElement("div");
  image.setAttribute("aria-hidden", "true");
  const caption = document.createElement("p");
  caption.setAttribute("aria-live", "polite");
  const show = (i) => {
    const [, draw, text] = views[i];
    for (const [j, button] of [...options.children].entries())
      button.setAttribute("aria-pressed", String(j === i));
    image.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="210" viewBox="0 0 480 210">${rect(0, 0, 480, 210, pale)}${rect(0, 158, 480, 52, "#ded8cf")}${draw()}</svg>`;
    caption.textContent = text;
  };
  for (const [i, [name]] of views.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.onclick = () => show(i);
    options.append(button);
  }
  diagram.append(options, image, caption);
  section.querySelector("summary").after(diagram);
  section.querySelector(".source-status").textContent =
    "Схемы по панорамам РТУ МИРЭА. Положение лестниц на плане этажа уточняется.";
  section.addEventListener("toggle", () => {
    if (!section.open) return;
    const available = section.closest(".sidebar-scroll")?.clientHeight ?? 0;
    if (section.offsetHeight <= available)
      section.scrollIntoView({ block: "nearest" });
    else diagram.scrollIntoView({ block: "start" });
  });
  show(0);
}
