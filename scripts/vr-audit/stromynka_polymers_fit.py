"""Two doors and two street windows in the polymer lab on Stromynka.

Entrance wall at z=0. u increases to the right as seen facing the dark
door, v points through the windows. The red inner door is in the left
wall at u=0. Two hypotheses are tested as well as an unconstrained room.
These are shape checks, not a reconstruction of interior partitions.
"""

from stromynka_instruments_fit import controls
from stromynka_sun_fit import lab, oP
from bundle import angular_fit
import numpy as np

marks = {
    90: controls(
        (-80, 90, 163, 483, dict(c1t=(183, 191), c0t=(401, 186), f1t=(188, 415))),
        (
            110,
            -12,
            110,
            525,
            dict(d0t=(173, 163), d1t=(360, 173), d0b=(198, 412), d1b=(333, 393)),
        ),
        (
            -80,
            10,
            106,
            541,
            dict(w00t=(249, 268), w01t=(302, 268), w10b=(393, 349), w11b=(441, 349)),
        ),
    )
    + [
        ("side0", 837, 377),
        ("side1", 900, 378),
        ("base0", 836, 499),
        ("base1", 900, 500),
    ],
    91: controls(
        (-5, 90, 166, 483, dict(c1t=(211, 112), c0t=(378, 134), f1t=(197, 292))),
        (
            178,
            -3,
            97,
            554,
            dict(d0t=(204, 238), d1t=(281, 239), d0b=(208, 352), d1b=(279, 348)),
        ),
        (
            -3,
            10,
            129,
            527,
            dict(w00t=(211, 221), w01t=(295, 227), w10b=(422, 348), w11b=(486, 343)),
        ),
    )
    + [("side0", 1297, 375), ("side1", 1334, 378), ("base1", 1335, 466)],
    92: controls(
        (
            -86,
            90,
            165,
            483,
            dict(c1t=(135, 141), c0t=(325, 144), f1t=(122, 337), f0t=(316, 347)),
        ),
        (
            110,
            -3,
            93,
            523,
            dict(d0t=(298, 219), d1t=(378, 221), d0b=(300, 371), d1b=(373, 354)),
        ),
        (
            -90,
            10,
            115,
            494,
            dict(
                w00t=(127, 229),
                w01t=(187, 230),
                w10t=(275, 233),
                w11t=(331, 233),
                w10b=(275, 320),
                w11b=(337, 321),
            ),
        ),
        (28, 2, 91, 490, dict(side0=(250, 219), side1=(325, 225), base1=(326, 392))),
    ),
}


def polymer(sv, swid, sht, **kw):
    pts = lab(**kw)
    for i, k in enumerate([1, -1]):
        pts["side" + str(i)] = (0.004, sv + 0.5 * k * swid, sht)
        pts["base" + str(i)] = (0.004, sv + 0.5 * k * swid, 0)
    return pts


cameras = {
    90: [4.55, 1.46, 1.55, 169],
    91: [4.2, 4.7, 1.5, 91],
    92: [2.57, 3.2, 1.52, 174],
}


def solve(shape=None, omit=None):
    P = {k: v for k, v in oP.items() if k not in ("W", "D", "wa", "wb", "du", "dw")}
    P.update(
        W=(5.0, 1.15),
        D=(6.3, 1.08),
        du=(3.91, 1.18),
        dw=(1.34, 0.138),
        wa=(1.214, 0.22),
        wb=(1.211, 0.22),
        sv=(1.64, 0.77),
        swid=(0.945, 0.118),
        sht=(2.05, 0.112),
    )
    if shape:
        P.update(W=(shape[0], 0.001), D=(shape[1], 0.001))
    return angular_fit(P, cameras, marks, polymer, omit=omit, width=1600)


if __name__ == "__main__":
    for shape in [None, (3.965, 7.043), (4.554, 7.59)]:
        for omit in [None, 90, 91, 92] if shape is None else [None]:
            p, cams, errors = solve(shape, omit)
            e = np.concatenate(list(errors.values()))
            print(
                shape,
                omit,
                len(e),
                round(np.median(e), 3),
                round(np.percentile(e, 90), 3),
                *[
                    f"{v:.3f}"
                    for v in [
                        p["W"],
                        p["D"],
                        p["W"] / p["D"],
                        p["du"] / p["W"],
                        p["sv"] / p["D"],
                    ]
                ],
            )
            if not omit and not shape:
                print({k: round(float(n), 3) for k, n in p.items()})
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
