"""Independent geometric tests of the runtime adapter snapshot (run maps.mjs first).
The report lists candidates, including known overpasses and schematic symbols.
A model conflict alone is not a reason to block a route or move a real wall.
"""

from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from shapely import STRtree
from shapely.geometry import LineString, Polygon
from source import CACHE, REPORT, read, save


def line(item):
    return LineString([item["a"], item["b"]])


def trim(segment, distance=0.003):
    offset = min(segment.length * 0.2, distance)
    return LineString(
        [segment.interpolate(offset), segment.interpolate(segment.length - offset)]
    )


def floor_audit(floor, edges, walk, open_fronts):
    identifier = floor["id"]
    data = floor["polygons"]
    polygons = [Polygon(p["points"], p.get("holes", [])) for p in data]
    tree = STRtree(polygons)
    walls = [line(w) for w in floor["walls"]]
    wall_tree = STRtree(walls)
    doors = [line(d) for d in floor["doors"]]
    door_tree = STRtree(doors)
    cuts = [Polygon(q["points"]) for q in floor["cutouts"]]
    cut_tree = STRtree(cuts)
    guards = [
        (d["layout"]["id"], Polygon(points))
        for d in floor["displays"]
        if d.get("layout")
        for points in d["layout"].get("walkingBarriers", [])
    ]
    guards.extend(
        (q["areaId"], Polygon(q["points"])) for q in floor.get("fixedObstacles", [])
    )
    obstacles = [polygon.buffer(-0.002) for _, polygon in guards]
    guard_tree = STRtree(obstacles)
    flags = defaultdict(list)
    for i, p in enumerate(cuts):
        layout = floor["cutouts"][i]["layoutId"]
        if not p.is_valid:
            flags["invalidCutout"].append(layout)
        elif p.minimum_clearance < 0.0005:
            flags["cutoutSpike"].append(layout)
    for i, p in enumerate(polygons):
        if not p.is_valid:
            flags["invalid"].append(data[i]["id"])
            continue
        for j in tree.query(p, predicate="intersects"):
            if j <= i or not polygons[j].is_valid:
                continue
            size = p.intersection(polygons[j]).area
            if size > 0.005:
                flags["overlap"].append([data[i]["id"], data[j]["id"], round(size, 4)])
    for i, w in enumerate(walls):
        for j in wall_tree.query(w, predicate="intersects"):
            if j <= i:
                continue
            overlap = w.intersection(walls[j]).length
            if overlap > 0.01:
                flags["wallOverlap"].append([i, int(j), round(overlap, 4)])
    for i, d in enumerate(doors):
        slug = floor["doors"][i]["id"]
        core = trim(d, 0.02)
        adjacent = [
            data[j]["id"]
            for j in tree.query(core.buffer(0.003))
            if polygons[j].boundary.buffer(0.003).covers(core)
        ]
        if len(adjacent) != 2:
            flags["doorSides"].append([slug, adjacent])
        if len(wall_tree.query(core, predicate="intersects")):
            flags["sealed"].append(slug)
        for j in door_tree.query(core.buffer(0.005)):
            if j <= i:
                continue
            if core.intersection(doors[j].buffer(0.005)).length > 0.05:
                flags["doorOverlap"].append([slug, floor["doors"][j]["id"]])
    adjusted = []
    open_sides = []
    for edge, a, b in edges:
        old = LineString([a["position"], b["position"]])
        p = LineString([walk.get(n["id"], n["position"]) for n in (a, b)])
        if not p.equals_exact(old, 1e-6):
            adjusted.append(edge["id"])
        if p.length < 0.0001:
            continue
        core = trim(p)
        for w in wall_tree.query(core, predicate="intersects"):
            flags["crossWall"].append([edge["id"], int(w)])
        if edge["kind"] == "door" and not len(
            door_tree.query(p.buffer(0.004), predicate="intersects")
        ):
            passage = open_fronts.get(edge.get("sourceId"))
            if passage and p.crosses(LineString(passage)):
                open_sides.append(edge["id"])
            else:
                flags["missingOpening"].append(edge["id"])
        for j in guard_tree.query(core, predicate="intersects"):
            distance = core.intersection(obstacles[j]).length
            if distance > 0.01:
                flags["crossObstacle"].append(
                    [edge["id"], guards[j][0], round(distance, 3)]
                )
        for j in cut_tree.query(core, predicate="intersects"):
            distance = core.intersection(cuts[j]).length
            if distance > 0.01:
                flags["overOpening"].append(
                    [edge["id"], floor["cutouts"][j]["layoutId"], round(distance, 3)]
                )
    return dict(
        id=identifier,
        polygons=len(polygons),
        walls=len(walls),
        doors=len(doors),
        units=floor["units"],
        horizontal=len(edges),
        adjusted=sorted(adjusted),
        openSides=sorted(open_sides),
        flags={k: sorted(v) for k, v in sorted(flags.items())},
    )


def run(snapshot, output):
    totals = Counter()
    report = []
    for campus in ("v-78", "v-86", "s-20", "mp-1"):
        data = read(CACHE / snapshot / (campus + ".json"))
        graph = data["graph"]
        nodes = {n["id"]: n for n in graph["nodes"]}
        edges = defaultdict(list)
        for edge in graph["edges"]:
            if (
                edge["id"] in data["blocked"]
                or not edge["eligible"]
                or edge["kind"] in ("stairs", "lift", "elevator")
            ):
                continue
            a, b = nodes[edge["from"]], nodes[edge["to"]]
            assert a["floorId"] == b["floorId"], edge
            edges[a["floorId"]].append((edge, a, b))
        for floor in data["maps"]:
            row = floor_audit(
                floor,
                edges[floor["id"]],
                data.get("walk", {}),
                data.get("openFronts", {}),
            )
            counts = {k: len(v) for k, v in row["flags"].items()}
            print(row["id"], row["horizontal"], counts, flush=True)
            totals.update(counts)
            report.append(row)
    summary = dict(totals=dict(totals), floors=report)
    save(output, summary)
    print(totals)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--snapshot", default="effective")
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    run(
        args.snapshot,
        (REPORT if args.publish else CACHE) / ("geometry-" + args.snapshot + ".json"),
    )
