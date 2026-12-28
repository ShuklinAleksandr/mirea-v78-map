"""Compile reviewed entrance sequences through unlabelled interior vestibules.

The listed thresholds were checked on the actual plan. Recheck each entire
opening, both areas and the eligible source crossing. No connectivity search
by number, automatic selection of a parent or new room in the catalogue.
"""

import argparse
import json
import subprocess

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

from source import ROOT, read

# First row: public side of the outer door. Subsequent rows are ordered
# from outside to inside and scoped to the current endpoint. Columns:
# parent (area number if unlabelled), child, source edge, source SVG opening.
ENTRIES = {
    # Stromynka. The two sides of the short vestibule at the beta
    # staircase both carry the number 188. They are the route to
    # the three named labs, never a path for unrelated journeys.
    ("s-20", 1): [
        [
            (25, "12q", 930, 5),
            ("12q", "12n", 1004, 68),
            ("12n", "108", 918, 88),
            ("12n", "12v", 1005, 76),
            ("12n", "10p", 963, 70),
            ("12n", "153", 949, 50),
            ("12n", "10c", 956, 3),
            ("12q", "14s", 1006, 10),
            ("12q", "147", 944, 92),
            ("147", "13w", 945, 13),
        ],
        [
            (84, "11s", 980, 53),
            ("11s", "10x", 972, 2),
            ("10x", "12y", 973, 48),
            ("12y", "14n", 1007, 6),
            ("11s", "13c", 1000, 36),
            ("13c", "11z", 1001, 27),
            ("11z", 11, 922, 44),
            (11, 58, 920, 9),
            (11, "11f", 921, 14),
        ],
    ],
    ("s-20", 2): [
        [
            (150, "208", 1589, 101),
            ("208", "205", 1566, 35),
            ("208", "1xz", 1588, 60),
            ("1xz", "206", 1567, 59),
        ],
        [
            (40, "1yu", 1613, 121),
            ("1yu", "1x8", 1604, 32),
            ("1yu", "20d", 1666, 33),
            ("1yu", "20p", 1667, 8),
            ("1yu", "20x", 1668, 79),
        ],
    ],
    ("s-20", 4): [
        [(23, "3bb", 2660, 29), ("3bb", "3dh", 2661, 56)],
        [(14, "3bh", 2669, 18), ("3bh", "3br", 2670, 45)],
        [(23, "3d5", 2711, 60), ("3d5", "3cy", 2718, 19)],
    ],
    ("v-86", 1): [
        [(31, "2ob", 2605, 19), ("2ob", "2nk", 2609, 27)],
        [(276, "2t9", 2693, 114), ("2t9", "2t0", 2681, 109)],
        [(276, "2tq", 2717, 122), ("2tq", "2t5", 2689, 135)],
        [(276, "2tl", 2714, 143), ("2tl", "2t6", 2690, 136)],
        [(276, "2tu", 2722, 144), ("2tu", "2t7", 2691, 140), ("2tu", "2tw", 2721, 127)],
        [(276, "2tm", 2715, 112), ("2tm", "2tk", 2713, 155)],
        [(276, "2t4", 2688, 150), ("2t4", "2tv", 2687, 113)],
        [(248, "2ts", 2704, 134), ("2ts", "2u1", 2719, 132)],
        [(248, "2tx", 2705, 123), ("2tx", "2u2", 2723, 138)],
        [(276, "2ti", 2710, 145), ("2ti", "2u6", 2709, 157)],
        [(248, "2t1", 2682, 125), ("2t1", "2u7", 2684, 141)],
        [(248, "2to", 2701, 118), ("2to", "2u8", 2716, 139)],
        [
            (354, "2ud", 2734, 200),
            ("2ud", "2ug", 2729, 165),
            ("2ug", "2uc", 2728, 206),
            ("2ud", "2uo", 2730, 194),
            ("2ud", "2v5", 2731, 193),
            ("2ud", "2va", 2732, 221),
            ("2ud", "2vn", 2733, 185),
            ("2ug", "2vw", 2737, 214),
            ("2ug", "2vx", 2738, 210),
            ("2ud", "2wo", 2735, 182),
        ],
        [
            (354, "2vy", 2779, 177),
            ("2vy", "2vh", 2771, 201),
            ("2vy", "2w8", 2778, 190),
            ("2vy", "2wi", 2780, 169),
        ],
        [(194, "2s0", 2649, 95), ("2s0", "2sh", 2651, 77)],
    ],
    # Two distinct polygons bearing the same number. 51 leads in from
    # gallery 66 and 21 is the only door into the small side room.
    ("v-86", 2): [
        [(66, "4fi", 3842, 51), ("4fi", "4f8", 3833, 21)],
        [(54, "4fj", 3838, 53), ("4fj", "4ek", 3802, 23)],
        [(54, "4ev", 3823, 48), ("4ev", "4en", 3806, 0)],
        [(66, "4fe", 3840, 6), ("4fe", "4eo", 3807, 52)],
        [(31, "4el", 3803, 2), ("4el", "4et", 3804, 31), ("4et", "4es", 3822, 33)],
        [(66, "4fa", 3835, 29), ("4fa", "4fn", 3834, 7)],
        [(133, "4hl", 3892, 117), ("4hl", "4hi", 3891, 119)],
        [(133, "4hz", 3899, 92), ("4hz", "4i2", 3915, 104)],
        [(200, "4ik", 3920, 168), ("4ik", "4j9", 3919, 160)],
        [(187, "4ja", 3943, 128), ("4ja", "4jk", 3950, 148)],
        [(200, "4it", 3929, 167), ("4it", "4jn", 3930, 140)],
    ],
    ("v-86", 3): [
        [
            (13, "59s", 4479, 9),
            ("59s", "591", 4455, 42),
            ("59s", "58v", 4483, 33),
            ("59s", "59b", 4486, 40),
        ],
        [(13, "598", 4464, 37), ("598", "595", 4461, 31)],
        [(13, "59l", 4477, 43), ("59l", "58y", 4485, 52)],
        [(75, "5a3", 4503, 63), ("5a3", "5av", 4504, 14)],
    ],
    ("v-86", 4): [
        [(82, "5xj", 4995, 92), ("5xj", 86, 4996, 84), (86, "5xn", 5006, 79)],
        [(14, "5vs", 4932, 9), ("5vs", "5vy", 4938, 1)],
        [(14, "5vw", 4933, 6), ("5vw", "5w3", 4941, 30)],
        [(43, "5wj", 4958, 42), ("5wj", "5wq", 4972, 58)],
        [(82, "5xt", 5002, 77), ("5xt", "5xl", 5004, 69)],
    ],
    ("v-86", 5): [
        [(31, "6gu", 5384, 16), ("6gu", "6gr", 5381, 2)],
        [(31, "6gk", 5371, 4), ("6gk", "6gw", 5370, 15)],
        [(56, "6hj", 5399, 44), ("6hj", "6hb", 5395, 39)],
        [(56, "6i7", 5410, 35), ("6i7", "6hg", 5398, 38)],
        [(71, "6ip", 5416, 57), ("6ip", "6ik", 5428, 65)],
    ],
    ("v-86", 6): [
        [(37, "6v8", 5671, 13), ("6v8", "6uz", 5663, 20)],
        [(37, "6vb", 5673, 9), ("6vb", "6v0", 5664, 10)],
        [(37, "6v1", 5665, 12), ("6v1", "6vd", 5667, 28)],
        [(3, "6uo", 5649, 5), ("6uo", "6uf", 5653, 4)],
        [(3, "6uk", 5648, 0), ("6uk", "6ug", 5654, 7)],
    ],
    ("v-78", 1): [
        [
            (596, "6lb", 9184, 413),  # Е-111
            ("6lb", "6li", 9183, 409),  # cloakroom
            ("6lb", 562, 9170, 417),
            (562, "6lq", 9172, 414),
            (562, "6lt", 9173, 66),
            (562, 588, 9171, 59),
            (588, "6lu", 9194, 411),
            (588, "6ly", 9195, 407),
        ],
        [
            (596, "6l4", 9179, 420),  # Е-116
            ("6l4", 584, 9177, 421),
            (584, "6kt", 9166, 64),
            (584, "6ky", 9169, 430),
            (584, "6m4", 9193, 422),
            (584, "6le", 9190, 415),
            (584, "6ln", 9192, 60),
        ],
    ],
}


