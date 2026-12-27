"""Local tie of the detached В-86 inset to building 2. See docs/vr-audit/annex.md.

The main block retains its original frame and data. Its neighbour is drawn
at another scale. Register the whole neighbour at once, never room by room.
The lower connecting corridor is schematic. Preserve its bend and attach
the far end to the existing stair by М-113, without cutting any new door.
"""

from functools import lru_cache
from hashlib import sha256
import json
from math import dist
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "source/maps/original/pulse/campus_v-86.json"
OUTLINE = ROOT / "source/maps/campus-sites/v-86-annex.json"
# The four main corners (clockwise from the upper right) on both plans.
CORNERS = [
    [
        (-56.1585, -48.5465),
        (-56.0555, 12.3215),
        (-117.2655, 12.1955),
        (-117.6355, -48.8465),
    ],
    [
        (-55.9535, -48.2915),
        (-56.5615, 12.3375),
        (-117.2105, 12.0005),
        (-117.4145, -49.3245),
    ],
]
# This portal is the approach to the passage, not part of building 2.
END = (-55.7345, 6.4535)
THRESHOLD = (-46.1995, 6.7755)
ELBOW = -74.1615


def detached(p):
    # The published exclusion window clips two vertices of floor 2.
    # This wider mask falls entirely in the gap between the two outlines.
    return p[0] < -50 and p[1] < 20


def project(f, node):
    origin, right, bottom = f["anchors"]
    a, b = [v["longitude"] - origin["longitude"] for v in (right, bottom)]
    c, d = [v["latitude"] - origin["latitude"] for v in (right, bottom)]
    x, y = node[1] - origin["longitude"], node[2] - origin["latitude"]
    det = a * d - b * c
    k = f["meters_per_unit"]
    return (
        ((d * x - b * y) / det - 0.5) * f["width"] * k,
        ((a * y - c * x) / det - 0.5) * f["height"] * k,
    )


