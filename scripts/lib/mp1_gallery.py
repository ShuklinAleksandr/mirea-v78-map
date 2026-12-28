"""Visible signs and corridor stops on MP-1 Б5. The seven signs disagree with
the old contours. Keep their IDs on the signs. Do not infer new room shapes.
Source and registration in docs/vr-audit/pirogovskaya-b.md.
"""

from shapely import LineString, Point
from .mp1_geometry import require

SIGNS = {
    # local sign position, not a room centroid or a destination in the wall
    "Б-505": (-38.0, 44.3, "Коричневая дверь напротив белой остеклённой перегородки."),
    "Б-506": (
        -38.0,
        39.63,
        "Тёмная дверь напротив высокой витрины перед холлом у Б-504.",
    ),
    "Б-507": (
        -38.0,
        30.28,
        "У тёмной двери манекен в форме. Напротив верхние окна Б-502.",
    ),
    "Б-508": (-38.0, 26.71, "Средняя из трёх тёмных дверей напротив витрин."),
    "Б-509": (
        -38.0,
        23.14,
        "Первая тёмная дверь после длинного ряда стендов от Б-510.",
    ),
    "Б-510": (-38.0, 10.3, "Сбоку от пары дверей Б-511 и Б-512, напротив лестницы."),
    "Б-511": (-37.16, 7.89, "Левая из двух дверей в торце, если смотреть из коридора."),
}
ENDS = {
    "Б-501": "Светлая дверь у высокой витрины перед окнами Б-502.",
    "Б-502": "Тёмная дверь между двумя рядами верхних окон со стороны витрин.",
    "Б-504": "В торце зелёного холла, рядом с белой остеклённой перегородкой.",
    "Б-504а": "Старый номер на схеме. В этом месте видна Б-505. Вход в Б-504а не подтверждён.",
}
BASE = "https://virtual-excursions.mirea.ru/military/31-10-2026/index.html#state_"


def sign_stop(name, xy, surface, level):
    if level != 5 or name not in SIGNS:
        return False
    x, z, _ = SIGNS[name]
    require(tuple(xy) == (-36.2, z if name != "Б-511" else 8.3), name)
    require(surface.contains_properly(LineString([xy, (x, z)])), name)
    return True


def register_gallery(floor, surface, places, review, edits, items):
    """Attach signs without reassigning a different ID to a saved address."""
    require(
        floor["source"]["svgSha256"]
        == "0ed2c82a6cd419437a1713d7ebf742d955edda8f224c66fc24452209498bc7ef",
        "Б5",
    )
    for name, note in ENDS.items():
        key = places[name][0]
        edits[key] = {
            **edits.get(key, {}),
            "entranceLandmark": note,
            "galleryNote": note,
        }
    for name, (x, z, note) in SIGNS.items():
        key = places[name][0]
        edits[key] = {
            "corridorSign": True,
            "center": [x, z],
            "hasPolygon": False,
            "entranceLandmark": note,
            "galleryNote": note
            + " Номер на панораме расходится с границами на схеме. Показана табличка.",
        }
    additions = []

    def sign(slug, label, aliases, center, xy, description, state, via=None):
        require(surface.contains(Point(xy)) and surface.contains(Point(center)), label)
        key = floor["id"] + "-" + slug
        props = {"endpointKind": "schematic-approach"}
        if via:
            require(tuple(xy) == tuple(review[via]), label)
            props.update(
                endpointKind="schematic-landmark",
                viaRoomId=places[via][0],
                viaLabel=via,
            )
        items.append((key, label, "room", xy, props))
        additions.append(
            {
                "id": key,
                "label": label,
                "kind": "room",
                "sourceKind": "sign",
                "campusId": "mp-1",
                "floorId": floor["id"],
                "level": floor["level"],
                "building": "Б",
                "confidence": "schematic",
                "hasPolygon": False,
                "corridorSign": True,
                "center": list(center),
                "sourceUrl": BASE + str(state),
                "galleryNote": description,
                "entranceLandmark": description,
                "searchAliases": aliases,
            }
        )

    sign(
        "sign-b512",
        "Б-512",
        ["Лаборатория связи"],
        (-35.19, 7.89),
        review["Б-511"],
        "Правая из двух дверей в зелёном торце, рядом с лестницей у Б-511.",
        26312,
    )
    sign(
        "sign-b503",
        "Б-503",
        [],
        (-34.44, 39.63),
        review["Б-506"],
        "Табличка за высокой витриной напротив Б-506. Доступ к двери уточните на месте.",
        26418,
        "Б-506",
    )
    sign(
        "signals-museum",
        "Музей войск связи",
        ["Музей связи", "Музей ВУЦ", "Кафедра связи"],
        (-32.49, 11.46),
        (-32.4, 10.3),
        "Витрины в коридоре у Б-511. На остеклённой перегородке вывеска музея. Уточните режим посещения.",
        26312,
    )
    return additions
