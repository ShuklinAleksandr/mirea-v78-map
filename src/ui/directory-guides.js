import { escape } from "./dom.js";

// Local, unscaled wayfinding references. Nothing here is an entrance or
// point in a campus coordinate system. Sources in docs/vr-audit/addresses.md.
function gallery() {
  // college 069 -> 068 -> 067 -> 066 -> 065 -> 060 ... 064.
  const doors = ["202", "203", "204А", "204"]
    .map(
      (n, i) =>
        `<g transform="translate(255 ${107 + i * 29})">
      <path d="M0 -7v14" stroke="#98512d" stroke-width="6"/>
      <text x="-12" y="6" text-anchor="end">${n}</text>
    </g>`,
    )
    .join("");
  return `<svg role="img" aria-label="От 204 мимо 204А, 203 и 202. Налево у мемориала. Через витражный переход и дверь 250 к жёлтым диванам в холле у 261А." viewBox="0 0 310 224">
    <g fill="#e1edf4" stroke="#5d7b91" stroke-width="2">
      <path d="M36 47H298V214H255V87H36"/>
      <rect x="10" y="32" width="54" height="71" rx="8"/>
    </g>
    <path d="M105 47H228M105 87H228" stroke="#0f99bc" stroke-width="6"/>
    <path d="M127 43v8M152 43v8M177 43v8M202 43v8M127 83v8M152 83v8M177 83v8M202 83v8" stroke="white" stroke-width="4"/>
    <path d="M89 47v40" stroke="#783f33" stroke-width="5"/>
    <path d="M18 86h35" stroke="#d89021" stroke-width="10" stroke-linecap="round"/>
    <path d="M250 36h41" stroke="#ad333c" stroke-width="9"/>
    <path d="M277 200V79Q277 67 265 67H38M285 149l-8 -9 -8 9M200 59l-9 8 9 8M53 59l-9 8 9 8" stroke="#007260" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" fill="none"/>
    <g fill="#173955" font-size="17" font-weight="600">
      <text x="12" y="22">261А</text>
      <text x="302" y="22" text-anchor="end">Мемориал</text>
      <text x="166" y="36" text-anchor="middle" fill="#146989">Витражи</text>
      <text x="89" y="110" text-anchor="middle">250</text>
      <text x="12" y="132">Диваны</text>
      ${doors}
    </g>
    <g fill="#006657" font-size="16" font-weight="600">
      <text x="12" y="172">Обратно</text>
      <text x="12" y="192">у мемориала</text>
      <text x="12" y="212">направо</text>
    </g>
  </svg>`;
}

// SUMIREA 2022 p.19 for the full ranges and 2023 p.86 for quadrants.
// The grid groups signs, it does not imply continuous walls or door order.
function numberGroups(level, a, b, c, d, e) {
  function zone(x, y, n, highlight) {
    return `<rect x="${x - 49}" y="${y - 15}" width="98" height="27" rx="6" fill="${highlight ? "#006d60" : "#dcebf4"}"/>
      <text x="${x}" y="${y + 4}" fill="${highlight ? "white" : "#183c58"}">${n}</text>`;
  }
  return `<svg viewBox="0 0 310 76" role="img" aria-label="${level}-й этаж. На схеме сверху слева ${a}, справа ${b}. Лифт в центре. Снизу слева ${c}, по центру ${d}, справа ${e}.">
    <g font-size="16" font-weight="600" text-anchor="middle" fill="#163956">
      ${zone(54, 21, a)}${zone(256, 21, b, level === 6)}
      <text x="155" y="16">${level} этаж</text>
      <text x="155" y="36" font-size="15" font-weight="500">Лифт</text>
      ${zone(54, 59, c, level === 6)}${zone(256, 59, e)}
      <text x="155" y="63">${d}</text>
    </g>
  </svg>`;
}

function levels(rows) {
  return `<dl>${rows.map(([level, place]) => `<div><dt>${escape(level)}</dt><dd>${escape(place)}</dd></div>`).join("")}</dl>`;
}

export function campusGuide(id) {
  let caption, body;
  switch (id) {
    case "sh-23":
      caption = "Схема 2 этажа · 204 → 261А";
      body = gallery();
      break;
    case "sg-22":
      caption = "Аудитории · 2022–2023";
      body =
        numberGroups(6, "601–605", "606–614", "623–629", "622", "615–621") +
        levels([
          ["606", "Дверь в нише у флипчарта"],
          ["629", "Две двери на одной стене"],
        ]) +
        numberGroups(3, "303–306", "307–318", "332–339", "331", "320–330");
      break;
    case "u-7":
      caption = "Ориентиры у лестницы";
      body = levels([
        ["3 этаж", "Дверь 310"],
        ["2 этаж", "Дверь 216"],
        ["1 этаж", "Дверь 116"],
        ["Цоколь", "Гардероб 009"],
      ]);
      break;
    case "stavropol":
      caption = "Аудитории · 2023–2025";
      body = levels([
        ["5 этаж", "513"],
        ["3 этаж", "3А"],
        ["2 этаж", "2А"],
      ]);
      break;
    case "fryazino":
      caption = "Сверьте адрес в приглашении";
      body = levels([
        ["Филиал", "Вокзальная ул., 2а"],
        ["Технопарк", "Территория Восточная Заводская промышленная, 16"],
      ]);
      break;
    default:
      return "";
  }
  return `<figure class="directory-guide"><figcaption>${caption}</figcaption>${body}</figure>`;
}
