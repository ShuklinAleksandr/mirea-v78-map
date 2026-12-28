// Relative views for rooms without a confirmed door on the campus plan.
// All geometry is local to the diagram. Nothing here is a navigation point.
const repeat = (count, draw) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("");

function room(x, y, w, h) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dbeaf3" stroke="#43637d" stroke-width="3"/>`;
}
function line(d, color, width = 6) {
  return `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
}
function windows(d) {
  return line(d, "#45a4ce") + line(d, "#fff", 2);
}
function door(d) {
  return line(d, "#007566", 8) + line(d, "#fff", 3);
}
function leader(d) {
  return line(d, "#607e95", 1.4);
}
function row(x, y, count, step, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
  <rect x="-8" width="16" height="${count * step}" rx="2" fill="#fff" stroke="#8ca7b8"/>
  ${repeat(
    count,
    (i) => `<g transform="translate(0 ${(i + 0.5) * step})">
    <rect x="1" y="-4.8" width="4" height="9.6" rx="1" fill="#b9ccd8"/>
    <path d="M-4 -5.8v11.6" stroke="#244561" stroke-width="3" stroke-linecap="round"/>
  </g>`,
  )}
  </g>`;
}

// strominka-003 and 093. Screen along x=0. Door centres at 13% and 62%.
// The two groups in each row are separated by a narrow central gap.
function class322() {
  return diagram(
    240,
    "322.1 и 322.2. Если смотреть из класса на две двери, экран слева. Напротив дверей три окна. Столы с компьютерами в три ряда.",
    `
   ${room(84, 30, 168, 175)}
   ${door("M96 30h20 M178 30h19")}
   ${windows("M104 205h34 M170 205h34 M215 205h33")}
   ${line("M87 41v80", "#2c5687", 5)}
   ${line("M88 41v80", "#fff", 2)}
   <rect x="92" y="61" width="12" height="36" rx="2" fill="#b68353"/>
   <rect x="113" y="130" width="18" height="58" rx="2" fill="white" stroke="#8ca7b8"/>
   <path d="M126 160v14" stroke="#244561" stroke-width="3" stroke-linecap="round"/>
   ${[154, 190, 224].map((x) => row(x, 46, 4, 16) + row(x, 123, 4, 16)).join("")}
   ${leader("M106 25v-10h18 M188 25v-10h-8 M80 79H65 M171 210v6")}
   <text x="152" y="20" text-anchor="middle" fill="#006358">Двери</text>
   <text x="10" y="84">Экран</text>
   <text x="172" y="230" text-anchor="middle">Окна</text>
   ${leader("M236 54h24")}
   <text x="265" y="59">Ряды</text>
   <text x="265" y="83">с ПК</text>`,
  );
}

// strominka-054…058. One entrance, two window groups, seven stations
// on each long side and two more beneath the windows.
function sun() {
  return diagram(
    240,
    "Sun. При взгляде на дверь из комнаты экран справа. В центре длинный стол. Компьютеры стоят вдоль боковых стен и у окон.",
    `
   ${room(101, 30, 138, 175)}
   ${door("M124 30h21")}
   ${line("M151 34h75", "#2c5687", 5)}
   ${line("M151 34h75", "#fff", 2)}
   ${windows("M108 205h64 M199 205h36")}
   ${row(112, 38, 7, 22)}${row(228, 192, 7, 22, 180)}${row(148, 194, 2, 22, -90)}
   <rect x="151" y="62" width="38" height="102" fill="white" rx="2" stroke="#8ca7b8"/>
   <path d="M151 85h38 M151 125h38 M170 86v78" stroke="#a9bfcd"/>
   <rect x="156" y="68" width="11" height="4" rx="1" fill="#244561"/>
   <path d="M174 70h10v8h-10z" fill="#9eb5c7" stroke="#365875"/>
   ${leader("M134 25V15h-14 M187 29V15h10 M149 109H96 M170 210v5")}
   <text x="113" y="20" text-anchor="end" fill="#006358">Дверь</text>
   <text x="202" y="20">Экран</text>
   <text x="89" y="105" text-anchor="end">Общий</text>
   <text x="89" y="129" text-anchor="end">стол</text>
   <text x="170" y="230" text-anchor="middle">Окна</text>`,
  );
}

