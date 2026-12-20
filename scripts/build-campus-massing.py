#!/usr/bin/env python3
"""Build compact display-only storeys from the three published campus plans."""
import json
from pathlib import Path

from shapely import Polygon, Point, box, set_precision, union_all
from shapely.geometry.polygon import orient

from lib.map_output import write_map_text

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public/data'
STOREY = 3.6  # Display height; MP-1 has uncalibrated plan units.


def polygons(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == 'Polygon':
        return [geometry]
    return [p for g in getattr(geometry, 'geoms', []) for p in polygons(g)]


def outline(records):
    return union_all([Polygon(p['points'], p.get('holes', [])) for p in records])


def offset(geometry, width):
    return geometry.buffer(width, join_style='mitre', mitre_limit=2)


def clean(geometry, gap=0.8):
    # Close sub-room gaps and remove wall-width slivers. Large courtyards remain.
    result = offset(offset(geometry, gap), -gap)
    result = offset(offset(result, -.45), .45).simplify(.45)
    return set_precision(union_all([
        Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 12])
        for p in polygons(result) if p.area >= 8
    ]), .02)


def serial(geometry, elevation=None):
    def ring(coords):
        points = [[round(x, 2), round(z, 2)] for x, z in list(coords)[:-1]]
        return points if elevation is None else [
            [x, z, round(elevation(x, z), 2)] for x, z in points
        ]

    # CCW outer rings and CW holes give every vertical face a known exterior.
    return [[ring(p.exterior.coords), *[ring(h.coords) for h in p.interiors]]
            for p in (orient(g, 1) for g in polygons(geometry)) if p.area > .015]


def pitched_surface(geometry):
    # Successive insets give the pitch a hip at re-entrant corners and a ridge
    # down each wing. Even short concave setbacks keep their own closed cap.
    surface = []
    for poly in polygons(geometry):
        prev = poly
        boundary = poly.boundary
        for depth in (1.5, 3, 4.5, 6, 7.5, 9):
            inner = offset(poly, -depth)
            surface += serial(prev.difference(inner), lambda x, z:
                              min(9, boundary.distance(Point(x, z))) * .42)
            prev = inner
            if inner.is_empty:
                break
        surface += serial(prev, lambda x, z: 9 * .42)
    return surface


def supported_levels(floors):
    # Upper rooms establish a lower exterior envelope, not indoor coverage.
    upper = Polygon()
    result = []
    for floor in reversed(floors):
        upper = clean(upper.union(floor))
        result.insert(0, upper)
    # Keep an existing wall face where differences between adjacent plans are
    # thinner than the drawing uncertainty. Do not cap tiny strips each storey.
    for i in range(1, len(result)):
        below = result[i - 1]
        retreat = below.difference(result[i])
        significant = [p for p in polygons(retreat)
                       if p.area >= 12 and not offset(p, -.95).is_empty]
        result[i] = clean(below.difference(union_all(significant)))
    return result


def make_campus(campus, site):
    cid = campus['id']
    # The basement and level zero are still available in indoor mode. Grade on
    # the exterior coincides with the source's entrance level.
    floors = []
    for floor in campus['floors']:
        if floor['level'] < 1:
            continue
        data = json.loads((ROOT / 'public' / floor['url'].lstrip('/')).read_text())
        floors.append(clean(outline(data['exteriorFootprints']), 1.7 if cid == 'mp-1' else 1))
    levels = supported_levels(floors)
    soffits = Polygon()
    if cid == 'v-86':
        # Floor 2's blind entrance canopy is open underneath in the university
        # photographs. Restore floor 1 there, retaining the floor 2 soffit.
        canopy = box(-8.5, 62.9, 12.05, 75.45)
        cut = levels[1].intersection(canopy).difference(floors[0])
        levels[0] = levels[0].difference(cut)
        soffits = cut
    elif cid == 'mp-1':
        # Room-shaped voids in this vector plan are not exterior wall faces.
        # The street block has a recorded continuous OSM perimeter and four
        # visible tiers in the university street photograph. The partial fifth
        # level lies within its modelled roof. Keep the separate plan wing.
        street = outline(site['footprint'])
        # Only substantial detached floor plates form the second building.
        # Clipping a lobby appendage against the footprint may leave a narrow
        # piece across the street; it is not a separate outdoor building.
        annex = [union_all([p for p in polygons(clean(f.difference(offset(street, 3)), 2))
                            if p.area > 150]) for f in floors]
        levels = supported_levels(annex)
        for i in range(min(4, len(levels))):
            voids = [Polygon(h) for p in polygons(floors[i]) for h in p.interiors
                     if Polygon(h).area >= 140 and street.contains(Polygon(h))]
            levels[i] = levels[i].union(street.difference(union_all(voids)))
        # Keep the ground solid below upper courtyard wells.
        for i in range(2, -1, -1):
            levels[i] = levels[i].union(levels[i + 1].intersection(street))

    result = []
    for i, plate in enumerate(levels):
        above = levels[i + 1] if i + 1 < len(levels) else Polygon()
        # Retain every exposed upper face, including setbacks under a taller wing.
        exposed = set_precision(plate.difference(above), .02)
        result.append({'base': round(i * STOREY, 2), 'top': round((i + 1) * STOREY, 2),
                       'walls': serial(plate),
                       'roof': serial(exposed) if cid == 'v-86' else pitched_surface(exposed)})
    return {'levels': result, 'soffits': serial(soffits)}


def main():
    manifest = json.loads((DATA / 'manifest.json').read_text())
    sites = json.loads((ROOT / 'src/data/campus-sites.json').read_text())
    result = {c['id']: make_campus(c, sites[c['id']]) for c in manifest['campuses']
              if c['id'] in sites}
    path = ROOT / 'src/data/campus-massing.json'
    write_map_text(path, json.dumps(result, separators=(',', ':'), allow_nan=False) + '\n')
    print(f'{len(result)} campus exteriors, {path.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
