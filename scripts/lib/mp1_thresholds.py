"""Corridor approaches to the small black connector strokes of the MP-1 SVG.

Never open a gap in a room wall. A schematic link reaching a corridor is
useful to choose the right side, not proof one may cross a classroom.
"""

from collections import Counter, defaultdict
from csv import DictReader
from hashlib import sha256
from pathlib import Path

from shapely import LineString, Point, unary_union
from shapely.ops import nearest_points

from .mp1_contours import grouped_rooms, shape
from .mp1_geometry import require

REVIEW = Path(__file__).resolve().parents[1] / "mp1-thresholds.tsv"

# Shared turn where the adjoining doors face the same corridor pocket.
# The two arms in Б meet in open space beside the end of the main hall.
TURNS = {
    (0, 146): (-33.40215, 6.9),
    (0, 151): (-33.40215, 6.9),
    (1, 58): (22.6087, -23.2971),
    (1, 59): (22.6087, -23.2971),
    (2, 32): (31.23185, -44.8913),
    (2, 33): (31.23185, -44.8913),
    (4, 41): (35.7246, -48.22465),
    (4, 56): (35.7246, -48.22465),
}


def approach_stroke(floor, record, area, rooms, graph):
    """Each inspected symbol must match just one room and a walk area.
    Determine the normal from that room, not from its centroid."""
    key = floor["id"] + "-area-" + record["stroke"]
    marker = next(p for p in floor["polygons"] if p["id"] == key)
    glyph = shape(marker)
    require(marker["kind"] == "circulation" and len(marker["points"]) == 4, key)
    # Only the lower А-037а stroke stops 0.0363 plan units short of
    # its wall. Its twin at А-037б and the corridor are collinear. Never
    # snap other detached marks to their nearest rooms.
    offset = 0.0363 if key == "mp-1-floor0-area-11" else 0
    targets = [k for k, r in rooms.items() if glyph.distance(r) < 0.004 + offset]
    require(len(targets) == 1, (key, targets))
    target = targets[0]
    meta = graph["rooms"][target]
    require(
        meta["label"] == record["room"] and meta["floorId"] == floor["id"],
        (key, target),
    )
    region = rooms[target]
    point = nearest_points(region.boundary, glyph.centroid)[0]
    x, z = point.coords[0]
    require(
        abs(glyph.distance(point) - offset) < 0.004 and glyph.distance(area) < 0.004,
        key,
    )
    sides = [
        (u, v)
        for u, v in [(0, 1), (0, -1), (1, 0), (-1, 0)]
        if region.contains(Point(x - 0.07 * u, z - 0.07 * v))
        and not region.contains(Point(x + 0.07 * u, z + 0.07 * v))
    ]
    require(len(sides) == 1, (key, sides))
    return key, target, glyph, (round(x, 6), round(z, 6)), sides[0]


def frontage(point, normal, glyph, stroke, walls, band, area, stop):
    """The small connector is sometimes as deep as an entire vestibule.
    Draw the symbol on the visible corridor wall, never inside this stroke."""
    x, z = point
    dx, dz = normal

    def at(a, b):
        return Point(x + a * dz + dx * b, z - a * dx + dz * b)

    left, bottom, right, top = glyph.bounds
    width = min((right - left if dz else top - bottom) * 0.8, 1.56)
    center = 0
    # Keep clear of the rounded returns at three corridor ends.
    if stroke == "mp-1-floor0-area-146":
        center, width = 0.19, 0.36
    elif stroke == "mp-1-floor0-area-150":
        center, width = 0.07, 0.62
    elif stroke == "mp-1-floor4-area-41":
        center, width = -0.055, 0.38
    elif stroke == "mp-1-floor4-area-79":
        center, width = 0.05, 0.36
    depth = max((a - x) * dx + (b - z) * dz for a, b in glyph.exterior.coords) + 0.05
    out = at(center, depth)
    section = walls.intersection(LineString([at(center, -0.01), out]))
    require(not section.is_empty, stroke)
    front = depth - section.distance(out)
    face = at(center, front)
    panel = LineString([at(center + s * width / 2, front) for s in (-1, 1)])
    require(band.covers(panel), (stroke, panel.wkt))
    require(area.buffer(0.005).covers(at(center, front + 0.075)), stroke)
    require(Point(stop).distance(walls) > 0.3, (stroke, stop))
    return {"front": [round(v, 6) for v in face.coords[0]], "width": round(width, 5)}


