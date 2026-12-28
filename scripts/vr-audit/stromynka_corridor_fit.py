"""Administrative corridor, Stromynka-029 to 032. No photographs required.

World X is positive toward the even room numbers. Z increases towards the
main stair. Axial priors come from the side walls and entrance marks of
area 36 in the third-floor plan. Indices along the corridor skip bays
that were not observed. Heights and longitudinal offsets are estimates.
Frame = yaw, pitch, horizontal FOV in degrees and square size in pixels.
None marks an equirectangular view at 1400 x 700. a/w are pier face and
wall corners, arch = soffit, d = door, end = glazed opening, e/w = side,
n/s = end of the pier, b/t = bottom/top, m = top of the wood panelling.
"""

import numpy as np
from bundle import angular_fit
from d313_fit import image_ray
from rotation import rotation

centres = [
    3.823,
    -0.09,
    -3.831,
    -7.548,
    -11.615,
    -15.388,
    -19.302,
    -23.448,
    -27.258,
    -31.239,
    -35.173,
    -38.894,
    -42.839,
    -46.69,
    -51.197,
    -54.818,
    -58.397,
]
doors = {
    "306": (1, -13.962),
    "307a": (-1, -13.37),
    "309": (-1, -25.23),
    "311": (-1, -32.935),
    "312": (1, -40.442),
    "313": (-1, -37.077),
    "315": (-1, -40.652),
    "305a": (-1, -5.56),
    "304": (1, -6.487),
    "314": (1, -45.562),
    "317": (-1, -45.075),
}
oP = dict(
    W=(3.32, 0.27),
    p=(0.308, 0.115),
    r=(0.33, 0.096),
    H=(3.03, 0.22),
    J=(2.4, 0.175),
    tip=(0.14, 0.095),
    h=(2.11, 0.082),
    d=(0.963, 0.06),
    belt=(1.197, 0.12),
    x=(-0.748, 0.7),
    z=(3.94, 15),
    w=(1.24, 0.148),
    t=(2.109, 0.097),
)
oP["thin"] = (0.255, 0.122)
oP.update(
    {
        "a" + str(i): (c, 1.28)
        for i, c in enumerate(centres)
        if i in (2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 14)
    }
)
oP.update({"d" + str(i): (c, 0.52) for i, (_, c) in doors.items()})
oC = {
    29: [0, -13.864, 1.56, 105],
    30: [0, -25.267, 1.56, 196],
    31: [0.018, -33.07, 1.56, 152],
    32: [-0.012, -40.2, 1.553, 242.6],
}


def lab(W, p, r, H, J, tip, h, d, belt, x, z, w, t, **pars):
    pts = {}

    def post(n, X, Y, top):
        for j, k in [("b", 0.0), ("t", top), ("m", belt)]:
            pts[n + j] = (X, Y, k)

    for i, c in enumerate(centres):
        if "a" + str(i) not in pars:
            continue
        for e, s in [("e", 1), ("w", -1)]:
            for side, sgn in [("n", -1), ("s", 1)]:
                post(
                    f"a{i}{e}{side}",
                    s * (W / 2 - (pars["thin"] if i in (6, 13) else p)),
                    pars["a" + str(i)] + sgn * r,
                    H,
                )
                pts[f"arch{i}{e}{side}t"] = (
                    s * (W / 2 - p),
                    pars["a" + str(i)] + sgn * tip,
                    H,
                )
                pts[f"arch{i}{e}{side}b"] = (
                    s * (W / 2 - p),
                    pars["a" + str(i)] + sgn * tip,
                    J,
                )
                post(f"w{i}{e}{side}", s * (W / 2), pars["a" + str(i)] + sgn * r, H)
    for i, (side, _) in doors.items():
        for end, sgn in [("n", -1), ("s", 1)]:
            post(f"d{i}{end}", side * W / 2, pars["d" + str(i)] + sgn * d / 2, h)
    for i, s in [("L", 1), ("R", -1)]:
        post("end" + i, x + s * w / 2, z, t)
    return pts


