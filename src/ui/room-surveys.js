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

// Stromynka 062–063. The door is recessed. The perimeter
// benches and the central tables are shown separately.
function sensors() {
  const rack = (x, y, angle, length, screens) =>
    `<g transform="translate(${x} ${y}) rotate(${angle})">
      <rect width="${length}" height="26" rx="2" fill="#fff" stroke="#7993a6"/>
      <rect x="2" y="1" width="${length - 4}" height="9" rx="1" fill="#a5b8c5"/>
      <path d="M1 10h${length - 2}" stroke="#c64c47" stroke-width="3"/>
      ${Array.from({ length: screens }, (_, i) => `<rect x="${((i + 0.5) * length) / screens - 7}" y="14" width="14" height="6" rx=".7" fill="#263c51"/>`).join("")}
    </g>`;
  return `<svg viewBox="0 0 356 316" role="img" aria-label="111/2. Если встать спиной к окнам, доска справа от двери в нише. Столы в центре, стойки вдоль стен и у окон.">
    <rect width="356" height="316" fill="#eff5fa"/>
    <g transform="translate(48 38)">
      <path d="M0 22H86V0H140V22H259V248H0Z" fill="#dbeaf3" stroke="#43637d" stroke-width="4"/>
      <path d="M101 0h36" stroke="#8c5124" stroke-width="8"/>
      <rect x="141" y="23" width="60" height="6" rx="2" fill="#fff" stroke="#304958" stroke-width="2"/>
      <rect x="206" y="25" width="21" height="15" rx="1" fill="#b99577"/>
      <path d="M119 -4v-10 M172 20v-25l10 -8 M130 253v11" stroke="#597289" stroke-width="1.5" fill="none"/>
      <path d="M5 248h48 M92 248h56 M193 248h53" stroke="#62bde4" stroke-width="7"/>
      <path d="M5 248h48 M92 248h56 M193 248h53" stroke="white" stroke-width="2"/>
      ${rack(4, 203, -90, 163, 5)}
      ${rack(255, 44, 90, 162, 6)}
      ${rack(221, 237, 180, 187, 6)}
      ${rack(32, 26, 0, 50, 2)}
      <rect x="71" y="120" width="112" height="44" rx="3" fill="#35475c"/>
      <path d="M71 141h91 M162 120v44" stroke="#586b7f" stroke-width="1"/>
    </g>
    <g fill="#203d56" font-size="16" font-weight="600" text-anchor="middle">
      <text x="146" y="20">Дверь 111/2</text>
      <text x="254" y="20">Доска</text>
      <text x="164" y="186" fill="#fff">Столы</text>
      <text transform="translate(32 163) rotate(-90)">Стойки</text>
      <text transform="translate(325 163) rotate(90)">Стойки</text>
      <text x="178" y="310">Окна</text>
    </g>
  </svg>`;
}