def register_floor(graph, floor, layer, n, osm, reviewed):
    fid = floor["id"]
    rooms, _, _ = grouped_rooms(floor, n, osm)
    areas = {a["id"]: shape(a) for a in graph["floors"][fid]["walkAreas"]}
    barriers = unary_union(
        [shape(p) for p in floor["polygons"] if p["kind"] != "circulation"]
    ).buffer(-0.001)
    removed = set(layer["omitWalls"])
    walls = unary_union(
        [
            LineString([w["a"], w["b"]])
            for i, w in enumerate(floor["walls"])
            if i not in removed
        ]
        + [LineString(l) for l in layer["addWalls"]]
    )
    band = walls.buffer(0.005, quad_segs=2)
    nodes = {v["id"]: v for v in graph["nodes"] if v["floorId"] == fid}
    coords = {tuple(v["position"]): v for v in nodes.values()}
    originals = {
        e["id"]: e
        for e in graph["edges"]
        if e["from"] in nodes and e["kind"] == "corridor" and not e.get("passage")
    }
    splits = defaultdict(set)
    links = {}
    changes = defaultdict(list)
    layer["thresholds"] = []

    def node(pt, tag, ref, mark):
        if pt not in coords:
            key = f"{fid}:{tag}{mark}"
            require(key not in nodes, key)
            item = {**ref, "id": key, "kind": "waypoint", "position": list(pt)}
            for prop in ("shaftId", "landmark"):
                item.pop(prop, None)
            nodes[key] = coords[pt] = item
            graph["nodes"].append(item)
        return coords[pt]

    for row in reviewed:
        m = int(row["stroke"])
        edge_id = "mp-1:e" + row["edge"]
        e = originals[edge_id]
        require(e["eligible"] and e["bidirectional"], edge_id)
        start, end = [nodes[e[k]] for k in ("from", "to")]
        line = LineString([start["position"], end["position"]])
        area = areas[start["areaId"]]
        joint = tuple(float(row["joint_" + k]) for k in "xz")
        stop = tuple(float(row["stop_" + k]) for k in "xz")
        key, target, glyph, point, normal = approach_stroke(
            floor, row, area, rooms, graph
        )
        meta = graph["rooms"][target]
        require(start["building"] == end["building"] == meta["building"], key)
        require(line.distance(Point(joint)) < 0.000002, key)
        # From the last point, the symbol is visible without crossing a
        # different room, another wall or a gap outside the printed connector.
        sight = LineString([stop, point])
        require(area.contains_properly(Point(stop)) and sight.length < 2.8, key)
        require(
            sight.difference(area.union(glyph).buffer(0.005)).length
            < 0.006 + glyph.distance(Point(point)),
            (key, sight.wkt),
        )
        require(sight.disjoint(barriers), key)
        first = node(joint, "j", start, m)
        if first["id"] not in (e["from"], e["to"]):
            splits[edge_id].add(joint)
        last = first
        via = TURNS.get((n, m))
        if via:
            turn = node(via, "joint", start, m)
            links.setdefault((first["id"], turn["id"]), key)
            last = turn
        if joint != stop:
            at = node(stop, "threshold", start, m)
            links[(last["id"], at["id"])] = key
            last = at
        option = {"nodeId": last["id"], "stroke": key, "point": list(point)}
        changes[target].append(option)
        layer["thresholds"].append(
            {
                "roomId": target,
                "stroke": key,
                "point": list(point),
                "normal": list(normal),
                "stop": list(stop),
                **frontage(point, normal, glyph, key, walls, band, area, stop),
            }
        )

    # Keep every backbone key. If a location was inserted in the middle,
    # closing the old edge must close both of the resulting halves.
    for eid, marks in splits.items():
        edge = originals[eid]
        a, b = [nodes[edge[k]] for k in ("from", "to")]
        marks = sorted(marks, key=lambda pt: Point(a["position"]).distance(Point(pt)))
        chain = [a, *[coords[pt] for pt in marks], b]
        total = 0
        for i, (u, v) in enumerate(zip(chain, chain[1:])):
            dist = round(Point(u["position"]).distance(Point(v["position"])), 6)
            require(dist > 0.03, (eid, u, v))
            total += dist
            if i == 0:
                segment = {**edge, "to": v["id"], "cost": dist}
                graph["edges"][graph["edges"].index(edge)] = segment
            else:
                graph["edges"].append(
                    {
                        **edge,
                        "id": eid + "-part-" + str(i),
                        "originalSourceEdgeId": eid,
                        "from": u["id"],
                        "to": v["id"],
                        "cost": dist,
                    }
                )
        require(abs(total - edge["cost"]) < 0.00001, eid)

    for i, ((a, b), mark) in enumerate(links.items()):
        u, v = nodes[a], nodes[b]
        segment = LineString([u["position"], v["position"]])
        require(
            u["areaId"] == v["areaId"]
            and areas[u["areaId"]].contains_properly(segment),
            (mark, segment.wkt),
        )
        require(
            segment.length > 0.1 and segment.disjoint(barriers), (mark, segment.wkt)
        )
        graph["edges"].append(
            {
                "id": f"mp-1:approach:{n}:{i}",
                "from": a,
                "to": b,
                "kind": "corridor",
                "eligible": True,
                "bidirectional": True,
                "cost": round(segment.length, 6),
                "distanceMeters": None,
                "sourceId": mark,
                "printedApproach": True,
            }
        )
    for target, options in changes.items():
        room = graph["rooms"][target]
        # The default stays on the historical side for saved map views.
        origin = Point(nodes[room["nodeId"]]["position"])
        options.sort(
            key=lambda t: origin.distance(Point(nodes[t["nodeId"]]["position"]))
        )
        room.update(
            endpointKind="schematic-approach",
            nodeId=options[0]["nodeId"],
            thresholds=options,
        )
        for k in ("viaLabel", "viaRoomId"):
            room.pop(k, None)


def register_thresholds(graph, floors, overlay, osm):
    groups = defaultdict(list)
    with REVIEW.open(encoding="utf-8") as f:
        for record in DictReader(f, delimiter="\t"):
            groups[int(record["sheet"])].append(record)
    require(
        [len(groups[n]) for n in range(6)] == [49, 47, 46, 38, 38, 19],
        "reviewed strokes",
    )
    for n, reviewed in sorted(groups.items()):
        fid = f"mp-1-floor{n}"
        register_floor(graph, floors[fid], overlay[fid], n, osm, reviewed)
    places = graph["rooms"]
    counts = Counter(
        len(p["thresholds"]) for p in places.values() if p.get("thresholds")
    )
    require(counts == {1: 223, 2: 7}, counts)
    for p in places.values():
        if p.get("viaRoomId"):
            via = places[p["viaRoomId"]]
            require(p.get("floorId") == via.get("floorId"), p["label"])
            p.update(nodeId=via["nodeId"])
    graph["source"]["thresholdsSha256"] = sha256(REVIEW.read_bytes()).hexdigest()
    graph["stats"]["printedApproaches"] = sum(k * v for k, v in counts.items())
