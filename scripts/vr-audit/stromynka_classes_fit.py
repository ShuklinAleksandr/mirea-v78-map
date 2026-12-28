"""Stromynka 075–081. Fit rooms 6, 9 and 13 in local coordinates.

Axes X to the right on the plan in 6 and 9 (left in 13); Z away from
the door, H up. None for 1600 x 800 equirectangular marks. Otherwise
yaw, pitch, horizontal field, pixels. c/f near/far corners, d door, w
windows, t double desk, g side bench, q equipment cupboard or rack.
The one-station result (6) is strongly dependent on the plan and the
door-height prior. Stress variants are a sensitivity check only.
"""

import argparse
import numpy as np
from bundle import angular_fit
from d313_fit import image_ray


def six():
    oP = dict(
        W=(4.513, 0.227),
        D=(6.858, 0.354),
        center=(0.492, 0.082),
        door=(0.878, 0.075),
        dh=(2.056, 0.087),
        ceiling=(2.85, 0.244),
        sill=(0.778, 0.156),
        high=(2.53, 0.177),
        separation=(0.505, 0.05),
        window=(1.584, 0.192),
        offset=(0.496, 0.055),
        bench=(0.764, 0.042),
        gap=(0.629, 0.222),
        begin=(2.077, 0.527),
        length=(4.077, 0.431),
        span=(1.307, 0.137),
        mid=(0.507, 0.054),
    )

    def lab(
        W,
        D,
        center,
        door,
        dh,
        ceiling,
        sill,
        high,
        separation,
        window,
        offset,
        bench,
        gap,
        begin,
        length,
        span,
        mid,
    ):
        p = {}
        for i, k in enumerate([-1, 1]):
            for key, ht in [("b", 0), ("t", ceiling)]:
                p[f"c{i}" + key] = [i * W, 0, ht]
                p[f"f{i}" + key] = [i * W, D, ht]
                p[f"d{i}" + key] = [center * W + 0.5 * k * door, 0, ht and dh]
            p[f"d{i}m"] = [center * W + 0.5 * k * door, 0, 0.99]
            p[f"t{i}t"] = [mid * W + k * span * 0.5, begin, bench]
            p[f"t{i}b"] = [mid * W + k * span * 0.5, begin, 0]
            p[f"t{i}m"] = [mid * W + k * span * 0.5, begin + length, bench]
            p[f"g{i}t"] = [i * W - k * gap, D - 0.198, bench]
            for j, s in enumerate([-1, 1]):
                x = W * (offset + k * 0.5 * separation) + s * 0.5 * window
                p[f"w{i}{j}t"] = [x, D - 0.028, high]
                p[f"w{i}{j}b"] = [x, D - 0.028, sill]

        return p

    oC = {75: [2.186, 1.18, 1.47, 230]}

    frames = [
        [
            75,
            [40, -11, 97, 518],
            {"d0t": (166, 57), "d1t": (348, 60), "d0b": (194, 439), "d1b": (320, 435)},
        ],
        [
            75,
            [-142, -5, 74, 518],
            {
                "f1t": (116, 127),
                "f0t": (402, 124),
                "w11t": (131, 161),
                "w10t": (231, 161),
                "w01t": (291, 159),
                "w00t": (395, 159),
                "w11b": (132, 276),
                "w10b": (233, 277),
                "w01b": (294, 277),
                "w00b": (395, 277),
                "t1m": (221, 282),
                "t0m": (302, 282),
                "g1t": (152, 276),
                "g0t": (357, 274),
            },
        ],
        [
            75,
            [-141, -30, 82, 499],
            {"t0t": (406, 382), "t1t": (8, 371), "t0m": (281, 139), "t1m": (212, 139)},
        ],
    ]
    return oP, oC, frames, lab


