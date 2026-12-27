"""Fit registered return stairs within the existing enclosures in A.

Axes are shared by all levels of one shaft. Only relative coordinates use a
common frame. Every origin stays on its own source sheet. Do not copy a
floor's horizontal placement to a differently registered sheet. No general
recognition by stair number, no vertical edge generated here.
"""

import argparse
import json
from math import hypot, dist, floor
import subprocess
from shapely.geometry import Polygon, Point, LineString

from openings import plan_keys
from source import ROOT, read

# Stair, first level, (source area, photographed plan), retained transition
# from each level, departure side in the model. The latter is not a turn
# instruction. Compare both sides of the digitised portals, nearby rooms and
# the approach in plan. Emergency arrows alone do not prove a handedness.
CELLS = {
    2: (1, [(52, 0), (34, 3164), (72, 3241), (26, 3239)], [20730, 20749, 20758], 1),
    3: (1, [(71, 0), (82, 3164), (9, 3241), (38, 3239)], [20729, 20748, 20759], -1),
    4: (1, [(114, 0), (16, 3160), (31, 3236), (51, 0)], [20728, 20747, 20760], -1),
    5: (1, [(174, 3220), (49, 3160), (14, 3234)], [20727, 20746], -1),
    7: (1, [(125, 3221), (79, 3167), (70, 3228)], [20731, 20750], 1),
    8: (1, [(19, 3219), (61, 3169), (22, 3226)], [20732, 20751], 1),
    9: (1, [(118, 3219), (25, 3172), (55, 3224), (7, 3222)], [20733, 20752, 20757], 1),
    10: (2, [(47, 3172), (7, 3224), (28, 3222)], [], 1),
}


# The sheet shows a break opposite the same neighbouring room but no
# official public connection to the longitudinal corridor. A closed symbol
# is for orientation only. x on each original JPEG increases towards -X
# on that wing. The four values mark both corners and the two jambs.
# (shaft, floor): (adjacent area, x0, left jamb, right jamb, x1, emergency text)
PANELS = {
    (3, 3): (43, 421, 463, 516, 558, True),  # IMG_3241, also 3240
    (2, 4): (23, 1676, 1709, 1753, 1789, False),  # IMG_3239, also 3238
    (10, 3): (8, 399, 434, 472, 501, True),  # IMG_3224, also 3225
    (10, 4): (34, 390, 423, 460, 488, True),  # IMG_3222, also 3223
}


def closed_panel(key, p, sheet, areas):
    corridor, x0, x1, x2, x3, emergency = PANELS[key]
    q = Polygon(areas[sheet["id"] + "-area-" + str(corridor)]["points"])
    boundary = p.boundary.intersection(q.boundary)
    assert boundary.geom_type == "LineString" and 3.5 < boundary.length < 4.5
    matches = [
        w for w in sheet["walls"] if boundary.equals(LineString([w["a"], w["b"]]))
    ]
    assert len(matches) == 1
    assert not any(
        boundary.intersects(LineString([d["a"], d["b"]]))
        for d in sheet["doors"]
        if d.get("a") and d.get("b")
    )
    wall = [matches[0][k] for k in ("a", "b")]

    def jamb(x):
        t = round((x - x0) / (x3 - x0), 2)
        return t if wall[0][0] > wall[1][0] else round(1 - t, 2)

    limits = sorted([jamb(x1), jamb(x2)])
    assert 0.2 < limits[0] < limits[1] < 0.8
    return dict(level=key[1], wall=wall, limits=limits, emergency=emergency)


def unit(v):
    return [q / hypot(*v) for q in v]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def axis(p):
    pts = list(p.minimum_rotated_rectangle.exterior.coords)
    a, b = max(zip(pts, pts[1:]), key=lambda row: dist(*row))
    if a[1] < b[1]:
        a, b = b, a
    return unit([q - t for t, q in zip(a, b)])


def quantize(value):
    return floor(value * 100) / 100


