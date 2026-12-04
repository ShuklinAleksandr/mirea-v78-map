#!/usr/bin/env python3
"""Build display-only campus grounds in each floor plan's own coordinate system."""
import argparse
import gzip
import json
import math
import random
from pathlib import Path
import xml.etree.ElementTree as ET

from shapely import make_valid
from shapely import affinity
from shapely.geometry import GeometryCollection, LineString, Point, Polygon
from shapely.ops import polygonize, unary_union

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "source/maps"
SITES = {
    "v-86": ("relation", "7331729"),
    "s-20": ("relation", "15743979"),
    "mp-1": ("way", "51546923"),
}
# Display widths are cartographic defaults where OSM has no width tag.
ROAD_WIDTHS = {"footway": 1.65, "steps": 1.65, "path": 1.4, "pedestrian": 3,
               "service": 3.6, "residential": 6, "tertiary": 7,
               "secondary": 8, "primary": 10, "secondary_link": 4.5}


def tags(element):
    return {tag.get("k"): tag.get("v") for tag in element.findall("tag")}


def is_green(t):
    return (t.get("natural") in {"wood", "grassland", "scrub"} or
            t.get("landuse") in {"grass", "meadow", "forest"} or
            t.get("leisure") in {"garden", "park"})


def keep_extract(path, campus):
    """Keep only geometry used by this layer and remove unrelated OSM metadata."""
    root = ET.parse(path).getroot()
    ways = {e.get("id"): e for e in root.findall("way")}
    elements = []
    refs = set()
    for e in root.findall("way") + root.findall("relation"):
        t = tags(e)
        if (e.tag, e.get("id")) != SITES[campus] and not (
            t.get("highway") in ROAD_WIDTHS or t.get("natural") == "tree_row" or is_green(t)
            or t.get("amenity") == "parking" or t.get("leisure") == "pitch"
        ):
            continue
        if t.get("indoor") or ("level" in t and e.get("id") != SITES[campus][1]):
            continue
        elements.append(e)
        if e.tag == "relation":
            refs.update(m.get("ref") for m in e.findall("member") if m.get("type") == "way")
    extra = [ways[i] for i in sorted(refs) if i in ways and ways[i] not in elements]
    elements.extend(extra)
    node_ids = {n.get("ref") for e in elements for n in e.findall("nd")}
    nodes = [n for n in root.findall("node") if n.get("id") in node_ids or tags(n).get("natural") == "tree"]
    cleaned = ET.Element("osm", {"version": "0.6", "attribution": "© OpenStreetMap contributors",
                                "license": "https://opendatacommons.org/licenses/odbl/1-0/"})
    cleaned.append(root.find("bounds"))
    for e in nodes + elements:
        out = ET.SubElement(cleaned, e.tag, {k: e.attrib[k] for k in ("id", "lat", "lon") if k in e.attrib})
        for child in e:
            if child.tag == "nd" or (child.tag == "member" and child.get("type") == "way") or (
                child.tag == "tag" and child.get("k") in {
                    "highway", "area", "landuse", "leisure", "amenity", "natural", "width", "layer",
                    "tunnel", "bridge", "indoor", "level", "covered", "location", "parking"
                }
            ):
                ET.SubElement(out, child.tag, child.attrib)
    dest = SOURCE / "campus-sites" / (campus + ".osm.gz")
    dest.parent.mkdir(exist_ok=True)
    dest.write_bytes(gzip.compress(ET.tostring(cleaned, encoding="utf-8"), mtime=0))


