"""Inner-room links read from the archive, for orientation only.

A link can disambiguate two neighbouring rooms, but never adds a single
walkable edge. Every chain in the review starts at a named inner room
and ends at an independently checked mark facing the public corridor.
"""

from collections import defaultdict
from csv import DictReader
from hashlib import sha256
from pathlib import Path

from shapely import unary_union

from .mp1_contours import grouped_rooms, shape
from .mp1_geometry import require

REVIEW = Path(__file__).resolve().parents[1] / "mp1-inner.tsv"


def register_suites(graph, floors, osm):
    groups = defaultdict(list)
    with REVIEW.open(encoding="utf-8") as file:
        for record in DictReader(file, delimiter="\t"):
            groups[int(record["sheet"])].append(record)
    places = graph["rooms"]
    all_rows = 0
    all_rooms = 0
    for level, review in sorted(groups.items()):
        fid = f"mp-1-floor{level}"
        floor = floors[fid]
        polygons = {p["id"]: p for p in floor["polygons"]}
        pieces = {k: shape(p) for k, p in polygons.items()}
        area = unary_union([shape(p) for p in graph["floors"][fid]["walkAreas"]])
        rooms, _, _ = grouped_rooms(floor, level, osm)
        parts = {key: region for key, region in rooms.items()}
        labels = {key: places[key]["label"] for key in rooms if key in places}

        # These two black pockets on sheet 3 have no path to a main
        # corridor. A thin connector reaches them from each of two rooms.
        def key(index):
            return f"{fid}-area-{index}"

        if level == 3:
            for index in (140, 150):
                pocket = key(index)
                require(
                    area.disjoint(pieces[pocket])
                    and polygons[pocket]["kind"] == "circulation",
                    pocket,
                )
                labels[pocket] = "тамбур"
                parts[pocket] = pieces[pocket]
        choices = defaultdict(list)
        for row in review:
            targets = [k for k, label in labels.items() if label == row["room"]]
            require(len(targets) == 1, row)
            child, current = targets[0], targets[0]
            chain = []
            marks = []
            parent = places[child]
            require(not parent.get("thresholds"), row)
            for i in row["strokes"].split():
                mark = key(i)
                if mark == current and labels[current] == "тамбур":
                    continue
                region = pieces[mark]
                stroke = polygons[mark]
                require(
                    stroke["kind"] == "circulation" and len(stroke["points"]) == 4, row
                )
                require(area.distance(region) > 0.004, row)
                # A-251а's printed line ends 0.0181 before the blue fill.
                # This known offset is local to the detached inner symbol.
                offset = 0.0181 if mark == "mp-1-floor2-area-51" else 0
                ends = {
                    k for k, s in parts.items() if s.distance(region) < offset + 0.004
                }
                require(len(ends) == 2 and current in ends, (row, mark, ends))
                other = (ends - {current}).pop()
                require(other in labels and other not in [child, *chain], row)
                if offset:
                    require(
                        abs(max(parts[k].distance(region) for k in ends) - offset)
                        < 0.0002,
                        row,
                    )
                require(
                    current == child or not places.get(current, {}).get("thresholds"),
                    row,
                )
                current = other
                marks.append(int(i))
                chain.append(current)
            outside = places[current]
            require(
                outside.get("thresholds") and outside["building"] == parent["building"],
                row,
            )
            require(
                [labels[n] for n in chain] == row["toward_corridor"].split(" / "), row
            )
            via = "Туалет у А-252" if outside["label"] == "Туалет" else outside["label"]
            for t in outside["thresholds"]:
                choices[child].append(
                    {
                        "nodeId": t["nodeId"],
                        "viaLabel": via,
                        "viaRoomId": current,
                        "viaStroke": t["stroke"],
                        "innerLabels": [labels[k] for k in reversed(chain[:-1])],
                        "innerMarks": list(reversed(marks)),
                    }
                )
            all_rows += 1
        for child, options in choices.items():
            first = options[0]
            require(len(set(o["nodeId"] for o in options)) == len(options), child)
            places[child].update(
                endpointKind="schematic-landmark",
                nodeId=first["nodeId"],
                viaLabel=first["viaLabel"],
                viaRoomId=first["viaRoomId"],
                suiteOptions=options,
            )
            all_rooms += 1
    require(all_rows == 97 and all_rooms == 92, (all_rows, all_rooms))
    require(
        all(
            not p.get("viaRoomId")
            or places[p["viaRoomId"]]["endpointKind"] != "schematic-landmark"
            for p in places.values()
        ),
        "nested unresolved landmark",
    )
    graph["source"]["innerMarksSha256"] = sha256(REVIEW.read_bytes()).hexdigest()
    graph["stats"]["innerRooms"] = all_rooms
