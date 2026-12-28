"""Т-216/228. Relative fits from 1600×800 equirectangular observations.

Local X runs to the right as seen facing the corridor, Z towards the
windows. East denotes Т-228 (cupboards on the right, bevelled island).
The scale of the bundle is conventional. Only within-wall fractions
are exported to the campus geometry.
"""

import argparse
import os

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
import numpy as np
from bundle import angular_fit


def lab(
    W,
    D,
    w,
    sill,
    head,
    H,
    step,
    u,
    door,
    cap,
    side,
    ac,
    aw,
    aw2,
    case,
    aw3,
    vent,
    ventu,
    ventl,
    vh,
    desk,
    tx,
    tz,
    tw,
    tl,
    a,
    F,
    d,
    dw,
    ih,
    L,
    ul,
    sv,
    rr=0.676,
    east=False,
):
    p = {}

    def column(key, x, z, y1=H, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0)
    column("sw", 0, D - step)
    column("se", W, D - step)
    for i in range(7):
        column("w" + str(i), w + (W - 2 * w) * i / 6, D, head, sill)
    column("e0", u - door / 2, 0, cap)
    column("e1", u + door / 2, 0, cap)
    for i, z in enumerate([ac, ac + aw, ac + aw + aw2, ac + aw + aw2 + aw3]):
        column("k" + str(i), W - side if east else side, z, case)
    column("k4", W if east else 0, ac, case)
    column("k5", W if east else 0, ac + aw + aw2 + aw3, case)
    for i in range(2):
        column("h" + str(i), ventu + ventl * i, vent, vh)
    column("h2", ventu, 0, vh)
    column("h3", ventu + ventl, 0, vh)
    for i, (x, z) in enumerate(
        [
            (tx - tw / 2, tz),
            (tx + tw / 2, tz),
            (tx + tw / 2, tz + tl),
            (tx - tw / 2, tz + tl),
        ]
    ):
        column("t" + str(i), x, z, desk)
    cut = d if east else 0
    if not east:
        rr = d
    for i, (x, z) in enumerate(
        [
            (a - dw / 2 + cut, F),
            (a + dw / 2 - cut, F),
            (a + dw / 2, F + d),
            (a - dw / 2, F + d),
        ]
    ):
        column("s" + str(i), x, z, ih)
    if not east:
        dw = 1.502
    for i, (x, z) in enumerate(
        [
            (a - dw / 2, F + rr),
            (a + dw / 2, F + rr),
            (a + dw / 2, F + L),
            (a - dw / 2, F + L),
        ]
    ):
        column("r" + str(i), x, z, ih)
    for i, (x, z) in enumerate(
        [
            (a - ul / 2, F + rr),
            (a + ul / 2, F + rr),
            (a + ul / 2, F + L),
            (a - ul / 2, F + L),
        ]
    ):
        column("b" + str(i), x, z, sv)
    return p


prior216 = dict(
    W=(5.92, 0.351),
    D=(5.956, 0.35),
    w=(0.428, 0.143),
    sill=(0.844, 0.096),
    head=(2.798, 0.12),
    H=(2.95, 0.136),
    step=(0.26, 0.104),
    u=(1.288, 0.702),
    door=(0.975, 0.11),
    cap=(2.067, 0.073),
    side=(0.58, 0.116),
    ac=(0.305, 0.236),
    aw=(0.827, 0.106),
    aw2=(0.755, 0.106),
    case=(1.891, 0.136),
    aw3=(0.763, 0.165),
    vent=(0.76, 0.126),
    ventu=(2.16, 0.25),
    ventl=(1.82, 0.169),
    vh=(2.268, 0.133),
    desk=(0.785, 0.060),
    tx=(1.31, 0.352),
    tz=(4.211, 0.366),
    tw=(0.912, 0.146),
    tl=(1.55, 0.168),
    a=(2.707, 0.343),
    F=(1.824, 0.295),
    d=(0.691, 0.117),
    dw=(1.302, 0.104),
    ih=(0.85, 0.064),
    L=(3.187, 0.411),
    ul=(0.613, 0.111),
    sv=(1.602, 0.106),
)

