"""Stromynka, rooms at the far end of 188. Offline angular constraints.

Coordinate axes: X to page right, Z from teaching wall towards windows, H up.
Use side and doorway priors in metres from the floor and check scale against
the known classroom furniture and verticals. The east/west names follow
the drawing. Room numbers conflict across sources; see stromynka-labs.md.
A frame is [yaw,pitch,FOV,pixels] or None for a 1600 x 800 equirectangular.
d = door, b/c = teaching boards, f = end windows, t = paired tables, q =
side racks, lo/hi = lower and upper noses, s/e/r/w/j/k = handrail posts.
Suffixes b/t denote lower and upper reference points. Run with --stress to
check pose stability when dropping groups of marks, not survey accuracy.
"""

import argparse
import numpy as np
from bundle import angular_fit, ray
from rotation import rotation
from d313_fit import image_ray


def east():
    oP = dict(
        W=(5.74, 0.44),
        D=(11.91, 0.73),
        door=(1.03, 0.51),
        width=(1.25, 0.148),
        top=(2.146, 0.089),
        ceiling=(3.15, 0.42),
        panel=(3.31, 0.92),
        size=(2.02, 0.198),
        ph=(1.2, 0.12),
        base=(0.91, 0.132),
    )
    oP.update(
        dict(
            glass=(1.584, 0.26),
            rails=(1.923, 0.28),
            window=(2.8, 0.47),
            shade=(1.49, 0.24),
            head=(3.209, 0.2),
        )
    )
    oP.update(
        dict(
            desk=(2.88, 0.264),
            run=(1.212, 0.1),
            deep=(0.534, 0.08),
            working=(0.748, 0.052),
            spacing=(1.212, 0.116),
            start=(2.892, 0.35),
        )
    )
    oP.update(
        dict(
            left=(0.89, 0.116),
            rightInset=(0.89, 0.116),
            pitch=(1.563, 0.105),
            west=(1.765, 0.366),
            east=(1.69, 0.359),
            height=(1.95, 0.11),
            delta=(0.44, 0.101),
            bh=(0.769, 0.055),
        )
    )

    def lab(
        left,
        rightInset,
        pitch,
        west,
        east,
        height,
        delta,
        bh,
        desk,
        run,
        deep,
        working,
        spacing,
        start,
        glass,
        rails,
        window,
        shade,
        head,
        W,
        D,
        door,
        width,
        top,
        ceiling,
        panel,
        size,
        ph,
        base,
    ):
        p = {}
        rows = [start + i * spacing for i in range(7)]
        for key, u, v in [("nw", 0, 0), ("ne", W, 0), ("sw", 0, D), ("se", W, D)]:
            p[key + "b"] = [u, v, 0]
            p[key + "t"] = [u, v, ceiling]
        for k, s in enumerate([-1, 1]):
            p[f"d{k}t"] = [door + s * width / 2, 0, top]
            p[f"d{k}b"] = [door + s * width / 2, 0, 0]
            p[f"b{k}t"] = [panel + s * size / 2, 0.055, base + ph]
            p[f"b{k}b"] = [panel + s * size / 2, 0.055, base]
            for j, w in enumerate([1, -1]):
                for name, y in [("b", shade), ("t", head)]:
                    p[f"f{j}{k}{name}"] = [
                        window + w * rails / 2 - s * glass / 2,
                        D - 0.109,
                        y,
                    ]
            for j in range(len(rows)):
                for n, m in enumerate([-1, 1]):
                    p[f"t{j}{n}{k}t"] = [
                        desk + s * run,
                        rows[j] + m * deep / 2,
                        working,
                    ]
                    p[f"t{j}{n}2t"] = [desk, rows[j] + m * deep / 2, working]
            for j in range(8):
                v = [west, east][k] + pitch * j
                u = [left, W - rightInset][k]
                p[f"q{k}{j}b"] = [u, v, bh]
                p[f"q{k}{j}t"] = [u + s * delta, v, height]
        return p

    oC = {67: [2.13, 1.92, 1.54, -40], 68: [2.86, 8.35, 1.54, -45]}
    frames = [
        [
            67,
            None,
            {
                "d0t": (421, 330),
                "d0b": (421, 559),
                "d1t": (578, 308),
                "d1b": (578, 602),
                "b0t": (695, 282),
                "b0b": (695, 500),
                "b1t": (890, 335),
                "b1b": (890, 451),
                "f00b": (1381, 397),
                "f00t": (1381, 354),
                "f01b": (1418, 397),
                "f10b": (1427, 397),
                "q00b": (181, 526),
                "q00t": (192, 339),
                "q10b": (1037, 454),
                "q11b": (1155, 450),
                "q12b": (1237, 435),
                "q10t": (1034, 367),
                "q11t": (1145, 371),
                "q12t": (1223, 376),
            },
        ],
        [
            68,
            None,
            {
                "d0t": (537, 385),
                "d1t": (569, 385),
                "b0t": (592, 381),
                "b0b": (592, 416),
                "b1t": (648, 381),
                "b1b": (648, 417),
                "f00b": (1349, 389),
                "f00t": (1349, 269),
                "f01b": (1455, 389),
                "f01t": (1455, 268),
                "f10b": (1483, 389),
                "f10t": (1483, 276),
                "f11b": (1567, 390),
                "f11t": (1567, 286),
                "nwt": (513, 351),
                "net": (692, 352),
                "q13b": (783, 450),
                "q03b": (420, 451),
                "q04b": (324, 470),
                "q05b": (151, 476),
                "q14b": (900, 474),
                "q15b": (1058, 480),
                "q16b": (1195, 458),
                "q04t": (307, 361),
                "q05t": (163, 358),
                "q07t": (1548, 373),
                "q14t": (897, 360),
                "q15t": (1049, 355),
                "q06t": (24, 370),
                "q16t": (1186, 370),
                "q17t": (1250, 373),
            },
        ],
        [
            67,
            [138, -8, 43, 537],
            {
                "t000t": (442, 504),
                "t010t": (406, 416),
                "t012t": (18, 411),
                "t102t": (79, 349),
                "t112t": (116, 321),
                "t100t": (367, 356),
                "t110t": (359, 325),
                "t200t": (348, 300),
                "t210t": (342, 284),
                "t300t": (335, 271),
                "t302t": (182, 269),
                "t310t": (331, 263),
                "t400t": (319, 253),
                "t401t": (61, 249),
                "t500t": (316, 242),
                "t501t": (96, 239),
                "t600t": (314, 230),
                "t601t": (123, 227),
            },
        ],
        [
            68,
            [-44, -13, 49, 537],
            {
                "t010t": (128, 220),
                "t000t": (144, 210),
                "t011t": (397, 220),
                "t110t": (95, 244),
                "t100t": (121, 231),
                "t111t": (442, 245),
                "t101t": (424, 230),
                "t112t": (268, 247),
                "t210t": (24, 291),
                "t200t": (59, 262),
                "t211t": (502, 292),
                "t212t": (266, 292),
                "t202t": (267, 264),
                "t312t": (270, 401),
                "t302t": (267, 330),
                "t402t": (288, 523),
            },
        ],
        [
            68,
            [134, -27, 64, 488],
            {
                "t611t": (40, 190),
                "t612t": (260, 194),
                "t602t": (258, 247),
                "t512t": (254, 363),
            },
        ],
    ]
    return oP, oC, frames, lab