frames = [
    [
        29,
        None,
        {
            "d306nt": (181, 295),
            "d306st": (298, 288),
            "d306nb": (181, 501),
            "d306sb": (299, 517),
            "d307ast": (1001, 285),
            "d307ant": (1117, 295),
            "d307asb": (1001, 527),
            "d307anb": (1117, 501),
            "a4enb": (533, 466),
            "a4wnb": (745, 470),
            "a4enm": (533, 384),
            "a4wnm": (745, 384),
            "a5esb": (125, 510),
            "a5wsb": (1172, 513),
            "a5esm": (125, 401),
            "a5wsm": (1172, 403),
        },
    ],
    [
        29,
        [-15, 0, 32, 948],
        {
            "endLt": (494, 444),
            "endRt": (605, 444),
            "endLb": (493, 649),
            "endRb": (605, 649),
            "endLm": (493, 529),
            "endRm": (605, 529),
            "a2enb": (300, 710),
            "a2wnb": (650, 711),
        },
    ],
    [
        29,
        [-15, -4, 71, 946],
        {
            "a4enb": (135, 845),
            "a4wnb": (797, 856),
            "a4enm": (135, 540),
            "a4wnm": (797, 541),
            "a3enb": (352, 580),
            "a3wnb": (593, 582),
            "a3enm": (351, 469),
            "a3wnm": (592, 472),
            "a2enb": (399, 520),
            "a2wnb": (549, 520),
            "d304nt": (278, 376),
            "d304st": (311, 387),
            "d304nb": (278, 612),
            "d304sb": (311, 593),
            "d305ast": (635, 387),
            "d305ant": (663, 380),
            "d305asb": (635, 595),
            "d305anb": (663, 611),
        },
    ],
    [
        30,
        None,
        {
            "d309st": (500, 297),
            "d309nt": (611, 286),
            "d309sb": (500, 506),
            "d309nb": (611, 530),
            "a7enb": (109, 509),
            "a7wnb": (470, 518),
            "a7enm": (109, 397),
            "a7wnm": (470, 400),
        },
    ],
    [
        30,
        [-105, 0, 20, 929],
        {
            "endLt": (499, 389),
            "endRt": (599, 389),
            "endLb": (500, 560),
            "endRb": (599, 560),
            "endLm": (500, 462),
            "endRm": (599, 462),
        },
    ],
    [
        31,
        None,
        {
            "d311st": (749, 273),
            "d311nt": (857, 271),
            "d311sb": (749, 497),
            "d311nb": (857, 498),
            "a9enb": (360, 455),
            "a9wnb": (571, 451),
            "a9enm": (360, 369),
            "a9wnm": (571, 368),
            "a10wsb": (1030, 459),
            "a10esb": (1265, 468),
            "a10wsm": (1030, 370),
            "a10esm": (1265, 372),
        },
    ],
    [
        31,
        [-62, 0, 11, 549],
        {
            "endLt": (274, 204),
            "endRt": (361, 204),
            "endLb": (272, 362),
            "endRb": (362, 362),
            "endLm": (272, 271),
            "endRm": (361, 271),
        },
    ],
    [
        32,
        None,
        {
            "d312nt": (1014, 300),
            "d312st": (1132, 287),
            "d312nb": (1014, 502),
            "d312sb": (1132, 533),
        },
    ],
    [
        30,
        [74, -6, 105, 770],
        {
            "a9wsb": (312, 472),
            "a9esb": (497, 472),
            "a9wsm": (310, 390),
            "a9esm": (496, 390),
            "a10wsb": (350, 408),
            "a10esb": (446, 408),
            "a10wsm": (350, 369),
            "a10esm": (446, 370),
        },
    ],
    [
        32,
        [-152, -6, 105, 770],
        {
            "a10enb": (278, 501),
            "a10wnb": (518, 502),
            "a10enm": (274, 398),
            "a10wnm": (521, 397),
            "d313st": (605, 293),
            "d313nt": (747, 259),
            "d313sb": (599, 535),
            "d313nb": (696, 612),
        },
    ],
    [
        32,
        [28, -6, 105, 770],
        {
            "a13wsb": (265, 467),
            "a13esb": (472, 470),
            "a13wsm": (262, 389),
            "a13esm": (475, 389),
            "a14wsb": (320, 421),
            "a14esb": (423, 421),
            "a14wsm": (318, 365),
            "a14esm": (423, 365),
            "d315nt": (201, 314),
            "d315nb": (209, 506),
        },
    ],
    [
        32,
        [28, -5, 121, 920],
        {
            "a12wnb": (279, 632),
            "a12enb": (590, 635),
            "a12wnm": (272, 502),
            "a12enm": (599, 498),
            "a12esb": (664, 738),
            "a12esm": (683, 531),
            "w12esb": (732, 740),
            "w12esm": (753, 529),
        },
    ],
    [
        30,
        [-106, -6, 72, 880],
        {
            "a6enb": (220, 607),
            "a6wnb": (675, 612),
            "a6enm": (213, 430),
            "a6wnm": (683, 435),
            "a5enb": (326, 519),
            "a5wnb": (576, 522),
            "a5enm": (324, 407),
            "a5wnm": (582, 407),
        },
    ],
    [
        32,
        [-151, 0, 9, 828],
        {
            "endLt": (340, 338),
            "endRt": (473, 338),
            "endLb": (339, 577),
            "endRb": (477, 577),
            "endLm": (339, 438),
            "endRm": (477, 438),
        },
    ],
    [
        29,
        [-15, 8, 105, 836],
        {
            "arch4ent": (266, 352),
            "arch4wnt": (571, 352),
            "arch4enb": (266, 404),
            "arch4wnb": (571, 404),
        },
    ],
    [
        31,
        [-62, 7, 111, 776],
        {
            "arch9ent": (270, 301),
            "arch9wnt": (520, 301),
            "arch9enb": (274, 353),
            "arch9wnb": (520, 354),
        },
    ],
    [
        31,
        [117, 8, 115, 836],
        {
            "arch10wst": (269, 326),
            "arch10est": (550, 326),
            "arch10wsb": (269, 387),
            "arch10esb": (549, 387),
        },
    ],
    [
        32,
        [85, 3, 111, 752],
        {
            "a12est": (305, 240),
            "a12esm": (302, 462),
            "a12esb": (299, 668),
            "w12esm": (338, 452),
            "w12esb": (337, 618),
            "w12est": (343, 265),
            "arch12est": (284, 253),
            "arch12esb": (284, 325),
            "d312nt": (356, 330),
            "d312nb": (352, 630),
            "d312st": (500, 305),
        },
    ],
    [
        32,
        [-106, -6, 78, 798],
        {
            "d313st": (310, 266),
            "d313nt": (432, 245),
            "d313sb": (310, 578),
            "d313nb": (432, 650),
            "a10wnb": (218, 586),
            "w10wnb": (277, 561),
            "a10wnm": (213, 411),
            "w10wnm": (273, 402),
            "arch10wnb": (195, 275),
        },
    ],
    [
        30,
        [-106, 8, 105, 786],
        {
            "arch7enb": (138, 338),
            "arch7wnb": (656, 330),
            "arch7ent": (148, 232),
            "arch7wnt": (648, 219),
            "a7ent": (91, 200),
        },
    ],
    [30, [74, -6, 105, 770], {"arch9wsb": (308, 326), "arch9esb": (497, 326)}],
    [
        32,
        [-5, -2, 65, 825],
        {
            "d315nt": (432, 311),
            "d315nb": (430, 664),
            "arch12wsb": (268, 243),
            "a13wsb": (526, 624),
            "a13wsm": (528, 453),
            "d317st": (561, 345),
            "d317nt": (599, 352),
            "d317sb": (561, 579),
            "d317nb": (596, 552),
            "a14wsb": (646, 548),
            "a14wsm": (648, 435),
        },
    ],
    [
        32,
        [27, 0, 56, 899],
        {
            "a13wsb": (110, 782),
            "a13esb": (722, 788),
            "a13wsm": (109, 544),
            "a13esm": (723, 553),
            "a14wsb": (280, 645),
            "a14esb": (582, 650),
            "a14wsm": (279, 507),
            "a14esm": (581, 512),
            "d317st": (161, 387),
            "d317nt": (207, 401),
            "d317sb": (161, 698),
            "d317nb": (206, 665),
            "d314st": (698, 387),
            "d314nt": (652, 399),
            "d314sb": (697, 725),
            "d314nb": (652, 689),
        },
    ],
    [
        32,
        [-148, 0, 91, 710],
        {
            "arch10ent": (201, 245),
            "arch10wnt": (481, 245),
            "arch10enb": (201, 304),
            "arch10wnb": (481, 304),
            "a10enb": (194, 549),
            "a10wnb": (489, 547),
            "a10enm": (193, 406),
            "a10wnm": (488, 404),
        },
    ],
    [
        29,
        [166, 11, 106, 740],
        {
            "arch5wst": (152, 244),
            "arch5est": (596, 243),
            "arch5wsb": (143, 335),
            "arch5esb": (608, 329),
        },
    ],
    [
        31,
        [-152, 1, 126, 822],
        {
            "w10esb": (106, 618),
            "w9enb": (751, 610),
            "w10esm": (106, 450),
            "w9enm": (748, 445),
        },
    ],
    [
        30,
        [76, 10, 49, 870],
        {
            "arch9wst": (151, 384),
            "arch9est": (753, 380),
            "arch9wsb": (152, 510),
            "arch9esb": (748, 504),
        },
    ],
    [
        31,
        [117, -3, 72, 834],
        {
            "a12wsb": (303, 504),
            "a12esb": (511, 504),
            "a12wst": (301, 295),
            "a12est": (510, 294),
            "a12wsm": (301, 401),
            "a12esm": (511, 401),
            "d313nt": (173, 303),
            "d313nb": (176, 578),
            "d312st": (570, 328),
            "d312sb": (568, 519),
            "d312nt": (550, 339),
            "d312nb": (548, 508),
            "a14wsb": (359, 448),
            "a14esb": (478, 446),
        },
    ],
]