def nine():
    oP = dict(
        W=(5.278, 0.227),
        D=(6.952, 0.354),
        center=(0.492, 0.082),
        door=(0.878, 0.075),
        dh=(2.056, 0.087),
        ceiling=(2.85, 0.244),
        sill=(0.778, 0.156),
        high=(2.53, 0.177),
        separation=(0.505, 0.05),
        window=(1.584, 0.192),
        offset=(0.496, 0.055),
        bench=(0.764, 0.042),
        gap=(0.629, 0.222),
        begin=(2.077, 0.527),
        length=(4.077, 0.431),
        span=(1.307, 0.137),
        mid=(0.507, 0.054),
        cab=(0.883, 0.084),
        ch=(1.87, 0.137),
        depth=(0.426, 0.071),
        delta=(1.35, 0.252),
        off=(0.065, 0.187),
    )

    def lab(
        W,
        D,
        center,
        door,
        dh,
        ceiling,
        sill,
        high,
        separation,
        window,
        offset,
        bench,
        gap,
        begin,
        length,
        span,
        mid,
        cab,
        ch,
        depth,
        delta,
        off,
    ):
        p = {}
        for i, k in enumerate([-1, 1]):
            for key, ht in [("b", 0), ("t", ceiling)]:
                p[f"c{i}" + key] = [i * W, 0, ht]
                p[f"f{i}" + key] = [i * W, D, ht]
                p[f"d{i}" + key] = [center * W + 0.5 * k * door, 0, ht and dh]
            p[f"d{i}m"] = [center * W + 0.5 * k * door, 0, 0.99]
            p[f"t{i}t"] = [mid * W + k * span * 0.5, begin, bench]
            p[f"t{i}b"] = [mid * W + k * span * 0.5, begin, 0]
            p[f"t{i}m"] = [mid * W + k * span * 0.5, begin + length, bench]
            p[f"g{i}t"] = [i * W - k * gap, D - 0.198, bench]
            for j, s in enumerate([-1, 1]):
                x = W * (offset + k * 0.5 * separation) + s * 0.5 * window
                p[f"w{i}{j}t"] = [x, D - 0.028, high]
                p[f"w{i}{j}b"] = [x, D - 0.028, sill]
            for j, s in enumerate([-1, 1]):
                x = W * center + k * delta + off + s * cab / 2
                p[f"q{i}{j}t"] = [x, depth, ch]
                p[f"q{i}{j}b"] = [x, depth, 0]
        return p

    oC = {
        76: [2.64, 0.886, 1.43, 54],
        77: [1.49, 3.719, 1.515, -52],
        78: [3.656, 3.425, 1.522, -3],
    }

    frames = [
        [
            76,
            [37, -10, 65, 520],
            {
                "f1t": (61, 76),
                "f0t": (451, 76),
                "w11t": (100, 105),
                "w10t": (207, 105),
                "w10b": (208, 240),
                "w11b": (101, 239),
                "w01t": (284, 105),
                "w00t": (395, 105),
                "w01b": (284, 240),
                "w00b": (389, 242),
                "t1m": (192, 251),
            },
        ],
        [
            76,
            [-151, -36, 90, 499],
            {
                "d0b": (181, 354),
                "d1b": (308, 370),
                "q01b": (59, 414),
                "q10b": (421, 459),
            },
        ],
        [
            77,
            [-35, -6, 72, 518],
            {
                "d0t": (218, 156),
                "d1t": (297, 160),
                "d0b": (222, 355),
                "q00t": (53, 177),
                "q01t": (176, 182),
                "q00b": (67, 394),
                "q01b": (179, 379),
                "q10t": (350, 184),
                "q11t": (426, 187),
                "t0t": (248, 313),
            },
        ],
        [
            77,
            [139, -2, 89, 520],
            {
                "f0t": (333, 125),
                "w01t": (129, 146),
                "w00t": (284, 151),
                "w01b": (134, 323),
                "w00b": (279, 319),
            },
        ],
        [77, None, {"w11t": (1152, 341), "w10t": (1232, 320)}],
        [
            78,
            [88, -3, 81, 520],
            {
                "f1t": (290, 108),
                "w11t": (318, 144),
                "w10t": (499, 121),
                "w11b": (319, 304),
                "w10b": (488, 328),
            },
        ],
        [
            78,
            [-88, -8, 83, 520],
            {
                "d0t": (226, 163),
                "d1t": (297, 156),
                "q00t": (119, 192),
                "q01t": (178, 188),
                "q10t": (335, 176),
                "q11t": (444, 170),
                "q10b": (329, 366),
                "q11b": (436, 383),
                "t1t": (301, 312),
            },
        ],
        [
            78,
            None,
            {
                "w01t": (1422, 330),
                "w00t": (1501, 344),
                "w01b": (1422, 456),
                "w00b": (1501, 455),
                "f0t": (1519, 325),
            },
        ],
    ]
    return oP, oC, frames, lab