def middle():
    oP = dict(
        W=(5.88, 0.21),
        D=(11.82, 0.38),
        door=(3.33, 0.75),
        width=(0.98, 0.081),
        top=(2.146, 0.089),
        ceiling=(3.68, 0.44),
        panel=(1.563, 0.51),
        size=(2.02, 0.198),
        ph=(1.20, 0.12),
        base=(0.91, 0.132),
    )
    oP.update(
        dict(
            x=(2.84, 0.85),
            z=(6.79, 0.9),
            theta=(45.0, 9.0),
            depth=(0.304, 0.028),
            rise=(0.155, 0.017),
            upper=(0.153, 0.016),
            second=(0.296, 0.036),
            span=(1.496, 0.153),
            su=(1.47, 0.157),
            ox=(4.44, 0.63),
            oz=(9.317, 0.72),
        )
    )
    oP.update(
        dict(
            rail=(0.78, 0.065),
            post=(0.38, 0.05),
            finish=(1.845, 0.11),
            tail=(0.86, 0.165),
            dog=(0.25, 0.12),
            back=(1.66, 0.25),
            gap=(0.48, 0.174),
            high=(2.05, 0.15),
            ext=(0.25, 0.59),
        )
    )

    def lab(
        rail,
        post,
        finish,
        tail,
        dog,
        back,
        gap,
        high,
        ext,
        x,
        z,
        theta,
        depth,
        rise,
        upper,
        second,
        span,
        su,
        ox,
        oz,
        W,
        D,
        door,
        width,
        top,
        ceiling,
        panel,
        size,
        ph,
        base,
    ):
        p = {}
        for key, u, v in [("nw", 0, 0), ("ne", W, 0), ("sw", 0, D), ("se", W, D)]:
            p[key + "b"] = [u, v, 0]
            p[key + "t"] = [u, v, ceiling]
        for k, s in enumerate([-1, 1]):
            p[f"d{k}t"] = [door + s * width / 2, 0, top]
            p[f"d{k}b"] = [door + s * width / 2, 0, 0]
            p[f"b{k}t"] = [panel + s * size / 2, 0.055, base + ph]
            p[f"b{k}b"] = [panel + s * size / 2, 0.055, base]
        q = np.deg2rad(theta)
        c, s = np.cos(q), np.sin(q)
        for i, side in enumerate([1, -1]):
            for j in range(7):
                d = (j - 1) * depth if j else -0.028
                half = side * (span * 0.5 + (0.031 if not j else 0))
                p[f"lo{i}{j}t"] = [x + c * d + s * half, z + s * d - c * half, j * rise]
            for j in range(6):
                d = max(0, j - 1) * second
                p[f"hi{i}{j}t"] = [ox + side * su * 0.5, oz + d, 6 * rise + j * upper]
            for nm, d, h, b in [
                ("s", post, 2 * rise + rail, 2 * rise),
                ("e", finish, 6 * rise + rail, 6 * rise),
                ("f", 0, rise + rail, 0),
                ("r", finish + tail, 6 * rise + rail, 6 * rise),
            ]:
                half = side * (span * 0.5 + 0.019)
                for suffix, y in [("t", h), ("b", b)]:
                    p[f"{nm}{i}{suffix}"] = [
                        x + c * d + s * half,
                        z + s * d - c * half,
                        y,
                    ]
            for k, d, h, b in [
                ("w", -dog, 0, 0),
                ("j", 0.5 * back - dog, 2.45, 2),
                ("k", back - dog, 5, 5),
                ("m", D + ext - oz, 5, 5),
            ]:
                for suffix, y in [
                    ("t", 6 * rise + h * upper + rail),
                    ("b", 6 * rise + b * upper),
                ]:
                    p[f"{k}{i}{suffix}"] = [ox + side * (su * 0.5 + 0.026), oz + d, y]
        for k, h in [("t", high), ("b", 0)]:
            p["gate" + k] = [ox + gap, D + ext, h + 6 * rise + 5 * upper]
        return p

    oC = {69: [2.74, 4.21, 1.58, 64]}

    frames = [
        [
            69,
            None,
            {
                "nwb": (1549, 477),
                "neb": (282, 477),
                "nwt": (1549, 314),
                "net": (282, 314),
                "d0t": (118, 351),
                "d1t": (184, 352),
                "d0b": (118, 495),
                "d1b": (184, 493),
                "b1t": (99, 351),
                "b1b": (99, 436),
                "b0b": (1590, 432),
                "b0t": (1590, 355),
            },
        ],
        [
            69,
            [16, -8, 57, 1024],
            {
                "lo00t": (484, 905),
                "lo10t": (826, 773),
                "lo01t": (493, 844),
                "lo11t": (817, 729),
                "lo02t": (437, 758),
                "lo12t": (751, 670),
                "lo03t": (387, 688),
                "lo13t": (700, 621),
                "lo04t": (341, 626),
                "lo14t": (652, 575),
                "lo05t": (301, 573),
                "lo15t": (604, 533),
                "lo06t": (262, 527),
                "lo16t": (575, 496),
                "s0t": (417, 514),
                "s0b": (416, 745),
                "f0t": (492, 582),
                "s1t": (748, 477),
                "s1b": (742, 648),
                "f1t": (828, 529),
                "e0t": (231, 332),
                "e0b": (239, 516),
                "e1t": (530, 344),
                "e1b": (537, 488),
                "r0t": (164, 343),
                "r0b": (169, 497),
            },
        ],
        [
            69,
            [12, 0, 35, 834],
            {
                "hi00t": (242, 537),
                "hi10t": (540, 545),
                "hi01t": (271, 505),
                "hi11t": (565, 511),
                "hi02t": (294, 474),
                "hi12t": (565, 480),
                "hi03t": (309, 444),
                "hi13t": (565, 446),
                "hi04t": (318, 417),
                "hi14t": (565, 417),
                "hi05t": (332, 390),
                "hi15t": (565, 390),
                "w0t": (241, 375),
                "w0b": (243, 535),
                "j0t": (299, 317),
                "k0t": (346, 261),
                "k0b": (349, 390),
                "m0t": (419, 282),
                "gatet": (490, 129),
                "gateb": (490, 390),
            },
        ],
    ]
    return oP, oC, frames, lab