oM = {i: [] for i in oC}
for view, frame, marks in frames:
    for name, uv in marks.items():
        if not frame:
            x, y = uv
            oM[view].append((name, x, y, 1400))
            continue
        a, b, c = image_ray(uv, frame)
        x = (np.arctan2(b, a) * 800 / np.pi + 799.5) % 1600
        y = 399.5 - np.arctan2(c, np.hypot(a, b)) * 800 / np.pi
        oM[view].append((name, x, y, 1600))


# Combine repeated markings of the same feature in a single camera.
# These improve the reading of a jamb, not the independent view count.
def distinct(markings):
    from bundle import ray

    merged = {}
    for i, marks in markings.items():
        by_feature = {}
        for name, x, y, w in marks:
            by_feature.setdefault(name, []).append(ray(x, y, w))
        merged[i] = []
        for name, group in by_feature.items():
            a, b, c = np.mean(group, axis=0)
            x = (np.arctan2(b, a) * 800 / np.pi + 799.5) % 1600
            y = 399.5 - np.arctan2(c, np.hypot(a, b)) * 800 / np.pi
            merged[i].append((name, x, y, 1600))
    return merged


def solve(data, factor=1):
    priors = {
        k: (x, s * factor if k.startswith(("d3", "a")) else s)
        for k, (x, s) in oP.items()
    }
    pars, poses, residuals = angular_fit(priors, oC, data, lab, width=1600, noise=0.006)
    return pars, poses, np.concatenate(list(residuals.values()))


