// Local reader. Links to the player are opened only on explicit request.
(() => {
  "use strict";
  const source = window.vrReview;
  // Do not change the original exports, confidence ratings or the old comparison.
  const db = { ...source };
  const notes = window.vrMapUpdate;
  const edition = document.getElementById("edition");
  const urlState = new URLSearchParams(location.hash.slice(1));
  edition.value = !notes || urlState.get("edition") === "28" ? "28" : "29";
  if (!notes) edition.options[0].disabled = true;
  const latest = () => edition.value === "29";
  const updated = source.entries.map((r) => ({
    ...r,
    before: r.after,
    ...notes?.[r.id],
  }));
  const places = new Map(updated.map((p) => [p.id, p]));
  // Each group refers to its actual tour scenes, including the three
  // nonconsecutive views of the Г-201 gallery.
  const labs = new Map();
  for (const [ids, room, file] of [
    [[14, 15, 16], "v-78--floor-1--6bm", "radio-labs"],
    [[17, 18, 19], "v-78--floor-1--6bt", "b217"],
    [[20, 21, 22], "v-78--floor-1--6bx", "radio-labs"],
    [[31, 32, 33], "v-78--floor-1--6be", "radio-labs"],
    [[66, 67, 68, 69, 70, 71, 72], "v-78--floor-3--ct2", "radio-labs"],
    [[197, 198, 199], "v-78--floor-3--cux", "g-labs"],
    [[202, 203, 204, 205], "v-78--floor-1--6e0", "g-labs"],
    [[206, 211, 212], "v-78--floor-1--6eh", "g201"],
    [[207, 208, 209, 210], "v-78--floor-1--6dt", "g201"],
    [[213, 214, 215, 216], "v-78--floor-1--6ef", "g201"],
    [[217, 218, 219, 220, 221, 222], "v-78--floor-1--6eo", "g201"],
  ]) {
    const place = places.get(room);
    if (!place) continue;
    const refs = ids.map((i) => "mirea-" + String(i).padStart(3, "0"));
    place.refs = refs;
    place.report = file;
    for (const ref of refs) labs.set(ref, place);
  }
  const labFor = (r) => labs.get(r.ref || r.refs?.[0]);
  const el = (id) => document.getElementById(id);
  const areas = {
    "v-78": "Вернадского, 78",
    "v-86": "Вернадского, 86",
    "s-20": "Стромынка, 20",
    "mp-1": "Малая Пироговская, 1",
    "sg-22": "Соколиная Гора, 22",
    "sh-23": "Щипковский пер., 23",
    "u-7": "Усачёва, 7/1",
    "?": "Технические кадры",
  };
  const results = {
    exact: "К самой цели",
    partial: "До ориентира",
    "no-path": "Нет пути",
    "endpoint-unavailable": "Только знак",
    absent: "Новая запись",
  };
  const levels = {
    A: "Сверено с другим источником",
    B: "Привязка по одному источнику",
    C: "Рабочая гипотеза",
    D: "Не хватает данных или есть противоречие",
  };
  const sections = {
    gallery: "До и после",
    scenes: "Панорамы",
    entries: "От входа",
    gaps: "Уточнить",
  };
  const prompts = {
    gallery: "Лестница, зал или номер",
    scenes: "Место, номер, код сцены",
    entries: "Номер, название или код",
    gaps: "Что и где проверить",
  };
  const hints = {
    gallery:
      "Откройте снимок крупнее или передвиньте шторку. Первые четыре примера показывают разные кампусы.",
    scenes:
      "Адрес указан по месту съёмки. Оценки относятся к 28 декабря. Новые привязки приведены отдельно. Для просмотра 360° нужен интернет.",
    entries:
      "От главного входа и обратно. Указан результат на карте. Даже полный путь по схеме не гарантирует, что дверь открыта.",
    gaps: "Оценки C и D первого обхода 28 декабря без двух технических сеток. Для 11 групп есть уточнения от 29 декабря. Старые замечания сохранены.",
  };
  const filters = {
    gallery: {
      "": "Все участки",
      ...Object.fromEntries(
        [...new Set(db.gallery.map((r) => r.title))].map((s) => [s, s]),
      ),
    },
    scenes: {
      "": "Все экскурсии",
      ...db.tours,
      detached: "Вне меню и стрелок",
      lab: "Новые привязки 29 декабря",
      ...Object.fromEntries(
        Object.entries(levels).map(([k, v]) => [k, k + " · " + v]),
      ),
    },
    entries: {
      "": "Все результаты",
      exact: results.exact,
      partial: results.partial,
      "no-path": results["no-path"],
      "endpoint-unavailable": results["endpoint-unavailable"],
      fixed: "Исправлен подход",
      changed: "Изменился статус",
    },
    gaps: {
      "": "Все оценки",
      lab: "Уточнено 29 декабря",
      C: "C · Рабочая гипотеза",
      D: "D · Нужно уточнение",
    },
  };
  const query = el("query"),
    campus = el("campus"),
    extra = el("extra"),
    content = el("content");
  const byRef = new Map(db.scenes.map((r) => [r.ref, r]));
  const valid = (s) => s && s !== "-" && s !== "?";
  const node = (tag, text, cls) => {
    const a = document.createElement(tag);
    if (text != null) a.textContent = text;
    if (cls) a.className = cls;
    return a;
  };
  function action(text, fn, cls) {
    const b = node("button", text, cls);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function link(text, href) {
    const a = node("a", text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function image(href, alt, cls) {
    const a = node("img", null, cls);
    a.src = href;
    a.alt = alt;
    a.decoding = "async";
    return a;
  }
  const sectionButtons = {};
  let section = Object.hasOwn(sections, urlState.get("view"))
    ? urlState.get("view")
    : "gallery";
  let index = 0,
    split = urlState.get("mode") === "split";
  let filtered = [];
  const words = (s) =>
    String(s)
      .toLocaleLowerCase("ru")
      .replace(/ё/g, "е")
      .replace(/[\s.‒‑—–−-]+/g, " ")
      .trim();
  const searchIndex = new WeakMap();
  const currentFilters = {
    "": "Все результаты",
    updated: "Уточнённые подходы",
    added: "Появился путь до ориентира",
    moved: "Изменился ориентир",
    exact: results.exact,
    partial: results.partial,
    "no-path": "Нет сквозного пути",
    parts: "Есть отдельный участок",
    switch: "Есть другая точка на выбор",
    mapNote: "Есть подсказка по плану",
    "endpoint-unavailable": results["endpoint-unavailable"],
    marks: "Можно рассмотреть вход",
    lab: "Проверено по панорамам 29 декабря",
  };
  const rowFilters = ["parts", "switch", "mapNote", "marks"];
  const currentHint =
    "От главного входа и обратно. Сравнение с 28 декабря. Отдельные участки и другие точки доступны по выбору. Проём на плане не гарантирует, что дверь открыта.";
  const indexRows = (rows, k) => {
    for (const row of rows) {
      const lab = k === "scenes" || k === "gaps" ? labFor(row) : null;
      searchIndex.set(
        row,
        words(
          [
            ...Object.values(row),
            areas[row.campus],
            db.tours[row.tour],
            lab?.label,
            lab?.id,
          ].join(" "),
        ),
      );
    }
  };
  indexRows(updated, "entries");
  for (const k of Object.keys(sections)) {
    const b = action(sections[k], () => setup(k, { campus: campus.value }));
    b.append(node("b", String(db[k].length)));
    el("sections").append(b);
    sectionButtons[k] = b;
    indexRows(db[k], k);
  }
  const wing = el("wing");
  const wingKey = (r) => r.campus + "|" + (r.building || "?");
  function wingOptions(value) {
    wing.replaceChildren(new Option("Все корпуса", ""));
    if (section !== "entries") return;
    const groups = new Map();
    for (const r of db.entries) {
      if (campus.value && campus.value !== r.campus) continue;
      const code = wingKey(r);
      groups.set(code, (groups.get(code) || 0) + 1);
    }
    const addresses = Object.keys(areas);
    const codes = {
      "v-78": "В-78",
      "v-86": "В-86",
      "s-20": "С-20",
      "mp-1": "МП-1",
    };
    const cmp = (a, b) =>
      a === b ? 0 : a === "?" ? 1 : b === "?" ? -1 : a.localeCompare(b, "ru");
    const keys = [...groups.keys()].sort((a, b) => {
      const [c, x] = a.split("|"),
        [d, y] = b.split("|");
      return addresses.indexOf(c) - addresses.indexOf(d) || cmp(x, y);
    });
    for (const key of keys) {
      const [c, b] = key.split("|");
      const name =
        b === "?" ? "Без корпуса в данных" : b.length === 1 ? "Корпус " + b : b;
      const prefix = campus.value ? "" : codes[c] + " · ";
      wing.add(new Option(prefix + name + " · " + groups.get(key), key));
    }
    wing.value = groups.has(value) ? value : "";
  }
  function setup(k, initial = {}) {
    section = k;
    el("editions").hidden = k !== "entries";
    db.entries = latest() ? updated : source.entries;
    const options = k === "entries" && latest() ? currentFilters : filters[k];
    for (const [key, b] of Object.entries(sectionButtons)) {
      if (k === key) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    const used = new Set(db[section].map((r) => r.campus));
    campus.replaceChildren(new Option("Все адреса", ""));
    for (const [c, name] of Object.entries(areas))
      if (used.has(c)) campus.add(new Option(name, c));
    campus.value = used.has(initial.campus) ? initial.campus : "";
    wingOptions(initial.wing);
    extra.replaceChildren(
      ...Object.entries(options).map(([v, s]) => new Option(s, v)),
    );
    extra.value = Object.hasOwn(options, initial.filter) ? initial.filter : "";
    extra.setAttribute(
      "aria-label",
      {
        gallery: "Участок",
        scenes: "Тур или достоверность",
        entries: "Результат маршрута",
        gaps: "Оценка привязки",
      }[k],
    );
    query.value = initial.q || "";
    query.placeholder = prompts[k];
    el("hint").textContent =
      k === "entries" && latest() ? currentHint : hints[k];
    if (initial.mode) split = initial.mode === "split";
    filter(initial.item);
  }
  function filter(target) {
    const place =
      section === "scenes" && query.value.startsWith("Место · ")
        ? query.value.slice(8)
        : null;
    const q = words(query.value).split(" ").filter(Boolean);
    // A cross-link can also appear inside another card's list of neighbours.
    const exactId =
      section === "entries" && places.has(query.value.trim())
        ? query.value.trim()
        : null;
    const f = extra.value,
      c = campus.value;
    filtered = db[section].filter((r) => {
      if (c && r.campus !== c) return false;
      if (section === "entries" && wing.value && wingKey(r) !== wing.value)
        return false;
      if (exactId && r.id !== exactId) return false;
      if (
        place
          ? r.place !== place
          : !q.every((t) => searchIndex.get(r).includes(t))
      )
        return false;
      if (!f) return true;
      if (f === "lab") return section === "entries" ? !!r.report : !!labFor(r);
      if (section === "entries" && latest()) {
        if (f === "updated") return !!r.update;
        if (f === "added" || f === "moved") return r.update === f;
        if (rowFilters.includes(f)) return !!r[f];
      }
      if (section === "gallery") return r.title === f;
      if (section === "scenes")
        return r.tour === f || r.confidence === f || r.access === f;
      if (section === "gaps") return r.confidence === f;
      return f === "changed"
        ? r.before !== r.after
        : f === "fixed"
          ? r.after === "exact" && ["no-path", "partial"].includes(r.before)
          : r.after === f;
    });
    const at = target ? filtered.findIndex((r) => key(r) === target) : 0;
    index = Math.max(0, at);
    index -= index % size();
    render();
  }
  function key(r) {
    return r.key || r.ref || r.id || r.refs[0];
  }
  function size() {
    return section === "gallery" ? 1 : 12;
  }
  function move(d) {
    if (index + d >= filtered.length || index + d < 0) return;
    index += d;
    render();
    if (el("gallerybar").getBoundingClientRect().top < 0)
      el("gallerybar").scrollIntoView();
  }
  function toolbar(visible) {
    const n = filtered.length,
      one = section === "gallery";
    el("layouts").hidden = !one || !visible;
    el("paging").hidden = !visible;
    el("position").textContent =
      (one ? index + 1 : Math.floor(index / size()) + 1) +
      " / " +
      Math.ceil(n / size());
    el("prev").disabled = index === 0;
    el("next").disabled = index + size() >= n;
    el("scope").textContent = !visible
      ? "Ничего не найдено"
      : one
        ? filtered[index].title
        : "Найдено " + n + " из " + db[section].length;
    el("pair").setAttribute("aria-pressed", String(!split));
    el("split").setAttribute("aria-pressed", String(split));
    const hash = new URLSearchParams({ view: section });
    for (const [q, v] of Object.entries({
      campus: campus.value,
      edition: latest() ? null : "28",
      wing: section === "entries" ? wing.value : null,
      filter: extra.value,
      q: query.value,
      item: visible ? key(filtered[index]) : null,
      mode: one && split ? "split" : null,
    }))
      if (v) hash.set(q, v);
    history.replaceState(null, "", "#" + hash);
  }
  function render() {
    const n = filtered.length;
    toolbar(n > 0);
    content.replaceChildren();
    if (!n) {
      content.append(
        node("p", "Попробуйте другой запрос или сбросьте фильтры.", "empty"),
      );
      return;
    }
    if (section === "gallery") {
      comparison(filtered[index]);
      return;
    }
    const cards = node("div", null, "cards");
    for (const r of filtered.slice(index, index + size()))
      cards.append(card(r));
    content.append(cards);
    if (n > size()) {
      const actions = node("div", null, "links");
      if (index) actions.append(action("← Назад", () => move(-size())));
      if (index + size() < n)
        actions.append(action("Далее →", () => move(size())));
      content.append(actions);
    }
  }
  function comparison(row) {
    const src = (s) => "screens/" + row.key + "-" + s + ".png";
    const caption = (s, tag = "figcaption") => {
      const c = node(tag);
      c.append(
        node("b", s === "after" ? "После" : "До", s),
        document.createTextNode(row[s]),
      );
      return c;
    };
    if (split) {
      const d = node("div", null, "cut");
      const range = node("input");
      range.type = "range";
      range.min = "0";
      range.max = "100";
      range.value = "50";
      range.setAttribute("aria-label", "Доля исходной версии слева");
      range.oninput = () => d.style.setProperty("--pos", range.value + "%");
      d.append(
        image(src("after"), row.after, "layer"),
        image(src("before"), row.before, "layer old"),
        node("span", null, "rule"),
        node("span", "До", "cutlabel"),
        node("span", "После", "cutlabel now"),
        range,
      );
      const info = node("div", null, "info");
      info.append(caption("before", "span"), caption("after", "span"));
      content.append(d, info);
    } else {
      const pair = node("div", null, "pair");
      for (const s of ["before", "after"]) {
        const fig = node("figure"),
          a = link("", src(s));
        a.append(image(src(s), row[s]));
        a.title = "Открыть в полном размере";
        fig.append(a, caption(s));
        pair.append(fig);
      }
      content.append(pair);
    }
    const links = node("div", null, "links");
    links.append(node("span", areas[row.campus], "meta"));
    if (split) {
      links.append(
        link("До крупнее", src("before")),
        link("После крупнее", src("after")),
      );
    }
    for (const ref of row.refs.slice(0, 4))
      links.append(link("360° · " + ref, byRef.get(ref).link));
    for (const note of row.notes.slice(0, 3))
      links.append(link("Разбор · " + note.replace(/\.md$/, ""), note));
    if (!row.refs.length)
      links.append(
        action("Панорамы по адресу", () =>
          setup("scenes", { campus: row.campus }),
        ),
      );
    content.append(links);
    const strip = node("div", null, "strip");
    const start = Math.max(0, Math.min(index - 3, filtered.length - 7));
    for (let i = start; i < Math.min(start + 7, filtered.length); i++) {
      const r = filtered[i];
      const b = action(null, () => move(i - index));
      b.append(
        image("screens/" + r.key + "-after.png", r.after),
        node("span", String(i + 1)),
      );
      b.title = areas[r.campus] + " · " + r.after;
      if (i === index) b.setAttribute("aria-current", "true");
      strip.append(b);
    }
    content.append(strip);
  }
  function locationText(r) {
    const name = [areas[r.campus]];
    if (valid(r.building) && r.building !== "Основной")
      name.push(r.building.length === 1 ? "Корпус " + r.building : r.building);
    const f = r.localFloor || r.floor;
    if (valid(f))
      name.push(
        f === "0"
          ? "Уровень 0"
          : f === "-1"
            ? "Цоколь"
            : /^\d+$/.test(f)
              ? f + " этаж"
              : f.match(/^\d[–-]\d$/)
                ? f + " этажи"
                : f,
      );
    if (valid(r.number) && !r.name?.includes(r.number)) name.push(r.number);
    return name.join(" · ");
  }
  function jumpToRoom(id) {
    edition.value = notes ? "29" : "28";
    setup("entries", { q: id });
    el("sections").scrollIntoView();
  }
  function labNote(lab) {
    const box = node("div", null, "revision");
    box.append(
      node("strong", "29 декабря · " + lab.label),
      node(
        "p",
        "Сопоставлены панорамы, опись и план. Расстановка на карте приблизительная.",
      ),
      action("Показать подход к " + lab.label, () => jumpToRoom(lab.id)),
      link("Как сверяли помещение ↗", lab.report + ".md"),
    );
    return box;
  }
  function extraApproach(div, r) {
    if (r.subject) div.append(node("p", r.subject, "meta"));
    if (r.update === "moved") {
      const was = source.entries.find((x) => x.id === r.id);
      if (was?.endLabel)
        div.append(node("p", "28 декабря · " + was.endLabel, "meta"));
    }
    if (r.report) {
      const box = node("div", null, "revision");
      box.append(
        node("strong", "Сверка по панорамам · " + r.refs.length),
        action("Все виды помещения", () => {
          setup("scenes", { q: "Место · " + byRef.get(r.refs[0]).place });
          el("sections").scrollIntoView();
        }),
        link("Привязка на плане ↗", r.report + ".md"),
      );
      div.append(box);
    }
    if (r.marks)
      div.append(
        node(
          "p",
          (r.campus === "mp-1"
            ? "Знаки входа на схеме"
            : "Выделенные проёмы на плане") +
            " · " +
            r.marks,
          "meta",
        ),
      );
    if (r.parts) {
      const box = node("div", null, "revision");
      box.append(
        node("strong", "Отдельные участки на выбор"),
        node("p", r.parts),
        node("p", "Обратно · " + r.reverse, "meta"),
      );
      div.append(box);
    }
    if (r.switch) {
      const box = node("div", null, "revision");
      box.append(
        node("strong", "Можно выбрать другую цель"),
        node("p", r.switch),
      );
      for (const id of r.switchIds.split(",")) {
        const other = places.get(id);
        if (other)
          box.append(
            action("Показать " + (other.display || other.label), () =>
              jumpToRoom(id),
            ),
          );
      }
      div.append(box);
    }
    if (r.mapNote) {
      const box = node("div", null, "revision");
      box.append(node("strong", "На плане"), node("p", r.mapNote));
      const peer = places.get(r.nearby);
      if (peer)
        box.append(
          action("Рядом · " + (peer.display || peer.label), () =>
            jumpToRoom(peer.id),
          ),
        );
      div.append(box);
    }
  }
  function card(r) {
    const div = node("article", null, "card"),
      h = node("div", null, "cardhead");
    const links = node("div", null, "links");
    div.append(h);
    if (section === "entries") {
      h.append(
        node(
          "span",
          results[r.after],
          "tag " +
            (r.after === "exact"
              ? "ok"
              : r.after === "partial"
                ? "warn"
                : "conflict"),
        ),
      );
      if (r.before !== r.after)
        h.append(
          node(
            "span",
            r.before === "absent"
              ? "Новая запись"
              : "Было · " + results[r.before].toLowerCase(),
            "meta",
          ),
        );
      if (r.update)
        h.append(
          node(
            "span",
            r.update === "moved" ? "Ориентир уточнён" : "Новый подход",
            "tag ok",
          ),
        );
      div.append(
        node("h3", r.display || r.label),
        node("p", locationText(r), "meta"),
      );
      if (r.goNote) div.append(node("p", r.goNote));
      if (r.after === "partial" && r.endLabel)
        div.append(node("p", "Ориентир на карте · " + r.endLabel, "meta"));
      if (latest()) extraApproach(div, r);
      const details = node("details");
      details.append(
        node(
          "summary",
          r.backNote ? "Обратно и смены уровня" : "Привязка и смены уровня",
        ),
        node("p", r.id),
        node("p", "Лист · " + r.sheet),
      );
      if (r.backNote) details.append(node("p", r.backNote));
      for (const [label, k] of [
        ["К цели", "upDownTo"],
        ["Обратно", "upDownBack"],
      ])
        details.append(
          node(
            "p",
            label +
              " · " +
              (valid(r[k])
                ? r[k].replaceAll(",", " → ")
                : ["partial", "exact"].includes(r.after)
                  ? "без лестницы"
                  : "нет маршрута"),
          ),
        );
      div.append(details);
      return div;
    }
    h.append(
      node(
        "span",
        r.confidence + " · " + levels[r.confidence],
        "tag " +
          ("AB".includes(r.confidence)
            ? "ok"
            : r.confidence === "C"
              ? "warn"
              : "conflict"),
      ),
    );
    div.append(node("h3", r.name), node("p", locationText(r), "meta"));
    const lab = labFor(r);
    if (lab) div.append(labNote(lab));
    if (section === "scenes") {
      const title = valid(r.title) && r.title !== r.name ? " · " + r.title : "";
      div.append(
        node("p", db.tours[r.tour] + " · " + r.ref + title, "meta"),
        node("p", r.detail),
      );
      if (r.sameViewAs)
        div.append(
          node("p", "Вид также встречается в " + r.sameViewAs, "meta"),
        );
      if (r.access === "detached")
        div.append(node("p", "Сцена вне общего меню и переходов.", "meta"));
      if (valid(r.mapIds)) {
        const info = node("details");
        info.append(
          node("summary", "Объекты привязки"),
          node("p", r.mapIds.replaceAll(",", ", ")),
        );
        div.append(info);
      }
      links.append(link("Открыть 360° ↗", r.link));
    } else {
      const history = lab ? node("details") : div;
      if (lab) {
        history.append(node("summary", "Замечания первого обхода"));
        div.append(history);
      }
      history.append(
        node("p", r.uncertainty),
        node("strong", "Как проверить"),
        node("p", r.nextCheck),
      );
      links.append(link("Открыть 360° ↗", byRef.get(r.refs[0]).link));
      if (r.refs.length > 1)
        links.append(
          action("Все виды · " + r.refs.length, () => {
            setup("scenes", { q: "Место · " + byRef.get(r.refs[0]).place });
            el("sections").scrollIntoView();
          }),
        );
    }
    div.append(links);
    return div;
  }
  edition.onchange = () =>
    setup("entries", {
      campus: campus.value,
      filter: extra.value,
      q: query.value,
      item: filtered[index]?.id,
      wing: wing.value,
    });
  el("reset").onclick = () => setup(section);
  query.oninput = () => filter();
  campus.onchange = () => {
    if (section === "gallery") extra.value = "";
    wingOptions(wing.value);
    filter();
  };
  wing.onchange = () => filter();
  extra.onchange = () => filter();
  el("prev").onclick = () => move(-size());
  el("next").onclick = () => move(size());
  el("pair").onclick = () => {
    split = false;
    render();
  };
  el("split").onclick = () => {
    split = true;
    render();
  };
  document.addEventListener("keydown", (ev) => {
    if (
      ev.target.matches("input,select,textarea") ||
      ev.metaKey ||
      ev.altKey ||
      ev.ctrlKey ||
      ev.shiftKey
    )
      return;
    if (ev.key === "ArrowLeft") move(-size());
    if (ev.key === "ArrowRight") move(size());
  });
  setup(section, Object.fromEntries(urlState));
})();
