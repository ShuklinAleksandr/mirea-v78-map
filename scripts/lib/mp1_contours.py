"""Reconcile printed fills without moving the outside edge of the SVG.

Named polygons have precedence over background connectors. Anonymous blue
extensions are attached individually, with an independent check against the
co-registered indoor extract. A black SVG mark is not a routable doorway.
"""

from collections import defaultdict

from shapely import Point, Polygon, STRtree, unary_union

from .mp1_geometry import area_record, polygons, require

# Sheet -> extension index, owning room, OSM corroboration. The two interleaved
# extensions at А-035 use the edge of 102 as the partition. No two named
# destinations are combined, including rooms with a repeated printed label.
EXTENSIONS = {
    0: [
        (102, "А-035а", 1318224750),
        (101, "А-035", 1318224751),
        (179, "Б-004а", 1318224724),
    ],
    4: [(92, "А-464", 1319268646), (104, "А-456", 1319268632)],
    5: [
        (51, "А-521", 1319635716),
        (64, "А-505", 1319635692),
        (72, "А-510", 1319635697),
    ],
}
REPEATED = {
    0: {"А-044": 2, "А-034а": 2, "А-006": 3},
    1: {"А-142": 2, "А-146": 2, "А-112": 2},
    2: {"А-210": 2},
}


def shape(p):
    return Polygon(p["points"], p.get("holes", []))


def grouped_rooms(floor, level, osm):
    groups, source = defaultdict(list), {}
    labels = {}
    for p in floor["polygons"]:
        if p["kind"] == "circulation":
            continue
        key = p["id"]
        groups[key].append(shape(p))
        source[key] = p
        if p.get("label"):
            labels[p["label"]] = key
    repeats = {
        source[k]["label"]: len(parts) for k, parts in groups.items() if len(parts) > 1
    }
    require(repeats == REPEATED.get(level, {}), repeats)
    joined = {key: unary_union(items) for key, items in groups.items()}
    aliases = defaultdict(list)
    for n, label, way in EXTENSIONS.get(level, []):
        arm = f'{floor["id"]}-area-{n}'
        key = labels[label]
        tags = osm.tags[way]
        require(
            source[arm]["kind"] == "unclassified" and not source[arm].get("roomId"), arm
        )
        require(tags["ref"] == label and int(tags["level"]) == level - 1, label)
        extra = joined.pop(arm)
        if level == 0 and n == 101:
            extra = extra.difference(joined[labels["А-035а"]])
        require(extra.intersection(joined[key]).area > 1, label)
        require(extra.intersection(osm.areas[way]).area > 0.80 * extra.area, label)
        aliases[key].append(arm)
        joined[key] = joined[key].union(extra)
    for k, part in joined.items():
        require(part.geom_type == "Polygon" and part.is_valid, k)
    net = unary_union(list(joined.values()))
    require(abs(sum(s.area for s in joined.values()) - net.area) < 1e-6, "room overlap")
    return joined, aliases, source


def drawing(floor, level, osm):
    """Emit only changed faces. Stable IDs are kept on all named objects.
    Clip the many overlaps between circulation strokes for phone hit tests.
    The public walking surface and the archive itself remain independent.
    """
    joined, aliases, source = grouped_rooms(floor, level, osm)
    changes = {}
    for key, arms in aliases.items():
        for arm in arms:
            changes[arm] = []
    for key, area in joined.items():
        p = source[key]
        if area.equals(shape(p)):
            continue
        require(area.covers(Point(p["center"])), key)
        change = area_record(area)
        if key in aliases:
            change["legacyRoomIds"] = aliases[key]
        changes[key] = [change]

    paths = [p for p in floor["polygons"] if p["kind"] == "circulation"]
    paths.sort(key=lambda p: -shape(p).area)
    originals = [*joined.values(), *map(shape, paths)]
    tree = STRtree(originals)
    faces = list(joined.values())
    for i, p in enumerate(paths, len(faces)):
        key = p["id"]
        geom = originals[i]
        covers = [
            originals[j]
            for j in sorted(tree.query(geom))
            if j < i and originals[j].intersection(geom).area > 1e-10
        ]
        if not covers:
            faces.append(geom)
            continue
        parts = polygons(geom.difference(unary_union(covers)))
        parts.sort(key=lambda g: (not g.covers(Point(p["center"])), -g.area))
        changes[key] = []
        for part in parts:
            record = area_record(part)
            # Ignore a numerical sliver only if it cannot be drawn after
            # rounding. Check total area again on the serialized rings below.
            poly = shape(record)
            if poly.area < 1e-8:
                continue
            require(poly.is_valid, (key, poly.wkt))
            if not poly.contains(Point(p["center"])):
                record["center"] = list(poly.representative_point().coords[0])
            changes[key].append(record)
            faces.append(poly)
    # A few connector strokes are entirely painted over. Saved map links
    # to the drawing still select the surface at the old graphical centre.
    for p in paths:
        if changes.get(p["id"]) != []:
            continue
        old = Point(p["center"])
        owners = [
            q
            for q in list(source.values()) + paths
            if any(shape(r).contains(old) for r in changes.get(q["id"], [q]))
        ]
        require(len(owners) == 1, ("missing owner", p["id"]))
        entry = owners[0]
        if entry["id"] not in changes:
            changes[entry["id"]] = [area_record(shape(entry))]
        part = next(r for r in changes[entry["id"]] if shape(r).contains(old))
        part.setdefault("legacyRoomIds", []).append(p["id"])
    net = unary_union(originals)
    result = unary_union(faces)
    require(result.symmetric_difference(net).area < 0.0002, "footprint drift")
    require(sum(s.area for s in faces) - result.area < 0.0002, "overlap")
    return changes, joined
