"""Stromynka 185. X right and Z down on the drawing. H above local floor.

Two separate reconstructions. The second single-station solution is tied
to furniture and window priors. Do not infer an exit from the screen edge.
None denotes a mark on a 1600 x 800 equirectangular image, other frames
are yaw, pitch, horizontal field, pixels. d door, f reveal, b tread, s side
door (screen in the second room), u lockers, w windows, v workbench, c
display, t desks. The extreme oblique views of a return wall (083) and
the two end windows have the greatest uncertainty. Retain the residuals.
Stress mode omits rotating subsets of marks. These are not measurements.
"""

import argparse
import numpy as np
from bundle import angular_fit, ray
from rotation import rotation
from d313_fit import image_ray


def workshop():
    oP = dict(
        W=(7.1, 0.775),
        D=(24.89, 2.32),
        sill=(0.665, 0.182),
        ceiling=(2.96, 0.29),
        start=(0.734, 0.22),
        pitch=(2.43, 0.167),
        width=(1.61, 0.192),
        small=(1.217, 0.264),
        low=(2.491, 0.168),
        entry=(3.199, 0.443),
        opening=(1.36, 0.157),
        top=(2.06, 0.115),
        rise=(0.139, 0.027),
        tread=(0.279, 0.055),
        niche=(0.684, 0.181),
        side=(2.697, 0.78),
        inner=(0.947, 0.11),
        recess=(0.38, 0.209),
        returnL=(3.42, 0.45),
        ward=(0.749, 0.213),
        widthC=(2.25, 0.354),
        highC=(2.06, 0.144),
        wall=(0.54, 0.12),
        pi1=(1.74, 0.243),
        pi9=(1.74, 0.243),
        lip=(0.58, 0.14),
        cab=(0.947, 0.563),
        cw=(1.212, 0.2),
        ch=(2.066, 0.146),
        bench=(0.58, 0.23),
        length=(1.594, 0.194),
        ht=(1.937, 0.14),
        bw=(0.74, 0.127),
        off2=(0, 0.166),
        off3=(0, 0.166),
        off4=(0, 0.166),
        off5=(0, 0.166),
        off6=(0, 0.166),
        off7=(0, 0.166),
    )

    def lab(
        W,
        D,
        sill,
        ceiling,
        start,
        pitch,
        width,
        small,
        low,
        entry,
        opening,
        top,
        rise,
        tread,
        niche,
        side,
        inner,
        recess,
        returnL,
        ward,
        widthC,
        highC,
        wall,
        pi1,
        pi9,
        lip,
        cab,
        cw,
        ch,
        bench,
        length,
        ht,
        bw,
        **offset,
    ):
        p = {}
        for key, u, v in [
            ("nw", 0, 0),
            ("ne", W, 0),
            ("sw", 0, D - niche),
            ("se", W, D - niche),
        ]:
            p[key + "b"] = [u, v, 0]
            p[key + "t"] = [u, v, ceiling]
        for j in range(10):
            for i, s in enumerate([1, -1]):
                x = -0.12
                v = (
                    D
                    - niche
                    - start
                    - (pi1 + pitch * (min(j, 8) - 1) if j >= 1 else 0)
                    - (pi9 if j == 9 else 0)
                    + offset.get("off" + str(j), 0)
                    + s * 0.5 * (small if j in (0, 9) else width)
                )
                for suffix, h in [
                    ("b", sill),
                    ("t", low if j in (0, 9) else ceiling - 0.045),
                ]:
                    p[f"w{j}{i}{suffix}"] = [x, v, h]
        for i, s in enumerate([-1, 1]):
            x = entry + opening * 0.5 * s
            for k, y, v in [
                ("d", 2 * rise, D),
                ("f", 2 * rise, D - niche),
                ("b", rise, D - niche - tread),
            ]:
                p[f"{k}{i}b"] = [x, v, y]
                p[f"{k}{i}t"] = [x, v, 2 * rise + top]
            for k, h in [("t", top), ("b", 0)]:
                p[f"s{i}{k}"] = [W + recess, D - niche - side + s * inner * 0.5, h]
            for suff, h in [("t", highC), ("b", 0)]:
                p[f"u{i}" + suff] = [
                    W + recess - ward - (1 - i) * widthC,
                    D - niche - wall,
                    h,
                ]
            for suf, y in [("b", 0), ("t", ch)]:
                p[f"c{i}" + suf] = [W - lip, cab + i * cw, y]
            p[f"v{i}t"] = [bench + i * length, bw, ht]
        for k, u in [("front", W), ("back", W + recess)]:
            p[k + "b"] = [u, D - niche - returnL, 0]
            p[k + "t"] = [u, D - niche - returnL, ceiling]
        p["seb"] = [W + recess, D - niche, 0]
        return p

    oC = {
        82: [4.02, 19.89, 1.52, -39],
        83: [3.282, 16.914, 1.52, 226],
        84: [5.58, 10.48, 1.52, 222],
        85: [5.94, 3.027, 1.52, 225],
        86: [2.046, 1.48, 1.52, 246],
        87: [3.34, 12.473, 1.52, 226],
        88: [3.274, 7.85, 1.52, 224],
    }
    frames = [
        [
            82,
            None,
            {
                "w21t": (259, 346),
                "w21b": (259, 451),
                "w30t": (296, 350),
                "w31t": (360, 350),
                "w30b": (296, 448),
                "w31b": (360, 448),
                "w40t": (381, 362),
                "w41t": (423, 362),
                "w50t": (438, 368),
                "w51t": (469, 368),
            },
        ],
        [
            83,
            None,
            {
                "net": (1087, 374),
                "nwt": (945, 375),
                "w41t": (755, 326),
                "w41b": (755, 449),
                "w50t": (786, 341),
                "w51t": (839, 341),
                "w60t": (851, 352),
                "w61t": (880, 352),
                "w70t": (889, 359),
                "w71t": (914, 359),
                "w80t": (919, 367),
                "w81t": (935, 367),
            },
        ],
        [
            84,
            None,
            {
                "d1t": (246, 390),
                "d0t": (262, 390),
                "d1b": (246, 422),
                "d0b": (262, 422),
                "w10t": (319, 383),
                "w11t": (333, 383),
                "w20t": (341, 379),
                "w21t": (363, 379),
                "w30t": (375, 374),
                "w31t": (405, 374),
                "w81t": (763, 365),
                "w90t": (790, 380),
                "w91t": (801, 380),
            },
        ],
        [
            85,
            None,
            {
                "d1t": (214, 391),
                "d0t": (229, 391),
                "nwt": (678, 346),
                "c0t": (1200, 321),
                "c1t": (1497, 304),
                "v0t": (680, 376),
                "v1t": (735, 374),
                "w50t": (346, 366),
                "w51t": (363, 366),
            },
        ],
        [
            86,
            None,
            {
                "c0b": (1353, 495),
                "c1b": (1452, 497),
                "c0t": (1353, 374),
                "c1t": (1452, 372),
                "v0t": (766, 370),
                "v1t": (1096, 365),
            },
        ],
        [
            87,
            None,
            {
                "d1t": (201, 388),
                "d0t": (225, 388),
                "d1b": (201, 425),
                "d0b": (225, 425),
                "nwt": (900, 368),
                "net": (1102, 360),
                "w20t": (312, 369),
                "w21t": (329, 369),
                "w30t": (344, 358),
                "w31t": (379, 358),
                "w40t": (402, 337),
                "w71t": (830, 352),
                "w71b": (830, 433),
                "w80t": (848, 362),
                "w81t": (879, 362),
                "w90t": (887, 382),
                "w91t": (901, 382),
            },
        ],
        [
            88,
            None,
            {
                "d1t": (195, 391),
                "d0t": (212, 391),
                "nwt": (850, 359),
                "v1t": (973, 389),
                "c0t": (1175, 369),
                "c1t": (1245, 372),
                "w40t": (310, 368),
                "w41t": (333, 368),
                "w50t": (349, 358),
                "w51t": (382, 358),
                "w50b": (349, 435),
                "w51b": (382, 435),
                "w81t": (771, 334),
                "w90t": (815, 368),
                "w91t": (850, 368),
            },
        ],
        [
            82,
            [149, -7, 50, 695],
            {
                "d0t": (430, 174),
                "d0b": (426, 462),
                "f0b": (463, 489),
                "f1b": (272, 508),
                "f0t": (470, 161),
                "f1t": (270, 152),
                "b0b": (484, 526),
                "b1b": (281, 546),
            },
        ],
        [
            82,
            [93, -6, 86, 665],
            {
                "s0b": (182, 481),
                "s1b": (263, 447),
                "s0t": (176, 254),
                "s1t": (263, 265),
                "frontb": (129, 526),
                "u0t": (556, 275),
                "u0b": (540, 474),
                "u1b": (367, 426),
                "u1t": (371, 277),
            },
        ],
        [
            83,
            [-128, -2, 32, 630],
            {
                "d0t": (346, 208),
                "d0b": (351, 430),
                "d1t": (208, 208),
                "d1b": (212, 435),
                "f1b": (213, 449),
                "f0b": (354, 445),
                "b0b": (363, 472),
                "b1b": (211, 477),
            },
        ],
        [
            83,
            [-156, -7, 65, 697],
            {
                "s1b": (314, 398),
                "s1t": (314, 268),
                "frontb": (290, 420),
                "u0t": (486, 273),
                "u0b": (485, 388),
                "u1b": (375, 382),
                "u1t": (374, 272),
            },
        ],
        [
            82,
            [193, -4, 69, 625],
            {
                "swb": (183, 419),
                "w00t": (174, 243),
                "w01t": (276, 236),
                "w00b": (174, 355),
                "w01b": (278, 363),
                "w10t": (314, 198),
                "w11t": (455, 174),
                "w10b": (313, 370),
                "w11b": (456, 380),
                "w20t": (538, 164),
                "w20b": (536, 385),
            },
        ],
        [
            83,
            [-56, -2, 84, 645],
            {
                "w11t": (44, 219),
                "w11b": (49, 379),
                "w20t": (99, 213),
                "w21t": (201, 207),
                "w20b": (101, 379),
                "w21b": (206, 383),
                "w30t": (257, 203),
                "w31t": (419, 191),
                "w30b": (259, 389),
                "w31b": (421, 394),
                "w40t": (495, 186),
                "w40b": (497, 398),
            },
        ],
        [
            84,
            [-54, 0, 79, 590],
            {
                "w40t": (75, 249),
                "w41t": (145, 245),
                "w50t": (172, 244),
                "w51t": (248, 241),
                "w50b": (176, 343),
                "w51b": (249, 343),
                "w60t": (283, 240),
                "w61t": (364, 238),
                "w60b": (282, 342),
                "w70t": (409, 236),
                "w71t": (504, 233),
                "w70b": (411, 344),
                "w71b": (504, 344),
                "w80t": (555, 233),
            },
        ],
        [
            85,
            [-60, 0, 88, 590],
            {
                "w60t": (86, 246),
                "w61t": (145, 243),
                "w70t": (174, 242),
                "w71t": (246, 240),
                "w80t": (280, 236),
                "w81t": (356, 233),
                "w80b": (280, 333),
                "w90t": (404, 250),
                "w91t": (481, 250),
                "w90b": (403, 333),
                "w91b": (480, 337),
            },
        ],
        [
            86,
            [-47, 0, 96, 590],
            {
                "w71t": (51, 197),
                "w80t": (126, 194),
                "w81t": (273, 192),
                "w80b": (131, 379),
                "w81b": (272, 380),
                "w90t": (351, 223),
                "w91t": (489, 220),
                "w90b": (352, 379),
                "w91b": (488, 379),
                "nwt": (490, 175),
            },
        ],
        [
            87,
            [-42, -2, 88, 635],
            {
                "w41t": (110, 200),
                "w50t": (166, 201),
                "w51t": (306, 201),
                "w50b": (168, 384),
                "w51b": (305, 382),
                "w60t": (367, 206),
                "w61t": (498, 206),
                "w60b": (367, 376),
                "w70t": (562, 211),
            },
        ],
        [
            88,
            [-51, 0, 88, 590],
            {
                "w61t": (192, 205),
                "w60t": (72, 210),
                "w61b": (193, 365),
                "w70t": (250, 202),
                "w71t": (392, 198),
                "w70b": (251, 368),
                "w71b": (392, 368),
                "w80t": (467, 197),
            },
        ],
        [84, [51, -6, 72, 555], {"net": (295, 166), "neb": (284, 331)}],
    ]
    return oP, oC, frames, lab


