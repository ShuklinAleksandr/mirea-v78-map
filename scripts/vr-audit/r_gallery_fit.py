"""Cross-register the six gallery views in ИТХТ 80–85.
Origin is the inner corner of the Р-117 block where the corridor widens.
+X points back towards Р-104, +Z to the portrait frames at the Р-105 side.
Use the same axes as the plan, not geographic directions. All marks use
equirectangular pixel centres for an image 1600 pixels wide.
"""

import numpy as np
from bundle import angular_fit, preview

rP = dict(
    s=(1.87, 0.28),
    n=(2.36, 0.41),
    east=(6.55, 0.94),
    west=(10.61, 1.66),
    end=(5.28, 0.97),
    cut=(0.15, 0.22),
    crown=(2.84, 0.3),
    head=(2.08, 0.085),
    x104=(5.32, 0.81),
    w104=(0.9, 0.13),
    x105=(2.2, 0.41),
    w105=(1.45, 0.24),
    x116=(1.59, 0.48),
    w116=(0.93, 0.11),
    x117=(3.66, 0.58),
    w117=(0.93, 0.11),
    x106=(1.60, 0.53),
    w106=(0.9, 0.15),
    z107=(0.92, 0.26),
    w107=(0.92, 0.14),
    plaqueStart=(0.34, 0.4),
    plaqueEnd=(2.35, 0.55),
    plaqueBase=(0.77, 0.16),
    plaqueHeight=(2.13, 0.14),
    portraitStart=(3.5, 0.91),
    portraitEnd=(9.44, 1.4),
    frameHeight=(1.82, 0.15),
    frameBase=(1.34, 0.12),
    boardInset=(1.14, 0.31),
    boardLeft=(0.67, 0.28),
)


def corridor(
    s,
    n,
    east,
    west,
    end,
    cut,
    crown,
    head,
    x104,
    w104,
    x105,
    w105,
    x116,
    w116,
    x117,
    w117,
    x106,
    w106,
    z107,
    w107,
    plaqueStart,
    plaqueEnd,
    plaqueBase,
    plaqueHeight,
    portraitStart,
    portraitEnd,
    frameHeight,
    frameBase,
    boardInset,
    boardLeft,
):
    d = {}

    def mark(k, x, z, y=0):
        d[k] = np.array([x, z, y])

    def wall(k, x, z):
        mark(k, x, z)
        mark(k + "h", x, z, crown)

    def door(k, x, z, w, vertical=False):
        dx, dz = (0, w / 2) if vertical else (w / 2, 0)
        for a, t in enumerate([-1, 1]):
            mark(k + str(a), x + dx * t, z + dz * t)
            mark(k + str(a) + "h", x + dx * t, z + dz * t, head)

    wall("e", east, s)
    wall("corner", 0, 0)
    wall("elbow", east - 1.6, 0)
    wall("w", -west, -cut)
    wall("nw", -west, -n)
    wall("end", -west - end, s)
    door("a", x104, s, w104)
    door("b", x105, s, w105)
    door("c", -x116, -n, w116)
    door("d", x117, 0, w117)
    door("f", -west - x106, s, w106)
    door("g", -west - end, z107, w107, True)
    for name, x in [("p0", -plaqueStart), ("p1", -plaqueEnd)]:
        mark(name, x, s - 0.017, plaqueBase)
        mark(name + "h", x, s - 0.017, plaqueHeight)
    for name, x in [("r0", -portraitStart), ("r1", -portraitEnd)]:
        mark(name, x, s - 0.055, frameBase)
        mark(name + "h", x, s - 0.055, frameHeight)
    wall("h1", -boardInset, -n + boardLeft)
    wall("h2", -boardInset, -n)
    return d


