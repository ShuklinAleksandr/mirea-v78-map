// Signed serials orient the reference chain only. The planner is not given
// this chain. It must find each passage itself from either end.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { probes } from "./transitions.mjs";
import { campuses, root } from "./maps.mjs";
import { sharedOpenings } from "../../src/data/shared-openings.js";
import { withCheckpointCues } from "../../src/data/checkpoint-cues.js";

const passages = [];
function crossing(
  campus,
  id,
  from,
  to,
  chain,
  landmarks,
  height,
  display,
  doc,
  changes,
  options = {},
) {
  passages.push({
    campus,
    id,
    from,
    to,
    chain,
    landmarks,
    height,
    display,
    doc: doc + ".md",
    changes: changes.split(" "),
    kind: "indoor",
    confidence: "B",
    ...options,
  });
}
const a = (...args) => crossing("v-78", ...args);
const k = (...args) => crossing("v-86", ...args);
for (const [wing, doors, landmark] of [
  [
    "Б",
    [15348, 15393],
    "У выхода из А участок 29. Со стороны Б модель под окном, зеркало и расписание.",
  ],
  [
    "В",
    [15322, 15366],
    "Из 24 через светлые рамы. На обратном пути от В‑316 видны полосы на стекле и тактильная полоса.",
  ],
  [
    "Г",
    [-15335, 15336],
    "От 56 к холлу Г‑308. С обратной стороны видно зелёное обрамление, растение и два стенда.",
  ],
  [
    "Д",
    [15339, 15362],
    "Из 29 к узкой части 294 и поперечному коридору у ЛК2. Обратная сторона известна по плану, отделка не подтверждена.",
  ],
])
  a(
    "A-" + wing,
    "А2",
    wing + "3",
    doors,
    landmark,
    "Один уровень. Лестница не требуется, высота порогов не измерена.",
    "На линии указан этаж назначения. В объёме видны ленты остекления" +
      (wing === "В" ? " и свободный низ моста." : "."),
    "a2-links",
    "A2-LINKS A2-GLAZING" + (wing === "В" ? " AV-SHELL" : ""),
  );
