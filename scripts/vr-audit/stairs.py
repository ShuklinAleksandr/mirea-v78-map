"""One record per reviewed stair system, each portal and each drawn side.
Run maps.mjs and transitions.mjs first. Never infer a connection by proximity.
"""

import json
import math
from collections import defaultdict, Counter
from heapq import heappop, heappush
from pathlib import Path
from shapely import Point, LineString, Polygon, STRtree
from source import CACHE, REPORT, read, save
from stair_groups import systems, drawings

CAMPUSES = ["v-78", "v-86", "s-20", "mp-1"]


def readrows(path):
    return [json.loads(v) for v in path.read_text().splitlines() if v.strip()]


def write(name, rows):
    (REPORT / name).write_text(
        "".join(
            json.dumps(q, ensure_ascii=False, separators=(",", ":")) + "\n"
            for q in rows
        )
    )


def rpoint(p):
    return [round(x, 5) for x in p] if p else None


def pos(p):
    return " / ".join(str(round(x, 2)).replace(".", ",") for x in p)


def link(ref, title):
    return f"[{title}]({ref})"


def flatten_model(layout):
    if not layout:
        return None
    frame = layout["frame"]

    def xyz(point):
        return rpoint(
            [
                o
                + point[0] * frame["axisU"][i] * frame["size"][0]
                + point[1] * frame["axisV"][i] * frame["size"][1]
                for i, o in enumerate(frame["origin"])
            ]
        )

    rows = []
    for f in layout["flights"]:
        a, b = f["from"], f["to"]
        if f["baseFraction"] > f["topFraction"]:
            a, b = b, a
        rows.append(
            dict(
                upFrom=xyz(a),
                upTo=xyz(b),
                branch=f.get("branch"),
                edge=f.get("sourceTransitionId"),
                steps=f.get("treadCount"),
                stepBasis=f.get("treadCountStatus"),
                bottom=min(f["baseFraction"], f["topFraction"]),
                top=max(f["baseFraction"], f["topFraction"]),
            )
        )
    platforms = []
    for l in layout["landings"]:
        platforms.append(
            dict(
                vertices=[xyz(p) for p in l["points"]],
                height=l.get("elevationFraction"),
                branch=l.get("branch"),
            )
        )
    return dict(
        shape=layout["shape"],
        role=layout.get("levelRole"),
        mode=layout.get("layoutMode"),
        flights=rows,
        platforms=platforms,
        shapeStatus=layout.get("shapeStatus"),
        placement=layout.get("placementStatus"),
        direction=layout.get("ascentDirectionStatus"),
        vertical=layout.get("verticalStatus"),
        basis=layout.get("geometrySource"),
        sources=layout.get("sourcePhotoIds", []),
        notes=layout.get("note"),
    )


def plans(data):
    for floor in data["maps"]:
        for item in floor["displays"]:
            m = item["marker"]
            if m["kind"] != "stairs":
                continue
            l = item.get("layout")
            yield dict(
                id=m["id"],
                label=m.get("label"),
                floor=floor["id"],
                sheet=floor["level"],
                center=rpoint(m.get("center", m.get("position"))),
                body=m.get("building") or (l or {}).get("building"),
                physicalLevel=m.get("physicalLevel", (l or {}).get("physicalFloor")),
                shaft=m.get("shaftId"),
                side=m.get("symbolSide"),
                layoutId=(l or {}).get("id"),
                area=(
                    (l or {}).get("containerAreaId")
                    or (l or {}).get("fitAreaId")
                    or m.get("localLanding")
                ),
                edges=m.get("sourceIds") or [],
                targets=[
                    dict(
                        floor=t.get("floorId"),
                        source=t.get("sourceId"),
                        point=rpoint(t.get("center")),
                    )
                    for t in m.get("targets", [])
                ],
                source=m.get("source"),
                note=m.get("note"),
                model=flatten_model(l),
            )