rC = {
    80: [3.8, 0.96, 1.5, 20],
    81: [-0.49, 1.28, 1.52, -74],
    82: [-5.3, 0.57, 1.52, 52],
    83: [-0.56, -0.39, 1.54, 51],
    84: [-7.5, 0.68, 1.5, 54],
    85: [-10.0, 0.62, 1.52, 52],
}
rM = {
    80: [
        ("d0", 273, 656),
        ("d1", 481, 626),
        ("d0h", 273, 285),
        ("d1h", 481, 311),
        ("elbow", 584, 562),
        ("elbowh", 584, 303),
        ("e", 774, 497),
        ("eh", 774, 349),
        ("a1", 780, 504),
        ("a0", 803, 531),
        ("a1h", 780, 366),
        ("a0h", 803, 357),
        ("b1", 1170, 651),
        ("b0", 1376, 562),
        ("b1h", 1170, 282),
        ("b0h", 1376, 335),
        ("p0h", 1437, 352),
        ("p0", 1437, 442),
        ("p1h", 1462, 361),
        ("p1", 1462, 432),
        ("corner", 1575, 495),
        ("cornerh", 1575, 352),
    ],
    81: [
        ("p1", 164, 523),
        ("p1h", 164, 266),
        ("c0", 616, 483),
        ("c0h", 616, 369),
        ("c1", 664, 489),
        ("c1h", 664, 367),
        ("h1", 663, 508),
        ("h1h", 663, 337),
        ("corner", 829, 626),
        ("cornerh", 829, 255),
        ("d0", 1050, 484),
        ("d1", 1064, 471),
        ("d0h", 1050, 378),
        ("d1h", 1064, 382),
        ("e", 1149, 450),
        ("eh", 1149, 374),
        ("b0", 1194, 528),
        ("b1", 1169, 496),
        ("b0h", 1194, 357),
        ("b1h", 1169, 370),
        ("p0h", 1291, 270),
        ("p0", 1291, 528),
    ],
    82: [
        ("c0", 345, 480),
        ("c1", 381, 472),
        ("c0h", 345, 370),
        ("c1h", 381, 375),
        ("h2", 382, 470),
        ("h1", 421, 478),
        ("h1h", 421, 355),
        ("corner", 541, 471),
        ("cornerh", 541, 359),
        ("e", 600, 430),
        ("eh", 600, 380),
        ("end", 1345, 432),
        ("w", 1400, 453),
        ("wh", 1400, 362),
        ("r0h", 746, 344),
        ("r1h", 1304, 375),
        ("p0h", 629, 374),
        ("p1h", 658, 365),
        ("nw", 1499, 450),
        ("nwh", 1499, 365),
    ],
    83: [
        ("c0", 41, 534),
        ("c1", 132, 549),
        ("c0h", 41, 349),
        ("c1h", 132, 343),
        ("b0", 750, 491),
        ("b1h", 715, 377),
        ("b0h", 750, 372),
        ("h1", 132, 618),
        ("h1h", 132, 258),
        ("corner", 718, 638),
        ("cornerh", 717, 239),
        ("p0", 850, 455),
        ("p1", 1029, 466),
        ("p0h", 850, 345),
        ("p1h", 1029, 339),
        ("r0h", 1183, 370),
        ("r1h", 1310, 384),
        ("w", 1364, 436),
        ("nw", 1433, 435),
    ],
    84: [
        ("c0", 396, 461),
        ("c1", 417, 456),
        ("c0h", 396, 378),
        ("c1h", 417, 381),
        ("h1", 450, 455),
        ("h1h", 450, 370),
        ("corner", 539, 450),
        ("cornerh", 539, 363),
        ("w", 1409, 480),
        ("wh", 1409, 348),
        ("r0h", 640, 365),
        ("r1h", 1262, 356),
        ("p0h", 600, 377),
        ("p1h", 612, 374),
        ("nw", 1538, 467),
        ("nwh", 1538, 355),
        ("g0", 1368, 438),
        ("g0h", 1368, 388),
        ("g1", 1343, 438),
        ("g1h", 1343, 388),
    ],
    85: [
        ("r0h", 624, 379),
        ("r1h", 1150, 328),
        ("p0h", 600, 384),
        ("p1h", 612, 380),
        ("nw", 51, 493),
        ("nwh", 51, 347),
        ("c0", 450, 450),
        ("c1", 464, 448),
        ("c0h", 450, 382),
        ("c1h", 464, 385),
        ("h1", 490, 443),
        ("h1h", 490, 379),
        ("corner", 551, 438),
        ("cornerh", 551, 375),
        ("w", 1467, 544),
        ("wh", 1467, 314),
        ("g0", 1384, 448),
        ("g0h", 1384, 384),
        ("g1", 1352, 447),
        ("g1h", 1352, 384),
        ("f0", 1334, 456),
        ("f1", 1326, 459),
        ("f0h", 1334, 384),
        ("f1h", 1326, 381),
    ],
}

