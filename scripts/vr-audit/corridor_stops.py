"""Reproduce the reviewed corridor stops. No network, photos or edits to plans.

Each control specifies a *fraction of an existing bidirectional corridor
edge*, never a point inside a room. Both edges of the shared wall must
match. Do not select candidates automatically from nearby polygons.
"""

import argparse
import json
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public/data"
OUT = ROOT / "src/data/corridor-controls.json"
# Campus, source sheet, room suffix, parent edge, stop fraction.
# Т1 is on the third numbered drawing, К2 on the fourth.
SECTIONS = {
    "s-20": {
        # The 191 wing remains a separate component on the first floor.
        # 365/366 serve the northern hall. 745/751/754 stay inside the
        # through-passage (area 146), clear of the small wall recesses.
        0: [
            (92, {"12p": 0.48}),
            (700, {"13q": 0.54}),
            (365, {"14i": 0.94}),
            (366, {"109": 0.324}),
            (745, {"14x": 0.21}),
            (751, {"10g": 0.85}),
            (754, {"105": 0.91}),
        ],
        # For either side of one hall use one continuous source edge:
        # parallel edges can otherwise require doubling back to a junction.
        1: [(1533, {"200": 0.303, "1ys": 0.456})],
        2: [(2157, {"2sh": 0.094, "2s9": 0.238})],
        3: [
            (
                2641,
                {
                    "3b9": 0.019,
                    "3cd": 0.055,
                    "3b8": 0.13,
                    "3bi": 0.26,
                    "3dd": 0.388,
                },
            ),
        ],
    },
    "v-86": {
        # The public passages on the Л0 and Н1 sheets remain separate from
        # the entrance network. These positions are only useful locally.
        0: [(421, {"in": 0.84, "go": 0.98}), (423, {"gv": 0.08})],
        3: [
            (1021, {"2ps": 0.01, "2q0": 0.176, "2rk": 0.591}),
            (1085, {"2pw": 0.471}),
            (1086, {"2qg": 0.481}),
            # Use the long axis in Т, not the blind niche between 102
            # and 104. The two outlines signed 112/113 are independent.
            (836, {"2oc": 0.618}),
            (837, {"2pa": 0.154, "2ow": 0.343, "2p7": 0.69, "2p9": 0.848}),
            (838, {"2ok": 0.5}),
            (
                840,
                {
                    "2or": 0.239,
                    "2ov": 0.303,
                    "2oj": 0.486,
                    "2p0": 0.6,
                    "2ol": 0.812,
                    "2pd": 0.889,
                },
            ),
            (
                841,
                {
                    "2ot": 0.054,
                    "2od": 0.093,
                    "2os": 0.189,
                    "2p1": 0.259,
                    "2ox": 0.285,
                    "2p2": 0.419,
                    "2pf": 0.606,
                    "2oy": 0.792,
                    "2pb": 0.98,
                },
            ),
            # Р (west of the gallery), К (through hall), М (opposite
            # 123). These do not replace the numbered doors elsewhere.
            (1736, {"2w3": 0.589}),
            (1850, {"2v1": 0.196}),
            (1914, {"2ul": 0.492, "2vf": 0.915}),
        ],
        4: [
            (2838, {"4e8": 0.22, "4eg": 0.85}),
            (2839, {"4e3": 0.62}),
            (2925, {"4fh": 0.85}),
        ],
        5: [(4436, {"5c3": 0.389, "5bw": 0.677})],
        8: [(5441, {"6ut": 0.944})],
    },
    "v-78": {
        0: [
            (1265, {"207": 0.67, "20n": 0.84}),
            (1266, {"1zx": 0.22}),
            (1267, {"208": 0.59}),
            (1644, {"21h": 0.056}),
        ],
        1: [
            (3166, {"67l": 0.2}),
            (3730, {"66v": 0.38}),
            (4770, {"6ba": 0.63, "6bn": 0.875}),
            # ЛК 2 is a label, not a way to another floor. Е-103.1 is
            # around the corner from it at the very end of this axis.
            (8501, {"6la": 0.912, "6m3": 0.994}),
            (8567, {"6ko": 0.44}),
            (8568, {"6kr": 0.84}),
            # The recess flanked by 108 and 109, not the stair area.
            (8672, {"6l7": 0.64, "6kn": 0.955}),
        ],
        2: [
            (13332, {"a5w": 0.038, "a5y": 0.697}),
            (13335, {"a5x": 0.17}),
        ],
        3: [
            (17945, {"cua": 0.743}),
            (17953, {"ctm": 0.543}),
            (18853, {"cwi": 0.823}),
            (18952, {"cwv": 0.17}),
            (18955, {"cwu": 0.38}),
        ],
        4: [(20255, {"dgj": 0.238})],
    },
}