a(
  "A-library",
  "А2",
  "И1",
  [20734, -9144, "v78-library-to-i-confirmed-passage:crossing", -9145],
  "От гардероба через площадку и библиотеку. Из И через 456 к холлу 466, далее в открытый торец к 440. Возможен ремонт.",
  "Спуск с разворотом к 475. В обратную сторону подъём.",
  "Участки на двух листах, лестница и непрерывный проход в холле.",
  "i-links",
  "AI-CHOICE AI-VISITS",
);
a(
  "A-yard",
  "А1",
  "И1",
  [8915, -9143, 9142, -9145],
  "Пост охраны, двор, тамбур и холл. Из И от двери главной лестницы прямо к тамбуру.",
  "На одном листе, высота наружных порогов неизвестна.",
  "Два входа и тамбур. В подсказках выбран двор, области А и И фокусируются отдельно.",
  "i-links",
  "AI-CHOICE AI-VISITS",
  { kind: "outside" },
);
a(
  "A-IVC",
  "А1",
  "ИВЦ, лист 1",
  [20726, -8828],
  "Центральная площадка и боковые проёмы. Со стороны ИВЦ из 33 к 199, точное место ответного входа требует фото.",
  "Лестничный переход на одном листе, перепад и номер нижнего этажа не установлены.",
  "Два участка пути, под перекрытием пунктир. Со стороны А показаны ветви лестницы.",
  "stairs",
  "A-LOWER-02",
);
a(
  "D-sport",
  "Д2",
  "Спорткомплекс, низ",
  [9132, 20718, 2559],
  "От окон через 397 к нижнему холлу. В обратную сторону из коридора 5 под площадкой. Лестница в большой зал отдельная.",
  "Спуск внутри галереи. Направление марша на повороте требует фото.",
  "Линия вдоль галереи. Видны нижний проход и подъём к залу слева.",
  "sports",
  "V78-SPORT-GALLERY",
);
a(
  "A-E",
  "А2",
  "Е2",
  [-15298, "v-78-floor2-path-to-e:e1", "v-78-floor2-path-to-e:e21", 15296],
  "От главного входа к КПП № 2, вдоль библиотеки и вокруг торца А. Из Е в обратном порядке. Через КПП № 4 пути нет.",
  "Один лист, неизвестны бордюры и уклоны. К Е‑111 спуск внутри Е.",
  "Уличная линия и знаки КПП. На асфальте нет ложных дверных рам.",
  "e",
  "V78-E-KPP",
  { kind: "outside" },
);
k(
  "K-L0",
  "К0",
  "Л0",
  [-506],
  "Из 39 через дверь 40 к Л‑001, обратно к гардеробу.",
  "Цоколь без смены листа.",
  "Линия через дверь. Подписано направление, отделка по плану неизвестна.",
  "k-gallery",
  "K-GALLERY-03",
);
k(
  "K-L1",
  "К1",
  "Л1",
  [-2602, 2604],
  "От бюста через дерево или от скамей через стекло. Узел у автоматов и белые двери. Со стороны Л‑101 виден общий узел.",
  "Один уровень, лестница рядом в 27 отдельная.",
  "Поворот до порога. Рамки белых и стеклянных дверей, мебель в галерее.",
  "k-gallery",
  "K-GALLERY-02 K-GALLERY-03",
  { variants: [[-2601, 2604]] },
);
k(
  "K-R",
  "К1",
  "Р1",
  [2611, -2766, 2769],
  "От часов налево через 317 к Р‑118. В обратную сторону к часам и галерее К.",
  "Один уровень.",
  "Показаны повороты к корпусу и двери. Часы видны в галерее.",
  "k-gallery",
  "K-GALLERY-03",
);
k(
  "K-M",
  "К1",
  "М1",
  [2768, 2785],
  "От 317 мимо К‑106 к М‑113. Обратно от М‑113 к развилке у Р.",
  "Один уровень.",
  "Смена блока у последней двери и проход через коридор. За часами отделка не установлена.",
  "k-gallery",
  "K-GALLERY-03",
);
for (const [wing, level, doors, ref, variant] of [
  ["О", 1, [-2720, -2718], "От развилки 317 влево к О‑104 и О‑105."],
  ["О", 2, [3798, -3818], "От выхода 5792 влево к О‑203."],
  ["С", 1, [-2648, 2647], "Из 345 вверх по плану к С‑108."],
  [
    "С",
    2,
    [3794, 3923],
    "От К‑211 вверх по плану к С‑223. Два символа входа обозначают один проём.",
    [3795, 3923],
  ],
  ["Т", 1, [-2620, 2619], "От К‑119 вправо к Т‑101."],
  ["Т", 2, [3851, -3910], "От К‑214 вправо к Т‑225."],
])
  k(
    "K-" + wing + level,
    "К" + level,
    wing + level,
    doors,
    ref + " В обратном направлении через те же торцевые двери.",
    "Через площадку без смены этажа, пороги не обмерены.",
    "Проход между торцами, подпись этажа и корпуса. В 3D плоская метка лестницы, форма марша не видна.",
    "itht-towers",
    "V86-OST-02",
    { variants: variant ? [variant] : [] },
  );
k(
  "M-86s2",
  "М1",
  "86 стр. 2, этаж 1",
  [-2740, -5789, 5786],
  "Из М‑113 через дверь 183 к площадке 285. Внизу поворот направо к холлу 405. Из холла в обратную сторону налево.",
  "Спуск на 0 и подъём на 1. Не продолжать вдоль лестницы 5795.",
  "Выделены отдельные участки на 1 и 0. Исправлена ориентация строения, у холла показана только видимая часть спуска.",
  "annex",
  "V86-ANNEX-01 V86-ANNEX-02 ALT-5786",
);
crossing(
  "mp-1",
  "MP-AB",
  "А−1",
  "Б−1",
  [-41, -40, -39],
  "От А‑010 через два поворота к лестнице у Б‑012. Из Б‑008 через ту же площадку к А‑010.",
  "Цоколь. Уклон, двери и доступность сейчас не подтверждены.",
  "В обоих режимах три отрезка схемы с поворотами. Размеры условные, дано предупреждение о доступе.",
  "pirogovskaya-stairs",
  "MP-AB-TURNS",
);
for (const [label, start, end, change] of [
  ["327", 36, 107, "TURN-327"],
  ["383", 135, 27, "TURN-383"],
  ["beta", 135, 28, "BETA-383"],
])
  crossing(
    "s-20",
    "S-" + label,
    "3 · " + start,
    "3 · " + end,
    ["s-20:floor-2:crossing:" + label],
    "Участок " +
      label +
      " в коридоре третьего этажа. Обе стороны принадлежат одному зданию.",
    "Один уровень.",
    "Линия через стык, в объёме нет поперечной стены в проходе.",
    "stromynka-gallery",
    "S20-" + change,
    { kind: "internal" },
  );