# Lower edge of the inset panel. Tessellate a slender curved face in
# front of the straight, original corner. Geometry behind it is unknown.
panel_base = [
    (132, 618),
    (200, 642),
    (300, 660),
    (400, 672),
    (480, 676),
    (540, 673),
    (600, 668),
    (650, 659),
    (700, 648),
    (718, 638),
]


def panel_depth(p, c):
    from rotation import rotation
    from bundle import ray

    corner = corridor(**p)["h1"][:2]
    v = -corner
    norm = np.array([v[1], -v[0]]) / np.linalg.norm(v)
    points = []
    for x, y in panel_base:
        d = rotation(c[3:]) @ ray(x, y, 1600)
        pt = (c[:3] + d * (-c[2] / d[2]))[:2]
        t = (pt - corner) @ v / (v @ v)
        points.append([4 * t * (1 - t), (pt - corner) @ norm])
    a, b = np.array(points).T
    sagitta = (a @ b) / (a @ a)
    return sagitta, np.max(np.abs(b - a * sagitta))


def fit(omit=None):
    p, c, d = angular_fit(rP, rC, rM, corridor, omit=omit, width=1600)
    out = np.concatenate(list(d.values()))
    a, b = 6.39 / p["east"], 10.14 / p["west"]
    values = dict(
        x105=p["x105"] * a,
        width105=p["w105"] * a,
        x117=p["x117"] * a,
        x116=p["x116"] * b,
        x104=p["x104"] * a,
        side=p["x106"] * 4.92 / p["end"],
        plaqueStart=p["plaqueStart"] * b,
        plaqueEnd=p["plaqueEnd"] * b,
        portraitStart=p["portraitStart"] * b,
        portraitEnd=p["portraitEnd"] * b,
        inset=p["boardInset"] * b,
        turn=p["boardLeft"] * 2.28 / p["n"],
    )
    if omit is None:
        sagitta, residual = panel_depth(p, c[83])
        values.update(sag=sagitta, curvatureError=residual)
    return out, values, c


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    d, v, cams = fit()
    print(len(d), "rays, degrees P50/P90/max", np.percentile(d, [50, 90, 100]).round(3))
    print({k: round(float(n), 3) for k, n in v.items()})
    if args.check:
        assert (
            len(d) == 127
            and np.median(d) < 0.53
            and np.percentile(d, 90) < 1.25
            and d.max() < 3.35
        )
        assert abs(v["x105"] - 2.47) < 0.02 and abs(v["width105"] - 1.25) < 0.02
        assert abs(v["x116"] - 1.68) < 0.02 and abs(v["x117"] - 3.54) < 0.13
        assert abs(v["inset"] - 1.12) < 0.02 and abs(v["turn"] - 0.71) < 0.04
        assert 0.23 < v["sag"] < 0.31 and v["curvatureError"] < 0.08
        # The uncertain side door at the far end is *not* on its registered
        # partition. Do not silently relocate it to the other Р-106 room.
        assert v["side"] > 2.93
        for i in cams:
            _, q, _ = fit(i)
            assert abs(q["x105"] - v["x105"]) < 0.075
            assert abs(q["x116"] - v["x116"]) < 0.065
    else:
        preview(rP, rC, rM, corridor, width=1600)
