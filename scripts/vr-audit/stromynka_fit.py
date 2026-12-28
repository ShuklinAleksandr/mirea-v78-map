"""Stromynka 1–2. Points on the two full spheres, grouped by the
perspective view used to read them (yaw, pitch, field of view, pixels).
The fit uses spherical bearings only. Multiple looks at the same camera
are not independent observations or additional views for triangulation.

Origin at the lower portal on the first plan. Local X points from the
mirror to the courtyard. Transverse Z increases towards the turnstiles.
Index 0 is the side towards the long corridor, index 1 towards 200.
Scale priors from the opposite jambs, the rear wall and the stair bay on
both Pulse floors. Heights rely on the relative camera height and visible
features, not on levelling. All dimensions in the fit are estimates.
"""

from d313_fit import image_ray
from bundle import angular_fit
import argparse
import numpy as np

oP = dict(
    side=(1.248, 0.064),
    full=(3.656, 0.18),
    back=(6.31, 0.28),
    face=(8.89, 0.38),
    base=(0.795, 0.21),
    run=(3.865, 0.36),
    mid=(2.18, 0.19),
    rise=(2.18, 0.19),
    reach=(0.59, 0.32),
    ser=(1.188, 0.081),
    outside=(1.38, 0.13),
    rail=(0.86, 0.13),
    post=(1.385, 0.12),
    px=(0.047, 0.18),
    ph=(1.08, 0.14),
    apex=(2.555, 0.22),
    belt=(1.0, 0.13),
    win=(0.85, 0.125),
    top=(2.65, 0.3),
    mw=(1.07, 0.21),
    shelf=(0.84, 0.12),
    cap=(3.211, 0.38),
    deep=(0.59, 0.18),
    pillar=(1.29, 0.19),
    first=(2.2, 0.35),
    pier=(1.58, 0.22),
    second=(4.61, 0.53),
    third=(7.105, 0.65),
    rear=(1.56, 0.32),
    out=(3.64, 0.18),
    span=(1.68, 0.22),
    lintel=(0.85, 0.21),
    crest=(0.08, 0.38),
    corr=(0.6, 0.38),
    far=(2.51, 0.44),
    ce=(2.12, 0.22),
)
oC = {1: [1.03, 0, 1.52, -67], 2: [-5.50, 0, 3.718, 24]}


def stair(
    upper,
    side,
    full,
    back,
    face,
    base,
    run,
    mid,
    rise,
    reach,
    ser,
    outside,
    rail,
    post,
    px,
    ph,
    apex,
    belt,
    win,
    top,
    mw,
    shelf,
    cap,
    deep,
    pillar,
    first,
    pier,
    second,
    third,
    rear,
    out,
    span,
    lintel,
    crest,
    corr,
    far,
    ce,
):
    pts = {}
    L = base + run
    for i in range(13):
        pts[f"low{i}"] = (-base - run * i / 12, 0, mid * (i + 1) / 13)
    for k, s in enumerate([-1, 1]):
        z = s * side
        pts[f"l{k}"] = (-base, z, 0)
        pts[f"c{k}"] = (0, z, 0)
        pts[f"at{k}"] = (-lintel, z, apex)
        pts[f"st{k}"] = (-base, ser * s, rail + mid / 13)
        pts[f"sb{k}"] = (-L, ser * s, rail + mid)
        pts[f"post{k}"] = (-L - px, s * post, mid)
        pts[f"pTop{k}"] = (-L - px, s * post, mid + ph)
        pts[f"west{k}"] = (-back, s * full, mid)
        pts[f"r{k}"] = (-L, full * s, mid + rise / upper)
        pts[f"r0{k}"] = (-L, full * s, mid)
        pts[f"end{k}"] = (-reach, full * s, mid + rise)
        pts[f"endTop{k}"] = (-reach, full * s, mid + rise + top)
        pts[f"z{k}"] = (-reach, span * s, mid + rise + top)
        pts[f"rail{k}"] = (-reach, (outside + 0.078) * s, mid + rise + rail)
        pts[f"win{k}"] = (-reach, s * win, mid + rise + belt)
        pts[f"winTop{k}"] = (-reach, s * win, mid + rise + top)
        for i in range(upper):  # numbering from the uppermost nosing downwards
            pts[f"u{k}_{i}"] = (
                -reach - (L - reach) * i / (upper - 1),
                outside * s,
                mid + rise * (upper - i) / upper,
            )
        pts[f"m{k}"] = (-back + 0.12, s * mw, mid + shelf)
        pts[f"mTop{k}"] = (-back + 0.12, s * mw, mid + cap)
        pts[f"front{k}"] = (-back + deep, s * mw * 1.04, mid + shelf)
        pts[f"first{k}"] = (first, s * pillar, 0.0)
        pts[f"second{k}"] = (second, s * pier, 0.0)
        pts[f"third{k}"] = (third, s * rear, 0.0)
        pts[f"corr{k}"] = (corr, s * full, mid + rise + ce)
        pts[f"far{k}"] = (far, s * full, mid + rise + ce)
        pts[f"out{k}"] = (0, s * out, 0.0)
    pts["floor"] = (-base, 0, 0)
    pts["left"] = (face, 0, 0.0)
    pts["crest"] = (-reach, 0, mid + rise - crest)
    return pts


