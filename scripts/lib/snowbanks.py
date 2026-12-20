"""Locate snowbanks on the grass side of cleared paths in a registered site."""
import math
from shapely import affinity, make_valid
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union


def paved_surfaces(surfaces):
    """Test against the final rounded rings too, not just unrounded OSM ways."""
    return unary_union([make_valid(Polygon(shape['points'],shape.get('holes',[])))
                        for kind in ('streets','parking','paths','drives','pitch')
                        for shape in surfaces.get(kind,[])])


def place_snowbanks(clearance, verge, polygons, rng):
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
                    # Enclose the actual ellipse after rounding to the
                    # serialized units. A circumscribed regular polygon
                    # covers the full rim between neighbours too.
                    bank = [round(x, 2), round(z, 2), round(radius, 2),
                            round(width, 2), round(high, 2), round(-angle, 3)]
                    r = 1 / math.cos(math.pi/32)
                    oval = affinity.scale(Point(bank[:2]).buffer(r, quad_segs=8), bank[2], bank[3])
                    oval = affinity.rotate(oval, -bank[5], use_radians=True)
                    if verge.covers(oval):
                        banks.append(bank)
                        break
                distance += radius * rng.uniform(1.45, 2.25)
    return banks
