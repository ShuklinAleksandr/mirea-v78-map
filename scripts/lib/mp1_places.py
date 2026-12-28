"""Reviewed destination associations for the schematic MP-1 plans."""
from collections import defaultdict

from shapely import LineString, Point, Polygon, unary_union
from shapely.ops import nearest_points

from .mp1_geometry import require
from .mp1_gallery import sign_stop
from .mp1_passages import SHAFTS, restricted_exit

# Name the landings after visible neighbours. Codes are internal and do not
# purport to be official numbers. The neighbouring sign can change per floor.
LANDMARKS = {
    "Л1": ["А-040", "А-140", "А-224", "А-324", "А-440", "А-549"],
    "Л2": ["А-036", "А-139", "А-236", "А-339", "А-438", "А-509"],
    "Л3": ["А-001", "А-160", "А-260", "А-360", "А-460"],
    "Л4": [None, "А-150", "А-251б", "А-350", "А-451"],
    "Л5": [None, "А-120", "А-220а", "А-320"],
    "Л6": [None, "А-110", "А-210", "Ка-311", "А-410"],
    "Б1": ["Б-012", "Б-116", "Б-201", "Б-313", "Б-412", "Б-511"],
    "Б2": ["Б-004", "Б-105", "Б-206", "Б-304", "Б-404", "Б-504"],
}
# Source order is checked against the symbol manifest and OSM stair outlines.
# The three single icons in the basement have no verified vertical connection.
SECOND = "Л1 Л1 Л2 Л2 Л3 Л5 Л6 Л4 Л3 Л5 Л6 Л4 Б1 Б2"
MARKERS = [
    "Л1 Л2 А-034г Л3 А-003 Л3 А-039 Л1 Б1 Б2",
    "Л1 Л1 Л3 Л5 Л6 Л4 Л3 Л5 Л6 Л4 Л2 Л2 Б1 Б2",
    SECOND, SECOND, "Л1 Л1 Л2 Л2 Л3 Л6 Л4 Л3 Л6 Л4 Б1 Б2",
    "Л1 Л1 Л2 Л2 Б1 Б2",
]
# Stop just inside the boundary of the drawing. A door is a local landmark,
# never a claim about entry hours, accessibility or public courtyard access.
DOORS = [
    ("main", "Главный вход", 6528495894, (.55, -51.37)),
    ("a114", "Боковой вход у А-114", 12200283741, (29.8, -57.3)),
    ("a160", "Во двор у А-160", 12228252137, (-8.7, -5.5)),
    ("a150", "Во двор у А-150", 12228560182, (8.16, -5.55)),
    ("b116", "Во двор у Б-116", 12228252136, (-23.75, 10.3)),
    ("b105", "Во двор у Б-105", 12228252135, (-23.77, 44.3)),
]
MISLABELLED = "mp-1-floor0--room--f63cd298c7678348"
OTHER_B005 = "mp-1-floor0--room--0bce2bc8e2f3b5da"


def building(p):
    x, z = p
    return "Б" if x < -23.45 and z >= 0 else "А"


def entrances(floor, osm):
    for name, label, node_id, xy in DOORS:
        require(osm.tags[node_id].get("entrance") == ("main" if name == "main" else "yes")
                and osm.tags[node_id].get("level") == "0"
                and Point(xy).distance(Point(osm.nodes[node_id])) < .3, name)
        yield {
            "id": f"mp-1-{name}-entrance", "label": label, "kind": "entrance",
            "sourceKind": "entrance", "building": building(xy), "campusId": "mp-1",
            "floorId": floor["id"], "level": floor["level"], "center": list(xy),
            "sourceUrl": f"https://www.openstreetmap.org/node/{node_id}",
            "confidence": "schematic", "hasPolygon": False,
            "note": "Вход отмечен на схеме. Режим доступа уточните на месте.",
        }


def rooms(floor, osm):
    groups = defaultdict(list)
    for p in floor["polygons"]:
        if p.get("roomId"):
            groups[p["roomId"]].append(p)
    toilets = 0
    places, edits = {}, {}
    for key, parts in groups.items():
        first = parts[0]
        label = name = first["label"]
        geom = unary_union([Polygon(p["points"], p.get("holes", [])) for p in parts])
        wing = first["building"] or "А"
        if first["kind"] == "toilet":
            toilets += 1
            name = f"Туалет {toilets}"
        if key in (MISLABELLED, OTHER_B005):
            way = 1318224721 if key == MISLABELLED else 1318224729
            require(osm.tags[way].get("ref") == "Б-005" and
                    geom.intersection(osm.areas[way]).area > .80 * geom.area, key)
            wing = "Б"
            label = "Б-005 (у Б-003)" if key == MISLABELLED else "Б-005 (у Б-006)"
            if key == MISLABELLED:
                name = label
        if label != first["label"] or first["building"] != wing:
            edits[key] = {"building": wing, "label": label}
        require(name not in places, f"ambiguous name: {name}")
        places[name] = (key, label, first["kind"], wing, geom)
    return places, edits


