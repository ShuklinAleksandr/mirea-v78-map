"""Photo requests tied to the actual observations, not speculative room pins."""

from collections import Counter
import csv
from coverage import collect
from source import REPORT

specific = {
    "museum-001": "От верхней площадки И2 к стенду «Немые свидетели войны» и двери музея. Показать номер и соседние двери.",
    "mirea-293": "Снять оба проёма подряд из коридора. Включить полосу на стекле, таблички и противоположную стену.",
    "itht-043": "На Малой Пироговской проверить А‑151 и А‑111. Нужны оба номера и вид на выключатели и потолок.",
    "itht-045": "Снять А‑152 и А‑110 с номерами, щитком и рядами розеток.",
    "itht-047": "В первом ряду белого амфитеатра повернуться к обеим дверям и снять их номера в коридоре. Сравнить А‑60 и А‑63.",
    "itht-072": "Показать Б‑106 из коридора рядом с Б‑105, затем изнутри в сторону окна.",
    "strominka-003": "Снять с одной точки 320а, вход в 322 и сторону 324, затем вид на экран у двери.",
    "strominka-046": "Из коридора снять 248, зал VR и 252, соседние 250 и 254Б со всеми табличками.",
    "strominka-054": "Сравнить номера 457 и 459, провести вид от входа к обоим окнам.",
    "strominka-067": "Показать номер на двухстворчатой двери у доски и соседнее ответвление комплекса 188.",
    "strominka-070": "Показать номер на одностворчатой двери у колонны и поворот к соседнему залу комплекса 188.",
    "strominka-094": "Калибровочная сетка. Не является помещением и не требует съёмки.",
}


def request(key, r):
    if key in specific:
        return specific[key]
    if key in ("mirea-009", "mirea-011", "mirea-023", "mirea-027"):
        return "Проверить нумерацию TESLA 207 и 208. Снять оба входа, вентиляцию над нишей и простенок у окна."
    if r["type"] in ("corridor", "zone", "hall", "entry"):
        return "Пройти от подписанной двери через развилку до следующего номера. Снять обратное направление."
    if r["type"] == "stairs":
        return "Нижний и верхний выходы, номера этажей, вид под площадку и направление каждого марша."
    if r["number"] != "-":
        return "Сверить табличку с планом этажа, соседние номера и вид через порог в сторону окон."
    if r["floor"] != "-":
        return "Снять табличку у входа и номера с двух сторон. Включить ориентир внутри из указанной сцены."
    return "От указателя корпуса и этажа дойти до двери. Снять её номер, ближайший поворот и вид из помещения назад."


def build():
    _, rows, refs, _ = collect()
    keys = sorted(
        (k for k in refs if rows[k]["confidence"] in "CD"),
        key=lambda k: (rows[k]["campus"], rows[k]["confidence"] == "C", k),
    )
    with (REPORT / "unconfirmed.tsv").open("w", newline="") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(
            [
                "id",
                "campus",
                "building",
                "floor",
                "label",
                "confidence",
                "name",
                "scenes",
                "mapIds",
                "link",
                "visible",
                "uncertainty",
                "nextCheck",
            ]
        )
        import json

        notes = {
            r["ref"]: r["observation"]
            for path in (REPORT / "observations").glob("*.jsonl")
            for r in map(json.loads, path.read_text().splitlines())
        }
        for k in keys:
            r = rows[k]
            w.writerow(
                [
                    k,
                    r["campus"],
                    r["building"],
                    r["floor"],
                    r["number"],
                    r["confidence"],
                    r["name"],
                    ",".join(refs[k]),
                    r["mapIds"],
                    r["link"],
                    notes[k],
                    r["discrepancy"]
                    or "Нет однозначной привязки вида к комнате с подтверждённым входом.",
                    request(k, r),
                ]
            )
    print(
        "Groups",
        Counter(rows[k]["confidence"] for k in keys),
        "scenes",
        sum(len(refs[k]) for k in keys),
    )


if __name__ == "__main__":
    build()
