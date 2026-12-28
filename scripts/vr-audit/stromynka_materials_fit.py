"""Room checks on Stromynka. The local z direction runs from the door
to the windows. The u coordinate (first coordinate) increases to the right
when facing out of the room. All input bearings are from rectilinear views
at the listed angles or 1400x700 equirectangular derivatives. The lights
and wall corners are independent of the jambs and guide the camera pose.
"""

import numpy as np
from bundle import angular_fit
from stromynka_instruments_fit import controls


def model(W, D, H, width, height, centre, lu, lv, spread, step, offset):
    p = {}
    for i, k in enumerate([-1, 1]):
        p[f"c{i}"] = [W * i, offset * (1 - i), H]
        p[f"f{i}"] = [W * i, D, H]
        p[f"d{i}"] = [centre + k * width / 2, 0, height]
        p[f"b{i}"] = [centre + k * width / 2, 0, 0.026]
        for j, m in enumerate([-1, 1]):
            p[f"l{i}{j}"] = [lu + k * spread / 2, lv + m * step / 2, H - 0.031]
    return p


def mark(yaw, fov, pts, *views, eq=None):
    sky = dict(zip(["c0", "c1", "f0", "f1", "l00", "l10", "l01", "l11"], pts))
    rays = controls((yaw, 90, fov, 386, {k: v for k, v in sky.items() if v}), *views)
    if eq:
        rays.extend((k, *v, 1400) for k, v in eq.items())
    return rays


marks = {
    13: mark(
        -85,
        158,
        [
            (218, 85),
            (74, 96),
            (234, 270),
            (81, 279),
            (189, 123),
            (105, 129),
            (195, 235),
            (110, 241),
        ],
        (
            97,
            5,
            111,
            385,
            dict(d0=(180, 184), d1=(207, 184), b0=(181, 247), b1=(207, 247)),
        ),
    ),
    14: mark(
        -50,
        159,
        [
            (291, 93),
            (150, 84),
            (282, 267),
            (144, 258),
            (263, 126),
            (181, 121),
            (256, 231),
            (178, 228),
        ],
        (96, 0, 110, 379, dict(d0=(177, 174), d1=(195, 173))),
    ),
    15: mark(
        156,
        160,
        [
            (245, 29),
            (119, 36),
            (259, 278),
            (128, 281),
            (224, 88),
            (153, 90),
            (229, 229),
            (158, 232),
        ],
        (-21, 0, 75, 404, dict(d0=(151, 182), d1=(199, 182), b0=(151, 293))),
        eq=dict(f0=(52, 281), f1=(1173, 281)),
    ),
    10: mark(
        -24,
        160,
        [
            (241, 166),
            (139, 167),
            (240, 340),
            (143, 343),
            (202, 201),
            (176, 202),
            (204, 307),
            (176, 309),
        ],
        (
            160,
            -20,
            113,
            402,
            dict(d0=(142, 50), d1=(266, 56), b0=(165, 289), b1=(235, 284)),
        ),
    ),
    11: mark(
        -30,
        157,
        [
            (216, 78),
            (98, 82),
            (223, 288),
            (111, 293),
            (176, 122),
            (142, 122),
            (183, 248),
            (150, 251),
        ],
        (168, 0, 85, 402, dict(d0=(172, 172), d1=(214, 173), b0=(170, 278))),
    ),
    12: mark(
        -80,
        158,
        [
            (262, 78),
            (158, 73),
            (262, 268),
            (161, 271),
            (226, 111),
            (197, 111),
            (227, 231),
            (196, 231),
        ],
        (92, 0, 76, 402, dict(d0=(172, 167), d1=(215, 166), b1=(215, 274))),
    ),
    26: mark(
        81,
        161,
        [
            (218, 151),
            (48, 159),
            (236, 335),
            (59, 349),
            (195, 192),
            (93, 198),
            (204, 290),
            (103, 299),
        ],
        (-87, -2, 75, 376, dict(d0=(94, 67), d1=(243, 78))),
    ),
    27: mark(
        189,
        158,
        [
            (343, 125),
            (158, 121),
            (334, 351),
            (138, 335),
            (316, 174),
            (196, 169),
            (310, 294),
            (187, 283),
        ],
        (-51, -1, 96, 399, dict(d0=(189, 172), d1=(212, 166))),
    ),
    28: mark(
        193,
        161,
        [
            (315, 44),
            (142, 48),
            (319, 239),
            (146, 240),
            (282, 90),
            (182, 93),
            (287, 189),
            (186, 190),
        ],
        (-11, 0, 98, 343, dict(d0=(145, 154), d1=(165, 153))),
    ),
    59: mark(
        -175,
        163,
        [
            (242, 176),
            (163, 158),
            (240, 326),
            (151, 327),
            (216, 209),
            (189, 207),
            (210, 297),
            (183, 296),
        ],
        (18, -9, 91, 402, dict(d1=(271, 117), b1=(248, 349))),
    ),
    60: mark(
        180,
        158,
        [
            (241, 91),
            (120, 80),
            (241, 279),
            (139, 282),
            (201, 139),
            (166, 140),
            (207, 243),
            (173, 247),
        ],
        (14, 1, 86, 402, dict(d0=(209, 185), d1=(256, 187))),
    ),
    61: mark(
        180,
        163,
        [
            (243, 78),
            (159, 77),
            (246, 226),
            (165, 229),
            (215, 113),
            (187, 116),
            (218, 198),
            (192, 200),
        ],
        (9, 0, 73, 402, dict(d0=(178, 182), d1=(223, 182))),
    ),
}
initial = {
    13: [1.55, 4.35, 1.52, 174],
    14: [2.78, 4.64, 1.49, 141],
    15: [2.24, 4.86, 1.54, 297],
    10: [2.39, 1.23, 1.48, 114],
    11: [1.513, 4.66, 1.48, 119],
    12: [3.114, 4.442, 1.48, 171],
    26: [1.2, 1.438, 1.498, 9],
    27: [4.8, 2.184, 1.48, 265],
    28: [4.58, 5.234, 1.46, 255],
    59: [2.204, 1.73, 1.46, 265],
    60: [1.435, 4.111, 1.47, 270],
    61: [1.45, 5.415, 1.47, 270],
}
rooms = {
    242: (6.819, 7.782, [13, 14], 1.38),
    244: (4.69, 7.786, [15], 1.847),
    358: (4.616, 7.468, [10, 11, 12], 2.228),
    266: (5.852, 6.891, [26, 27, 28], 1.227),
    418: (3.833, 6.341, [59, 60, 61], 3.02),
}