def computers():
    oP = dict(
        W=(9.58, 0.89),
        D=(7.43, 0.68),
        sill=(0.78, 0.136),
        height=(2.84, 0.182),
        top=(2.64, 0.148),
        width=(1.571, 0.222),
        pitch=(2.35, 0.245),
        center=(0.5, 0.024),
        lip=(0.27, 0.14),
        x=(0.013, 0.456),
        right=(0.77, 0.249),
        s=(2.292, 0.212),
        v=(2.717, 0.151),
        r=(0.617, 0.136),
        c=(2.491, 0.263),
        far=(0.831, 0.39),
        begin=(3.093, 0.75),
        table=(0.76, 0.062),
        cent=(1.661, 0.19),
        remain=(-0.769, 0.58),
        gap=(0.185, 0.063),
        depth=(0.649, 0.11),
        outer=(3.767, 0.47),
    )

    def lab(
        W,
        D,
        sill,
        height,
        top,
        width,
        pitch,
        center,
        lip,
        x,
        right,
        s,
        v,
        r,
        c,
        far,
        begin,
        table,
        cent,
        remain,
        gap,
        depth,
        outer,
    ):
        p = {}
        for i, k in enumerate([-1, 1]):
            z = i * D
            for key, h in [("b", 0), ("t", height)]:
                p[f"f{i}" + key] = [W, z, h]
            p[f"t{i}b"] = [begin, D / 2 + k * cent / 2, 0]
            p[f"t{i}t"] = [begin, D / 2 + k * cent / 2, table]
            p[f"t{i}m"] = [W - far, D / 2 + k * cent / 2, table]
            for j in range(3):
                u = D * center + pitch * (j - 1) + k * width * 0.5
                p[f"w{j}{i}t"] = [W, u, top]
                p[f"w{j}{i}b"] = [W, u, sill]
            zz = i * D - k * gap
            p[f"z{i}b"] = [outer, zz, 0]
            p[f"z{i}t"] = [outer, zz, table]
            p[f"z{i}m"] = [outer, zz - k * depth, table]
            p[f"z{i}ft"] = [W - far, zz - k * depth, table]
            p[f"z{i}fb"] = [W - far, zz - k * depth, 0]
            for key, h in [("b", r), ("t", v)]:
                p[f"s{i}" + key] = [x, c + lip + i * s, h]
        p["endb"] = [remain, D, 0]
        p["nb"] = [0, 0, 0]
        p["pb"] = [right, c, 0]
        return p

    oC = {89: [2.537, 3.713, 1.58, 11.86]}

    frames = [
        [
            89,
            [-12, -7, 84, 750],
            {
                "f0t": (150, 200),
                "f1t": (598, 199),
                "w00t": (180, 226),
                "w01t": (272, 225),
                "w00b": (183, 349),
                "w01b": (272, 349),
                "w10t": (324, 224),
                "w11t": (423, 224),
                "w10b": (323, 349),
                "w11b": (424, 349),
                "w20t": (483, 223),
                "w21t": (585, 223),
                "w20b": (483, 350),
                "w21b": (575, 350),
                "t0t": (177, 505),
                "t1t": (577, 509),
                "t0b": (192, 675),
                "t1b": (558, 676),
                "z0ft": (208, 375),
                "z0fb": (207, 427),
                "z1ft": (548, 373),
                "z1fb": (546, 425),
            },
        ],
        [
            89,
            [27, -6, 57, 630],
            {
                "z1t": (564, 398),
                "z1m": (475, 419),
                "z1ft": (141, 323),
                "z1fb": (149, 390),
            },
        ],
        [89, [-44, -8, 59, 630], {"z0ft": (407, 298), "z0fb": (404, 363)}],
        [
            89,
            [171, -10, 97, 735],
            {"s1b": (57, 436), "s0b": (424, 436), "pb": (489, 673)},
        ],
        [89, [169, 8, 105, 590], {"s1t": (104, 156), "s0t": (342, 151)}],
        [89, [-118, -10, 85, 595], {"nb": (266, 365)}],
        [89, [124, -12, 28, 652], {"s1b": (353, 423), "endb": (323, 514)}],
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
    keys = (
        "W D opening entry rise tread niche inner side pitch"
        if fn == workshop
        else "W D c s r x remain"
    ).split()

    def solve(observed):
        return angular_fit(P, C, observed, model, width=1600)

    p, cams, errors = solve(M)
    err = np.concatenate(list(errors.values()))
    print(
        fn.__name__,
        len(err),
        "p50/p90/max in degrees",
        np.percentile(err, [50, 90, 100]).round(3),
    )
    print({k: round(float(p[k]), 3) for k in keys})
    assert np.percentile(err, 90) < 2.05 and max(err) < 6.2
    if fn == workshop:
        # Project to the existing drawing. The shell on the plan is
        # narrower and longer than the room-scale optical fit. Do not
        # stretch the surrounding rooms or infer a new exterior door.
        def windows(result):
            points = model(**result)
            a, b = [points["w5" + str(i) + "t"][1] for i in [1, 0]]
            return np.array([a, b]) * 24.89 / result["D"] - 44.206

        print("window near former 43", windows(p).round(2))
        approx = [
            [
                82,
                [
                    [141, 501],
                    [347, 483],
                    [348, 454],
                    [350, 455],
                    [704, 472],
                    [701, 448],
                    [452, 433],
                    [615, 431],
                ],
                0.78,
            ],
            [
                83,
                [
                    [42, 472],
                    [106, 554],
                    [384, 525],
                    [480, 480],
                    [525, 487],
                    [690, 486],
                    [727, 471],
                    [1250, 496],
                    [852, 550],
                ],
                0.78,
            ],
            [84, [[243, 452], [264, 480], [447, 452], [421, 437]], 0.78],
            [87, [[498, 473], [358, 538], [55, 553], [698, 469], [1245, 503]], 0.78],
            [85, [[222, 516], [244, 572], [355, 537], [495, 516], [537, 469]], 0.76],
            [86, [[20, 521], [204, 597], [485, 528], [420, 498]], 0.76],
            [
                88,
                [
                    [1529, 517],
                    [195, 590],
                    [499, 476],
                    [690, 470],
                    [955, 589],
                    [1273, 503],
                ],
                0.76,
            ],
            [88, [[1316, 511], [1562, 495]], 0],
        ]
        for i, pix, h in approx:
            c = cams[i]
            pts = []
            for x, y in pix:
                v = rotation(c[3:]) @ ray(x, y, 1600)
                hit = c[:3] + v * (h - c[2]) / v[2]
                pts.append(
                    hit[:2] * np.array([6.915, 24.89]) / np.array([p["W"], p["D"]])
                )
            print("projected", i, h, np.round(pts, 2).tolist())
    if stress:
        variants = []
        for k in range(8):
            reduced = {
                i: [m for j, m in enumerate(q) if j % 8 != k] for i, q in M.items()
            }
            a, *_ = solve(reduced)
            variants.append(
                [a[key] for key in keys] + (list(windows(a)) if fn == workshop else [])
            )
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
    print("observations", sum(check(fn, args.stress) for fn in [workshop, computers]))
