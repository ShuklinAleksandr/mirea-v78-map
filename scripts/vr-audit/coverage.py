"""Validate the saved ledger and generate the publication tables, without images or network."""

from __future__ import annotations

from collections import Counter, defaultdict
from pathlib import Path
import re

from review import EXAM, REPORT, lines, places
from source import ROOT, read, save


def plain(value):
    return str(value).replace("|", " / ").replace("\n", " ")


def collect():
    data = read(REPORT / "tours.json")
    groups, counts = places(), defaultdict(list)
    unique, sources = {}, {}
    objects = {}
    manifest = read(ROOT / "public/data/manifest.json")
    for campus in manifest["campuses"]:
        for floor in campus["floors"]:
            raw = read(ROOT / "public" / floor["url"].lstrip("/"))
            for item in raw["polygons"] + raw["doors"] + raw["markers"]:
                objects[item["id"]] = campus["id"]
    # Separate schematic destinations can be grounded in a physical sign
    # without inventing a polygon on the original sheet.
    overlay = read(ROOT / "src/data/pirogovskaya-navigation.json")
    graph = read(ROOT / "public/data/routing/mp-1.json")
    for floor_id, floor in overlay.items():
        for item in floor.get("signs", []):
            key = item["id"]
            assert item["campusId"] == "mp-1" and key not in objects
            assert item["floorId"] == graph["rooms"][key]["floorId"] == floor_id
            assert item["label"] == graph["rooms"][key]["label"]
            objects[key] = "mp-1"
    for entry in data["tours"]:
        tour = entry["key"]
        rows = lines(REPORT / "scenes" / (tour + ".jsonl"))
        notes = lines(EXAM / (tour + ".jsonl"))
        assert len(rows) == len(notes) == entry["count"] == entry["visual"], tour
        refs = {r["ref"] for r in rows}
        assert len(refs) == len(rows) == len({r["stateId"] for r in rows})
        for row, note in zip(rows, notes):
            ref = row["ref"]
            assert ref == note["ref"] and ref not in unique
            assert row["stateId"] == note["stateId"]
            assert row["link"] == entry["player"] + "#" + note["stateId"]
            assert all(i in refs for i in row["related"])
            assert row["status"] == "reviewed" and len(note["observation"]) > 9
            assert re.fullmatch("[a-f0-9]{64}", note["imageSHA256"])
            assert row["place"] == note["place"]
            assert all(row[k] == v for k, v in groups[row["place"]].items())
            for key in row["mapIds"].split(","):
                assert key == "-" or objects[key] == row["campus"], (ref, key)
            unique[ref] = row
            counts[row["place"]].append(ref)
            sources[ref] = note["imageSHA256"]
    assert set(counts) == set(groups)
    assert len(unique) == data["total"] == data["stats"]["reviewed"]
    assert sum(1 for r in unique.values() if r["access"] == "arrows") == data["arrows"]
    assert sum(1 for r in unique.values() if r["access"] != "detached") == data["withGroups"]
    return data, unique, counts, len(set(sources.values()))


def measure(rows):
    by_key = {r["roomKey"]: r for r in rows if r["roomKey"]}
    return dict(
        scenes=len(rows),
        locations=len({r["place"] for r in rows}),
        distinctRooms=len(by_key),
        roomsAB=sum(r["confidence"] in "AB" for r in by_key.values()),
        roomConfidence=dict(sorted(Counter(r["confidence"] for r in by_key.values()).items())),
        scenesByConfidence=dict(sorted(Counter(r["confidence"] for r in rows).items())),
        withMapObject=sum(r["mapIds"] != "-" and r["confidence"] in "AB" for r in rows),
    )


def generate():
    data, unique, counts, hashes = collect()
    rows = list(unique.values())
    stats = measure(rows)
    assert stats["distinctRooms"] == data["stats"]["roomInteriors"]
    names = sorted({r["campus"] for r in rows})
    campuses = {k: measure([r for r in rows if r["campus"] == k]) for k in names}
    save(REPORT / "coverage.json", dict(total=stats, distinctChecksums=hashes, byCampus=campuses))
    md = [
        "# Указатель мест на панорамах",
        "",
        "Ссылки на номера сцен ведут прямо в плеер университета. Коды, версии, исходные номера, углы и ссылки между сценами сохранены в [реестре](scenes/). Для проверки конкретной двери откройте также [запись наблюдения](observations/) с тем же кодом.",
        "",
        "## Покрытие по предполагаемому адресу",
        "",
        "| Кампус | Сцен | Мест | Интерьеров | Из них A/B | Сцен A/B с объектом карты |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for k, item in [*campuses.items(), ("Всего", stats)]:
        md.append(
            f'| {k} | {item["scenes"]} | {item["locations"]} | {item["distinctRooms"]} | {item["roomsAB"]} | {item["withMapObject"]} |'
        )
    md.extend(
        [
            "",
            "Один интерьер может быть снят с нескольких позиций. Подсчёт по полю roomKey исключает повторы, холлы, коридоры, тамбуры, лестницы, общие зоны и графические сетки. Секции, которые различимы по стенам, дверям или отдельной рабочей зоне, могут иметь один номер в плане. A/B включает идентификацию по месту в здании без цифровой карты. C/D не считаются подтверждёнными адресами. Для строк с двумя турами указан полный код каждой сцены.",
            "",
        ]
    )
    for k in names:
        md.extend(
            [
                f"## {k}",
                "",
                "| Место | Корпус | Этаж | Оценка | Сцены | Ограничения |",
                "| --- | --- | --- | --- | --- | --- |",
            ]
        )
        for place, refs in sorted(counts.items()):
            row = unique[refs[0]]
            if row["campus"] != k:
                continue
            links = " ".join(f'[{ref}]({unique[ref]["link"]})' for ref in refs)
            md.append(
                "| "
                + " | ".join(
                    plain(r)
                    for r in (
                        row["name"],
                        row["building"],
                        row["floor"],
                        row["confidence"],
                        links,
                        row["discrepancy"],
                    )
                )
                + " |"
            )
        md.append("")
    (REPORT / "index.md").write_text("\n".join(md), encoding="utf-8")
    print(stats)


if __name__ == "__main__":
    generate()
