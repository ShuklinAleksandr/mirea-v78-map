#!/usr/bin/env python3
"""Compare a route audit against the original embedded floor plans, one place per row."""
import argparse
import csv
import hashlib
import json
import runpy
from collections import defaultdict
from pathlib import Path
from shapely.geometry import LineString, Polygon
from shapely import STRtree
from shapely.ops import unary_union
from lib.plan_entrances import plan_building

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("before", type=Path, help="audit-route-reachability.mjs baseline directory")
parser.add_argument("after", type=Path, help="audit-route-reachability.mjs current directory")
parser.add_argument("output", type=Path)
args = parser.parse_args()


def read(path):
    return json.loads(Path(path).read_bytes())


def outline_floor(source, metadata):
    fid = metadata["id"]
    exported = read(ROOT / f"public/data/campuses/v-78/{fid}.json")
    fresh = make_floor(source, metadata)
    for field in ("polygons", "doors", "walls", "transitions"):
        if fresh[field] != exported[field]:
            raise ValueError(f"{fid}: released {field} differ from the original drawing/graph")
    return exported


def write_csv(filename, fields, records):
    with (args.output / filename).open("w", encoding="utf-8-sig", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=fields)
        writer.writeheader()
        writer.writerows(records)


make_floor = runpy.run_path(str(ROOT / "scripts/build-data.py"))["make_floor"]
original = read(ROOT / "source/maps/original/pulse/campus_v-78.json")
graph = read(ROOT / "public/data/routing/v-78.json")
before = read(args.before / "rooms.json")
after = {r["id"]: r for r in read(args.after / "rooms.json")}
fingerprints = read(args.after / "summary.json")["sourceFingerprints"]
for path, expected in fingerprints.items():
    # Source formatting alone does not change the routes. Regenerate the
    # reachability report after editing any fingerprinted file.
    if hashlib.sha256((ROOT / path).read_bytes()).hexdigest() != expected:
        raise ValueError(f"{path}: audited inputs have changed")
floors = {meta["id"]: outline_floor(original, meta) for meta in original["floors"]}
nodes = {n["id"]: n for n in graph["nodes"]}
door_edges = defaultdict(list)
for edge in graph["edges"]:
    if edge["kind"] == "door":
        a, b = nodes[edge["from"]], nodes[edge["to"]]
        door_edges[a["floorId"]].append((edge, a, b))
footprints = {fid: [Polygon(p["points"], p.get("holes", [])).buffer(0) for p in f["footprints"]]
              for fid, f in floors.items()}
parts = defaultdict(list)
for floor in floors.values():
    for polygon in floor["polygons"]:
        if polygon.get("roomId"):
            parts[polygon["roomId"]].append(Polygon(polygon["points"], polygon.get("holes", [])).buffer(0))
outlines = {rid: unary_union(polys) for rid, polys in parts.items()}
doors = defaultdict(list)
for floor in floors.values():
    polygons = floor["polygons"]
    boundaries = [Polygon(p["points"], p.get("holes", [])).boundary for p in polygons]
    tree = STRtree(boundaries)
    for opening in floor["doors"]:
        seg = LineString([opening["a"], opening["b"]])
        adjacent = {polygons[i]["roomId"] or polygons[i]["id"] for i in tree.query(seg.buffer(0.035))
                    if boundaries[i].buffer(0.035).covers(seg)}
        crossed = []
        for e, a, b in door_edges[floor["id"]]:
            if {a["areaId"], b["areaId"]} != adjacent:
                continue
            line = LineString([a["position"], b["position"]])
            if line.intersects(seg) and line.interpolate(0.5, normalized=True).distance(seg) <= 0.03:
                crossed.append(e["id"])
        for rid in adjacent:
            doors[rid].append((opening["id"], sorted(adjacent - {rid}), crossed))
reference = read(ROOT / "scripts/v78-plan-entrances.json")
entrances = {e["room"]: e for e in reference["entrances"]}
landmarks = read(ROOT / "src/data/route-landmarks.json")["rooms"]
status_labels = {"unreachable": "Маршрута нет", "exact": "Точный вход", "indexed-neighbor": "Соседняя дверь",
                 "parent": "Родительское помещение", "landmark": "Ориентир"}