def index_areas(data):
    nodes = {n["id"]: n for n in data["graph"]["nodes"]}
    blocked = set(data["blocked"])
    areas = {p["id"]: p for f in data["maps"] for p in f["polygons"]}
    exits = defaultdict(list)
    local = defaultdict(list)
    links = defaultdict(list)
    walk = data.get("walk", {})
    lookup = {}
    for f in data["maps"]:
        doors = f.get("displayOpenings", f["doors"])
        lookup[f["id"]] = (
            doors,
            STRtree([LineString([d["a"], d["b"]]) for d in doors]),
        )
    for e in data["graph"]["edges"]:
        if not e["eligible"] or e["id"] in blocked or e["kind"] == "stairs":
            continue
        a, b = nodes[e["from"]], nodes[e["to"]]
        for x, y in [(a, b), (b, a)]:
            if x["areaId"] == y["areaId"]:
                local[x["id"]].append(
                    (
                        y["id"],
                        math.dist(
                            walk.get(x["id"], x["position"]),
                            walk.get(y["id"], y["position"]),
                        ),
                    )
                )
                continue
            doorids = []
            if e["kind"] == "door":
                doors, tree = lookup[x["floorId"]]
                hits = tree.query(
                    LineString([x["position"], y["position"]]).buffer(0.004),
                    predicate="intersects",
                )
                for i in hits:
                    doorids += doors[i].get("sharedOpeningIds") or [doors[i]["id"]]
            links[x["id"]].append((e["id"], y, doorids))

    def around(start):
        dist = {start["id"]: 0}
        queue = [(0, start["id"])]
        out = []
        while queue:
            d, n = heappop(queue)
            if d != dist[n]:
                continue
            for other, cost in local[n]:
                if other not in dist or d + cost < dist[other]:
                    dist[other] = d + cost
                    heappush(queue, (d + cost, other))
            for eid, tgt, doors in links[n]:
                source = nodes[n]
                nxt = areas.get(tgt["areaId"], {})
                out.append(
                    dict(
                        edge=eid,
                        doors=sorted(doors),
                        to=tgt["areaId"],
                        label=nxt.get("label"),
                        kind=nxt.get("kind"),
                        location=rpoint(source["position"]),
                        distance=round(d, 3),
                    )
                )
        out.sort(key=lambda t: (t["distance"], t["edge"]))
        return out, dist

    return nodes, areas, around, local


def physical(n, c):
    if n.get("physicalLevel") is not None:
        return n["physicalLevel"]
    if c == "v-86":
        return n["sourceLevel"]
    return None


def check_campus(c, tests, issues):
    data = read(CACHE / "effective" / (c + ".json"))
    nodes, areas, around, local = index_areas(data)
    plans_now = list(plans(data))
    groups = systems(c)
    groups.update(drawings(c))
    edge = {e["id"]: e for e in data["graph"]["edges"] if e["kind"] == "stairs"}
    if c == "mp-1":
        for eid, e in edge.items():
            groups[c + "-" + e["shaftId"]]["edges"].append(eid)
        for p in plans_now:
            if p["shaft"]:
                continue
            key = c + "-only-" + p["id"].rsplit("--", 1)[-1]
            groups[key] = dict(
                building=p["body"] or "А",
                name=p["label"],
                drawings=[p["id"]],
                changes=["MP-MARK-ONLY"],
                description=p["note"],
                edges=[],
                reference="pirogovskaya-stairs.md",
                underpass=None,
            )
    branch = {eid: id for id, q in groups.items() for eid in q["edges"]}
    assert set(branch) == set(edge), (
        c,
        set(edge) - set(branch),
        set(branch) - set(edge),
    )
    assert len(edge) == sum(len(g["edges"]) for g in groups.values())
    displays = defaultdict(list)
    for p in plans_now:
        if c == "mp-1":
            p["edges"] = []
        keys = {branch[eid] for eid in p["edges"]}
        if c == "mp-1" and p["shaft"]:
            keys.add(c + "-" + p["shaft"])
        if not keys:
            keys = {
                k
                for k, g in groups.items()
                if (p["layoutId"] or p["id"]) in g.get("drawings", [])
            }
        assert keys, p["id"]
        p["groups"] = sorted(keys)
        for k in keys:
            displays[k].append(p)
    rows = []
    markers = {p["id"]: p for p in plans_now}
    assert len(markers) == len(plans_now)
    for key, q in groups.items():
        assert displays[key], key
        refs = sorted({ref for k in q["changes"] for ref in issues[k]["evidence"]})
        row = dict(
            id=key,
            campus=c,
            building=q["building"],
            name=q["name"],
            units=data["maps"][0]["units"],
            description=q["description"],
            underpass=q["underpass"],
            reference=q["reference"],
            changes=q["changes"],
            relatedScenes=refs,
            displays=[p["id"] for p in displays[key]],
            links=[],
        )
        connections = defaultdict(list)
        for eid in q["edges"]:
            e = edge[eid]
            for at in (e["from"], e["to"]):
                connections[nodes[at]["floorId"]].append((eid, at))
        for eid in q["edges"]:
            e = edge[eid]
            test = tests[eid]
            a, b = nodes[e["from"]], nodes[e["to"]]
            if a["sourceLevel"] > b["sourceLevel"]:
                a, b = b, a
            special = eid == "v-78:edge:20726"
            assert special or (
                b["sourceLevel"] - a["sourceLevel"] == 1
                or (c == "mp-1" and [a["sourceLevel"], b["sourceLevel"]] == [-1, 1])
            )

            def side(n):
                p = n["position"]
                level = n["floorId"]
                selected = [
                    m
                    for m in displays[key]
                    if m["floor"] == level
                    and (c == "mp-1" or eid.removesuffix(":left") in m["edges"])
                    and (not special or m["area"] == n["areaId"])
                ]
                assert selected, (key, eid, n["areaId"])
                out, dist = around(n)
                next_rows = []
                for other, target in connections[level]:
                    if other == eid or not tests[other]["direct"]:
                        continue
                    other_edge = edge[other]
                    dest = (
                        other_edge["to"]
                        if other_edge["from"] == target
                        else other_edge["from"]
                    )
                    next_rows.append(
                        dict(
                            edge=other,
                            floor=nodes[dest]["floorId"],
                            level=physical(nodes[dest], c),
                            sameLandingPath=(
                                round(dist[target], 4) if target in dist else None
                            ),
                        )
                    )
                s = areas.get(n["areaId"])
                if s and c != "mp-1":
                    assert (
                        Polygon(s["points"], s["holes"]).distance(Point(p)) < 0.004
                    ), (eid, n)
                return dict(
                    floor=level,
                    sheet=n["sourceLevel"],
                    physicalLevel=physical(n, c),
                    building=n.get("building") or q["building"],
                    node=n["id"],
                    area=n["areaId"],
                    point=rpoint(p),
                    originalPoint=rpoint(n.get("sourcePosition")),
                    landmark=n.get("landmark"),
                    markers=[m["id"] for m in selected],
                    next=next_rows,
                    firstExits=out,
                    neighbours=[k for k, _ in local[n["id"]]],
                )

            start, end = side(a), side(b)
            forward, back = sorted(test["results"], key=lambda x: x["from"] != a["id"])
            row["links"].append(
                dict(
                    id=eid,
                    source=e["sourceId"],
                    enabled=test["direct"],
                    orientation="A-to-IVC" if special else "lower-to-upper",
                    a=start,
                    b=end,
                    xyDifference=rpoint(
                        [y - x for x, y in zip(a["position"], b["position"])]
                    ),
                    there=forward,
                    back=back,
                )
            )
        rows.append(row)
    return rows, plans_now