// Stromynka 090–092. Local basis of stromynka_polymers_fit.py,
// 41 px per unit. The dashed rims are above the yellow work area.
// The two doors are observed landmarks. Their destinations are unknown.
function polymers() {
  const instrument = (x, y, w, h) => `<g transform="translate(${x} ${y})">
    <rect width="${w}" height="${h}" rx="2" fill="#fff" stroke="#7993a6"/>
    <rect x="3" y="3" width="${w - 6}" height="8" rx="1" fill="#b9cddd"/>
    <circle cx="14" cy="${h - 10}" r="7" fill="#425973"/>
    <circle cx="${w - 14}" cy="${h - 10}" r="7" fill="#425973"/>
    <circle cx="${w - 14}" cy="${h - 10}" r="4" fill="#94acbc"/>
  </g>`;
  return `<svg viewBox="0 0 360 313" role="img" aria-label="Лаборатория полимерных композитов на панорамах. Спиной к окнам, широкая тёмная дверь впереди, красная слева. Под двумя вытяжками стоят жёлтые станки. Справа столы с приборами.">
    <rect width="360" height="313" fill="#eff5fa"/>
    <g transform="translate(63 38)">
      <rect width="233" height="246" fill="#dbeaf3" stroke="#43637d" stroke-width="4"/>
      <path d="M155 0h53" stroke="#283d57" stroke-width="8"/>
      <path d="M196 -4v8" stroke="#dbeaf3" stroke-width="2"/>
      <path d="M0 25v42" stroke="#943c33" stroke-width="8"/>
      <path d="M30 246h45 M149 246h51" stroke="#62bde4" stroke-width="7"/>
      <path d="M30 246h45 M149 246h51" stroke="white" stroke-width="2"/>
      <path d="M181 -4v-10 M-5 46h-15 M82 120h25 M213 147h38" stroke="#597289" stroke-width="1.5" fill="none"/>
      <rect x="71" y="3" width="56" height="22" rx="2" fill="#c59b75"/>
      <rect x="199" y="10" width="31" height="84" rx="2" fill="#ab856d"/>
      <path d="M199 46h31" stroke="#765c48" stroke-width="1"/>
      <rect x="206" y="17" width="17" height="15" rx="2" fill="#6c8291"/>
      <rect x="204" y="58" width="21" height="23" rx="1" fill="#566477"/>
      <rect x="79" y="204" width="89" height="30" rx="2" fill="#be9470"/>
      <path d="M111 205v28" stroke="#765c48"/>
      <path d="M121 226h30" stroke="#253956" stroke-width="5"/>
      <rect x="125" y="210" width="22" height="7" rx="2" fill="#566477"/>
      ${instrument(183, 104, 46, 38)}
      ${instrument(175, 199, 54, 34)}
      <g fill="#eeb324" stroke="#935911" stroke-width="1.5">
        <rect x="46" y="73" width="28" height="57" rx="4"/>
        <rect x="41" y="133" width="29" height="31" rx="5" transform="rotate(18 55 148)"/>
        <rect x="73" y="141" width="53" height="31" rx="4"/>
      </g>
      <path d="M58 84v34 M51 143l10 9 M81 155h36" fill="none" stroke="#576b78" stroke-width="9"/>
      <path d="M-18 159h54" stroke="#597289" stroke-width="1.5" fill="none"/>
      <path d="M39 64H81V135H39Z M68 134H134V179H68Z" fill="none" stroke="#43637d" stroke-width="2" stroke-dasharray="5 3"/>
    </g>
    <g fill="#203d56" font-size="15" font-weight="600">
      <text x="244" y="20" text-anchor="middle">Тёмная дверь</text>
      <text transform="translate(33 89) rotate(-90)" text-anchor="middle" fill="#88352c">Красная дверь</text>
      <text transform="translate(34 200) rotate(-90)" text-anchor="middle">Станки</text>
      <text transform="translate(188 130) rotate(-90)" text-anchor="middle">Вытяжки</text>
      <text transform="translate(338 186) rotate(90)" text-anchor="middle">Приборы</text>
      <text x="179" y="306" text-anchor="middle">Окна</text>
    </g>
  </svg>`;
}

export function localSurvey(room, floor) {
  const scene = room?.placeEvidence?.scene;
  if (!scene || vrObservation(room, floor)?.evidence.scene !== scene)
    return null;
  if (scene === "strominka-090")
    return {
      heading: "Лаборатория на панорамах",
      image: polymers(),
      caption:
        "Вероятное место съёмки — комната 2 у 151. По панорамам нельзя установить границы комнат 2, 2.1, 2.2 и 2.3.",
    };
  if (scene === "strominka-062")
    return {
      heading: "Схема лаборатории 111/2",
      image: sensors(),
      caption:
        "Так выглядит помещение в экскурсии. На плане контур шире. Перегородки внутри него не подтверждены.",
    };
  if (scene !== "mirea-106") return null;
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
  figure.prepend(caption);
  title.after(figure);
  details.addEventListener("toggle", () => {
    if (details.open) {
      // Keep the uncertainty notice in sight even if the entire drawing
      // does not fit in the mobile sheet in landscape orientation.
      figure.scrollIntoView({ block: "nearest" });
      title.scrollIntoView({ block: "nearest" });
    }
  });
}