poses216 = {191: [1.442, 1.132, 1.689, 124.4], 192: [4.11, 4.282, 1.65, 122.4]}

marks216 = {
    191: [
        ("e0t", 1334, 333),
        ("e0b", 1333, 651),
        ("e1t", 1554, 326),
        ("e1b", 1552, 662),
        ("k0t", 1268, 355),
        ("k0b", 1268, 632),
        ("k1t", 1161, 344),
        ("k2t", 933, 351),
        ("k3t", 826, 381),
        ("k3b", 826, 590),
        ("h0t", 246, 214),
        ("h2t", 78, 278),
        ("w0t", 758, 348),
        ("w0b", 758, 444),
        ("w1t", 714, 346),
        ("w1b", 714, 443),
        ("w2t", 674, 346),
        ("w2b", 674, 443),
        ("w3t", 623, 348),
        ("w3b", 623, 446),
        ("w4t", 577, 353),
        ("w5t", 546, 355),
        ("w6t", 515, 362),
        ("s1t", 389, 488),
        ("s1b", 389, 560),
        ("s3b", 547, 584),
        ("b0t", 520, 425),
        ("b1t", 476, 429),
        ("s0t", 473, 545),
        ("s0b", 475, 625),
        ("s3t", 551, 511),
        ("r0t", 561, 506),
        ("r3t", 640, 449),
        ("t0t", 743, 479),
        ("t1t", 671, 484),
        ("t2t", 678, 458),
        ("t3t", 722, 452),
    ],
    192: [
        ("w0t", 947, 338),
        ("w1t", 918, 326),
        ("w2t", 885, 315),
        ("w3t", 811, 292),
        ("w3b", 811, 486),
        ("w4t", 718, 280),
        ("w4b", 718, 499),
        ("w5t", 625, 279),
        ("w5b", 625, 502),
        ("w6t", 532, 291),
        ("w6b", 532, 491),
        ("set", 520, 278),
        ("swt", 962, 323),
        ("nwt", 1248, 346),
        ("e0t", 1279, 383),
        ("k0t", 1263, 387),
        ("k1t", 1241, 387),
        ("k2t", 1201, 387),
        ("k3t", 1152, 386),
        ("h0t", 1310, 355),
        ("h1t", 1446, 348),
        ("h1b", 1446, 517),
        ("b1t", 1299, 442),
        ("b0t", 1246, 434),
        ("s1t", 1390, 493),
        ("s2t", 1350, 534),
        ("r1t", 1381, 541),
        ("b2t", 792, 436),
        ("b3t", 837, 429),
    ],
}
prior228 = dict(
    W=(5.92, 0.351),
    D=(5.956, 0.35),
    w=(0.28, 0.157),
    sill=(0.844, 0.096),
    head=(2.798, 0.12),
    H=(2.95, 0.136),
    step=(0.24, 0.104),
    u=(4.729, 0.95),
    door=(0.975, 0.11),
    cap=(2.038, 0.098),
    side=(0.547, 0.084),
    ac=(0.305, 0.236),
    aw=(0.574, 0.12),
    aw2=(0.941, 0.104),
    case=(1.91, 0.094),
    aw3=(0.763, 0.165),
    vent=(0.76, 0.126),
    ventu=(1.947, 0.364),
    ventl=(2.02, 0.216),
    vh=(2.445, 0.171),
    desk=(0.785, 0.060),
    tx=(4.728, 0.348),
    tz=(3.88, 0.386),
    tw=(0.912, 0.146),
    tl=(1.55, 0.168),
    a=(2.704, 0.431),
    F=(2.056, 0.292),
    d=(0.293, 0.076),
    dw=(1.421, 0.11),
    ih=(0.85, 0.064),
    L=(3.71, 0.411),
    ul=(0.523, 0.129),
    sv=(1.602, 0.106),
    rr=(0.676, 0.105),
)

poses228 = {193: [3.852, 1.797, 1.607, 122.0]}

