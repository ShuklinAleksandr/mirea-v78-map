"""Generate the MP-1 overlay and its separate, non-metric routing graph."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

from shapely import LineString, Point, get_parts

from .mp1_geometry import area_record, build_surface, require
from .mp1_gallery import register_gallery
from .mp1_contours import drawing
from .mp1_suites import register_suites
from .mp1_thresholds import register_thresholds
from .mp1_osm import Reference, SNAPSHOT
from .mp1_passages import SHAFTS, restricted_exit
from .mp1_places import approaches, building, entrances, rooms, stairs, LANDMARKS

ROOT = Path(__file__).resolve().parents[2]
OVERLAY = ROOT / "src/data/pirogovskaya-navigation.json"
REVIEW = ROOT / "scripts/mp1-approaches.json"
PLAN = "c4ce8a6702418bbabd2e02de761f511ca171fd3b0ba428bf1c14f150c70d1fd5"


def validate_landing(shaft, level, xy, osm):
    # OSM levels -1, 0, 1, 2, 3, 4 correspond to drawing indices 0..5.
    for way in SHAFTS[shaft][0]:
        tags = osm.tags[way]
        interval = re.fullmatch(r"(-?\d+)-(\d+)", tags["level"])
        if (tags.get("stairs") == "yes" and interval and
                int(interval[1]) <= level - 1 <= int(interval[2]) and
                osm.areas[way].distance(Point(xy)) < 3):
            return
    raise ValueError(f"{shaft}: invalid landing at {xy} on floor {level}")


def split_lines(lines, stops):
    """Node only intersections, vertices, and the reviewed stops on the line."""
    segments = {}
    for part in get_parts(lines):
        for a, b in zip(part.coords, list(part.coords)[1:]):
            ends = tuple(sorted((a, b)))
            segments[ends] = LineString(ends)
    splits = {ends: set(ends) for ends in segments}
    projected = {}
    for xy in stops:
        p = Point(xy)
        ends, line = min(segments.items(), key=lambda s: s[1].distance(p))
        require(line.distance(p) < .008, f"stop off path at {xy}")
        q = line.interpolate(line.project(p))
        pt = (round(q.x, 6), round(q.y, 6))
        splits[ends].add(pt)
        projected[tuple(xy)] = pt
    pieces = []
    for ends, points in sorted(splits.items()):
        pts = sorted(points, key=lambda a: segments[ends].project(Point(a)))
        pieces.extend(zip(pts, pts[1:]))
    return projected, pieces


def edge(graph, a, b, cost, kind="corridor", **extra):
    require(a["id"] != b["id"] and cost > 0, f"zero edge {a['id']}")
    graph["edges"].append({
        "id": f"mp-1:e{len(graph['edges'])}", "from": a["id"], "to": b["id"],
        "kind": kind, "bidirectional": True, "cost": round(cost, 6),
        "eligible": True, "distanceMeters": None, **extra,
    })


def add_floor(graph, floor, level, osm, symbols, review, landings):
    fid = floor["id"]
    faces, interiors = drawing(floor, level, osm)
    areas, overlay, lines, surface = build_surface(level, floor, osm, interiors.values())
    overlay["faces"] = faces
    graph["floors"][fid]["walkAreas"] = [
        {"id": key, "kind": "circulation", **area_record(shape)}
        for key, shape in areas.items()
    ]
    places, edits = rooms(floor, osm)
    items = list(approaches(places, review, level, surface))
    for key, label, xy, detail, props in stairs(floor, level, symbols, places, review, osm):
        items.append((key, label, "stairs", xy, detail))
        edits[key] = {"label": label, "building": building(xy), **props}
    overlay["changes"] = edits
    if level == 5:
        overlay["signs"] = register_gallery(
            floor, surface, places, review, edits, items
        )
    if level == 1:
        overlay["entrances"] = list(entrances(floor, osm))
        for place in overlay["entrances"]:
            items.append((place["id"], place["label"], "entrance", place["center"],
                          {"endpointKind": "schematic-entrance"}))

    points = [xy for _, _, _, xy, _ in items]
    if level == 5:
        # Two previous stops now share another address's approach. Use the
        # first for the museum lintel, retain the second in front of Б-504.
        # Splitting here keeps every edge ID bound to its old pair of nodes.
        points += [(-36.2, 12.93), (-36.2, 45.19)]
    if level == 0:
        # Identify just the underground connector, not both approach corridors.
        points += [(-14.55, 5.64), (-23.52, 12.02)]
    projected, pieces = split_lines(lines, points)
    nodes = {}
    for pt in sorted({xy for ends in pieces for xy in ends}):
        matches = [key for key, p in areas.items() if p.contains(Point(pt))]
        require(len(matches) == 1, f"ambiguous travel area {fid} at {pt}")
        wing = building(pt)
        node = {
            "id": f"{fid}:p{len(nodes)}", "floorId": fid, "position": list(pt), "areaId": matches[0],
            "roomId": None, "kind": "waypoint", "building": wing, "physicalLevel": floor["level"],
            "sourceLevel": floor["level"],
        }
        nodes[pt] = node
        graph["nodes"].append(node)
    for a, b in pieces:
        line = LineString([a, b])
        region = nodes[a]["areaId"]
        require(region == nodes[b]["areaId"] and areas[region].contains_properly(line)
                and surface.contains_properly(line), f"off path at {fid}: {line}")
        data = {}
        if level == 0 and -23.52 < line.centroid.x < -14.55 and line.centroid.y >= 5.64:
            data = {"passage": "mp-1-ab", "sourceId": "osm:way:1318224779"}
        edge(graph, nodes[a], nodes[b], line.length, **data)
    for key, label, kind, xy, extra in items:
        node = nodes[projected[tuple(xy)]]
        graph["rooms"][key] = {
            "nodeId": node["id"], "label": label, "kind": kind, "floorId": fid,
            "building": node["building"], "physicalLevel": floor["level"], "connected": True,
            **extra,
        }
    for shaft, (_, stops) in SHAFTS.items():
        if level >= len(stops) or not stops[level]:
            continue
        xy = stops[level]
        validate_landing(shaft, level, xy, osm)
        node = nodes[xy]
        node.update(kind="landing", shaftId=shaft, landmark=LANDMARKS[shaft][level])
        landings[shaft, level] = node
    return overlay


def validate_connected(graph):
    neighbours = defaultdict(set)
    for e in graph["edges"]:
        if not e["eligible"]:
            continue
        neighbours[e["from"]].add(e["to"])
        neighbours[e["to"]].add(e["from"])
    reached = set()
    todo = [graph["rooms"]["mp-1-main-entrance"]["nodeId"]]
    while todo:
        key = todo.pop()
        if key in reached:
            continue
        reached.add(key)
        todo.extend(neighbours[key] - reached)
    missing = [n for n in graph["nodes"] if n["id"] not in reached]
    require(not missing, f"unreachable from main entrance: {missing[:2]}")


def add_routes(graph, floors, original):
    require(graph["source"]["sha256"] == PLAN and not graph["nodes"] and not graph["edges"]
            and not graph["rooms"] and graph["units"] == "map-units", "review changed source")
    osm = Reference(original["floors"])
    symbols = json.loads((ROOT / "src/data/pirogovskaya-symbols.json").read_text())
    review = json.loads(REVIEW.read_text())
    landings, overlay = {}, {}
    for i in range(6):
        fid = f"mp-1-floor{i}"
        overlay[fid] = add_floor(graph, floors[fid], i, osm, symbols, review[str(i)], landings)
    for (shaft, i), node in landings.items():
        prev = landings.get((shaft, i - 1))
        if prev:
            # The gallery is longer on the drawing than the lower hall.
            # At 16 the router sent students down and up for a marginal
            # saving on paper. 24 keeps every possible journey on its
            # minimum number of storey changes (see the all-pairs audit).
            # This is a relative cost, never travel time or distance.
            access = {}
            if restricted_exit(shaft, i - 1, i):
                access.update(eligible=False, reason="unconfirmed-access-at-b504")
            edge(graph, prev, node, 24, kind="stairs", shaftId=shaft,
                 sourceId=f"osm:way:{SHAFTS[shaft][0][0]}", **access)
    register_thresholds(graph, floors, overlay, osm)
    register_suites(graph, floors, osm)
    validate_connected(graph)
    graph["status"] = "schematic"
    graph["source"].update(
        indoorReference=SNAPSHOT.relative_to(ROOT).as_posix(),
        indoorSha256=sha256(SNAPSHOT.read_bytes()).hexdigest(),
        attribution="© OpenStreetMap contributors · ODbL 1.0",
        approachesSha256=sha256(REVIEW.read_bytes()).hexdigest(),
    )
    graph["validation"].update(
        policy="Reviewed plan paths, adjacent stair landings and corridor approaches only. No door inference.",
        coordinateTolerance=.008, doorMatchingTolerance=None,
    )
    graph["stats"].update(
        schematicNodes=len(graph["nodes"]),
        eligibleEdges=sum(e["eligible"] for e in graph["edges"]),
        rejectedEdges=dict(Counter(e["reason"] for e in graph["edges"] if not e["eligible"])),
        stairLandings=len(landings), stairShafts=len(SHAFTS),
        edgesByKind=dict(Counter(e["kind"] for e in graph["edges"])),
        roomAnchors=len(graph["rooms"]),
        anchorsByKind=dict(Counter(r["endpointKind"] for r in graph["rooms"].values())),
    )
    return overlay
