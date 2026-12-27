"""Register the continuous lab and its video screen at Г-302."""

import argparse, json
import numpy as np
from source import REPORT, ROOT, read
from bundle import angular_fit

# Equirectangular 1680 × 840. A is the corner beside the brown leaf,
# B the far end of the mural, D the far end of the glazed partition.
# i/j jambs, p1..5 feet, u/v screen edges, g/h frosted door, w/f piers.
# The priors only set an approximate scale and include both door hypotheses.
# Compare dimensionless ratios to the floor after fitting, not during it.

priors = dict(
    width=(5.65, 0.46),
    depth=(12.5, 2),
    height=(2.88, 0.18),
    top=(2.2, 0.15),
    d=(1.0, 0.75),
    w=(0.94, 0.18),
    plane=(0.25, 0.12),
    pitch=(1.16, 0.11),
    first=(2.14, 0.47),
    bottom=(0.67, 0.17),
    gl=(7.85, 0.68),
    gw=(1.01, 0.14),
    front=(0.47, 0.24),
    bay=(3.96, 0.21),
    col=(0.47, 0.12),
    off=(-1.5, 0.9),
    roof=(3.19, 0.25),
    frame=(0.416, 0.119),
    power=(0.096, 0.05),
    inset=(0.05, 0.08),
)
poses = {
    289: [1.21, -0.85, 1.51, 163],
    290: [3.92, -4.32, 1.59, 25],
    291: [4.18, -8.8, 1.5, -18],
    292: [1.66, -7.95, 1.55, 117],
}


def framework(
    width,
    depth,
    height,
    top,
    d,
    w,
    plane,
    pitch,
    first,
    bottom,
    gl,
    gw,
    front,
    bay,
    col,
    off,
    roof,
    frame,
    power,
    inset,
):
    p = {}

    def pair(k, x, z, y=height):
        p[k + "b"] = [x, z, 0]
        p[k + "t"] = [x, z, y]

    pair("A", 0, 0, roof)
    pair("B", width, 0, roof)
    pair("C", width, -depth)
    pair("D", -inset, -depth)
    pair("i", 0, -d + w / 2, top)
    pair("j", 0, -d - w / 2, top)
    pair("s", -inset, -gl)
    pair("g", -inset, -gl - 0.067, top)
    pair("h", -inset, -gl - 0.067 - gw, top)
    for j in range(5):
        p["p" + str(j + 1)] = [plane, -first - j * pitch, 0]
    for k, q in [("u", -frame), ("v", 4 + frame)]:
        z = -first - q * pitch
        p[k + "L"] = [plane + power, z, bottom]
        p[k + "H"] = [plane + power, z, bottom + (4 + 2 * frame) * pitch / 4 * 27 / 16]
    for i in [1, 2, 3]:
        for j in [0, 1]:
            z = -off - bay * (i - 1) + col * (0.5 - j)
            x = width - front
            p[f"w{i}{j}"] = [x, z, roof]
            p[f"f{i}{j}"] = [width, z, roof]
    return p


marks = {
    289: [
        ("Ab", 734, 644),
        ("Bb", 140, 525),
        ("Bt", 140, 354),
        ("ib", 746, 648),
        ("it", 744, 301),
        ("jb", 950, 677),
        ("jt", 950, 273),
        ("p1", 1154, 636),
        ("p2", 1224, 570),
        ("p3", 1261, 530),
        ("p4", 1281, 507),
        ("p5", 1295, 494),
        ("uH", 1145, 211),
        ("uL", 1145, 586),
        ("vH", 1301, 372),
        ("vL", 1301, 463),
        ("w20", 1661, 350),
        ("w21", 1621, 351),
        ("w30", 1500, 376),
        ("w31", 1486, 376),
        ("Dt", 1326, 385),
    ],
    290: [
        ("Bt", 1013, 335),
        ("it", 1343, 386),
        ("jt", 1383, 384),
        ("p1", 1436, 519),
        ("p2", 1497, 526),
        ("p3", 1573, 530),
        ("p4", 1648, 525),
        ("p5", 21, 517),
        ("uH", 1417, 345),
        ("uL", 1416, 479),
        ("vH", 47, 360),
        ("vL", 45, 481),
        ("st", 57, 367),
        ("sb", 57, 503),
        ("gt", 60, 400),
        ("ht", 89, 401),
        ("hb", 89, 493),
        ("Dt", 160, 387),
        ("w20", 941, 226),
        ("w21", 880, 198),
        ("w30", 364, 326),
        ("w31", 351, 336),
        ("f21", 804, 264),
        ("f30", 421, 333),
    ],
    291: [
        ("it", 1471, 403),
        ("jt", 1483, 403),
        ("uL", 1488, 452),
        ("uH", 1489, 381),
        ("vL", 1640, 480),
        ("vH", 1642, 359),
        ("p3", 1543, 492),
        ("p4", 1585, 500),
        ("p5", 1627, 509),
        ("sb", 1675, 514),
        ("st", 1676, 358),
        ("gt", 1679, 396),
        ("gb", 1679, 511),
        ("ht", 54, 396),
        ("hb", 54, 515),
        ("Dt", 223, 369),
        ("w20", 1322, 362),
        ("w30", 1305, 244),
        ("w31", 1295, 206),
        ("f31", 1157, 232),
    ],
    292: [
        ("Ab", 772, 469),
        ("At", 771, 365),
        ("p1", 788, 489),
        ("p2", 802, 504),
        ("p3", 827, 526),
        ("p4", 873, 563),
        ("p5", 951, 603),
        ("uH", 774, 363),
        ("uL", 774, 457),
        ("vH", 973, 242),
        ("vL", 974, 556),
        ("sb", 1074, 627),
        ("st", 1074, 243),
        ("gb", 1082, 616),
        ("gt", 1084, 333),
        ("ht", 1233, 337),
        ("hb", 1230, 611),
        ("Dt", 1449, 347),
        ("w20", 560, 365),
        ("w21", 546, 365),
        ("w30", 366, 335),
        ("w31", 310, 329),
    ],
}

