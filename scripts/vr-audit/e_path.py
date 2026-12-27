"""Register the university's 2026-02-07 bulletin for Е on the floor 2 sheet.

Only two existing approach areas and the university's signed on-site route
are joined. The width is a drawing convention. Do not extrapolate new entrances
or open a public path through the fence. Inputs are the app's offline plans
and its OSM registration. See docs/vr-audit/e.md for evidence and limitations.
"""

from __future__ import annotations

import argparse
import json
import subprocess
from math import dist

from shapely.affinity import rotate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

from openings import plan_keys
from source import ROOT, read

AREA = "v-78-floor2"
START = "v-78:floor-2:9zd:n2"
END = "v-78:floor-2:9zb:n161"
OUTSIDE = "v-78--floor-2--9y1"
WIDTH = 2.0


def poly(item):
    return Polygon(item["points"], item.get("holes", []))


def pair(p):
    return [round(float(x), 8) for x in p]


def compile_path():
    root = ROOT / "public/data"
    file = root / "campuses/v-78/v-78-floor2.json"
    sheets = [read(file.with_name(f"v-78-floor{level}.json")) for level in range(5)]
    sheet = sheets[2]
    graph = read(root / "routing/v-78.json")
    context = read(root / "exterior-context.json")
    assert (
        sheet["id"] == AREA
        and sheet["units"] == context["units"] == graph["units"] == "meters"
    )
    nodes = {n["id"]: n for n in graph["nodes"]}
    areas = {p["id"]: p for p in sheet["polygons"]}
    keys = plan_keys(file)
    ends = [nodes[START], nodes[END]]
    ids = [n["areaId"] for n in ends]
    assert ids == [AREA + "-area-2", AREA + "-area-0"]
    assert all(areas[i]["kind"] == "outdoor" for i in [*ids, OUTSIDE])
    assert all(n["floorId"] == AREA and n["kind"] == "waypoint" for n in ends)
    assert all(poly(areas[n["areaId"]]).contains(Point(n["position"])) for n in ends)
    street = poly(areas[OUTSIDE])
    outside = unary_union([poly(areas[i]) for i in ids])
    buildings = unary_union([poly(q) for f in sheets for q in f["exteriorFootprints"]])
    parcel = unary_union([poly(p) for p in context["campusBoundary"]])
    roads = {
        int(r["id"].split("/")[1].split(":")[0]): r["points"]
        for r in context["roads"]
        if "way/" in r["id"]
    }
    front, side, back = (roads[i] for i in (98370948, 1191795553, 211267439))
    assert front[0] == side[0] and side[-1] == back[0]
    # The street data are not surveyed against the interior plans. For example
    # the projected road at the end of А enters the building and way 230855664
    # ends inside Е. Leave both anchors on their respective native approaches.
    assert LineString(back).intersection(buildings).length > 5
    assert LineString(roads[230855664]).intersection(buildings).length > 7
    # Gate side, beyond the last stalls, up to 98370948. Then follow the
    # internal service lane between the library and the campus boundary.
    # Last turn: the middle of the free strip between the parcel edge and
    # the union of А's five silhouettes. Continue to the reviewed Е portal.
    points = [
        ends[0]["position"],
        [41, 90.8],
        [32, 91.46],
        [28.15, 92.35],
        [24.4, 94.3],
        *front[-2::-1],
        side[1],
        [-133.32, 60.5],
        [-135.6, 58.9],
        [-140, 59.42],
        [-142.5, 57.8],
        [-144.3, 53.8],
        [-150.2, 34],
        [-151.5, 31.7],
        [-154.1, 30.75],
        back[4],
        ends[-1]["position"],
    ]
    assert len(points) == 20
    line = LineString(points)
    assert line.is_simple and 320 < line.length < 330
    full = line.buffer(WIDTH / 2, join_style="mitre", cap_style="flat")
    strip = full.difference(outside)
    assert strip.is_valid and strip.geom_type == "Polygon" and not strip.interiors
    assert parcel.covers(full) and full.disjoint(street)
    assert full.disjoint(buildings)
    assert all(
        strip.disjoint(LineString([s["a"], s["b"]]))
        for s in sheet["doors"] + sheet["walls"]
    )
    assert all(strip.intersection(poly(a)).area < 1e-6 for a in sheet["polygons"])
    ground = context["grounds"]
    trees = unary_union(
        [Point(x, z).buffer(0.2 * size) for x, z, size in ground["trees"]]
    )
    bays = unary_union(
        [
            rotate(
                box(x - 1.3, z - 2.3, x + 1.3, z + 2.3),
                -angle,
                origin=(x, z),
                use_radians=True,
            )
            for x, z, angle, _ in ground["spaces"]
        ]
    )
    for obstacle in [trees, bays, poly(ground["gate"])]:
        assert full.disjoint(obstacle)
    # Use a pair of opposed nodes at each painted join, preserving the existing
    # exterior areas and every indoor door. Neither join represents a new door.
    free = line.difference(outside)
    assert free.geom_type == "LineString"
    joins = [line.project(Point(free.coords[k])) for k in (0, -1)]
    coords = [
        line.interpolate(joins[0] - 0.15).coords[0],
        line.interpolate(joins[0] + 0.15).coords[0],
        *points[1:-1],
        line.interpolate(joins[1] - 0.15).coords[0],
        line.interpolate(joins[1] + 0.15).coords[0],
    ]
    assert all(strip.contains(Point(p)) for p in coords[1:-1])
    assert all(
        poly(areas[k]).contains(Point(p)) for k, p in zip(ids, [coords[0], coords[-1]])
    )
    assert (
        abs(
            sum(dist(a, b) for a, b in zip([points[0], *coords], [*coords, points[-1]]))
            - line.length
        )
        < 1e-5
    )
    print("Е · centreline", round(line.length, 2), "m. Minimum clearance in plan units")
    for title, obstacle in [
        ("building", buildings),
        ("parcel", parcel.boundary),
        ("sidewalk", street),
        ("trees", trees),
        ("bays", bays),
    ]:
        print(title, round(line.distance(obstacle), 3))
    return dict(
        floorId=AREA,
        svg=sheet["source"]["svgSha256"],
        geometry=graph["source"]["geometrySha256"][AREA],
        anchors=[
            dict(id=n["id"], area=n["areaId"], position=n["position"]) for n in ends
        ],
        outlines={i: keys[i] for i in [*ids, OUTSIDE]},
        # Registered position of the landmark, without distributing the
        # site meshes in the routing graph. Keep the two narrow thresholds
        # as source boundaries, distinct from physical indoor door panels.
        gate=ground["gate"]["points"],
        thresholds=[{k: d[k] for k in ("id", "a", "b")} for d in sheet["doors"][:2]],
        points=[pair(p) for p in list(strip.exterior.coords)[:-1]],
        center=pair(line.interpolate(0.37, normalized=True).coords[0]),
        waypoints=[pair(p) for p in coords],
        bends=dict(library=coords.index(front[0]), wing=coords.index([-150.2, 34])),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    path = ROOT / "src/data/e-path.json"
    result = compile_path()
    if parser.parse_args().check:
        assert read(path) == result, path
    else:
        path.write_bytes(
            subprocess.check_output(
                [ROOT / "node_modules/.bin/prettier", "--parser", "json"],
                cwd=ROOT,
                input=json.dumps(result).encode(),
            )
        )