def west():
    oP = dict(
        W=(5.74, 0.44),
        D=(13.95, 0.66),
        door=(1.01, 0.31),
        width=(0.98, 0.097),
        top=(2.146, 0.089),
        ceiling=(3.57, 0.42),
        panel=(1.75, 0.61),
        size=(2.02, 0.198),
        ph=(1.2, 0.12),
        base=(0.91, 0.132),
    )
    oP.update(
        dict(
            right=(4.24, 0.61), wide=(2.01, 0.26), tall=(1.12, 0.11), sill=(0.87, 0.11)
        )
    )
    oP.update(
        dict(
            glass=(1.584, 0.26),
            rails=(1.923, 0.28),
            window=(2.8, 0.47),
            shade=(1.49, 0.24),
            head=(3.209, 0.2),
        )
    )
    oP.update(
        dict(
            desk=(2.88, 0.264),
            run=(1.212, 0.1),
            deep=(0.534, 0.08),
            working=(0.748, 0.052),
            spacing=(1.212, 0.116),
            start=(2.892, 0.35),
        )
    )
    oP.update(
        dict(
            left=(0.89, 0.116),
            rightInset=(0.89, 0.116),
            pitch=(1.563, 0.105),
            west=(1.765, 0.366),
            east=(1.69, 0.359),
            height=(1.95, 0.11),
            delta=(0.44, 0.101),
            bh=(0.769, 0.055),
        )
    )

    def lab(
        left,
        rightInset,
        pitch,
        west,
        east,
        height,
        delta,
        bh,
        desk,
        run,
        deep,
        working,
        spacing,
        start,
        glass,
        rails,
        window,
        shade,
        head,
        right,
        wide,
        tall,
        sill,
        W,
        D,
        door,
        width,
        top,
        ceiling,
        panel,
        size,
        ph,
        base,
    ):
        p = {}
        rows = [start + i * spacing for i in range(8)]
        for key, u, v in [("nw", 0, 0), ("ne", W, 0), ("sw", 0, D), ("se", W, D)]:
            p[key + "b"] = [u, v, 0]
            p[key + "t"] = [u, v, ceiling]
        for k, s in enumerate([-1, 1]):
            p[f"d{k}t"] = [W, door + s * width / 2, top]
            p[f"d{k}b"] = [W, door + s * width / 2, 0]
            p[f"b{k}t"] = [panel + s * size / 2, 0.055, base + ph]
            p[f"b{k}b"] = [panel + s * size / 2, 0.055, base]
            p[f"c{k}t"] = [right + s * wide / 2, 0.046, sill + tall]
            p[f"c{k}b"] = [right + s * wide / 2, 0.046, sill]
            for j, w in enumerate([1, -1]):
                for name, y in [("b", shade), ("t", head)]:
                    p[f"f{j}{k}{name}"] = [
                        window + w * rails / 2 - s * glass / 2,
                        D - 0.109,
                        y,
                    ]
            for j in range(len(rows)):
                for n, m in enumerate([-1, 1]):
                    p[f"t{j}{n}{k}t"] = [
                        desk + s * run,
                        rows[j] + m * deep / 2,
                        working,
                    ]
                    p[f"t{j}{n}2t"] = [desk, rows[j] + m * deep / 2, working]
            for j in range(8):
                v = [west, east][k] + pitch * j
                u = [left, W - rightInset][k]
                p[f"q{k}{j}b"] = [u, v, bh]
                p[f"q{k}{j}t"] = [u + s * delta, v, height]
        return p

    oC = {70: [2.65, 1.12, 1.52, -89], 71: [2.87, 8.17, 1.55, -71]}
    frames = [
        [
            70,
            None,
            {
                "d0t": (1156, 377),
                "d0b": (1156, 530),
                "d1t": (1228, 378),
                "d1b": (1229, 529),
                "b0t": (492, 306),
                "b1t": (856, 193),
                "b0b": (492, 477),
                "b1b": (859, 584),
                "c0t": (1027, 320),
                "c0b": (1027, 525),
                "c1t": (1141, 370),
                "c1b": (1141, 448),
                "neb": (1141, 530),
                "f00b": (1540, 405),
                "f00t": (1540, 368),
                "f01b": (1566, 405),
                "f10b": (1574, 405),
                "f11b": (1, 405),
                "q10b": (1320, 493),
                "q10t": (1302, 392),
                "q00b": (208, 505),
                "q00t": (250, 387),
                "q01b": (128, 464),
                "q11b": (1413, 468),
                "q12b": (1463, 452),
            },
        ],
        [
            71,
            None,
            {
                "nwt": (638, 342),
                "net": (817, 341),
                "b0t": (662, 370),
                "b0b": (662, 410),
                "b1t": (723, 369),
                "b1b": (724, 411),
                "c0t": (750, 377),
                "c0b": (750, 412),
                "c1t": (818, 379),
                "c1b": (819, 412),
                "f00b": (1422, 397),
                "f00t": (1422, 316),
                "f01b": (1475, 397),
                "f01t": (1475, 313),
                "f10t": (1492, 313),
                "f10b": (1492, 397),
                "f11t": (1556, 313),
                "f11b": (1556, 397),
                "q05b": (146, 465),
                "q04b": (298, 486),
                "q03b": (476, 472),
                "q02b": (581, 453),
                "q12b": (888, 453),
                "q13b": (982, 470),
                "q14b": (1152, 481),
                "q15b": (1301, 464),
                "q16b": (1394, 449),
                "q06b": (62, 448),
                "q07t": (29, 378),
                "q17t": (1416, 379),
                "q16t": (1361, 370),
                "q06t": (96, 370),
            },
        ],
        [
            70,
            [-179, -8, 40, 505],
            {
                "t012t": (174, 437),
                "t100t": (423, 374),
                "t102t": (171, 382),
                "t110t": (398, 344),
                "t112t": (176, 346),
                "t200t": (369, 313),
                "t201t": (6, 319),
                "t202t": (190, 315),
                "t210t": (355, 294),
                "t211t": (25, 297),
                "t300t": (342, 276),
                "t301t": (62, 279),
                "t302t": (203, 278),
                "t410t": (309, 246),
                "t400t": (320, 255),
                "t401t": (94, 255),
                "t500t": (305, 239),
                "t501t": (108, 239),
                "t600t": (295, 227),
                "t601t": (132, 227),
                "t700t": (288, 217),
                "t701t": (143, 216),
            },
        ],
        [
            71,
            [-16, -13, 55, 540],
            {
                "t010t": (125, 236),
                "t000t": (143, 226),
                "t011t": (400, 237),
                "t001t": (386, 225),
                "t110t": (91, 268),
                "t100t": (116, 250),
                "t111t": (457, 268),
                "t101t": (432, 250),
                "t112t": (270, 269),
                "t200t": (43, 299),
                "t201t": (510, 299),
                "t202t": (270, 299),
                "t212t": (272, 341),
                "t302t": (256, 457),
            },
        ],
        [
            71,
            [163, -24, 67, 520],
            {
                "t710t": (385, 156),
                "t711t": (165, 155),
                "t700t": (394, 167),
                "t701t": (146, 165),
                "t610t": (416, 182),
                "t611t": (126, 182),
                "t600t": (447, 205),
                "t601t": (101, 201),
                "t510t": (476, 236),
                "t511t": (54, 233),
                "t512t": (266, 235),
                "t502t": (266, 287),
                "t412t": (262, 423),
            },
        ],
    ]
    return oP, oC, frames, lab