k(
  "K-Z",
  "К2",
  "З‑20",
  [3858, 3862],
  "От выхода 5798 через 96 к порогу З‑20. Обратно к площадке 87.",
  "Один уровень.",
  "Подход через дверь 71. Дальше маршрут не продлевается.",
  "k-gallery",
  "K-GALLERY-03",
  { kind: "room" },
);

const dir = path.join(root, "docs/vr-audit");
const readRows = (name) =>
  fs
    .readFileSync(path.join(dir, name), "utf8")
    .trim()
    .split("\n")
    .map((v) => JSON.parse(v));
function join(campus, t) {
  return typeof t === "string"
    ? t
    : campus + (campus === "mp-1" ? ":e" : ":edge:") + Math.abs(t);
}
function endpoint(n) {
  return { node: n.id, area: n.areaId, floor: n.floorId, point: n.position };
}
function opening(walkingFloors, n, m) {
  const avg = n.position.map((v, i) => (v + m.position[i]) / 2);
  const near = walkingFloors
    .find((f) => f.id === n.floorId)
    .doors.map((d) => {
      const dx = d.b[0] - d.a[0],
        dz = d.b[1] - d.a[1];
      const t = Math.max(
        0,
        Math.min(
          1,
          ((avg[0] - d.a[0]) * dx + (avg[1] - d.a[1]) * dz) /
            (dx * dx + dz * dz),
        ),
      );
      return {
        id: d.id,
        gap: Math.hypot(avg[0] - d.a[0] - t * dx, avg[1] - d.a[1] - t * dz),
      };
    })
    .filter((d) => d.gap < 0.012);
  return near.map((d) => d.id);
}
export function checkPassages(campus) {
  const { graph, route, nodes, floors, walkingFloors } = probes(campus),
    edges = new Map(graph.edges.map((e) => [e.id, e]));
  const changes = new Map(readRows("changes.jsonl").map((r) => [r.id, r]));
  const records = [];
  const baseline = JSON.parse(
    fs.readFileSync(path.join(dir, "passage-baseline.json"), "utf8"),
  );
  for (const item of passages.filter((p) => p.campus === campus)) {
    const { chain, variants, ...data } = item;
    const checks = [];
    assert.ok(fs.existsSync(path.join(dir, item.doc)));
    for (const key of item.changes) assert.ok(changes.has(key), key);
    for (const chainPart of [chain, ...(variants || [])]) {
      const ids = chainPart.map((t) => join(campus, t));
      const parts = chainPart.map((t, index) => {
        const e = edges.get(ids[index]);
        assert.ok(e?.eligible && e.bidirectional, ids[index]);
        const [a, b] = t < 0 ? [e.to, e.from] : [e.from, e.to];
        const n = nodes.get(a),
          m = nodes.get(b);
        const marks = e.kind === "door" ? opening(walkingFloors, n, m) : [];
        if (e.kind === "door") assert.ok(marks.length, e.id);
        if (index > 0 && item.id !== "A-E")
          assert.equal(
            nodes.get(
              chainPart[index - 1] < 0
                ? edges.get(ids[index - 1]).from
                : edges.get(ids[index - 1]).to,
            ).areaId,
            n.areaId,
            e.id,
          );
        return {
          id: e.id,
          kind: e.kind,
          source: e.sourceId,
          marks,
          from: endpoint(n),
          to: endpoint(m),
        };
      });
      const first = parts[0].from.node,
        last = parts.at(-1).to.node;
      const checksums = [];
      for (const [a, b, expected] of [
        [first, last, ids],
        [last, first, ids.slice().reverse()],
      ]) {
        const result = route(a, b);
        assert.ok(result.ok, item.id + " " + result.reason);
        const pathIds = result.edges.map((e) => e.id);
        assert.deepEqual(
          pathIds.filter((k) => ids.includes(k)),
          expected,
          item.id + " " + pathIds.join(","),
        );
        const vertical = expected.filter((k) => edges.get(k).kind === "stairs");
        assert.deepEqual(
          result.transitions.map((t) => t.sourceEdgeId),
          vertical,
          item.id,
        );
        assert.equal(result.segments.length, 1 + vertical.length);
        assert.ok(!pathIds.includes("v-78:edge:15295"));
        const cue = withCheckpointCues(result, graph, floors);
        const guidance = cue.steps.map((s) => s.text);
        if (/^A-[БВГД]$/.test(item.id)) {
          const target = a === first ? item.to : item.from;
          assert.ok(
            guidance.some((s) =>
              s.includes(target[1] + "-й этаж корпуса " + target[0]),
            ),
            item.id + " " + guidance,
          );
        }
        if (/^K-[ОСТ]/.test(item.id)) {
          const target = a === first ? item.to : item.from;
          assert.ok(
            guidance.some(
              (s) =>
                s.includes("корпуса " + target[0]) &&
                s.includes(target[1] + " этаже"),
            ),
            item.id + " " + guidance,
          );
        }
        if (item.id === "MP-AB")
          assert.ok(guidance.some((s) => s.includes("открыт ли проход")));
        assert.ok(
          guidance.every(
            (s) => s && !/undefined|NaN|\[object Object\]/.test(s),
          ),
        );
        const closed = [];
        for (const id of expected) {
          const reroute = route(a, b, [id]);
          const also = sharedOpenings.find((g) => g.edges.includes(id))
            ?.edges || [id];
          if (reroute.ok)
            assert.ok(!reroute.edges.some((e) => also.includes(e.id)), id);
          else assert.equal(reroute.reason || reroute.code, "no-path", id);
          closed.push({
            id,
            outcome: reroute.ok ? "diversion" : "no-path",
            stairs: reroute.transitions?.map((t) => t.sourceEdgeId) || [],
          });
        }
        checksums.push({ begin: a, end: b, pathIds, guidance, closed });
      }
      checks.push({ parts, forward: checksums[0], reverse: checksums[1] });
    }
    const used = new Set(
      checks.flatMap((v) => [...v.forward.pathIds, ...v.reverse.pathIds]),
    );
    const touched = new Set();
    for (const id of used) {
      assert.ok(
        Object.hasOwn(baseline.edges, id),
        "Review missing baseline for " + id,
      );
      const e = edges.get(id);
      touched.add(e.from);
      touched.add(e.to);
    }
    const moved = [];
    for (const id of touched) {
      const from = baseline.nodes[id],
        to = nodes.get(id).position;
      if (from && to.some((v, i) => Math.abs(v - from[i]) > 1e-6))
        moved.push({ id, from, to });
    }
    const difference = {
      moved,
      newlyTraversable: [...used].filter((k) => baseline.edges[k] === false),
    };
    records.push({
      ...data,
      difference,
      scenes: [
        ...new Set(item.changes.flatMap((c) => changes.get(c).evidence)),
      ],
      checks,
    });
  }
  if (campus === "v-86") {
    const [start, food, far] = [2631, 2639, 2636].map(
      (t) => edges.get(join(campus, t)).to,
    );
    const attempts = [];
    for (const at of [food, far])
      for (const [a, b] of [
        [start, at],
        [at, start],
      ]) {
        const r = route(a, b);
        assert.ok(!r.ok);
        assert.equal(r.reason || r.code, "no-path");
        attempts.push({
          from: endpoint(nodes.get(a)),
          to: endpoint(nodes.get(b)),
          result: "no-path",
        });
      }
    records.push({
      id: "K-N",
      campus,
      kind: "unconfirmed",
      confidence: "C",
      from: "К1",
      to: "Н1",
      attempts,
      doc: "k-gallery.md",
    });
  }
  return records;
}
export function inventory() {
  const rows = campuses.flatMap((c) => checkPassages(c));
  rows.push({
    id: "SH-23-GALLERY-02",
    campus: "sh-23",
    from: "Этаж 2 у 202",
    to: "Этаж 2 у 261А",
    kind: "no-plan",
    confidence: "B",
    landmarks:
      "У мемориала налево через галерею с синими панелями к двойной двери 250. В обратную сторону направо.",
    height: "В видимой части только порог. Уклон неизвестен.",
    display:
      "Карточка адреса и ссылки на панорамы. Масштаб, геометрия концов и сопряжение с остальными коридорами не установлены.",
    changes: ["SH-23-VR"],
    doc: "addresses.md",
  });
  return rows;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = inventory();
  fs.writeFileSync(
    path.join(dir, "passages.jsonl"),
    rows.map((v) => JSON.stringify(v)).join("\n") + "\n",
  );
  for (const r of rows)
    console.log(
      r.campus,
      r.id,
      r.kind,
      r.checks?.[0].parts
        .map((p) => p.marks.map((m) => m.split("-").at(-1)).join("/"))
        .join("-") || "",
      r.checks?.[0].forward.guidance.join(" | ") || "",
    );
}
