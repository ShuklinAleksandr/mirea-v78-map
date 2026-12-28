"""Count every state once. Keep intermediate levels and unknowns separate."""

from collections import defaultdict, Counter
from pathlib import Path
import json
from coverage import collect
from source import save, ROOT, REPORT, read

refs = {
    "v-78": {
        "А": "a2-links a128 video-signs stairs",
        "Б": "b-lobby cosmos stairs",
        "В": "a2-links visual stairs",
        "Г": "g302 g322 stairs",
        "Д": "d sports stairs",
        "Е": "e stairs",
        "И": "i-links addresses stairs",
        "ИВЦ": "stairs passages",
        "Спорткомплекс": "sports",
        "Черепаха": "conference",
    },
    "v-86": {
        "К": "k-entrance k-gallery museum-itht k-classes k-theatres",
        "Л": "k-gallery itht-links",
        "М": "itht-branches annex",
        "Р": "r-gallery k-gallery",
        "Н": "k-gallery passages",
        "З": "k-gallery",
        "О": "o-computers o-analysis o-labs o-physical o-upper itht-towers",
        "С": "catalysis itht-towers itht-upper",
        "Т": "t119 t-corridor t-pair t310 itht-towers",
        "86с2": "annex altair",
    },
    "s-20": {
        "Основной": "stromynka-main stromynka-towers stromynka-185 stromynka-classes stromynka-labs stromynka-rooms stromynka-suites stromynka-vr",
        "Административный": "stromynka-gallery",
    },
    "mp-1": {
        "А": "pirogovskaya-plan pirogovskaya-stairs pirogovskaya-halls pirogovskaya-labs",
        "Б": "pirogovskaya-b pirogovskaya-stairs pirogovskaya-labs",
    },
    "sg-22": {"Площадка": "addresses"},
    "sh-23": {"Колледж": "addresses"},
    "u-7": {"ВУЦ": "addresses"},
}
headings = {
    "v-78": "Вернадского, 78",
    "v-86": "Вернадского, 86",
    "s-20": "Стромынка, 20",
    "mp-1": "Малая Пироговская, 1",
    "sg-22": "Соколиная Гора, 22",
    "sh-23": "Колледж",
    "u-7": "Военный учебный центр",
    "?": "Технические кадры",
}
supplements = [
    (
        "v-78",
        "А",
        "3–4",
        [3, 4],
        "Стеклянная лестница ИИТ. Отнесена к связке, не к обоим этажам сразу.",
    ),
    (
        "v-78",
        "А",
        "антресоль",
        [1],
        "Верхние классы связаны с карточкой А‑128 на А1. Номера этажа и привязки отдельных комнат нет.",
    ),
    (
        "v-78",
        "Спорткомплекс",
        "низ",
        [0],
        "Вход и раздевалки. Спуск внутри галереи от Д2.",
    ),
    ("v-78", "Спорткомплекс", "зал", [1], "Верхний план, лестница из нижнего холла."),
    ("v-78", "Черепаха", "1", [1], "Отдельный объём. Буква корпуса не установлена."),
    (
        "v-86",
        "К",
        "0",
        [0],
        "Нижний холл и дверь в Л. Панорамы верхнего входа не переносим вниз.",
    ),
    ("v-86", "86с2", "0", [0], "Нижний переход от М. Сам переход не виден целиком."),
    ("v-86", "86с2", "1", [1], "Альтаир. Вход 101, боковые лестницы."),
    ("v-86", "86с2", "1–2", [1, 2], "Две лестницы по сторонам турникетов."),
    ("v-86", "86с2", "2", [2], "Альтаир. Вторая группа помещений у зала 200."),
    (
        "s-20",
        "Основной",
        "1–2",
        [1, 2],
        "Одна парадная лестница с разветвлением у зеркала.",
    ),
    (
        "s-20",
        "Административный",
        "3",
        [3],
        "Участок у ректората, общий лист с основным зданием.",
    ),
]
notes = {
    ("v-78", "А", "2"): "Лист с переходами к Б3, В3, Г3, Д3.",
    (
        "v-78",
        "ИВЦ",
        "1",
    ): "Номер в каталоге. Реальная отметка второго конца 20726 не измерена.",
    (
        "v-78",
        "И",
        "2",
    ): "Музей здесь по объявлению университета. Уточнить дверь и номер.",
    ("v-86", "Н", "1"): "Столовая. Между 166 и 183 нет подтверждённого порога.",
    ("v-86", "З", "2"): "Подход до З‑20. Нет сквозного перехода к З‑08 и З‑09.",
    ("v-86", "Р", "1"): "У Р‑105 подтверждён открытый стык.",
    ("v-86", "О", "7"): "Верхняя площадка, 5814. Проверить выход и таблички.",
    ("mp-1", "А", "-1"): "Цоколь А. Состояние прохода в Б неизвестно.",
    ("mp-1", "Б", "-1"): "Цоколь Б. Поворот у Б‑012.",
    (
        "mp-1",
        "Б",
        "5",
    ): "Подход от открытой лестницы Б1. Вторая лестница закрыта между 4 и 5.",
}


def key_for(row):
    c, b, level = row["campus"], row["building"], row["floor"]
    if row["place"] == "mirea-319":
        b = "Черепаха"
    if c in ("sh-23", "sg-22", "u-7"):
        b = next(iter(refs[c]))
    return c, b, level


