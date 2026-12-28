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
function glazing(paired = false) {
  return (
    rect(19, 22, 442, 148, "#bed5df") +
    repeated(10, (i) => rect(23 + i * 44, 26, 40, 139, "#f1f7f8")) +
    repeated(2, (j) =>
      repeated(9, (i) => {
        const x = 38 + 46 * i,
          y = 60 + j * 78;
        return (
          rect(
            x + 1,
            y,
            29,
            16,
            j === 0 && (!paired || i < 5) ? "#93aaba" : dark,
            1,
          ) +
          rect(
            x + 4,
            y + 2,
            23,
            11,
            j === 0 ? (paired && i >= 5 ? "#16293f" : "#c2d4d7") : "#7996b6",
          ) +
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
    glazing(true) +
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

// Elevations are separate views. mirea-301/302 show the two screens
// across a folding partition. They do not establish the hall footprint.
function lecture() {
  const block = (x) =>
    group(
      x,
      0,
      1,
      repeated(4, (i) => path(`M${i * 26} 30l62 58H189`, blue, 7)) +
        rect(47, 37, 115, 69, ink, 3) +
        rect(51, 41, 107, 61, "#2170ba") +
        '<circle cx="104" cy="71" r="15" fill="#78c6f4"/>' +
        rect(42, 123, 128, 5, "#fefefe") +
        repeated(3, (i) => rect(46 + i * 59, 128, 4, 29, dark)) +
        repeated(2, (j) =>
          repeated(5, (i) => {
            const u = i * 40 + 6,
              v = j * 32 + 134;
            return (
              rect(u + 2, v + 12, 3, 18, dark) +
              rect(u + 28, v + 12, 3, 18, dark) +
              rect(u, v, 33, 23, blue, 5) +
              rect(u + 1, v + 2, 31, 16, "#3476c1", 4)
            );
          }),
        ),
    );
  return (
    rect(0, 0, 480, 26, dark) +
    repeated(3, (i) => rect(20 + i * 155, 12, 126, 4, "#fff", 2)) +
    block(15) +
    block(257) +
    rect(225, 26, 30, 133, blue) +
    repeated(4, (i) => rect(208 + i * 4, 25, 3, 133, "#a4a8a6"))
  );
}

// mirea-304,305,308. The raised double door is next to four screens.
// The single grey door on another wall has no verified onward route.
function projects() {
  return (
    rect(0, 0, 480, 159, "#f5f2ea") +
    rect(10, 66, 79, 92, "#d1d2d3") +
    rect(14, 69, 71, 85, "#fff") +
    rect(42, 69, 2, 85, "#a4adb8") +
    rect(51, 109, 9, 3, ink) +
    path("M9 154h82l6 10H4Z", "#a9b5b8", 1, "#c8cac8") +
    rect(4, 164, 93, 9, "#8e949b") +
    repeated(4, (i) => {
      const x = 108 + 92 * i;
      return group(
        x,
        0,
        1,
        repeated(3, (j) =>
          path(`M${4 + j * 10} 0v19l14 15v55l15 15v${9 + 6 * j}`, dark, 3),
        ) +
          rect(0, 45, 77, 46, ink, 3) +
          rect(4, 49, 69, 38, i % 2 ? "#2279ab" : "#586494") +
          rect(11, 76, 45, 3, "#b6d5f3", 1),
      );
    }) +
    rect(103, 143, 368, 7, "#fff") +
    repeated(5, (i) => rect(107 + 89 * i, 150, 4, 29, ink)) +
    repeated(6, (i) =>
      group(
        114 + 59 * i,
        0,
        1,
        rect(7, 121, 34, 21, ink, 1) +
          rect(10, 124, 28, 15, "#4181ad") +
          rect(4, 142, 40, 4, dark) +
          rect(9, 161, 4, 35, ink) +
          rect(35, 161, 4, 35, ink) +
          rect(6, 151, 36, 26, i === 1 ? "#dc8428" : "#3c7db1", 6),
      ),
    )
  );
}

// Looking from the project tables towards the two glass enclosures
// (mirea-306, 308, 309). No assumption about a passage between them.
function printing() {
  const pane = (x, w) =>
    rect(x, 27, w, 142, "#b1c8d6") +
    rect(x + 4, 31, w - 8, 134, "#e4f6fb") +
    repeated(3, (i) => path(`M${x + 24 + 11 * i} 35l-16 60`, "#fff", 3));
  const printer = (x, coil) =>
    group(
      x,
      0,
      1,
      rect(0, 127, 45, 8, dark, 1) +
        path("M5 126V85h35v41M6 105h33", ink, 4) +
        rect(18, 96, 10, 14, ink, 1) +
        rect(15, 120, 14, 7, coil) +
        path("M22 84V65", ink, 3) +
        '<circle cx="22" cy="65" r="13" fill="' +
        ink +
        '"/><circle cx="22" cy="65" r="8" fill="' +
        coil +
        '"/><circle cx="22" cy="65" r="3" fill="white"/>',
    );
  return (
    rect(0, 0, 480, 169, "#f5f2ea") +
    pane(12, 143) +
    pane(221, 246) +
    rect(21, 83, 27, 64, blue) +
    rect(65, 67, 26, 53, ink, 2) +
    rect(69, 71, 18, 42, "#497f9a") +
    rect(97, 96, 43, 24, dark, 2) +
    rect(52, 119, 94, 5, "white") +
    rect(58, 125, 4, 27, dark) +
    rect(137, 125, 4, 27, dark) +
    rect(53, 45, 54, 10, "#719ebc", 3) +
    rect(233, 135, 221, 6, "white") +
    repeated(4, (i) => rect(237 + i * 69, 141, 4, 23, dark)) +
    printer(237, "#e68c24") +
    printer(286, "#568796") +
    printer(357, "#568796") +
    rect(411, 88, 36, 47, ink, 2) +
    rect(416, 94, 26, 31, "#57768d") +
    rect(341, 30, 3, 135, "#b6d2d7") +
    rect(335, 95, 3, 22, ink) +
    rect(347, 95, 3, 22, ink) +
    path("M16 169H151M226 169H462", "#88b3bd", 3)
  );
}

const views = [
  [
    "Столики",
    tables,
    "Встаньте у круглых столиков лицом к стеклянной стене. Лестница поднимается вправо к двери у синей колонны. Наверху класс со светлыми моноблоками.",
  ],
  [
    "Кресла",
    paired,
    "Встаньте спиной к экранам. Левый марш ведёт вправо к светлым моноблокам, правый — влево к чёрным ПК. Двери по разные стороны колонны, у каждой своя площадка.",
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
  [
    "Лекторий",
    lecture,
    "В лектории два больших экрана на фоне синих полос. Между секциями с синими креслами видна складная перегородка. Лестницы к классам за спиной.",
  ],
  [
    "Проекты",
    projects,
    "В проектном классе четыре экрана на стене с чёрными дорожками. Слева от них у белой двойной двери есть ступенька.",
  ],
  [
    "Печать",
    printing,
    "Из проектного класса видны две стеклянные перегородки. За узкой — рабочее место оператора, за широкой — 3D-принтеры с катушками.",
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
  section.querySelector("summary").textContent = "Лестницы и классы А-128";
  const diagram = document.createElement("div");
  diagram.className = "tech-stairs";
  const options = document.createElement("div");
  options.setAttribute("role", "group");
  options.setAttribute("aria-label", "Ориентиры внутри А-128");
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
    button.onclick = () => {
      show(i);
      caption.scrollIntoView({ block: "nearest" });
    };
    options.append(button);
  }
  diagram.append(options, image, caption);
  section.querySelector("summary").after(diagram);
  section.querySelector(".source-status").textContent =
    "Виды по панорамам РТУ МИРЭА. Точные места классов и лестниц на плане этажа уточняются.";
  section.addEventListener("toggle", () => {
    if (!section.open) return;
    const available = section.closest(".sidebar-scroll")?.clientHeight ?? 0;
    if (section.offsetHeight <= available)
      section.scrollIntoView({ block: "nearest" });
    else diagram.scrollIntoView({ block: "start" });
  });
  show(0);
}