def solve(label, lock=False, omit=None):
    W, D, which, centre = rooms[label]
    priors = dict(
        W=(W, 0.001 if lock else 1.24),
        D=(D, 0.001 if lock else 1.3),
        H=(2.88, 0.278),
        width=(0.892, 0.111),
        height=(2.06, 0.118),
        centre=(centre, 0.98),
        lu=(W * 0.5, 0.733),
        lv=(D * 0.5, 0.731),
        spread=(W * (0.28 if label in [358, 418] else 0.602), 0.58),
        step=(D * 0.582, 0.674),
        offset=(0.38, 0.224) if label == 418 else (0, 0.001),
    )
    return angular_fit(
        priors,
        {i: initial[i] for i in which},
        {i: marks[i] for i in which},
        model,
        omit=omit,
        width=1600,
    )


if __name__ == "__main__":
    for label in rooms:
        for lock in [False, True]:
            p, cams, errors = solve(label, lock)
            e = np.concatenate(list(errors.values()))
            print(
                label,
                len(e),
                "fixed" if lock else "free",
                *[
                    f"{v:.3f}"
                    for v in [
                        np.median(e),
                        np.percentile(e, 90),
                        p["W"],
                        p["D"],
                        p["W"] / p["D"],
                        p["width"],
                        p["centre"] / p["W"],
                        p["H"],
                    ]
                ],
            )
            if not lock:
                for i, err in errors.items():
                    print(
                        i,
                        cams[i].round(2),
                        " ".join(
                            f"{n}:{d:.2f}"
                            for (n, *_), d in zip(marks[i], err)
                            if d > 1.55
                        ),
                    )

        if len(rooms[label][2]) > 1:
            for i in rooms[label][2]:
                p, _, e = solve(label, False, i)
                print(
                    "omitting",
                    i,
                    "W/D",
                    round(p["W"] / p["D"], 3),
                    "centre",
                    round(p["centre"] / p["W"], 3),
                    "90%",
                    round(np.percentile(np.concatenate(list(e.values())), 90), 3),
                )