def read(name):
    return json.loads((DATA / (name + ".json")).read_text(encoding="utf-8"))


def polygon(p):
    shape = Polygon(p["points"], p.get("holes", []))
    assert shape.is_valid
    return shape


# A perpendicular foot on the *existing* route is a candidate bend, never
# a new door or cross-hall connection. In these two halls the door recess
# prevents using one straight segment to the final stop.
FACING_DOORS = {
    ("s-20", 365): "s-20:floor-0:10t:door:zi",  # 149
    ("s-20", 1533): "s-20:floor-1:20v:door:1wg",  # 218а
}


def compile_campus(campus, levels):
    graph = read("routing/" + campus)
    nodes = {n["id"]: n for n in graph["nodes"]}
    edges = {e["id"]: e for e in graph["edges"]}
    assert graph["units"] == "meters"
    out = {"graph": graph["source"]["sha256"], "geometry": {}, "sections": []}
    for sheet, rows in levels.items():
        for code, controls in rows:
            edge = edges[campus + ":edge:" + str(code)]
            a, b = (nodes[edge[k]] for k in ("from", "to"))
            fid = a["floorId"]
            assert b["floorId"] == fid and b["areaId"] == a["areaId"]
            # The twenty recorded door crossings in t-corridor.js identify
            # this specific polygon as the hall, despite its duplicate name.
            if a["areaId"] == "v-86--floor-5--5c5":
                assert code == 4436 and graph["rooms"][a["areaId"]]["label"] == "Т-316"
            else:
                assert a["areaId"] not in graph["rooms"]
            assert (
                edge["eligible"]
                and edge["bidirectional"]
                and edge["kind"] == "corridor"
            )
            assert all(p["kind"] == "waypoint" and not p.get("roomId") for p in (a, b))
            floor = read("campuses/" + campus + "/" + fid)
            polygons = {p["id"]: p for p in floor["polygons"]}
            public = polygon(polygons[a["areaId"]])
            line = LineString([a["position"], b["position"]])
            assert (
                public.contains(line)
                and abs(edge["distanceMeters"] - line.length) < 0.001
            )
            out["geometry"][fid] = graph["source"]["geometrySha256"][fid]
            section = dict(
                edge=edge["id"],
                floor=fid,
                area=a["areaId"],
                ends=[[p["id"], p["position"]] for p in (a, b)],
                targets=[],
            )
            if (campus, code) in FACING_DOORS:
                door = nodes[FACING_DOORS[campus, code]]
                assert (
                    door["floorId"] == fid
                    and door["areaId"] == a["areaId"]
                    and door["kind"] == "door"
                )
                src = Point(door["position"])
                t = line.project(src, normalized=True)
                foot = line.interpolate(t, normalized=True)
                assert 0 < t < 1 and 0.4 < src.distance(foot) < 1.65
                assert public.contains(LineString([src, foot]))
                assert all(abs(t - v) > 0.001 for v in controls.values())
                section["alignment"] = [door["id"], door["position"], round(t, 9)]
            for suffix, fraction in controls.items():
                rid = campus + "--floor-" + str(sheet) + "--" + suffix
                room = graph["rooms"][rid]
                assert (
                    room["floorId"] == fid
                    and room["label"] == polygons[rid]["label"]
                    and room["kind"] == "room"
                )
                assert 0 < fraction < 1
                shape = polygon(polygons[rid])
                boundary = shape.boundary.intersection(public.boundary)
                assert boundary.length > 0.85 and public.intersection(shape).area < 1e-6
                pt = line.interpolate(fraction, normalized=True)
                wall = nearest_points(pt, boundary)[1]
                # The perpendicular ends at the *shared wall* before any other area.
                # This separation is for the user's orientation, never traversable.
                normal = LineString([pt, wall])
                assert public.buffer(0.00001).covers(normal)
                assert (
                    normal.length < (1.75 if code in (4436, 5441) else 1.7)
                    and abs(shape.distance(pt) - normal.length) < 0.0001
                )
                section["targets"].append(
                    [
                        rid,
                        room["nodeId"],
                        room["label"],
                        room.get("building"),
                        room.get("physicalLevel"),
                        fraction,
                        [round(v, 5) for v in wall.coords[0]],
                    ]
                )
            out["sections"].append(section)
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--write", action="store_true", help="update only the derived control list"
    )
    args = parser.parse_args()
    result = {c: compile_campus(c, levels) for c, levels in SECTIONS.items()}
    if args.write:
        OUT.write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
    elif result != json.loads(OUT.read_text(encoding="utf-8")):
        raise SystemExit(
            "Corridor control list differs. Review the source sheet and graph."
        )
    for c, records in result.items():
        print(
            c,
            len(records["sections"]),
            "edges,",
            sum(len(s["targets"]) for s in records["sections"]),
            "stops",
        )