def build():
    base = ROOT / "public/data"
    source = read(base / "routing/v-78.json")
    edges = {e["id"]: e for e in source["edges"]}
    nodes = {n["id"]: n for n in source["nodes"]}
    paths = {i: base / "campuses/v-78" / f"v-78-floor{i}.json" for i in range(1, 5)}
    keys = {i: plan_keys(p) for i, p in paths.items()}
    areas = {a["id"]: a for p in paths.values() for a in read(p)["polygons"]}
    result = []
    for number, (start, plans, links, sign) in CELLS.items():
        ids = [f"v-78-floor{i}-area-{a}" for i, (a, _) in enumerate(plans, start)]
        polygons = [Polygon(areas[a]["points"]) for a in ids]
        v = unit([sum(t) for t in zip(*(axis(p) for p in polygons))])
        u = [sign * v[1], -sign * v[0]]
        v = [round(q, 7) for q in v]
        rows = []
        frames = []
        panels = []
        for i, (ident, p, (area, photo)) in enumerate(zip(ids, polygons, plans), start):
            # The front is the short side towards the longitudinal corridor.
            # Ignore intermediate vertices along the sides of nonrectangular cells.
            front = max(dot(q, v) for q in p.exterior.coords)
            back = min(dot(q, v) for q in p.exterior.coords)
            corners = [q for q in p.exterior.coords[:-1] if front - dot(q, v) < 0.32]
            assert len(corners) == 2 and 3.5 < dist(*corners) < 4.6
            middle = [round((a + b) / 2, 6) for a, b in zip(*corners)]
            local = Polygon(
                [
                    (dot(q, u) - dot(middle, u), dot(middle, v) - dot(q, v))
                    for q in p.exterior.coords
                ]
            )
            approach = [
                n
                for n in nodes.values()
                if n["areaId"] == ident and n["kind"] == "door"
            ]
            assert all(p.contains(Point(n["position"])) for n in approach)
            # Known sealed or unregistered entrances are inspected separately.
            assert bool(approach) == ((number, i) not in PANELS)
            if not approach:
                panels.append(closed_panel((number, i), p, read(paths[i]), areas))
            if approach:
                assert (
                    min(dot(middle, v) - dot(n["position"], v) for n in approach) < 0.35
                )
            rear = [q for q in local.exterior.coords if q[1] > front - back - 0.32]
            assert len(rear) >= 2
            depth = min(q[1] for q in rear) - 0.1
            frames.append((local, depth))
            if photo:
                assert (base / "photos" / f"IMG_{photo}.jpg").exists()
            rows.append([area, keys[i][ident], photo, *middle])
        # The first floor has shorter bays with lateral exits. Reserve a
        # turning strip behind the low run, rather than blocking those doors.
        short = start == 1 and number in (4, 5, 7, 8)
        depth = quantize(min(d for p, d in frames[int(short) :]) - 0.14)
        rear = quantize(frames[0][1] - 0.14 - 1.08) if short else None
        span = 2.16
        for k, (local, d) in enumerate(frames):
            land = rear if short and k == 0 else depth
            while span > 1.5:
                r = Polygon(
                    [
                        (-span, 0.15),
                        (span, 0.15),
                        (span, 0.14 + land),
                        (-span, 0.14 + land),
                    ]
                )
                if local.buffer(-0.018).covers(r):
                    break
                span -= 0.01
        width = quantize(2 * span)
        assert width >= 3.3 and 7 <= depth < 9 and (not short or rear > 5)
        transitions = []
        assert not links or len(links) + 1 == len(plans)
        for k, l in enumerate(links):
            edge = edges["v-78:edge:" + str(l)]
            assert (
                edge["kind"] == "stairs" and edge["eligible"] and edge["bidirectional"]
            )
            a, b = sorted(
                [nodes[edge[t]] for t in ["from", "to"]], key=lambda n: n["sourceLevel"]
            )
            for h, n in enumerate([a, b], k):
                assert n["areaId"] == ids[h] and n["sourceLevel"] == start + h
                missing = (start + h == 1 and number != 7) or (
                    start + h == 4 and number == 4
                )
                assert [n["building"], n["physicalLevel"]] == (
                    [None, None] if missing else ["А", start + h]
                )
                assert polygons[h].contains(Point(n["position"]))
            transitions.append([l, edge["sourceId"], a["position"], b["position"]])
        result.append(
            dict(
                number=number,
                level=start,
                v=v,
                side=sign,
                size=[width, depth],
                passage=rear,
                panels=panels,
                plans=rows,
                links=transitions,
            )
        )
    return result


def run(check):
    data = build()
    path = ROOT / "src/data/a-stair-cells.json"
    if check:
        assert read(path) == data, path
    else:
        body = subprocess.check_output(
            [ROOT / "node_modules/.bin/prettier", "--parser", "json"],
            cwd=ROOT,
            input=json.dumps(data, ensure_ascii=False).encode(),
        )
        path.write_bytes(body)
    print(
        sum(len(s["plans"]) for s in data),
        "registered A stair views,",
        sum(len(s["links"]) for s in data),
        "retained links",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    run(parser.parse_args().check)
