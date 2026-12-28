"""Plan supplements shared by MP-1 rendering and manual route attachment.

A walk surface never comes from room proximity. Only the original large
circulation fills and the listed portions of the OSM indoor plan qualify.
The graph is the separately reviewed subset of lines in mp1_passages.
"""
from shapely import LineString, Polygon, STRtree, box, get_parts, unary_union
from shapely.geometry.polygon import orient

from .mp1_passages import LINES


def require(ok, detail):
    if not ok:
        raise ValueError(f"MP-1: {detail}")


def area_record(geom):
    poly = orient(geom, sign=1)

    def coordinates(ring):
        return [[round(x, 6), round(y, 6)] for x, y in list(ring.coords)[:-1]]

    return {"points": coordinates(poly.exterior),
            "holes": [coordinates(ring) for ring in poly.interiors]}


def additions(level, osm):
    # The long underground passage and the upper gallery are missing from
    # the SVG. Do not copy the rest of the OSM floor on top of the original.
    if level == 0:
        return [osm.areas[1318224779].intersection(box(-24, 4.35, -10.65, 13.2)),
                osm.areas[1318224742]]
    if level == 1:
        return [osm.areas[key] for key in
                (1321465481, 1321504133, 1318224742, 1318224741,
                 1318224778, 1318224775, 1318518492)]
    if level == 2:
        # Preserve the inner ring (opening above the ground-floor hall).
        return [osm.areas[18125674].intersection(box(-8.66, -39.55, 8.35, -19.7))]
    return []


def polygons(region):
    return sorted((p for p in get_parts(region) if p.geom_type == "Polygon" and p.area > 1e-8),
                  key=lambda p: p.bounds)


def wall_changes(walls, surface, extra, lines, rooms):
    # The SVG stores a closed outline per fill (even at the joint of two
    # corridor sections). Keep any exterior / room-facing part of a stroke.
    # The inset stops a coincident boundary from being lost to round-off.
    # The source closes each fill separately. A short graphic stroke
    # over a room, or a border between its constituent rectangles, is
    # not a partition. Inset each room separately to preserve boundaries
    # between different destinations, even when two of them touch.
    interior = unary_union([region.buffer(-.0001, quad_segs=1)
                            for region in [surface, *rooms]])
    omitted, added = [], []

    def add(parts):
        for part in get_parts(parts):
            if part.geom_type != "LineString":
                continue
            for a, b in zip(part.coords, list(part.coords)[1:]):
                piece = LineString([a, b])
                if piece.length < .0005:
                    continue
                require(piece.disjoint(lines), f"new wall crosses path: {piece.wkt}")
                added.append([[round(x, 6), round(z, 6)] for x, z in (a, b)])

    for j, wall in enumerate(walls):
        piece = LineString([wall["a"], wall["b"]])
        if interior.intersects(piece):
            require(wall["source"] == "source-svg-boundary", f"unreviewed wall type: {wall}")
            omitted.append(j)
            add(piece.difference(interior))
        else:
            require(piece.disjoint(lines), f"wall {j} crosses path: {piece.wkt}")
    if not extra.is_empty:
        add(extra.boundary.intersection(surface.boundary))
    # The infill can share an exact edge with the retained boundary.
    # A reversed copy must not draw a second face over an existing wall.
    def key(a, b):
        return tuple(sorted((tuple(a), tuple(b))))

    skip = set(omitted)
    seen = {key(w["a"], w["b"]) for i, w in enumerate(walls) if i not in skip}
    kept = []
    for a, b in added:
        if key(a, b) not in seen:
            kept.append([a, b])
            seen.add(key(a, b))
    # Seven short strokes on -1 and 2 sit wholly over longer walls.
    # Rounding differs between the SVG and its infill. Discard only an
    # entire, parallel piece covered by one uninterrupted longer stroke.
    # Never span a gap between walls (a threshold may lie in between).
    ids = [i for i in range(len(walls)) if i not in skip]
    edges = [LineString([walls[i]["a"], walls[i]["b"]]) for i in ids]
    edges.extend(LineString(pair) for pair in kept)
    tree = STRtree(edges)
    redundant = set()
    for i, piece in enumerate(edges):
        if piece.length < .02:
            continue
        (x, z), (u, v) = piece.coords
        for j in tree.query(piece, predicate="dwithin", distance=.0005):
            long = edges[j]
            if long.length <= piece.length + .001 or j in redundant:
                continue
            (a, b), (c, d) = long.coords
            cross = (u - x) * (d - b) - (v - z) * (c - a)
            if (abs(cross) < .001 * piece.length * long.length and
                    long.buffer(.0005, cap_style="square").covers(piece)):
                redundant.add(i)
                break
    omitted.extend(ids[i] for i in redundant if i < len(ids))
    return {"omitWalls": sorted(omitted),
            "addWalls": [p for i, p in enumerate(kept, len(ids)) if i not in redundant]}


def build_surface(level, floor, osm, rooms):
    lines = unary_union([LineString(path) for path in LINES[level].values()])
    paths, obstacles, shapes = [], [], []
    for p in floor["polygons"]:
        shape = Polygon(p["points"], p.get("holes", []))
        require(shape.is_valid, f"invalid polygon {p['id']}")
        shapes.append(shape)
        if p["kind"] != "circulation":
            obstacles.append(shape)
        elif shape.area >= 3:  # skip small marks, including internal strokes
            paths.append(shape)

    source_patches = unary_union(additions(level, osm))
    forbidden = unary_union(obstacles)
    all_paths = unary_union([*paths, source_patches]).difference(forbidden)
    parts = [p for p in polygons(all_paths) if lines.intersects(p)]
    surface = unary_union(parts)
    require(surface.contains_properly(lines), f"{floor['id']}: lines leave corridor: {lines.difference(surface)}")
    require(forbidden.disjoint(lines), f"{floor['id']}: crosses a room")
    # Keep the original SVG intact. Only the actual difference is rendered.
    extra = source_patches.difference(unary_union(shapes))
    overlay = wall_changes(floor["walls"], surface, extra, lines, rooms)
    overlay["svgSha256"] = floor["source"]["svgSha256"]
    overlay["fills"] = [area_record(p) for p in polygons(extra) if p.area > .0001]
    areas = {}
    for j, p in enumerate(parts):
        key = f"{floor['id']}-walk-{j}"
        geom = p.simplify(.002, preserve_topology=True)
        require(geom.contains_properly(lines.intersection(p)), f"surface loss: {key}")
        areas[key] = geom
    return areas, overlay, lines, surface
