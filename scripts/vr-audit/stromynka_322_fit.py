"""One room behind menu item 322.1 and the detached state 322.2.

All observations on equirectangular 1600x800 views. Fit aspect ratios and
positions as fractions of the door wall. No transfer of scene IDs to the
neighbouring rooms or assumption that both doors are open for routing.
"""

import numpy as np
from bundle import angular_fit

oP = dict(
    W=(7.948, 1.67),
    D=(7.36, 1.52),
    du=(0.87, 0.286),
    q=(5.18, 1.31),
    dw=(0.834, 0.095),
    dh=(2.056, 0.089),
    ct=(2.84, 0.266),
    sill=(0.949, 0.118),
    high=(2.535, 0.218),
    offset=(0.48, 0.146),
    sep=(0.251, 0.062),
    wa=(1.376, 0.351),
    gap=(0.852, 0.226),
    bottom=(1.02, 0.164),
    sw=(2.884, 0.476),
    sh=(1.861, 0.277),
    su=(0.481, 0.167),
    bar=(0.171, 0.089),
    u=(1.125, 0.53),
    cond=(2.344, 0.185),
    shift=(0.027, 0.192),
)


def lab(
    W,
    D,
    du,
    q,
    dw,
    dh,
    ct,
    sill,
    high,
    offset,
    sep,
    wa,
    gap,
    bottom,
    sw,
    sh,
    su,
    bar,
    u,
    cond,
    shift,
):
    p = dict(
        c0=[0, 0, ct],
        c1=[W, 0, ct],
        cb=[W, 0, 0],
        f0=[0, D, ct],
        f1=[W, D, ct],
        fb=[0, D, 0],
        beam=[W - u, 0, ct],
        back=[W - u, D, ct],
        a=[W * offset - 0.5 * (wa + gap) + shift, D - 0.182, cond],
    )
    for i, k in enumerate([-1, 1]):
        p[f"d{i}"] = [du + dw * k * 0.5, 0, dh]
        p[f"q{i}"] = [q + dw * k * 0.5, 0, dh]
        p[f"r{i}"] = [q + dw * k * 0.5, 0, 0]
        p[f"s{i}"] = [bar, su + sw * (1 - i), bottom + sh]
        p[f"t{i}"] = [bar, su + sw * (1 - i), bottom]
        for j, x0 in enumerate(
            [W * offset + W * sep, W * offset, W * offset - wa - gap]
        ):
            x = x0 - k * wa * 0.5
            p[f"w{2*j+i}"] = [x, D, high]
            p[f"b{2*j+i}"] = [x, D, sill]
    return p


oC = {3: [1.353, 1.122, 1.55, 268], 93: [4.433, 3.951, 1.55, 288]}
frames = [
    [
        3,
        dict(
            q0=(1169, 364),
            q1=(1189, 371),
            r1=(1190, 524),
            beam=(1198, 313),
            c1=(1216, 339),
            cb=(1217, 480),
            c0=(578, 219),
            d0=(626, 320),
            d1=(802, 286),
            f1=(1469, 360),
            f0=(104, 341),
            w0=(1474, 365),
            w1=(1509, 360),
            w2=(1523, 359),
            w3=(1569, 355),
            w4=(19, 352),
            w5=(74, 351),
            b3=(1570, 429),
            b4=(20, 429),
            b5=(75, 427),
            fb=(103, 459),
            a=(1592, 361),
            s1=(520, 210),
            t1=(514, 508),
            s0=(156, 295),
            t0=(155, 445),
        ),
    ],
    [
        93,
        dict(
            q0=(665, 367),
            q1=(722, 369),
            beam=(762, 305),
            c1=(854, 322),
            s0=(273, 310),
            s1=(450, 330),
            t0=(273, 432),
            t1=(449, 426),
            c0=(469, 320),
            d0=(480, 372),
            d1=(513, 372),
            f1=(1314, 327),
            w0=(1321, 339),
            w1=(1394, 328),
            w2=(1425, 322),
            w3=(1517, 315),
            b1=(1395, 453),
            b2=(1424, 456),
            b3=(1522, 451),
            back=(1399, 310),
            f0=(100, 324),
            w4=(4, 324),
            w5=(69, 333),
            b4=(2, 447),
            b5=(70, 436),
            a=(1564, 334),
        ),
    ],
]
oM = {i: [(k, *v) for k, v in points.items()] for i, points in frames}


def check(omit):
    p, cams, errors = angular_fit(oP, oC, oM, lab, width=1600, omit=omit)
    e = np.concatenate(list(errors.values()))
    print(
        f"omit {str(omit):4} n={len(e)} W/D={p['W']/p['D']:.3f} door fractions {p['du']/p['W']:.3f} {p['q']/p['W']:.3f} median={np.median(e):.3f}° p90={np.percentile(e,90):.3f}°"
    )


if __name__ == "__main__":
    for omit in [None, *oC]:
        check(omit)