frames = [
    [
        1,
        [-112, -11, 94, 950],
        {
            "low0": [466, 707],
            "low1": [466, 648],
            "low2": [466, 598],
            "low3": [466, 557],
            "low4": [466, 523],
            "low5": [466, 494],
            "low6": [466, 469],
            "low7": [466, 447],
            "low8": [466, 429],
            "low9": [466, 412],
            "low10": [466, 397],
            "low11": [466, 384],
            "low12": [466, 371],
            "floor": [468, 730],
            "l1": [210, 730],
            "l0": [725, 724],
            "at1": [171, 122],
            "at0": [769, 137],
            "st1": [194, 535],
            "st0": [733, 536],
            "sb1": [366, 290],
            "sb0": [572, 293],
            "mTop1": [406, 166],
            "mTop0": [525, 167],
            "m1": [408, 323],
            "m0": [520, 323],
        },
    ],
    [
        2,
        [-24, 0, 123, 1100],
        {
            "st0": [478, 701],
            "st1": [618, 701],
            "first0": [504, 692],
            "first1": [591, 690],
        },
    ],
    [
        2,
        [8, -19, 68, 890],
        {
            "u1_0": [245, 180],
            "u1_1": [263, 203],
            "u1_2": [281, 227],
            "u1_3": [302, 253],
            "u1_4": [326, 280],
            "u1_5": [352, 315],
            "u1_6": [380, 352],
            "u1_7": [413, 394],
            "u1_8": [450, 441],
            "u1_9": [492, 498],
            "u1_10": [545, 562],
            "u1_11": [599, 632],
            "pTop1": [778, 414],
            "post1": [724, 819],
            "end1": [481, 173],
        },
    ],
    [
        2,
        [-60, -22, 65, 872],
        {
            "u0_0": [694, 117],
            "u0_1": [676, 143],
            "u0_2": [657, 167],
            "u0_3": [631, 198],
            "u0_4": [604, 229],
            "u0_5": [587, 267],
            "u0_6": [556, 307],
            "u0_7": [522, 354],
            "u0_8": [486, 404],
            "u0_9": [449, 457],
            "u0_10": [398, 518],
            "pTop0": [157, 374],
            "post0": [210, 818],
            "end0": [429, 119],
        },
    ],
    [
        2,
        [47, -27, 80, 791],
        {"r1": [400, 363], "r01": [399, 383], "west1": [690, 417], "pTop1": [294, 291]},
    ],
    [
        2,
        [-96, -31, 75, 748],
        {"r0": [360, 313], "r00": [364, 331], "west0": [67, 377], "pTop0": [499, 238]},
    ],
    [
        2,
        [157, -7, 115, 904],
        {"m1": [149, 651], "m0": [649, 648], "front1": [32, 741], "front0": [750, 735]},
    ],
    [1, [68, -14, 105, 945], {"left": [461, 464]}],
    [1, None, {"out0": [627, 502], "out1": [1566, 503]}],
    [
        1,
        [-111, -10, 120, 930],
        {"c0": [706, 755], "c1": [198, 762], "at1": [274, 257], "at0": [634, 268]},
    ],
    [2, [157, 24, 112, 955], {"mTop1": [254, 257], "mTop0": [627, 262]}],
    [
        2,
        [-25, 12, 76, 904],
        {
            "at0": [300, 671],
            "at1": [624, 671],
            "z0": [271, 220],
            "z1": [647, 220],
            "endTop0": [101, 220],
            "endTop1": [823, 219],
            "winTop0": [373, 220],
            "winTop1": [544, 220],
            "win0": [368, 425],
            "win1": [550, 426],
            "rail0": [285, 427],
            "rail1": [638, 430],
            "end0": [52, 544],
            "end1": [877, 544],
            "u0_0": [285, 551],
            "u1_0": [635, 551],
            "crest": [461, 561],
            "second0": [385, 800],
            "second1": [533, 800],
            "third0": [406, 746],
            "third1": [512, 745],
            "left": [455, 723],
            "corr0": [174, 368],
            "corr1": [748, 355],
            "far0": [215, 398],
            "far1": [700, 389],
        },
    ],
    [
        1,
        [68, -26, 115, 864],
        {
            "first0": [202, 650],
            "first1": [646, 647],
            "second0": [335, 443],
            "second1": [524, 445],
            "third0": [372, 379],
            "third1": [479, 379],
        },
    ],
]

