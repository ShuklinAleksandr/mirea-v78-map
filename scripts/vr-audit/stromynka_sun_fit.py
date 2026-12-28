"""Room 54-58. A sensitivity check, not an instruction to move room 459.

Local +x goes to the right as seen facing the projection screen, +z
towards the street. The two opposite facades are independent cross-checks,
not constraints on the fit. No OSM data is downloaded by this script.
"""

import numpy as np
from bundle import angular_fit
from rotation import rotation
from d313_fit import image_ray

oP = dict(
    W=(5.865, 2.4),
    D=(7.378, 0.295),
    du=(0.944, 0.45),
    dw=(0.854, 0.089),
    dh=(2.044, 0.096),
    ct=(2.85, 0.244),
    sill=(0.78, 0.116),
    high=(2.471, 0.188),
    offset=(0.55, 0.063),
    sep=(0.521, 0.062),
    wa=(1.74, 0.365),
    wb=(2.189, 0.435),
    middle=(0.574, 0.086),
    bottom=(1.011, 0.133),
    sw=(2.964, 0.335),
    sh=(1.743, 0.21),
)


def lab(W, D, du, dw, dh, ct, sill, high, offset, sep, wa, wb, middle, bottom, sw, sh):
    p = {}
    for i, k in enumerate([-1, 1]):
        for key, ht in [("b", 0), ("t", ct)]:
            p[f"c{i}" + key] = [i * W, 0, ht]
            p[f"f{i}" + key] = [i * W, D, ht]
            p[f"d{i}" + key] = [du + 0.5 * k * dw, 0.002, ht and dh]
            p[f"e{i}" + key] = [
                W * middle + 0.5 * k * sw,
                0.132,
                bottom + (sh if ht else 0),
            ]
            for j in [0, 1]:
                x = W * (offset + (0.5 - j) * sep) - k * (wa if not j else wb) * 0.5
                p[f"w{j}{i}" + key] = [x, D - 0.028, high if ht else sill]
    return p


oC = {
    54: [1.161, 1.091, 1.55, 210],
    55: [1.253, 3.661, 1.55, 249],
    56: [3.787, 5.936, 1.55, 292],
    57: [1.911, 6.312, 1.55, 263],
    58: [3.794, 1.252, 1.55, 304],
}
frames = [
    [
        54,
        dict(
            f1t=(138, 342),
            f0t=(350, 341),
            w00t=(145, 352),
            w01t=(187, 352),
            w10t=(226, 347),
            w11t=(334, 348),
            w10b=(227, 427),
            w11b=(334, 428),
            c0t=(801, 198),
            c1t=(1451, 310),
            d0t=(900, 293),
            d1t=(1149, 270),
            e1t=(1436, 310),
            e1b=(1437, 448),
        ),
    ],
    [
        55,
        dict(
            c0t=(797, 301),
            c1t=(1096, 328),
            f1t=(1452, 326),
            f0t=(186, 296),
            d0t=(847, 365),
            d1t=(901, 366),
            d1b=(901, 498),
            d0b=(847, 495),
            e0t=(915, 315),
            e1t=(1079, 343),
            e0b=(914, 448),
            e1b=(1078, 430),
            w00t=(1453, 342),
            w01t=(1511, 332),
            w00b=(1452, 433),
            w01b=(1511, 439),
            w10t=(1572, 318),
            w11t=(175, 311),
            w10b=(1576, 452),
            w11b=(175, 448),
        ),
    ],
    [
        56,
        dict(
            c0t=(600, 351),
            c1t=(849, 333),
            f1t=(1431, 262),
            f0t=(265, 314),
            d0t=(637, 375),
            d1t=(669, 373),
            d0b=(638, 451),
            e0t=(677, 341),
            e1t=(827, 335),
            e0b=(676, 428),
            e1b=(827, 432),
            w00t=(1439, 265),
            w00b=(1439, 472),
            w10t=(123, 280),
            w11t=(252, 322),
            w10b=(122, 464),
            w11b=(250, 436),
        ),
    ],
    [
        57,
        dict(
            c0t=(752, 335),
            c1t=(973, 339),
            f1t=(1391, 275),
            f0t=(375, 285),
            d0t=(784, 375),
            d1t=(819, 376),
            e0t=(826, 341),
            e1t=(959, 348),
            e0b=(826, 426),
            e1b=(958, 426),
            w00t=(1396, 274),
            w00b=(1397, 461),
            w10t=(106, 202),
            w11t=(349, 301),
            w10b=(107, 514),
            w11b=(348, 452),
        ),
    ],
    [
        58,
        dict(
            c0t=(349, 310),
            c1t=(855, 237),
            f1t=(1404, 333),
            f0t=(49, 347),
            d0t=(389, 359),
            d1t=(426, 347),
            d0b=(389, 497),
            d1b=(424, 523),
            e0t=(430, 270),
            e1t=(808, 232),
            e0b=(429, 451),
            e1b=(808, 485),
            w00t=(1412, 344),
            w01t=(1481, 342),
            w10t=(1532, 345),
            w11t=(24, 353),
            w00b=(1413, 432),
            w01b=(1481, 430),
        ),
    ],
]
oM = {i: [(k, *v) for k, v in points.items()] for i, points in frames}

# yaw, pitch, horizontal FOV, side, and observations (u,v, projected x,z).
# Corners of OSM ways 107699014 and 107699026 registered to the level-4
# anchor triplet. Keep the two separate estimates for 57.
across_street = [
    (
        57,
        [-136.02, -4.664, 69, 553],
        [(231, 230, 11.72, 119.58), (347, 231, -2.67, 114.17)],
    ),
    (56, [-137.93, -3.12, 47, 434], [(134, 181, -2.67, 114.17)]),
]


def check(omit=None):
    p, cams, errors = angular_fit(oP, oC, oM, lab, width=1600, omit=omit)
    e = np.concatenate(list(errors.values()))
    print(
        f"omit {str(omit):4} n={len(e):2} median={np.median(e):.3f}° W={p['W']:.3f} D={p['D']:.3f} door={p['du']:.3f}"
    )
    for i, F, L in across_street:
        if omit == i:
            continue
        for x, y, X, Z in L:
            c = cams[i]
            a, b, _ = rotation(c[3:]) @ image_ray((x, y), F)
            # Window reveal approximately at z=69.4 in the plan.
            station = X - a / b * (Z - 69.4 + p["D"] - c[1])
            print(
                f"  {i} u={x} station x={station:.2f} room start x={station-c[0]:.2f}"
            )


if __name__ == "__main__":
    for omit in [None, *oC]:
        check(omit)