def polygons(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == "Polygon":
        return [geometry]
    return [p for g in getattr(geometry, "geoms", []) for p in polygons(g)]


def shape_list(geometry):
    def ring(r):
        return [[round(x, 2), round(y, 2)] for x, y in list(r.coords)[:-1]]
    return [{"points": ring(p.exterior), "holes": [ring(h) for h in p.interiors]}
            for p in polygons(geometry.simplify(.07, preserve_topology=True)) if p.area > .25]


def make_site(campus):
    src = json.loads((SOURCE / "original/pulse" / ("campus_" + campus + ".json")).read_text())
    floor = src["floors"][0]
    first, right, bottom = floor["anchors"]
    ax = right["longitude"] - first["longitude"]
    ay = right["latitude"] - first["latitude"]
    bx = bottom["longitude"] - first["longitude"]
    by = bottom["latitude"] - first["latitude"]
    det = ax * by - bx * ay
    scale = 0.1 if campus == "mp-1" else floor["meters_per_unit"]

    def project(n):
        dx = float(n.get("lon")) - first["longitude"]
        dy = float(n.get("lat")) - first["latitude"]
        return (((dx * by - dy * bx) / det - .5) * floor["width"] * scale,
                ((ax * dy - ay * dx) / det - .5) * floor["height"] * scale)

    root = ET.fromstring(gzip.decompress((SOURCE / "campus-sites" / (campus + ".osm.gz")).read_bytes()))
    nodes = {n.get("id"): project(n) for n in root.findall("node")}
    ways = {e.get("id"): [nodes[n.get("ref")] for n in e.findall("nd")] for e in root.findall("way")}

    def area(e):
        if e.tag == "way":
            line = ways[e.get("id")]
            return make_valid(Polygon(line)) if len(line) >= 4 and line[0] == line[-1] else GeometryCollection()
        role_polys = {}
        for role in ["inner", "outer"]:
            lines = [LineString(ways[m.get("ref")]) for m in e.findall("member")
                     if (m.get("role") or "outer") == role and m.get("ref") in ways]
            role_polys[role] = unary_union(list(polygonize(unary_union(lines))))
        return role_polys["outer"].difference(role_polys["inner"])

    kind, osm_id = SITES[campus]
    footprint = area(root.find(f"{kind}[@id='{osm_id}']"))
    if footprint.is_empty:
        raise ValueError(f"Missing campus footprint {campus}")
    floors = ROOT / "public/data/campuses" / campus
    drawings = [json.loads(file.read_text()) for file in sorted(floors.glob("*.json"))]
    plan = unary_union([make_valid(Polygon(p["points"], p.get("holes", [])))
                        for f in drawings for p in f["exteriorFootprints"]])
    if campus == "mp-1":
        # The schematic vestibule extends into the street. Use the recorded
        # street frontage and retain the substantial detached rear wing only.
        outside = plan.buffer(1.7, join_style="mitre").buffer(-1.7, join_style="mitre").difference(footprint.buffer(3))
        plan = footprint.union(unary_union([p for p in polygons(outside) if p.area > 150]))
    # A neutral crop follows the actual model. Its edge has no geographic meaning.
    pad = plan.union(footprint).convex_hull.buffer(10, quad_segs=4)
    allowed = pad.difference(plan.union(footprint).buffer(.18, quad_segs=2))
    sets = {name: [] for name in ("green", "streets", "drives", "paths", "pitch")}
    tree_points = [Point(nodes[e.get("id")]) for e in root.findall("node") if tags(e).get("natural") == "tree"]
    for e in root.findall("way") + root.findall("relation"):
        t = tags(e)
        road = t.get("highway")
        if road in ROAD_WIDTHS and not (t.get("tunnel") or t.get("bridge") or t.get("covered") == "yes" or t.get("layer", "0") != "0"):
            if e.tag != "way" or len(ways[e.get("id")]) < 2:
                continue
            typ = "paths" if road in ("footway", "path", "steps", "pedestrian") else "drives" if road == "service" else "streets"
            try:
                width = float(t.get("width", ROAD_WIDTHS[road]))
            except ValueError:
                width = ROAD_WIDTHS[road]
            shape = area(e) if t.get("area") == "yes" else LineString(ways[e.get("id")]).buffer(min(24, max(.6, width)) / 2, quad_segs=3)
        elif t.get("amenity") == "parking" and t.get("parking") not in {"underground", "multi-storey"} and t.get("location") != "underground":
            typ, shape = "drives", area(e)
        elif is_green(t):
            typ, shape = "green", area(e)
        elif t.get("leisure") == "pitch":
            typ, shape = "pitch", area(e)
        elif t.get("natural") == "tree_row" and e.tag == "way":
            row = LineString(ways[e.get("id")])
            tree_points.extend(row.interpolate(i) for i in range(0, int(row.length), 6))
            continue
        else:
            continue
        if shape.intersects(allowed):
            sets[typ].append(shape.intersection(allowed))
    surfaces = {kind: shape_list(unary_union(items)) for kind, items in sets.items()}
    trees = [[round(p.x, 2), round(p.y, 2), 0.85] for p in tree_points if allowed.contains(p.buffer(1.8))]
    # Draw a symbolic canopy only inside a mapped grove. OSM does not list its individual trees.
    groves = []
    for e in root.findall("way") + root.findall("relation"):
        if tags(e).get("natural") == "wood":
            groves.extend(polygons(area(e).intersection(allowed).buffer(-2.2)))
    rng = random.Random(campus)
    for grove in groves:
        left, top, right, bottom = grove.bounds
        for _ in range(min(100, int(grove.area / 13))):
            p = Point(rng.uniform(left, right), rng.uniform(top, bottom))
            if grove.contains(p) and all(p.distance(Point(x, z)) > 4.0 for x, z, _ in trees):
                trees.append([round(p.x, 2), round(p.y, 2), round(rng.uniform(.62, .94), 2)])
    # Low windrows follow the outside edge of cleared ways. Break the berm at
    # entrances, crossings and sharp turns instead of placing snow in the lane.
    clearance = unary_union([*sets["paths"], *sets["streets"], *sets["drives"], *sets["pitch"]])
    verge = allowed.difference(clearance.union(plan.buffer(1.4)))
    banks = []
    for pavement in polygons(clearance):
        for ring in [pavement.exterior, *pavement.interiors]:
            line = LineString(ring)
            distance = rng.uniform(0, 3)
            while distance < line.length - 2:
                radius = rng.uniform(1.4, 3.7)
                a = line.interpolate(max(0, distance - .5))
                b = line.interpolate(distance + .5)
                angle = math.atan2(b.y - a.y, b.x - a.x)
                width = rng.uniform(.36, .68)
                high = rng.uniform(.22, .42)
                center = line.interpolate(distance)
                for sign in [-1, 1]:
                    x = center.x - math.sin(angle) * (width + .08) * sign
                    z = center.y + math.cos(angle) * (width + .08) * sign
                    oval = affinity.scale(Point(x, z).buffer(1, quad_segs=3), radius, width)
                    oval = affinity.rotate(oval, angle, use_radians=True)
                    if verge.covers(oval):
                        banks.append([round(x, 2), round(z, 2), round(radius, 2),
                                      round(width, 2), round(high, 2), round(-angle, 3)])
                        break
                distance += radius * rng.uniform(1.45, 2.25)
    surfaces["contact"] = shape_list(plan.union(footprint).buffer(.7, quad_segs=2).difference(plan.union(footprint)))
    return {"source": f"https://www.openstreetmap.org/{kind}/{osm_id}", "footprint": shape_list(footprint),
            "base": shape_list(pad), "surfaces": surfaces, "trees": trees, "snowBanks": banks}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extract-dir", type=Path, help="refresh compact source files from three local OSM API map extracts")
    args = parser.parse_args()
    if args.extract_dir:
        for campus in SITES:
            keep_extract(args.extract_dir / (campus + ".xml"), campus)
    sites = {campus: make_site(campus) for campus in SITES}
    dest = ROOT / "src/data/campus-sites.json"
    dest.write_text(json.dumps(sites, ensure_ascii=False, separators=(",", ":")) + "\n")