oM = {i: [] for i in oC}
for view, frame, marks in frames:
    for name, uv in marks.items():
        a, b, c = image_ray(uv, frame)
        x = (np.arctan2(b, a) * 800 / np.pi + 799.5) % 1600
        y = 399.5 - np.arctan2(c, np.hypot(a, b)) * 800 / np.pi
        oM[view].append((name, x, y))


def fit_check(check=True):
    def fit(n, prior=oP, drop=()):
        marks = {
            i: [r for r in rows if not r[0].startswith(drop)] for i, rows in oM.items()
        }

        def model(**p):
            return stair(n, **p)

        params, cams, errors = angular_fit(
            prior, oC, marks, model, width=1600, platforms={2: "mid"}, noise=0.008
        )
        a = np.concatenate(list(errors.values()))
        score = np.sum(np.sqrt(1 + (np.deg2rad(a) / 0.008) ** 2) - 1)
        print(
            n,
            drop,
            len(a),
            np.percentile(a, [50, 90, 100]).round(3),
            "loss",
            round(float(score), 2),
            "runs",
            round(float(params["run"]), 2),
            round(float(params["run"] + params["base"] - params["reach"]), 2),
            "corridor",
            round(float((params["corr"] + params["far"]) * 0.5), 2),
        )
        return params, a, score

    p, a, score = fit(13)
    print({k: round(float(v), 3) for k, v in p.items()})
    comparisons = [fit(n) for n in (12, 14, 15)]
    if check:
        assert (
            len(a) == 112
            and np.median(a) < 0.46
            and np.percentile(a, 90) < 1.07
            and a.max() < 1.65
        )
        assert min(r[2] for r in comparisons) > 1.55 * score
        assert abs(p["side"] - 1.248) < 0.035 and 3.48 < p["mid"] + p["rise"] < 3.96
        assert abs(-54.51 + (p["corr"] + p["far"]) * 0.5 - (-53.1502)) < 0.15
    for drop in [
        ("first", "second", "third"),
        ("mTop", "m0", "m1", "front"),
        ("st", "sb", "rail", "post", "pTop"),
        ("win", "crest", "z"),
    ]:
        p, a, score = fit(13, drop=drop)
        if check:
            assert np.median(a) < 0.54 and np.percentile(a, 90) < 1.17
    for h in (1.71, 2.4):
        p, a, score = fit(
            13, prior=dict(oP, mid=(h, 0.15), rise=(h, 0.15), run=(h * 1.9, 0.26))
        )
        if check:
            assert np.median(a) < 0.56 and np.percentile(a, 90) < 1.23


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    fit_check(parser.parse_args().check)
