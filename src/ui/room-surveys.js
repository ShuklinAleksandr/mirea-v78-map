import { vrObservation } from "../data/vr-places.js";

// Local views only. The room seen on the tour can be a subdivision of the
// source polygon. No floor coordinates, links through closed doors, or pins.
const four = (draw) => Array.from({ length: 4 }, (_, i) => draw(i)).join("");
function deskRow(x) {
  return `<g transform="translate(${x} 0)">
    <rect x="0" y="41" width="24" height="101" rx="2" fill="#fff" stroke="#93adbf"/>
    <path d="M0 91.5h24" stroke="#93adbf"/>
    ${four(
      (i) => `<g transform="translate(0 ${54 + i * 25})">
      <rect x="-7" y="-7" width="10" height="14" rx="4" fill="#7793a9"/>
      <rect x="6" y="-6" width="4" height="12" rx="1" fill="#c6d9e3"/>
      <rect x="15" y="-6" width="5" height="12" rx="2" fill="#a3bdcb"/>
      <path d="M17 -8v16" stroke="#214368" stroke-width="3" stroke-linecap="round"/>
    </g>`,
    )}
  </g>`;
}

// mirea 106 and 107, scripts/vr-audit/v_rooms_fit.py, about 38 px
// per model unit. Window to the left, glass door above, board at right.
// Separate desk rows by the observed gaps. The two opaque leaves are
// landmarks, not exits. Do not mark the neighbouring rooms in 108–111.
function diagnostics() {
  return `<svg viewBox="0 0 366 222" role="img" aria-label="В-203. Если смотреть от окна к доске, стеклянная дверь слева. Пять рядов по четыре компьютера. Справа и у доски видны белые двери.">
 <rect width="366" height="222" fill="#eff5fa"/>
 <g transform="translate(28 39)">
   <rect width="309" height="148" rx="1" fill="#dbeaf3" stroke="#43637d" stroke-width="4"/>
   <path d="M132 0v7h175V0" fill="#a2c2d5"/>
   <path d="M0 10v128" stroke="#62bde4" stroke-width="6"/>
   <path d="M0 10v128" stroke="#fff" stroke-width="2"/>
   <path d="M6 0h54" stroke="#007566" stroke-width="7"/>
   <path d="M7 0h52" stroke="white" stroke-width="2"/>
   <path d="M96 148h33M309 9v34" stroke="#a86424" stroke-width="7"/>
   <path d="M96 148h33M309 9v34" stroke="#fff" stroke-width="4"/>
   <path d="M33 -4v-10 M313 26h8v-38h-13 M113 152v9" stroke="#597289" stroke-width="1.5" fill="none"/>
   ${[13, 60, 117, 163, 207].map(deskRow).join("")}
   <rect x="266" y="55" width="6" height="47" rx="1" fill="#fff" stroke="#385671" stroke-width="2"/>
 </g>
 <g fill="#203d56" font-size="15" font-weight="600">
  <text x="15" y="20" fill="#006358">Стеклянная дверь В-203</text>
  <text x="344" y="20" text-anchor="end">Белая дверь</text>
  <text x="141" y="216" text-anchor="middle">Белая дверь</text>
  <text transform="translate(16 113) rotate(-90)" text-anchor="middle">Окно</text>
  <text transform="translate(320 117) rotate(-90)" text-anchor="middle">Доска</text>
 </g></svg>`;
}

export function localSurvey(room, floor) {
  if (
    room?.placeEvidence?.scene !== "mirea-106" ||
    vrObservation(room, floor)?.evidence.scene !== "mirea-106"
  )
    return null;
  return {
    heading: "Схема класса В-203",
    image: diagnostics(),
    caption:
      "Видимая часть класса по двум панорамам. Пять рядов по четыре компьютера. Положение перегородок на этаже уточняется.",
  };
}

export function roomSurvey(card, room, floor) {
  const view = localSurvey(room, floor);
  if (!view) return;
  const details = card.querySelector(".place-details");
  if (!details) return;
  const title = details.querySelector("summary");
  title.textContent = view.heading;
  const figure = document.createElement("figure");
  figure.className = "room-survey";
  figure.innerHTML = view.image;
  const caption = document.createElement("figcaption");
  caption.textContent = view.caption;
  figure.append(caption);
  title.after(figure);
  details.addEventListener("toggle", () => {
    if (details.open)
      figure.querySelector("svg").scrollIntoView({ block: "nearest" });
  });
}
