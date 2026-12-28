"""Compare the five stations for the VR room at Stromynka.

u increases from left to right when facing the grey door.
v increases from that wall to the windows. The approximate depth prior is
common to the four candidates. First estimate width without giving the
candidate's width to the fit. Then hold both dimensions fixed for each.
"""

import numpy as np
from bundle import angular_fit

oP = dict(
    W=(6.016, 2.1),
    D=(7.43, 0.34),
    center=(0.492, 0.238),
    door=(0.994, 0.19),
    dh=(2.058, 0.096),
    ceiling=(2.91, 0.236),
    sill=(0.771, 0.126),
    high=(2.391, 0.215),
    offset=(0.496, 0.07),
    separation=(0.328, 0.043),
    window=(1.584, 0.192),
    screen=(0.438, 0.13),
    half=(0.85, 0.21),
    sh=(1.89, 0.25),
    height=(0.93, 0.138),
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
    offset,
    separation,
    window,
    screen,
    half,
    sh,
    height,
):
    p = {}
    for i, k in enumerate([-1, 1]):
        for key, ht in [("b", 0), ("t", ceiling)]:
            p[f"c{i}" + key] = [i * W, 0, ht]
            p[f"f{i}" + key] = [i * W, D, ht]
            p[f"d{i}" + key] = [center * W + 0.5 * k * door, 0, ht and dh]
            p[f"e{i}" + key] = [
                0.106,
                screen * D - k * half,
                sh + (height * 0.5 if ht else -height * 0.5),
            ]
            for j in [0, 1, 2]:
                x = W * (offset + (1 - j) * separation) - k * window * 0.5
                p[f"w{j}{i}" + key] = [x, D - 0.028, high if ht else sill]
    return p


oC = {
    46: [3.666, 1.321, 1.47, 135],
    47: [5.987, 2.823, 1.47, 169],
    48: [3.644, 3.911, 1.47, 46],
    49: [5.92, 5.421, 1.47, 171],
    50: [2.68, 6.37, 1.47, 207],
}
frames = [
    [
        46,
        None,
        dict(
            c1t=(138, 294),
            f1t=(486, 343),
            f0t=(750, 345),
            c0t=(1121, 296),
            c0b=(1121, 520),
            d0t=(1308, 330),
            d1t=(1479, 318),
            d0b=(1307, 618),
            d1b=(1476, 624),
            e0t=(869, 369),
            e1t=(964, 364),
            e1b=(964, 434),
            e0b=(869, 428),
            w00t=(487, 373),
            w01t=(533, 374),
            w10t=(556, 375),
            w11t=(604, 375),
            w20t=(641, 375),
            w21t=(695, 376),
            w10b=(556, 450),
            w11b=(604, 449),
        ),
    ],
    [
        47,
        None,
        dict(
            c1t=(1401, 285),
            c1b=(1400, 527),
            f1t=(377, 314),
            f0t=(696, 343),
            c0t=(998, 342),
            d0t=(1070, 377),
            d1t=(1116, 373),
            d0b=(1070, 499),
            e0t=(843, 378),
            e1t=(912, 378),
            e0b=(843, 419),
            e1b=(911, 419),
            w00t=(384, 358),
            w01t=(461, 359),
            w10t=(497, 361),
            w11t=(563, 363),
            w20t=(600, 369),
            w21t=(648, 373),
            w00b=(383, 462),
            w01b=(463, 462),
        ),
    ],
    [
        48,
        None,
        dict(
            c1t=(401, 319),
            f1t=(782, 320),
            f0t=(1196, 322),
            c0t=(31, 323),
            d0t=(161, 369),
            d1t=(217, 366),
            d0b=(161, 494),
            d1b=(217, 494),
            e0t=(1445, 357),
            e1t=(1546, 361),
            e0b=(1445, 426),
            e1b=(1546, 425),
            w00t=(794, 370),
            w01t=(839, 365),
            w10t=(879, 360),
            w11t=(963, 358),
            w20t=(1027, 358),
            w21t=(1113, 360),
            w10b=(879, 476),
            w11b=(963, 486),
        ),
    ],
    [
        49,
        None,
        dict(
            c1t=(1344, 309),
            c1b=(1344, 485),
            f1t=(330, 251),
            f1b=(327, 545),
            f0t=(774, 338),
            c0t=(1051, 341),
            d0t=(1133, 384),
            d1t=(1167, 384),
            e0t=(941, 379),
            e1t=(997, 380),
            e0b=(941, 417),
            e1b=(997, 419),
            w00t=(341, 342),
            w01t=(452, 337),
            w00b=(342, 497),
            w01b=(452, 512),
            w10t=(539, 338),
            w11t=(645, 352),
            w20t=(686, 364),
            w21t=(740, 370),
        ),
    ],
    [
        50,
        None,
        dict(
            c1t=(1504, 348),
            f1t=(249, 288),
            f0t=(906, 301),
            c0t=(1256, 345),
            d0t=(1352, 385),
            d1t=(1387, 384),
            e0t=(1167, 371),
            e1t=(1220, 376),
            e0b=(1167, 421),
            e1b=(1220, 416),
            w00t=(253, 352),
            w01t=(280, 348),
            w10t=(301, 318),
            w11t=(479, 263),
            w10b=(303, 544),
            w20t=(666, 265),
            w21t=(847, 326),
        ),
    ],
]
oM = {i: [(k, *v) for k, v in points.items()] for i, _, points in frames}


def check():
    p, c, e = angular_fit(oP, oC, oM, lab, width=1600)
    a = np.concatenate(list(e.values()))
    print("marks", len(a), "median p90 max", np.percentile(a, [50, 90, 100]).round(3))
    print("free", {k: round(float(v), 3) for k, v in p.items()})
    assert len(a) == 98 and np.percentile(a, 90) < 1.9
    for n in oC:
        p, c, e = angular_fit(oP, oC, oM, lab, omit=n, width=1600)
        r = p["W"] / p["D"]
        print("without", n, round(r, 3), round(p["center"], 3), round(p["door"], 3))
        assert 0.949 < r < 0.97 and 0.421 < p["center"] < 0.436
    for k, w, z in [
        ("1zv", 3.76, 7.41),
        ("1x5", 5.51, 7.48),
        ("204", 7.359, 7.50),
        ("20o", 8.925, 7.36),
    ]:

        def fixed(**rest):
            return lab(w, z, **rest)

        forced = {k: v for k, v in oP.items() if k not in ("W", "D")}
        p, c, e = angular_fit(forced, oC, oM, fixed, width=1600)
        a = np.concatenate(list(e.values()))
        print(
            "fixed",
            k,
            w,
            z,
            "median p90 max",
            np.percentile(a, [50, 90, 100]).round(3),
            round(p["center"], 3),
            round(p["door"], 3),
        )
        assert (np.percentile(a, 90) < 2.1) == (k == "204")
        if k == "204":
            assert abs(p["center"] - 0.428) < 0.003 and abs(p["door"] - 0.92) < 0.02


if __name__ == "__main__":
    check()