marks228 = {
    193: [
        ("e0t", 1494, 337),
        ("e0b", 1491, 603),
        ("e1t", 1617, 352),
        ("e1b", 1617, 578),
        ("k0t", 28, 349),
        ("k0b", 28, 624),
        ("k1t", 125, 329),
        ("k2t", 385, 333),
        ("k3t", 513, 367),
        ("k3b", 511, 610),
        ("h0t", 1135, 302),
        ("h0b", 1135, 544),
        ("h1b", 1385, 677),
        ("w6t", 580, 335),
        ("w6b", 580, 446),
        ("w5t", 628, 334),
        ("w5b", 628, 446),
        ("w4t", 675, 331),
        ("w4b", 675, 447),
        ("w3t", 731, 331),
        ("w3b", 731, 446),
        ("w2t", 779, 337),
        ("w1t", 813, 342),
        ("w0t", 840, 347),
        ("set", 555, 332),
        ("swt", 852, 346),
        ("r2t", 711, 454),
        ("s2t", 881, 548),
        ("s1t", 960, 538),
        ("s0t", 997, 484),
        ("s3t", 967, 473),
        ("s2b", 893, 632),
        ("s1b", 962, 620),
        ("r1t", 839, 531),
        ("b2t", 744, 415),
        ("b0t", 924, 426),
        ("t1t", 585, 491),
        ("t0t", 670, 496),
        ("t2t", 608, 461),
        ("t3t", 664, 459),
        ("h1t", 1384, 169),
    ]
}
cases = {
    216: (prior216, poses216, marks216, 99.8995, -4.22, 4.27, 0.2252, 0.1526, 66),
    228: (prior228, poses228, marks228, 95.6565, 4.26, 4.375, 0.8564, 0.1575, 41),
}


def inspect(number, check=False):
    P, C, M, x0, span, depth, centre, width, n = cases[number]

    def model(**p):
        return lab(**p, east=number == 228)

    def fit(priors=P, marks=M, omit=None, label="all"):
        p, cams, errors = angular_fit(priors, C, marks, model, width=1600, omit=omit)
        u = p["u"] / p["W"]
        gap = p["door"] / p["W"]
        residuals = np.concatenate(list(errors.values()))
        x = x0 + span * u
        print(
            number,
            label,
            len(residuals),
            "x",
            round(x, 3),
            "fractions",
            round(u, 5),
            round(gap, 5),
            "degrees p50,p95,max",
            np.percentile(residuals, [50, 95, 100]).round(3),
        )
        if check:
            assert abs(u - centre) < 0.018 and abs(gap - width) < 0.02
            assert (
                np.median(residuals) < 0.85
                and np.percentile(residuals, 95) < 2.57
                and max(residuals) < 3.54
            )
        if label == "all":
            if check:
                assert len(residuals) == n and len(cams) == len(C)
                assert abs(u - centre) < 0.0006 and abs(gap - width) < 0.0006
                assert x > 98.88 and p["door"] < p["W"] / 5
            X = lambda x: round(x * abs(span) / p["W"], 3)
            Z = lambda z: round(z * depth / p["D"], 3)
            print(
                "plan",
                {
                    k: (float(X(a)), float(Z(b)))
                    for k, (a, b, _) in model(**p).items()
                    if k.endswith("t") and k[0] in "eshktbr"
                },
            )
            print(
                "cams", {i: [float(X(c[0])), float(Z(c[1]))] for i, c in cams.items()}
            )
        return x

    result = [fit()]
    if len(C) > 1:
        for i in C:
            result.append(fit(omit=i, label="omit " + str(i)))
    for ratio in [0.82, 1.0, 1.16]:
        result.append(
            fit({**P, "W": (P["W"][0] * ratio, 0.11)}, label="width " + str(ratio))
        )
    for group in ["w", "k", "h", "sbtr"]:
        reduced = {i: [s for s in a if s[0][0] not in group] for i, a in M.items()}
        result.append(fit(marks=reduced, label="omit " + group))
    return np.array(result)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--check", action="store_true")
    check = args.parse_args().check
    a, b = [inspect(i, check) for i in cases]
    if check:
        assert 0.21 < min(b) - max(a) < max(b) - min(a) < 0.52