def fingerprint(item):
    # Stable equality of archived display records without shipping a second
    # floor map or treating the *anchor* as the centre of a staircase.
    import hashlib

    def compact(row):
        return hashlib.sha256(
            json.dumps(
                row, ensure_ascii=False, sort_keys=True, separators=(",", ":")
            ).encode()
        ).hexdigest()[:20]

    model = item.get("model")
    geometry = (
        compact([model[k] for k in ["shape", "flights", "platforms"]])
        if model
        else None
    )
    content = compact(
        {
            k: item.get(k)
            for k in (
                "side",
                "body",
                "physicalLevel",
                "area",
                "shaft",
                "label",
                "center",
                "note",
                "targets",
            )
        }
    )
    return [geometry, content]


def summary():
    base_file = REPORT / "stair-baseline.json"
    if all((CACHE / f"baseline/{c}.json").exists() for c in CAMPUSES):
        base = {
            c: {
                p["id"]: fingerprint(p)
                for p in plans(read(CACHE / f"baseline/{c}.json"))
            }
            for c in CAMPUSES
        }
        if base_file.exists():
            assert read(base_file) == base, "Baseline changed"
        else:
            save(base_file, base)
    base = read(base_file)
    tests = {r["id"]: r for r in read(CACHE / "landing-check.json")}
    issues = {r["id"]: r for r in readrows(REPORT / "changes.jsonl")}
    refs = {
        s["ref"]: s
        for file in (REPORT / "scenes").glob("*.jsonl")
        for s in readrows(file)
    }
    checked, views = [], []
    totals = {}
    for c in CAMPUSES:
        rows, items = check_campus(c, tests, issues)
        for p in items:
            old = base[c].get(p["id"])
            new = fingerprint(p)
            p["difference"] = (
                "added"
                if not old
                else (
                    "shape"
                    if new[0] != old[0]
                    else "card" if new[1] != old[1] else "same"
                )
            )
        display = {p["id"]: p for p in items}
        for row in rows:
            diffs = [display[x]["difference"] for x in row["displays"]]
            row["displayChanged"] = any(d != "same" for d in diffs)
            row["shapeChanged"] = any(
                display[x]["model"] and display[x]["difference"] in ("added", "shape")
                for x in row["displays"]
            )
        checked.extend(rows)
        views.extend(items)
        all_edges = [e for r in rows for e in r["links"]]
        totals[c] = dict(
            groups=sum(bool(g["links"]) for g in rows),
            unlinked=sum(not g["links"] for g in rows),
            edges=len(all_edges),
            usable=sum(e["enabled"] for e in all_edges),
            displays=len(items),
            models=sum(p["model"] != None for p in items),
            changed=sum(p["difference"] != "same" for p in items),
            changedSystems=sum(g["displayChanged"] and bool(g["links"]) for g in rows),
            changedUnlinked=sum(g["displayChanged"] and not g["links"] for g in rows),
            modelsChanged=sum(
                p["model"] != None and p["difference"] in ("added", "shape")
                for p in items
            ),
            systemsWithModelChange=sum(
                g["shapeChanged"] and bool(g["links"]) for g in rows
            ),
            unlinkedWithModelChange=sum(
                g["shapeChanged"] and not g["links"] for g in rows
            ),
        )
    assert len({p["id"] for p in checked}) == len(checked)
    assert len({p["id"] for p in views}) == len(views)
    assert set(tests) == {e["id"] for g in checked for e in g["links"]}
    totals["total"] = {
        k: sum(item[k] for item in totals.values()) for k in totals["v-78"]
    }
    print(totals)
    save(REPORT / "stair-counts.json", totals)
    write("stairs.jsonl", checked)
    write("stair-displays.jsonl", views)
    t = totals["total"]
    internal = readrows(REPORT / "internal-stairs.jsonl")
    assert len({r["id"] for r in internal}) == len(internal)
    assert all(s in refs for r in internal for s in r["refs"])
    out = [
        "# Лестницы и выходы по этажам",
        "",
        "[Группы и все связи](stairs.jsonl) · [Виды на этажах](stair-displays.jsonl) · [Сводка](stair-counts.json) · [Локальные подъёмы и адреса без карты](internal-stairs.md) · [Журнал правок](changes.md)",
        "",
        "## Единицы счёта",
        "",
        "Группа объединяет последовательные этажи одной клетки или несколько ветвей одного лестничного узла. Главная лестница на Стромынке и её продолжение по другую сторону холла перечислены отдельно. На Вернадского, 86 правый подъём в технопарке и проход под ним к цоколю различаются. Две ветви в холле А2 имеют общую площадку А3. Такими способами можно проверить каждый маршрут, не принимая два нажатия по одному значку за две лестницы.",
        "",
        "| Кампус | Групп с рёбрами | Групп только на плане | Рёбер / доступно | Видов / изменено | Видов с объёмом / изменено |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for c, r in totals.items():
        name = "Всего" if c == "total" else c
        out.append(
            f"| {name} | {r['groups']} | {r['unlinked']} | {r['edges']} / {r['usable']} | {r['displays']} / {r['changed']} | {r['models']} / {r['modelsChanged']} |"
        )
    out += [
        "",
        f"В {t['changedSystems']} группах с рёбрами изменён хотя бы один этажный вид, подпись, выбор стороны или связь карточки. В {t['systemsWithModelChange']} из них изменена геометрия хотя бы одной объёмной модели. У {t['changedUnlinked']} из {t['unlinked']} групп без рёбер есть изменения отображения, у {t['unlinkedWithModelChange']} — объёма. Эти цифры относятся к картам приложения.",
        "",
        "Сравнение с [исходным снимком](stair-baseline.json) на c69733e учитывает форму, точки подъёма, площадки, метки, пояснения и переходы по знакам. Поле difference принимает added для нового идентификатора на экране, shape для изменённого профиля, card для остальных изменений и same для неизменившегося вида. Слияние прежних знаков в один тоже меняет идентификатор. В итогах объёмной геометрии учитываются только виды, где есть модель. Если чертёж задаёт лишь пару точек, форму лестницы и число маршей оставляем неизвестными.",
        "",
        "Отдельно проверены все 123 связи по два раза. В 244 направлениях использовано именно испытуемое ребро. Ещё в двух случаях у запертой двери Б2 вместо e468 выбран обход по Б1 через e467. Проведено 246 проверок блокировки. Дополнительно проверены 151 привязка знака к вершинам и 281 кнопка перехода между этажами, включая 104 действия на Пироговской. Условные кнопки для целей испытаний не создавались. Для проверки конкретного ребра вход и выход временно выбираются в его существующих вершинах. Проход от аудиторий и обычная доступность оцениваются отдельно.",
        "",
        "### Как читать записи",
        "",
        "- В links сохранены оба конца с координатами X и Z, номером листа, физическим этажом, когда он известен, вершиной, контуром и выходами. У 20726 известен только переход А → ИВЦ на одном листе, высоту из него не выводим. У 20718 метки в графе охватывают галерею. Начало и конец собственно ступеней указаны в there и back.",
        "- firstExits перечисляет достижимые границы одной площадки, а не утверждает открытость всех соседних комнат. Путь до них проверяется только внутри того же полигона. next связывает продолжения на том же уровне. В нём могут быть альтернативные ветви в ту же сторону. sameLandingPath — длина соединения точек внутри одного контура. На МП-1 нет полноценной дверной сетки, используйте landmark и знаки плана. Координаты МП-1 даны в единицах схемы, на остальных картах в метрах модели.",
        "- В stair-displays связаны все видимые знаки и модели. У каждой модели указаны участки подъёма upFrom → upTo и контуры площадок. Спуск идёт против стрелки. Высоты относительные, число ступеней сопровождается происхождением. Условный профиль не подтверждает реальную форму. null для прохода снизу означает отсутствие данных, а не запрет и не разрешение.",
        "- Координаты слоёв могут быть смещены друг относительно друга. xyDifference описывает смещение точек подхода, не длину лестничного марша. В общей сцене [совмещение](../../src/map/stack-registration.js) учитывает оси клеток и повторные посещения листа. relatedScenes ведёт к материалам всей группы, иногда только части этажей. Отсутствие прямого вида не заменялось соседней панорамой.",
        "",
        "### Контрольные разрывы",
        "",
        "У А3 ЛК-3, А4 ЛК-2, А3 и А4 ЛК-10 показаны закрытые створки по фотопланам. Свободный вход из коридора не доказан. У О6 и Т3 можно продолжить путь по лестнице, но нет проверенного выхода на этаж. Для Л-021 не найден выход в нижний коридор. На нижнем участке 82 оба подхода ведут в один проход. Отсутствие двери внутри самого прохода не разрывает его. У Б-504 на МП-1 отключены и переход, и обе кнопки. На Д1 правая клетка остаётся спорной. Подтверждённое расположение лестницы не доказывает её доступность посетителю.",
        "",
    ]
    for c in CAMPUSES:
        out += [
            "## " + c,
            "",
            "| Группа | Интервалы в порядке подъёма и коды рёбер | Форма и ориентиры | Сверка |",
            "| --- | --- | --- | --- |",
        ]
        for g in checked:
            if g["campus"] != c:
                continue

            def level(p):
                return (
                    str(p["physicalLevel"])
                    if p["physicalLevel"] != None
                    else f"лист {p['sheet']}"
                )

            entries = []
            for e in g["links"]:
                key = e["id"].removeprefix(c + ":").removeprefix("edge:")
                edge = (
                    f"{level(e['a'])}→{level(e['b'])}"
                    if e["orientation"] != "A-to-IVC"
                    else "А→ИВЦ"
                )
                entries.append(
                    edge
                    + " "
                    + chr(96)
                    + key
                    + chr(96)
                    + (" закрыто" if not e["enabled"] else "")
                )
            if not entries:
                levels = sorted({p["sheet"] for p in views if g["id"] in p["groups"]})
                entries = ["Только листы " + ", ".join(map(str, levels))]
            evidence = link(g["reference"], "Основание")
            if g["relatedScenes"]:
                evidence += " " + link(refs[g["relatedScenes"][0]]["link"], "360°")
            label = g["building"] + " · " + g["name"]
            text = g["description"] or "Форма не установлена."
            if g["underpass"]:
                text += " " + g["underpass"]
            out.append(
                f"| {label}<br />{g['id']} | {'<br />'.join(entries)} | {text} | {evidence} |"
            )
        out.append("")
    out += [
        "## Воспроизведение",
        "",
        "Из корня проекта после установки зависимостей",
        "",
        "```sh",
        "node scripts/vr-audit/maps.mjs",
        "node scripts/vr-audit/transitions.mjs",
        "python3 scripts/vr-audit/stairs.py",
        "node --test tests/vr-all-stairs.test.mjs",
        "```",
        "",
    ]
    (REPORT / "stairs.md").write_text("\n".join(out))


if __name__ == "__main__":
    summary()