// mirea-005…008. From the glass door toward the high windows the
// instruments are on the left. The spiral and five posters are opposite.
function radio() {
  return diagram(
    168,
    "Музей радио. Стоя у стеклянной двери лицом к окнам, слева видны кубки и ряд приборов, справа спираль и плакаты. Экран под окнами.",
    `
   ${room(36, 48, 268, 69)}
   ${door("M304 61v43")}${windows("M36 58v49")}
   ${line("M42 70v25", "#244561", 5)}
   ${repeat(5, (i) => `<rect x="${54 + i * 39}" y="48" width="24" height="6" rx="1" fill="#7c4c92"/>`)}
   <path d="M237 50h32v7h-32z" fill="#283549"/>
   <path d="M47 98H282V115H47z" fill="#fafbfb" stroke="#7696ad"/>
   <path d="M54 106h222" stroke="#837092" stroke-width="7" stroke-dasharray="14 5 7 11"/>
   <rect x="284" y="102" width="12" height="12" rx="2" fill="#ba7828" stroke="#825422"/>
   ${leader("M115 46V37 M253 46V30 M304 56V28 M42 68L29 37 M124 118v18 M290 119v17")}
   <text x="14" y="29">Экран</text>
   <text x="81" y="33">Плакаты</text>
   <text x="243" y="34" text-anchor="end">Спираль</text>
   <text x="331" y="22" text-anchor="end" fill="#006358">Дверь</text>
   <text x="122" y="153" text-anchor="middle">Столы с приборами</text>
   <text x="290" y="153" text-anchor="middle">Кубки</text>`,
  );
}

// museum-001…011. Only relative landmarks. Do not extrapolate the shape
// of the walls or choose a room polygon from those views.
function university() {
  return diagram(
    204,
    "Музей РТУ МИРЭА. Если войти через бордовую дверь, справа стоят синие флаги и экран. Дальше справа ряд окон, впереди красные знамёна. У противоположного угла витрина с формой.",
    `
    <rect x="66" y="51" width="191" height="108" fill="#dbeaf3" rx="4"/>
    <path d="M69 56h33v16H85v22H69z" fill="#9bb6cb" stroke="#547894"/>
    <path d="M75 64h21 M78 72v14" fill="none" stroke="#435468" stroke-width="6"/>
    <path d="M115 60h100 M233 64v71 M79 104v42h17" fill="none" stroke="#a27e5c" stroke-dasharray="19 5" stroke-width="9"/>
    ${windows("M257 57v83")}
    <rect x="134" y="95" width="46" height="27" rx="3" fill="#f3f6f7" stroke="#7894aa"/>
    <path d="M142 108h31" stroke="#a13d42" stroke-width="14" stroke-dasharray="8 3"/>
    <path d="M111 160h23" stroke="#8c3846" stroke-width="7"/>
    <path d="M140 151h24" stroke="#1765bc" stroke-width="11" stroke-dasharray="4 2"/>
    <rect x="171" y="146" width="25" height="10" rx="2" fill="#367dcd" stroke="#163458" stroke-width="2"/>
    ${leader("M84 55V18h-9 M159 94V83 M262 99h10 M123 166v10h-20 M152 162v16 M185 159v17h37")}
    <text x="12" y="23">Форма</text>
    <text x="158" y="81" text-anchor="middle" fill="#8b353d">Знамёна</text>
    <text x="276" y="104">Окна</text>
    <text x="97" y="181" text-anchor="end" fill="#8c3846">Дверь</text>
    <text x="152" y="194" text-anchor="middle">Флаги</text>
    <text x="228" y="181">Экран</text>`,
  );
}

function diagram(height, label, content) {
  return `<figcaption>Вид сверху по панорамам · без масштаба</figcaption><svg viewBox="0 0 340 ${height}" role="img" aria-label="${label}">
    <g fill="#203d56" font-size="16" font-weight="600">${content}</g>
  </svg>`;
}

const views = new Map([
  ["class322", class322],
  ["sun", sun],
  ["university", university],
  ["radio", radio],
]);

export function areaSurvey(key) {
  return views.get(key)?.() ?? "";
}