def link(doc):
    path = REPORT / (doc + ".md")
    title = path.read_text().splitlines()[0].lstrip("# ")
    if doc == "pirogovskaya-stairs":
        title = "Лестницы и переход А–Б"
    for sep in (" · ", ". "):
        if sep in title:
            title = title.split(sep, 1)[-1]
    return f"[{title}]({path.name})"


def order(x):
    if x in ("ц", "низ"):
        return (-2, 0, x)
    if x == "ц–1":
        return (-1.5, 0, x)
    if x == "зал":
        return (1, 0, x)
    if x == "антресоль":
        return (3, 2, x)
    if x == "-":
        return (100, 0, x)
    return (int(x.split("–")[0]), 1 if "–" in x else 0, x)


def build():
    _, scenes, groups, _ = collect()
    plans = {}
    for c in read(ROOT / "public/data/manifest.json")["campuses"]:
        for f in c["floors"]:
            for body, level in f["buildingLevels"].items():
                key = (c["id"], body, str(level))
                assert body in refs[c["id"]]
                plans[key] = [f["level"]]
    basic = len(plans)
    for c, b, l, f, n in supplements:
        assert (c, b, l) not in plans
        plans[c, b, l] = f
        notes[c, b, l] = n
    grouped = defaultdict(list)
    for row in scenes.values():
        key = key_for(row)
        if key not in plans and key[0] in list(refs)[:4]:
            assert "-" in key, key
        grouped[key].append(row)
    records = []
    md = [
        "# Где есть панорамы и что проверено по плану",
        "",
        "Сопоставлены **23 поэтажных листа** в четырёх кампусах. В [каталоге](../../public/data/manifest.json) "
        + str(basic)
        + " сочетаний корпуса и этажа. Добавлены отдельные участки на тех же листах, места на стыках и площадки без плана. Неточность высоты не исправляется переносом этажей на глаз.",
        "",
        "В колонке A/B указано число сцен с подтверждённым местом, в C/D — с гипотезой или конфликтом. Столбец «Объект» показывает, для скольких сцен A/B указан конкретный объект плана, включая подход или соседний проём. Ноль означает отсутствие такой сцены. Это не число комнат и не доля обследованной площади. Даже несколько ракурсов одной аудитории не подтверждают весь этаж.",
        "",
        "Каждое состояние учтено один раз, включая повторы и технические кадры. Вид лестницы отнесён к пролёту. Сцены без уверенного номера этажа или буквы вынесены отдельно. Этаж — местный номер на двери, лист — уровень исходного файла в приложении. Идентификаторы всех кадров по строкам есть в [таблице для обработки](floors.json), ссылки на каждую панораму в [указателе](index.md). [Проверка стен и проходов](geometry.md) и [реестр лестниц](stairs.md) охватывают также листы без VR.",
        "",
    ]
    for c, title in headings.items():
        md.extend(["## " + title, ""])
        keys = [key for key in set(plans) | set(grouped) if key[0] == c]
        for b in list(refs.get(c, {})) + ["-"]:
            band = sorted((k for k in keys if k[1] == b), key=lambda q: order(q[2]))
            if not band:
                continue
            md.extend(["### " + (b if b != "-" else "Без привязки к корпусу"), ""])
            if b != "-":
                md.extend([" · ".join(link(d) for d in refs[c][b].split()), ""])
            md.extend(
                [
                    "| Этаж | Лист | A/B | C/D | Объект | Что учитывать |",
                    "| --- | --- | ---: | ---: | ---: | --- |",
                ]
            )
            for key in band:
                rows = grouped[key]
                lev = key[2]
                totals = Counter(r["confidence"] for r in rows)
                ab = totals["A"] + totals["B"]
                cd = len(rows) - ab
                located = sum(
                    r["confidence"] in "AB" and r["mapIds"] != "-" for r in rows
                )
                pending = notes.get(key)
                sheets = plans.get(key, [])
                if not pending:
                    if c == "?":
                        pending = "Сетка без интерьера."
                    elif not sheets:
                        pending = (
                            "Нет поэтажной карты."
                            if c in ("sh-23", "sg-22", "u-7")
                            else "Нужны номер и соседняя дверь."
                        )
                    elif not rows:
                        pending = "Только план и другие источники."
                    elif not ab:
                        pending = "Адресная привязка требует подтверждения."
                    else:
                        pending = ""
                label = "не установлен" if lev == "-" else lev
                sheet = ", ".join(str(n) for n in sheets) or "—"
                md.append(
                    f"| {label} | {sheet} | {ab} | {cd} | {located} | {pending} |"
                )
                records.append(
                    dict(
                        campus=c,
                        building=b,
                        level=lev,
                        sheets=sheets,
                        sceneCounts={k: totals[k] for k in "ABCD"},
                        withMapObject=located,
                        scenes=[r["ref"] for r in rows],
                        notes=pending,
                    )
                )
            md.append("")
    assert sorted(s for row in records for s in row["scenes"]) == sorted(scenes)
    assert (
        sum(r["withMapObject"] for r in records)
        == read(REPORT / "coverage.json")["total"]["withMapObject"]
    )
    save(REPORT / "floors.json", records)
    (REPORT / "floors.md").write_text("\n".join(md))
    print(
        basic,
        "manifest pairs",
        len(plans),
        "with special parts",
        len(records),
        "rows",
        len(scenes),
        "states",
    )
    return scenes, groups


if __name__ == "__main__":
    build()