def thirteen():
    oP = dict(
        W=(4.894, 0.227),
        D=(6.827, 0.354),
        center=(0.492, 0.082),
        door=(0.878, 0.075),
        dh=(2.056, 0.087),
        ceiling=(2.85, 0.244),
        sill=(0.778, 0.156),
        high=(2.53, 0.177),
        separation=(0.505, 0.05),
        window=(1.584, 0.192),
        offset=(0.496, 0.055),
        bench=(0.764, 0.042),
        gap=(0.629, 0.222),
        begin=(2.077, 0.527),
        length=(4.077, 0.431),
        span=(1.307, 0.137),
        mid=(0.507, 0.054),
        cab=(0.55, 0.069),
        ch=(1.87, 0.137),
        depth=(0.561, 0.111),
        rack=(1.092, 0.242),
        centre=(0.498, 0.061),
    )

    def lab(
        W,
        D,
        center,
        door,
        dh,
        ceiling,
        sill,
        high,
        separation,
        window,
        offset,
        bench,
        gap,
        begin,
        length,
        span,
        mid,
        cab,
        ch,
        depth,
        rack,
        centre,
    ):
        p = {}
        for i, k in enumerate([-1, 1]):
            for key, ht in [("b", 0), ("t", ceiling)]:
                p[f"c{i}" + key] = [i * W, 0, ht]
                p[f"f{i}" + key] = [i * W, D, ht]
                p[f"d{i}" + key] = [center * W + 0.5 * k * door, 0, ht and dh]
            p[f"d{i}m"] = [center * W + 0.5 * k * door, 0, 0.99]
            p[f"t{i}t"] = [mid * W + k * span * 0.5, begin, bench]
            p[f"t{i}b"] = [mid * W + k * span * 0.5, begin, 0]
            p[f"t{i}m"] = [mid * W + k * span * 0.5, begin + length, bench]
            p[f"g{i}t"] = [i * W - k * gap, D - 0.198, bench]
            for j, s in enumerate([-1, 1]):
                x = W * (offset + k * 0.5 * separation) + s * 0.5 * window
                p[f"w{i}{j}t"] = [x, D - 0.028, high]
                p[f"w{i}{j}b"] = [x, D - 0.028, sill]
            for j, s in enumerate([0, 1]):
                x = W * centre + k * cab / 2
                p[f"q{i}{j}t"] = [x, rack + s * depth, ch]
                p[f"q{i}{j}b"] = [x, rack + s * depth, 0]
        return p

    oC = {
        79: [2.164, 0.588, 1.488, -126],
        80: [1.381, 3.126, 1.515, -47],
        81: [3.651, 3.07, 1.522, -25],
    }

    frames = [
        [79, [38, -27, 115, 499], {"d0b": (183, 401), "d1b": (300, 401)}],
        [
            79,
            [-141, -8, 99, 499],
            {
                "w11t": (181, 189),
                "w10t": (231, 192),
                "w01t": (269, 192),
                "w00t": (322, 189),
                "w11b": (183, 248),
                "w00b": (316, 249),
            },
        ],
        [
            79,
            [-140, 12, 79, 536],
            {
                "q00t": (403, 52),
                "q10t": (146, 51),
                "q01t": (325, 199),
                "q11t": (202, 199),
            },
        ],
        [
            80,
            [124, -4, 88, 520],
            {
                "f1t": (77, 144),
                "f0t": (491, 77),
                "w11t": (112, 169),
                "w10t": (217, 164),
                "w11b": (115, 303),
                "w01t": (306, 156),
                "w00t": (469, 147),
                "w01b": (307, 321),
                "w00b": (453, 327),
            },
        ],
        [80, [-24, -5, 67, 518], {"d0t": (207, 149), "d0b": (207, 372)}],
        [80, None, {"c0t": (549, 317), "c1t": (827, 323)}],
        [
            81,
            [94, 0, 92, 520],
            {
                "f1t": (197, 114),
                "w11t": (242, 153),
                "w10t": (408, 140),
                "w11b": (244, 346),
                "w10b": (408, 363),
            },
        ],
        [81, [-84, 0, 51, 479], {"d1t": (250, 161), "d1b": (250, 402)}],
        [
            81,
            None,
            {
                "w01t": (1452, 326),
                "w00t": (1533, 340),
                "w01b": (1455, 458),
                "w00b": (1530, 447),
                "f0t": (1540, 322),
            },
        ],
        [
            80,
            [-16, -4, 52, 500],
            {
                "q00t": (148, 104),
                "q01t": (196, 57),
                "q11t": (330, 72),
                "q10t": (277, 112),
                "t0t": (132, 438),
            },
        ],
        [
            81,
            [-96, -5, 52, 500],
            {
                "q01t": (155, 105),
                "q11t": (250, 96),
                "q10t": (292, 118),
                "q00t": (212, 130),
                "t1t": (297, 361),
            },
        ],
        [80, [155, -35, 96, 447], {"g0t": (206, 148), "t0m": (150, 152)}],
        [81, [94, 0, 92, 520], {"g1t": (244, 346), "t1m": (410, 351)}],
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
    keys = "W D center door mid begin length span".split()
    if fn == nine:
        keys += ["delta", "cab", "depth"]
    if fn == thirteen:
        keys += ["rack", "centre", "cab", "depth"]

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
    assert np.percentile(err, 90) < 2.3 and max(err) < 2.8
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
    print("observations", sum(check(fn, args.stress) for fn in [six, nine, thirteen]))