def approaches(places, review, level, surface):
    require(review.keys() == places.keys(), f"missing approach on floor {level}")
    for name, target in review.items():
        key, label, kind, wing, geom = places[name]
        extra = {"endpointKind": "schematic-approach"}
        if isinstance(target, str):
            # An orientation point, not permission to traverse another room.
            if target in SHAFTS:
                xy = SHAFTS[target][1][level]
                via_label = f"Лестница у {LANDMARKS[target][level]}"
            else:
                via, via_label, via_kind, via_wing, _ = places[target]
                require(via_wing == wing, f"{name} across wings")
                xy = review[target]
                require(isinstance(xy, list), f"indirect landmark {target}")
                extra["viaRoomId"] = via
                if via_kind == "toilet":
                    via_label = "Туалет у А-252"
            require(geom.distance(Point(xy)) < 27, f"{name} far from {target}")
            extra.update(endpointKind="schematic-landmark", viaLabel=via_label)
        elif sign_stop(name, target, surface, level):
            xy = target
        else:
            xy = target
            stop = Point(xy)
            chord = LineString([stop, nearest_points(stop, geom)[1]])
            require(chord.length <= 6.5 and chord.difference(surface).length <= .82,
                    f"unverified last leg to {name}")
            require(all(other == name or chord.intersection(row[-1]).length < .001
                        for other, row in places.items()), f"hidden behind another room: {name}")
        require(wing == building(xy), f"cross-building approach: {label}")
        yield key, label, kind, xy, extra


def paired_symbol(symbols, level, name, key):
    """Match the printed part inside a *reviewed* shaft, never globally.

    Л1/Л2 have two perpendicular rectangles printed in inconsistent order.
    Л3..Л6 have two parallel ones. Neither indicates ascent by itself.
    """
    icons = symbols[f"mp-1-floor{level}"]["icons"]
    group = [k for k, shaft in zip(icons, MARKERS[level].split()) if shaft == name]
    require(key in group, key)
    if name in ("Л1", "Л2"):
        x, z, width, depth = icons[key]
        return "long-x" if width > depth else "long-z"
    if name in ("Б1", "Б2"):
        require(len(group) == 1, (level, name))
        return "landing"
    require(len(group) == 2, (level, name))
    group.sort(key=lambda k: icons[k][0])
    return "smaller-x" if key == group[0] else "larger-x"


def stairs(floor, level, symbols, places, review, osm):
    icons = symbols[floor["id"]]
    require(icons["svgSha256"] == floor["source"]["svgSha256"], "SVG has changed")
    ids = list(icons["icons"])
    names = MARKERS[level].split()
    require(len(names) == len(ids) == len(floor["markers"]), f"stair icons on floor {level}")
    for key, name in zip(ids, names):
        center = icons["icons"][key][:2]
        require(any(m["id"] == key and m["center"] == center for m in floor["markers"]), key)
        if name not in SHAFTS:
            require(level == 0, name)
            via = "А-034в" if name == "А-034г" else name
            xy = review[via]
            require(Point(center).distance(Point(xy)) < 20, name)
            note = {
                "А-003": "На схеме к лестнице ведёт проход из А-003. Выход из общего коридора в цоколе не подтверждён.",
                "А-034г": "Знак за А-034а в цоколе. Продолжение на первом этаже не подтверждено.",
                "А-039": "Лестница в боковом ответвлении цоколя. Продолжение на первом этаже не подтверждено.",
            }[name]
            yield key, f"Лестница у {name}", xy, {
                "endpointKind": "schematic-landmark", "viaLabel": via,
                "viaRoomId": places[via][0], "stairNote": note,
            }, {"note": note, "entranceLandmark": note, "targets": []}
            continue
        ways, stops = SHAFTS[name]
        xy = stops[level]
        require(xy and any(osm.areas[w].distance(Point(center)) < 1.5 for w in ways), key)
        landmark = LANDMARKS[name][level]
        require(places[landmark][-1].distance(Point(xy)) < 10, landmark)
        side = paired_symbol(symbols, level, name, key)
        targets, props = [], {"symbolSide": side}
        for j in (level - 1, level + 1):
            if restricted_exit(name, level, j):
                props["restrictedExit"] = 5
                props["entranceLandmark"] = ("К музею на 5 этаже поднимайтесь у Б-412."
                                              if level == 4 else
                                              "Дверь у Б-504 на снимке заперта. К лестнице у Б-511 идите вдоль витрин.")
                props["note"] = "По панораме выход к Б-504 заперт. Режим доступа уточните на месте."
                continue
            if 0 <= j < len(stops) and stops[j]:
                fid = f"mp-1-floor{j}"
                icons_on_level = symbols[fid]["icons"]
                options = [
                    k for k, shaft in zip(icons_on_level, MARKERS[j].split())
                    if shaft == name and paired_symbol(symbols, j, name, k) == side
                ]
                if not options and name == "Л2" and j == 0 and side == "long-x":
                    # Way 1318518490 starts at grade. Only the perpendicular
                    # part (way 1318224761) has a corresponding basement icon.
                    props["entranceLandmark"] = "В цоколь ведёт соседняя часть лестницы со стороны А-139."
                    continue
                require(len(options) == 1, (level, j, name, side))
                dest = options[0]
                target = icons_on_level[dest][:2]
                require(Point(center).distance(Point(target)) < 1, (key, dest))
                targets.append({"floorId": fid, "center": target, "sourceId": dest})
        yield key, f"Лестница у {landmark}", xy, {
            "endpointKind": "schematic-stairs", "shaftId": name,
        }, {"shaftId": name, "targets": targets, **props}