# The technical room has its own longitudinal datum. Separate from
# the lab. Left is the blank white wall, right the racks seen on #293.
technicalPriors = dict(
    depth=(4.8, 0.82),
    top=(2.18, 0.096),
    width=(2.52, 0.38),
    height=(2.9, 0.15),
    dark=(0.93, 0.11),
    glass=(0.95, 0.11),
    step=(0.19, 0.06),
    jamb=(0.125, 0.05),
)
technicalPoses = {293: [0.74, -2.36, 1.56, 206]}


def technical(depth, top, width, height, dark, glass, step, jamb):
    p = {}

    def pair(k, x, z, y=top):
        p[k + "b"] = [x, z, 0]
        p[k + "t"] = [x, z, y]

    pair("a", step + dark, 0)
    pair("b", step, 0)
    pair("c", jamb, -depth)
    pair("d", jamb + glass, -depth)
    pair("f", 0, -depth, height)
    pair("s", width, -depth, height)
    pair("t", 0, -0.153, height)
    return p


technicalMarks = {
    293: [
        ("at", 218, 359),
        ("ab", 218, 592),
        ("bt", 332, 359),
        ("bb", 332, 591),
        ("ct", 1073, 346),
        ("cb", 1073, 583),
        ("dt", 1196, 347),
        ("db", 1196, 583),
        ("ft", 1068, 273),
        ("fb", 1068, 582),
        ("st", 1300, 306),
        ("tt", 361, 317),
        ("tb", 361, 612),
    ]
}


def estimates():
    raw = read(ROOT / "public/data/campuses/v-78/v-78-floor2.json")
    areas = {p["id"].split("-")[-1]: np.array(p["points"]) for p in raw["polygons"]}
    far, near = areas["a3c"], areas["a3z"]
    assert np.array_equal(far[[0, -1]], near[[2, 3]])

    def candidate(name, start, finish, n):
        d = next(d for d in raw["doors"] if d["id"] == raw["id"] + "-door-" + str(n))
        w = np.linalg.norm(start - finish)
        L = np.linalg.norm(start - far[2])
        offset = np.linalg.norm(start - np.mean([d["a"], d["b"]], axis=0))
        return dict(
            area=name,
            door=d["id"],
            aspect=round(float(L / w), 3),
            jambCenterPerWidth=round(float(offset / w), 3),
            width=round(float(w), 3),
            depth=round(float(L), 3),
            doorCenter=round(float(offset), 3),
        )

    def ratios(model):
        return dict(
            aspect=round(float(model["depth"] / model["width"]), 3),
            jambCenterPerWidth=round(float(model["d"] / model["width"]), 3),
        )

    def fit(*args):
        p, cams, errors = angular_fit(*args)
        result = {}
        for i, arr in errors.items():
            result[f"mirea-{i}"] = dict(
                controls=len(arr),
                medianDegrees=round(float(np.median(arr)), 2),
                maxDegrees=round(float(max(arr)), 2),
                pose=cams[i].round(3).tolist(),
            )
        a = np.concatenate(list(errors.values()))
        return (
            dict(
                scenes=result,
                controls=len(a),
                medianDegrees=round(float(np.median(a)), 2),
                maxDegrees=round(float(max(a)), 2),
                estimate={k: round(float(n), 3) for k, n in p.items()},
            ),
            p,
        )

    lab, p = fit(priors, poses, marks, framework)
    tech, _ = fit(technicalPriors, technicalPoses, technicalMarks, technical)
    checks = [
        dict(
            omit=f"mirea-{i}",
            **ratios(angular_fit(priors, poses, marks, framework, omit=i)[0]),
        )
        for i in poses
    ]
    options = [
        candidate("a3c", far[-1], far[0], 257),
        candidate("a3z+a3c", near[0], near[1], 253),
    ]
    for x in [*checks, ratios(p)]:
        for key in ("aspect", "jambCenterPerWidth"):
            assert abs(options[0][key] - x[key]) < abs(options[1][key] - x[key])
    return dict(
        floor=raw["id"],
        status="approximate-plan-registration-not-surveyed",
        lab=lab,
        ratios=ratios(p),
        candidates=options,
        leaveOneViewOut=checks,
        technicalRoomIndependent=tech,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    cfg = parser.parse_args()
    data = estimates()
    target = REPORT / "g302-fit.json"
    if cfg.check:
        assert data == read(target), "control or estimate changed"
    else:
        target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(
        data["lab"]["controls"],
        data["lab"]["medianDegrees"],
        data["lab"]["maxDegrees"],
        data["ratios"],
        data["candidates"],
    )