def observations(oC, frames):
    oM = {i: [] for i in oC}
    for view, frame, marks in frames:
        for name, uv in marks.items():
            if not frame:
                x, y = uv
                oM[view].append((name, x, y, 1600))
                continue
            a, b, c = image_ray(uv, frame)
            x = (np.arctan2(b, a) * 800 / np.pi + 799.5) % 1600
            y = 399.5 - np.arctan2(c, np.hypot(a, b)) * 800 / np.pi
            oM[view].append((name, x, y, 1600))
    return oM


def check(fn, stress):
    P, C, frames, model = fn()
    M = observations(C, frames)
    keys = {
        east: "W D door width start spacing pitch",
        middle: "W D door width theta x z span rise depth oz ox su upper second rail",
        west: "W D door width start spacing pitch",
    }[fn].split()

    def solve(observed):
        return angular_fit(
            P, C, observed, model, width=1600, noise=0.006 if fn == middle else 0.012
        )

    p, cams, errors = solve(M)
    err = np.concatenate(list(errors.values()))
    print(
        fn.__name__,
        len(err),
        "p50/p90/max in degrees",
        np.percentile(err, [50, 90, 100]).round(3),
    )
    print({k: round(float(p[k]), 3) for k in keys})
    assert np.percentile(err, 90) < 1.45 and max(err) < 4.2
    if fn == middle:
        # Project tabletop fronts separately. A wall-length row need not be
        # straight (shifted racks and asymmetric gaps). It must not steer
        # the heading of a one-station stair fit.
        benches = [
            [
                [602, 932, 794, 985],
                [827, 986, 1150, 1000],
                [1199, 1002, 1441, 953],
                [1451, 950, 1589, 911],
            ],
            [
                [2012, 849, 2050, 858],
                [2058, 873, 2129, 892],
                [2127, 893, 2205, 915],
                [2220, 919, 2390, 952],
                [2450, 966, 2718, 981],
                [2770, 977, 2991, 946],
            ],
        ]
        for row in benches:
            cam = cams[69]
            projected = []
            for x, y, u, v in row:
                pts = []
                for i, j in [(x, y), (u, v)]:
                    a = rotation(cam[3:]) @ ray(i, j, 3200)
                    pts.append(cam[:3] + a * (0.753 - cam[2]) / a[2])
                projected.append(np.mean(pts, axis=0)[1])
            print("desk stations", np.round(projected, 2))
    if stress:
        variants = []
        for k in range(8):
            reduced = {
                i: [m for j, m in enumerate(q) if j % 8 != k] for i, q in M.items()
            }
            a, *_ = solve(reduced)
            variants.append([a[key] for key in keys])
        print(
            "min",
            np.min(variants, axis=0).round(3),
            "max",
            np.max(variants, axis=0).round(3),
        )
    return len(err)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--stress", action="store_true")
    args = ap.parse_args()
    print("observations", sum(check(fn, args.stress) for fn in [east, middle, west]))