def run(stress=False):
    data = distinct(oM)
    result, cams, errors = solve(data)
    print(
        "Measurements:",
        sum(map(len, oM.values())),
        "unique view + feature:",
        len(errors),
    )
    print(
        "Angular errors in degrees, median/p90/max",
        np.percentile(errors, [50, 90, 100]).round(3),
    )
    print(
        {
            k: round(float(n), 3)
            for k, n in result.items()
            if not k.startswith("a")
            or k in {f"a{i}" for i in [2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 14]}
        }
    )
    for i, c in cams.items():
        print(i, c.round(2))

    def check(p):
        assert 1.94 < p["d312"] - p["d315"] < 2.66
        assert p["d315"] < p["a12"] < p["d312"]
        assert abs(p["d306"] - p["d307a"]) < 0.32
        assert abs(p["d304"] - p["d305a"]) < 0.39
        assert p["a10"] < p["d311"] < p["a9"]
        assert p["thin"] < p["p"] and p["H"] > p["J"] > 2

    check(result)
    assert np.median(errors) < 0.62 and np.percentile(errors, 90) < 1.55
    if not stress:
        return
    for factor, omit in [
        (0.5, None),
        (2, None),
        (1, None),
        (1, 29),
        (1, 30),
        (1, 31),
        (1, 32),
    ]:
        subset = {
            i: [
                m
                for m in r
                if not (
                    m[0].startswith("end")
                    and (omit is None and factor == 1 or i == omit)
                )
            ]
            for i, r in data.items()
        }
        p, _, e = solve(subset, factor)
        check(p)
        print(
            f"scale {factor}, exclude end door in {omit or ('all' if factor==1 else 'none')}, gap {p['d312']-p['d315']:.2f} m, end z {p['z']:.2f} m, median {np.median(e):.2f} deg"
        )


if __name__ == "__main__":
    import sys

    run("--stress" in sys.argv)
