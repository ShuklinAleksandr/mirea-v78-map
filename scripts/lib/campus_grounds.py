"""Prepare the small, offline V78 exterior layer from the registered OSM extract."""
import math
import random

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

from .snowbanks import paved_surfaces, place_snowbanks


def campus_grounds(campus, plan, roads, gate, carparks, parts, serialize, hall_front):
    # Only the academic frontage and adjoining parcel of Koshtoyantsa Street
    # are in view. The site edge and gate use the registration from the importer.
    frontage = Polygon([(-266, -7), (-195, -30), (-30, -84), (53, -98),
                        (221, -132), (306, -132), (307, -67), (258, 91),
                        (58, 106), (-115, 119), (-152, 54), (-250, 62)])
    site = frontage.intersection(campus)
    street_extent = box(-122, 64, 257, 175)
    courts = [area for area in carparks if not area.is_empty]
    hardstand = unary_union(courts)
    gate_poly = Polygon(gate['polygons'][0]['points'])
    surfaces = {}

    wall_line = plan.buffer(.006, join_style="mitre")
    def polygons(shape, at_grade=False):
        simplified = shape.simplify(.10, preserve_topology=True)
        if at_grade:
            # Simplifying after clipping can cut a corner back into the
            # wall. Clip last, with clearance for the serialized precision.
            simplified = simplified.difference(wall_line)
        return [serialize(p) for p in parts(simplified) if p.area > .25]

    streets, drives, paths = [], [], []
    for road in roads:
        line = LineString(road['points'])
        if road['name'] == 'улица Коштоянца':
            strip = line.buffer(road['width'] / 2, cap_style='flat')
            streets.append(strip.intersection(street_extent))
        elif road['kind'] == 'service':
            driveway = line.buffer(max(2, road['width'] / 2))
            drives.append(driveway.intersection(site.union(hardstand.buffer(6))))
        elif road['kind'] in ('path', 'footway', 'pedestrian'):
            # The main alley is on the surveyed source-plan outline; OSM has
            # two crossing lines here offset from the plan by several metres.
            if road['id'].split(':')[1] in ('way/283623055', 'way/1160285134'):
                continue
            path = line.buffer(max(1.15, road['width'] / 2))
            paths.append(path.intersection(site.union(street_extent)))
    street = unary_union(streets)
    # Photo reference: two short banks of cars on the service apron next to
    # the conference hall. Road and building outlines constrain this estimate.
    bay_start, bay_end = (133, 37), (222, 64.58)
    parking_line = LineString([bay_start, bay_end])
    apron = parking_line.buffer(6.2, cap_style='flat').difference(plan.buffer(.35))
    # The user's frontal view resolves the parking row screened by trees on
    # the left of the entrance. Its aisle follows the registered service way.
    alley_parking = [(20.05,55.8), (21.8,95.2)]
    front_apron = LineString(alley_parking).buffer(7.0, cap_style='flat').difference(plan.buffer(.4))
    # The photographed sign and the return of the long teaching block
    # anchor the planted island, short ramp and paved service court. Use
    # the plan edge as the local axis, leaving the raised link intact.
    corner, end = (239.445, 60.7674), (244.254, 46.2334)
    dx, dz = [(b-a)/math.dist(corner, end) for a,b in zip(corner,end)]

    def wing(u, v):
        return (corner[0]+u*dx-v*dz, corner[1]+u*dz+v*dx)

    def plot(left, right, bottom, top):
        return Polygon([wing(x,y) for x,y in [(left,bottom),(right,bottom),(right,top),(left,top)]])

    # Stay within the registered driveway; the larger apron shown in
    # the aerial view occupies part of the footprint on the source plans.
    service = plot(15.1, 31.25, -10.6, 9.6).difference(plan)
    paths.extend([plot(-1.36, 15.4, -.1, 1.32), plot(-4.75, .1, -7.76, -4.46),
                  plot(-1.06, .16, -15.75, 1.32)])
    asphalt = unary_union(drives + [hardstand, apron, front_apron, service]).difference(plan)
    # Include the planted strip between the campus fence and the public
    # sidewalk. Registration leaves a narrow gap between the two source areas.
    frontage_verge = Polygon([(-117,111), (245,84), (257,130), (-121,155)])
    plot_bases = [lot.convex_hull.buffer(1.65) for lot in courts]
    # The paved forecourt wraps around the curved lower lobby in the
    # frontal photo. Keep it tied to the entrance hall's floor-plan edge.
    paths.append(LineString(hall_front).buffer(5.55, single_sided=True))
    pavement = unary_union(paths).difference(street).difference(plan)
    gate_walk = Polygon([(40.3, 105.4), (58.7, 104.4), (58.7, 114.3), (40.4, 115.2)])
    # Thin approach paths once hung over the empty grid at the edge of
    # the plan. Give all hard surfaces a continuous verge at the perimeter.
    front_land = unary_union([site, frontage_verge, street.buffer(11), *plot_bases])
    ground = unary_union([front_land, plan.buffer(1.2), asphalt.buffer(1.35),
                          pavement.buffer(1.15), gate_walk])
    ground = ground.buffer(1.2, quad_segs=3).buffer(-1.2, quad_segs=3)
    surfaces['lawn'] = polygons(ground)
    surfaces['streets'] = polygons(street)
    surfaces['parking'] = polygons(asphalt, at_grade=True)
    surfaces['paths'] = polygons(pavement.union(gate_walk), at_grade=True)
    # Use low curb offsets when scattering vegetation. The local hall and
    # conference cylinder are wider than some distorted OSM building outlines.
    avenue = LineString([(49.53, 38.89), (53.20, 91.61), (49.6, 98)])
    available = site.difference(unary_union([
        plan.buffer(3.2), Point(97.8, 53).buffer(21), gate_poly.buffer(4),
        asphalt.buffer(2.1), pavement.buffer(1.6), avenue.buffer(7.5)
    ]))
    rng = random.Random(78078)
    trees = []

    def plant(x, z, scale):
        # The seasonal fir stands here, east of the entrance alley.
        if math.hypot(x-65, z-52) <= 3.0 + 2.5 * scale: return
        if not available.contains(Point(x, z)): return
        if any(math.hypot(x-t[0], z-t[1]) < 5.2 for t in trees): return
        trees.append([round(x, 2), round(z, 2), round(scale, 2)])

    # Keep both the near crowns and the distant birches outside the
    # sightline from the gate. Short screens see the full alley.
    for i in range(9):
        z = 46 + i * 5.85
        setback = 15.7 if i < 3 else 14.3 if i < 5 else 12.35
        for side in (-1, 1):
            plant(49.53 + (z - 38.89) * .0696 + side * (setback + rng.random()*1.8),
                  z + rng.uniform(-.9, .9), rng.uniform(.91, 1.23))
        for x in (32, 69):
            plant(x + rng.uniform(-2, 2), z + rng.uniform(-1.8,1.8), rng.uniform(.94,1.22))
    # Long verge and library-side plantings are visible on the oblique aerial.
    for i in range(28):
        x = -103 + i * 12.6
        z = 111 - x*.076
        plant(x, z - rng.uniform(7, 12), rng.uniform(.77, 1.13))
    for i in range(180):
        x, z = rng.uniform(-143, 241), rng.uniform(36, 107)
        if len(trees) >= 98: break
        plant(x, z, rng.uniform(.72, 1.18))
    # Parking spaces are schematic. Each full bay must fit inside its paved
    # surface. This keeps cars and paint outside potholes, buildings and lawns.
    spaces = []

    def bank(start, end, polygon, sides, stride=3.0, occupancy=.56):
        x, z = start
        dx, dz = end[0]-x, end[1]-z
        length = math.hypot(dx, dz)
        ux, uz = dx / length, dz / length
        for side in sides:
            for i in range(1, int(length / stride)):
                s = i*stride
                cx, cz = x + ux*s - uz*side, z + uz*s + ux*side
                corners = [(cx+ux*u-uz*v, cz+uz*u+ux*v)
                           for u,v in [(-1.3,-2.3), (1.3,-2.3), (1.3,2.3), (-1.3,2.3)]]
                if polygon.covers(Polygon(corners)):
                    spaces.append([round(cx,2), round(cz,2), round(math.atan2(-uz,ux),4),
                                   rng.randrange(7) if rng.random() < occupancy else -1])

    bank(bay_start, bay_end, apron, [3.65], 3.2)
    bank(*alley_parking, front_apron, [3.9,-3.9], 3.05, .80)
    for lot in courts:
        # Arrange the public lots along their longest outer edge. The full
        # bay check also handles the lane cut-outs and irregular perimeter.
        hull = list(lot.convex_hull.exterior.coords)
        a, b = max(zip(hull, hull[1:]), key=lambda edge: math.dist(*edge))
        length = math.dist(a, b)
        ux, uz = (b[0]-a[0])/length, (b[1]-a[1])/length
        along = [x*ux + z*uz for x,z in hull]
        across = [-x*uz + z*ux for x,z in hull]
        for fraction in (.24, .76):
            v = min(across) + (max(across)-min(across))*fraction
            ends = [(u*ux-v*uz, u*uz+v*ux) for u in (min(along), max(along))]
            bank(*ends, lot, [0], 3.05)
    # The curb stays on the lawn. Check each low tree against the
    # actual access lane and the walls before adding it. Do this after
    # parking so landscaping does not move the original fleet.
    hard = unary_union([street, asphalt, pavement, gate_walk, gate_poly])
    clearance = unary_union([hard, paved_surfaces(surfaces).buffer(.015),
                             avenue.buffer(5.5), Point(97.8,53).buffer(19.2)])
    beds = ground.difference(clearance.union(plan.buffer(.75)))
    verge = ground.difference(clearance.union(plan.buffer(1.45)))
    for i, (u,v) in enumerate([(0.55,3.18),(4.34,3.37),(8.7,3.86),(13.28,4.14),
                               (-2.28,-10.7),(-1.28,-18.74),(-1.4,-26.91),(-1.35,-38.7),(-1.32,-49.1)]):
        x,z=wing(u,v)
        if beds.covers(Point(x,z).buffer(.44)):
            trees.append([round(x,2),round(z,2),.49+.04*(i%3)])
    # Keep the more detailed entrance-alley banks and fir patch separate.
    drift_space = verge.difference(unary_union([avenue.buffer(7.5), Point(65,52).buffer(4),
                            service.buffer(1), plot(-5,17,-8,8), gate_poly.buffer(3.2)]))
    # A stratified sample bounds the vertex budget on long V-78 drives.
    snow_rng = random.Random(78121)
    drifts = place_snowbanks(hard, drift_space, parts, snow_rng)
    banks = [snow_rng.choice(drifts[i:i+5]) for i in range(0,len(drifts),5)]
    return {'surfaces': surfaces, 'trees': trees, 'spaces': spaces, 'snowBanks':banks,
            'gate': gate['polygons'][0],
            'gateSource': gate['sourceUrl'], 'parkingSources': ['https://www.openstreetmap.org/relation/5344991',
            'https://www.openstreetmap.org/relation/7639743']}