records = []
for old in before:
    if old["status"] in ("origin", "exact"):
        continue
    rid = old["id"]
    room = after[rid]
    status = room["status"]
    fid = room["floorId"]
    near = landmarks.get(rid, {})
    building, evidence = plan_building(rid, graph["rooms"], outlines, footprints)
    level = floors[fid]["buildingLevels"].get(building)
    building_source = "Подпись помещения" if room["building"] else {
        "shared-plan-wall":"Общая стена с помещениями одного корпуса",
        "single-building-footprint":"Отдельный контур плана с единственным подписанным корпусом",
    }.get(evidence, "На плане корпус не подписан; границы дают неоднозначную принадлежность")
    openings = doors[rid]
    if rid in entrances:
        correction = entrances[rid]
        if not any(correction["opening"] == d and correction["via"] in other and correction["edge"] in es
                   for d, other, es in openings):
            raise ValueError(f"Internal door does not cross the shared original plan opening: {rid}")
        via = after[correction["via"]]["label"]
        reason = f"Внутренний вход через {via}. На общей границе двух помещений показан проём {correction['opening']}. Его пересекает исходное ребро {correction['edge']}."
    elif status == "exact":
        if any(reference["hall"] in other for d, other, es in openings):
            reason = "Дверь выходит в подписанный холл космоцентра, соединённый с общим коридором на плане. Исправлен тип проходной области."
        else:
            reason = "Путь через подписанный тротуар вдоль ул. Коштоянца. На плане показаны оба конца тротуара и вход в комплекс Е. Исправлен тип проходной области."
    elif status == "parent":
        reason = "Для группы Г-424 подтверждён вход через Г-424. Положение внутреннего дверного проёма на плане не указано."
    elif status == "indexed-neighbor":
        reason = "Общая граница с помещением той же группы и достижимая дверь соседа. Непрерывный путь к собственной двери не подтверждён."
    elif not openings:
        reason = "Проверен контур со всеми внутренними границами. На границе помещения план не содержит открытого дверного проёма."
    elif room["sourceFailure"]["reason"] == "exit-only-through-another-room":
        reason = "Дверь соединяет смежные помещения. Проход от общего коридора по подтверждённой цепочке к этой двери остаётся неопределённым."
    else:
        reason = "На плане есть выход, но его участок не соединён с общим маршрутом через подтверждённые коридоры и межэтажные переходы."
    area_details = []
    for d, others, es in openings:
        adjacent = " / ".join(after[o]["label"] if o in after else o for o in others)
        area_details.append(f"{d} → {adjacent or 'вторая область не определена'} ({', '.join(es) or 'нет совпадения с ребром'})")
    leg = room.get("landmark") or {}
    actual = after[room["actualDestination"]]
    record = {"ID":rid, "Место":room["label"], "Корпус":building or "не указан", "Основание корпуса":building_source,
              "Физический этаж":level if level is not None else "не указан", "План":fid,
              "Источник":f"public/data/plans/v-78/{fid}.svg", "До":status_labels[old["status"]],
              "После":status_labels[status], "Финиш":room["viaLabel"], "ID финиша":actual["id"],
              "Корпус финиша":actual["building"] or (building if actual["id"] == rid else None) or "не указан", "План финиша":actual["floorId"],
              "Проёмы выбранного помещения":" | ".join(area_details) or "нет",
              "Зазор до контура, м":leg.get("proximityMeters", ""), "Проём ориентира":near.get("opening","") if status == "landmark" else "",
              "Подтверждённые переходы на пути от главного входа":room["transitions"],
              "Основание или оставшаяся неопределённость":reason}
    records.append(record)
args.output.mkdir(parents=True, exist_ok=True)
fields = list(records[0])
write_csv("plan-entrance-review.csv", fields, records)
write_csv("remaining-entrances.csv", fields, [r for r in records if r["После"] != "Точный вход"])
print(f"{len(records)} reviewed places, {sum(len(f['doors']) for f in floors.values())} plan openings, "
      f"{sum(len(f['transitions']) for f in floors.values())} floor transition entries")