@lru_cache(maxsize=1)
def registration():
    raw = SOURCE.read_bytes()
    if (
        sha256(raw).hexdigest()
        != "1a0994f7b2137f2478e0e544ade8f604476bb8ad1872f17ef55cfb017978f9f5"
    ):
        raise ValueError(
            "Recheck the inset, corridor and stair links against the new V86 survey"
        )
    if (
        sha256(OUTLINE.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
        != "b53c63792ebcf6dc6e92e9d6217b8cf987bc5f6cce0e563ccdec9f40eba97122"
    ):
        raise ValueError("Review the four exterior control points for the new outline")
    f = json.loads(raw)["floors"][1]
    outline = json.loads(OUTLINE.read_text(encoding="utf-8"))
    observed = [project(f, n) for n in outline["nodes"]]
    points = CORNERS[0] + CORNERS[1]
    target = [observed[i] for i in [0, 5, 7, 12]] * 2

    # Preserve the drawing axes, square corners and aspect ratio. Solve one
    # least-squares scale and translation using eight independent pairs.
    def mean(rows):
        return [sum(col) / len(col) for col in zip(*rows)]

    p, q = mean(points), mean(target)
    pairs = [
        (x - u, y - v) for a, b in zip(points, target) for x, u, y, v in zip(a, p, b, q)
    ]
    scale = round(sum(x * y for x, y in pairs) / sum(x * x for x, y in pairs), 4)
    dx, dz = [round(y - scale * x, 3) for x, y in zip(p, q)]
    residual = max(
        dist((x * scale + dx, z * scale + dz), t) for (x, z), t in zip(points, target)
    )
    if not 0.54 < scale < 0.56 or residual > 0.9:
        raise ValueError("Unexpected registration residual")
    return {
        "scale": scale,
        "translation": [dx, dz],
        "maxCornerResidual": round(residual, 3),
        "ref": outline["url"],
        "status": "approximate",
        "measured": False,
    }


def convert(point, level, precision=4):
    if level not in (0, 1, 2) or not detached(point):
        return point
    reg = registration()
    k = reg["scale"]
    dx, dz = reg["translation"]
    x, z = point
    if level == 0:
        # Keep the existing turn on the same transform as its lobby. The
        # only span being lengthened is the straight arm beyond this turn.
        t = max(0, min(1, (x - ELBOW) / (END[0] - ELBOW)))
        dx += t * (THRESHOLD[0] - k * END[0] - dx)
        dz += t * (THRESHOLD[1] - k * END[1] - dz)
    return [round(x * k + dx, precision), round(z * k + dz, precision)]


def apply_inset(level, polygons, shapes, walls, doors, markers, uncertainty):
    """Transform whole isolated shapes. Keep threshold symbols at their
    original drawing width where the two sides actually overlap."""
    inset = []
    for i, area in enumerate(polygons):
        region = {detached(p) for p in area["points"]}
        if len(region) != 1:
            raise ValueError(
                f"V86 registration would distort neighbouring room {area['id']}"
            )
        if not region.pop():
            continue
        for ring in [area["points"], *area["holes"]]:
            ring[:] = [convert(p, level) for p in ring]
        area["center"] = convert(area["center"], level)
        area["placementConfidence"] = "unverified"
        area["inset"] = "v86-building-2" if level else "v86-underpass"
        poly = Polygon(area["points"], area["holes"])
        if not poly.is_valid or not poly.covers(Point(area["center"])):
            raise ValueError(area["id"])
        shapes[i] = poly
        inset.append(poly)
    if len(inset) != [1, 37, 26][level]:
        raise ValueError("Unexpected number of inset rooms")
    if level:
        for corner in CORNERS[level - 1]:
            if not any(
                poly.boundary.distance(Point(convert(corner, level))) < 0.001
                for poly in inset
            ):
                raise ValueError("Missing perimeter corner")
    for i, wall in enumerate(walls):
        if detached(wall.coords[0]):
            walls[i] = LineString([convert(p, level) for p in wall.coords])
    for door in doors:
        if not detached(door["a"]):
            continue
        width = dist(door["a"], door["b"])
        a, b = [convert(door[k], level) for k in ("a", "b")]
        center = [(x + y) / 2 for x, y in zip(a, b)]
        # The 0.4 and 0.8 segments are diagram symbols. An automatic
        # rescaling would shrink the opening a second time.
        axis = [(y - x) / dist(a, b) for x, y in zip(a, b)]
        sides = [
            p.boundary for p in inset if p.boundary.distance(Point(center)) < 0.002
        ]
        # 238 opens out of vestibule 399. It has no second indoor area.
        expected = 1 if door["id"] == "v-86-floor1-door-238" else 2
        if len(sides) != expected:
            raise ValueError(f"Unpaired door in building 2 {door['id']}")

        def endpoint(sign):
            lo, hi = 0, width / 2

            def offset(d):
                return [round(x + sign * d * u, 4) for x, u in zip(center, axis)]

            for i in range(13):
                d = (lo + hi) / 2
                if all(l.distance(Point(offset(d))) < 0.001 for l in sides):
                    lo = d
                else:
                    hi = d
            return offset(lo)

        door["a"], door["b"] = endpoint(-1), endpoint(1)
        if dist(door["a"], door["b"]) < 0.3:
            raise ValueError("Very narrow door")
    for m in markers:
        if m["kind"] != "stairs":
            continue
        target = int(m["targetFloorId"].split("floor")[-1])
        new = convert(m["position"], level)
        other = convert(m["targetPosition"], target)
        if new == m["position"] and other == m["targetPosition"]:
            continue
        # Keep the original marker name, including its floor-disambiguation
        # rule. Both coordinates are part of old shared room links.
        m["sourcePosition"] = m["position"]
        m["sourceTargetPosition"] = m["targetPosition"]
        m["position"], m["targetPosition"] = new, other
    rect = unary_union(inset).envelope.buffer(0.16, join_style="mitre")
    uncertainty[:] = [
        {
            "points": [
                [round(x, 4), round(y, 4)] for x, y in list(rect.exterior.coords)[:-1]
            ],
            "holes": [],
            "kind": "placement-unverified",
            "note": (
                "Строение 2. Примерная привязка по контуру здания, без натурного обмера."
                if level
                else "Нижний переход. Длина пролёта и положение относительно улицы приблизительны."
            ),
        }
    ]
