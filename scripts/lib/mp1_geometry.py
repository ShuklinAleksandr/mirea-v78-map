"""Plan supplements shared by MP-1 rendering and manual route attachment.

A walk surface never comes from room proximity. Only the original large
circulation fills and the listed portions of the OSM indoor plan qualify.
The graph is the separately reviewed subset of lines in mp1_passages.
"""
from shapely import LineString, Polygon, box, get_parts, unary_union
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


def wall_changes(walls, surface, extra, lines):
    # The SVG stores a closed outline per fill (even at the joint of two
    # corridor sections). Keep any exterior / room-facing part of a stroke.
    # The inset stops a coincident boundary from being lost to round-off.
    interior = surface.buffer(-.0001, quad_segs=1)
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
    return {"omitWalls": omitted, "addWalls": added}


def build_surface(level, floor, osm):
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
    overlay = wall_changes(floor["walls"], surface, extra, lines)
    overlay["svgSha256"] = floor["source"]["svgSha256"]
    overlay["fills"] = [area_record(p) for p in polygons(extra) if p.area > .0001]
    areas = {}
    for j, p in enumerate(parts):
        key = f"{floor['id']}-walk-{j}"
        geom = p.simplify(.002, preserve_topology=True)
        require(geom.contains_properly(lines.intersection(p)), f"surface loss: {key}")
        areas[key] = geom
    return areas, overlay, lines, surface