# A second independently drawn entrance serves the same outer room of С-607.
# Keep the one nearest the inner door as the public landmark.
# Named neighbours are usable only when the neighbour itself is an
# endpoint. Never invite general traffic through К-109 or О-106.
ALTERNATIVES = {
    ("v-86", 6, "6v1"): [(37, "6v1", 5666, 23)],
    ("v-86", 1, "2tx"): [(248, "2tx", 2706, 156)],
    ("v-86", 1, "2vy"): [("2vd", "2vy", 2764, 174)],
    ("v-86", 1, "2t1"): [("2tn", "2t1", 2683, 151)],
}


def span(d):
    return LineString([d["a"], d["b"]])


def compile_sets():
    groups = []
    for (campus, level), records in ENTRIES.items():
        floor_id = f"{campus}-floor{level}"
        floor = read(ROOT / f"public/data/campuses/{campus}/{floor_id}.json")
        graph = read(ROOT / f"public/data/routing/{campus}.json")
        assert graph["units"] == floor["units"] == "meters"
        nodes = {n["id"]: n for n in graph["nodes"] if n["floorId"] == floor_id}
        edges = {e["id"]: e for e in graph["edges"]}
        areas = {a["id"]: a for a in floor["polygons"]}
        doors = {d["id"]: d for d in floor["doors"]}
        walls = unary_union([span(w) for w in floor["walls"]])
        rooms = graph["rooms"]

        def key(value):
            if isinstance(value, str):
                sheet = level + {"v-86": 2, "s-20": -1}.get(campus, 0)
                return f"{campus}--floor-{sheet}--{value}"
            return f"{floor_id}-area-{value}"

        for rows in records:
            group = dict(
                campus=campus,
                floor=floor_id,
                geometry=graph["source"]["geometrySha256"][floor_id],
                labels={},
                links=[],
            )
            visited = {key(rows[0][0])}
            alternative = ALTERNATIVES.get((campus, level, rows[0][1]), [])
            for parent, child, num, opening in rows + alternative:
                a, b = key(parent), key(child)
                other = (parent, child, num, opening) in alternative
                if other:
                    assert child == rows[0][1] and num != rows[0][2] and b in visited
                    if isinstance(parent, str):
                        assert a not in visited and rooms[a]["kind"] == "room"
                        assert rooms[a]["floorId"] == floor_id
                    else:
                        assert parent == rows[0][0] and a in visited
                else:
                    assert a in visited and b not in visited
                visited.add(b)
                if isinstance(child, str):
                    room = rooms[b]
                    assert room["floorId"] == floor_id and "entranceVia" not in room
                    group["labels"][b] = room["label"]
                else:
                    assert b not in rooms and areas[b]["kind"] == "unclassified"
                    # No other exits leave an anonymous branch. In particular
                    # its through movement is never a campus circulation route.
                    exits = {
                        e["id"]
                        for e in edges.values()
                        if e["eligible"]
                        and e["from"] in nodes
                        and e["to"] in nodes
                        and (nodes[e["from"]]["areaId"] == b)
                        != (nodes[e["to"]]["areaId"] == b)
                    }
                    assert exits == {
                        f"{campus}:edge:{q[2]}" for q in rows if child in q[:2]
                    }
                edge = edges[f"{campus}:edge:{num}"]
                assert (
                    edge["eligible"]
                    and edge["bidirectional"]
                    and edge["kind"] == "door"
                )
                by_area = {
                    nodes[edge[t]]["areaId"]: nodes[edge[t]] for t in ("from", "to")
                }
                p, q = by_area[a], by_area[b]
                line = LineString([p["position"], q["position"]])
                aperture = span(doors[f"{floor_id}-door-{opening}"])
                assert line.crosses(aperture) and line.disjoint(walls)
                assert sum(line.intersects(span(d)) for d in doors.values()) == 1
                polys = []
                for k, n in [(a, p), (b, q)]:
                    assert n["kind"] == "door"
                    poly = Polygon(areas[k]["points"], areas[k]["holes"])
                    assert poly.contains(Point(n["position"]))
                    assert poly.boundary.buffer(0.0005).covers(aperture)
                    polys.append(poly)
                assert unary_union(polys).buffer(0.0005).covers(line)
                links = (
                    group.setdefault("alternatives", []) if other else group["links"]
                )
                links.append(
                    dict(
                        outer=a,
                        inner=b,
                        edge=edge["id"],
                        opening=opening,
                        nodes=[p["id"], q["id"]],
                        points=[p["position"], q["position"]],
                    )
                )
                if other and isinstance(parent, str):
                    links[-1]["outerLabel"] = rooms[a]["label"]
            groups.append(group)
    return groups


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    path = ROOT / "src/data/inner-approaches.json"
    data = compile_sets()
    if parser.parse_args().check:
        assert data == read(path)
    else:
        path.write_bytes(
            subprocess.check_output(
                [ROOT / "node_modules/.bin/prettier", "--parser", "json"],
                cwd=ROOT,
                input=json.dumps(data, ensure_ascii=False).encode(),
            )
        )
    print(
        len(data),
        "entrances,",
        sum(len(g["links"]) + len(g.get("alternatives", [])) for g in data),
        "registered thresholds,",
        sum(len(g["labels"]) - 1 for g in data),
        "additional endpoints",
    )
