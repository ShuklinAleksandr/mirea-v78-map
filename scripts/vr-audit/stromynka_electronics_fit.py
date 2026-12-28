"""Stromynka 329/331/333. The projection screen in the third room is on
the opposite side. All full-sphere controls are recorded at 1600x800.
Use nominal wall dimensions from the plan as scale priors. Fractions go
from left to right as seen facing the front door from inside. q is the
second, pale door of 333 facing the internal division of 333a. Its access
status is unknown. A door leaf alone does not establish a through route.
"""

import numpy as np
from bundle import angular_fit


def priors(room):
    w, d = {329: (7.735, 6.314), 331: (7.718, 6.302), 333: (7.817, 6.286)}[room]
    return dict(
        W=(w, 0.215),
        D=(d, 0.204),
        du=(1.34, 0.739),
        dw=(0.854, 0.089),
        dh=(2.071, 0.112),
        ct=(2.984, 0.316),
        sill=(0.867, 0.121),
        high=(2.757, 0.185),
        offset=(0.496, 0.047),
        sep=(0.222, 0.041),
        wa=(1.448, 0.421),
        gap=(0.54, 0.21),
        bottom=(1.396, 0.357),
        sw=(1.925, 0.425),
        sh=(1.514, 0.335),
        su=(0.6 if room == 329 else 2.22, 1.012),
        bar=(0.111, 0.052),
        **(
            dict(qu=(2.243, 0.764), qw=(0.864, 0.088), qh=(2.05, 0.118))
            if room == 333
            else {}
        ),
    )


def lab(
    W,
    D,
    du,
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
    qu=None,
    qw=None,
    qh=None,
):
    p = dict(
        c0=[0, 0, ct],
        c1=[W, 0, ct],
        cb=[W, 0, 0],
        f0=[0, D, ct],
        f1=[W, D, ct],
        fb=[0, D, 0],
    )
    for i, k in enumerate([-1, 1]):
        p[f"d{i}"] = [du + dw * k * 0.5, 0, dh]
        p[f"r{i}"] = [du + dw * k * 0.5, 0, 0]
        sx, sz = (W - bar, su + sw * i) if qu is not None else (bar, su + sw * (1 - i))
        p[f"s{i}"] = [sx, sz, bottom + sh]
        p[f"t{i}"] = [sx, sz, bottom]
        if qu is not None:
            p[f"q{i}"] = [0, qu + qw * k * 0.5, qh]
            p[f"qb{i}"] = [0, qu + qw * k * 0.5, 0]
        for j, dx in enumerate([1, 0, 0, -1]):
            x = (
                W * offset
                + (1 if j < 2 else -1) * (wa + gap) * 0.5
                + W * sep * dx
                - k * wa * 0.5
            )
            p[f"w{2*j+i}"] = [x, D - 0.028, high]
            p[f"b{2*j+i}"] = [x, D - 0.028, sill]
    return p


poses = {
    4: [1.883, 1.795, 1.55, 87],
    5: [4.452, 4.987, 1.55, 346],
    6: [2.067, 1.642, 1.55, 128],
    7: [4.67, 3.54, 1.55, 107],
    8: [1.787, 3.348, 1.55, 227],
    9: [5.51, 2.4, 1.55, 194],
}
frames = {
    4: dict(
        c0=(1401, 267),
        d0=(1546, 308),
        d1=(71, 320),
        r0=(1541, 570),
        r1=(62, 563),
        f0=(827, 324),
        f1=(511, 361),
        w0=(518, 361),
        w1=(556, 351),
        w2=(562, 349),
        w3=(620, 337),
        w4=(647, 332),
        w5=(716, 329),
        w6=(729, 324),
        w7=(815, 323),
        b7=(815, 433),
        fb=(827, 471),
        c1=(284, 353),
        s0=(1074, 191),
        s1=(1354, 229),
        t0=(1083, 372),
        t1=(1350, 379),
    ),
    5: dict(
        c0=(265, 357),
        d0=(303, 375),
        d1=(332, 375),
        r0=(305, 462),
        s0=(189, 344),
        s1=(248, 351),
        t0=(190, 397),
        t1=(248, 399),
        w0=(1030, 286),
        w1=(1164, 226),
        w2=(1207, 219),
        w3=(1434, 242),
        w4=(1484, 267),
        w5=(1557, 308),
        w6=(1565, 312),
        w7=(1597, 335),
        c1=(603, 335),
        f0=(1596, 331),
        f1=(1023, 283),
    ),
    6: dict(
        c0=(1189, 262),
        d0=(1244, 318),
        d1=(1370, 299),
        r0=(1246, 568),
        f1=(383, 355),
        f0=(697, 329),
        w0=(390, 357),
        w1=(430, 349),
        w2=(441, 343),
        w3=(496, 335),
        w4=(529, 332),
        w5=(600, 333),
        w6=(619, 330),
        w7=(691, 335),
        b1=(433, 424),
        b3=(497, 427),
        b4=(529, 428),
        b5=(598, 429),
        b6=(618, 430),
        b7=(687, 429),
        fb=(698, 463),
        c1=(139, 336),
        s0=(759, 300),
        s1=(900, 250),
        t0=(762, 411),
        t1=(895, 417),
    ),
    7: dict(
        f1=(581, 298),
        w0=(592, 304),
        w1=(702, 287),
        w2=(737, 283),
        w3=(875, 291),
        w4=(925, 300),
        w5=(990, 321),
        b1=(704, 460),
        b2=(741, 460),
        b3=(866, 455),
        b4=(920, 446),
        c0=(1315, 343),
        d0=(1332, 372),
        d1=(1360, 369),
        s0=(1145, 338),
        s1=(1220, 341),
        t0=(1145, 406),
        t1=(1219, 407),
        c1=(97, 320),
        f0=(1038, 339),
        w6=(995, 322),
        w7=(1031, 341),
    ),
    8: dict(
        q0=(758, 316),
        qb0=(752, 562),
        c0=(866, 311),
        f0=(244, 299),
        f1=(1456, 348),
        w0=(1459, 352),
        w1=(1488, 340),
        w2=(1492, 338),
        w3=(1553, 321),
        w4=(1573, 309),
        w5=(91, 291),
        w6=(104, 296),
        w7=(224, 298),
        b7=(227, 453),
        c1=(1220, 349),
        d0=(954, 359),
        d1=(1013, 360),
        r0=(954, 497),
        r1=(1010, 496),
        s0=(1296, 347),
        t0=(1296, 408),
        s1=(1352, 346),
        t1=(1352, 408),
    ),
    9: dict(
        q0=(754, 371),
        q1=(714, 371),
        qb0=(753, 465),
        qb1=(714, 464),
        d0=(871, 368),
        d1=(893, 362),
        c0=(850, 331),
        f0=(583, 355),
        f1=(258, 327),
        w0=(264, 331),
        w1=(353, 325),
        w2=(362, 327),
        w3=(445, 333),
        w4=(466, 333),
        w5=(530, 340),
        w6=(537, 345),
        w7=(580, 353),
        c1=(1409, 263),
        s0=(27, 250),
        s1=(168, 286),
        t0=(29, 414),
        t1=(166, 410),
    ),
}


def controls(room):
    start = room - 325
    return (
        priors(room),
        {i: poses[i] for i in [start, start + 1]},
        {i: [(k, *v) for k, v in frames[i].items()] for i in [start, start + 1]},
    )


def results(room):
    oP, oC, oM = controls(room)
    for omit in [None, *oC]:
        p, cams, errors = angular_fit(oP, oC, oM, lab, width=1600, omit=omit)
        e = np.concatenate(list(errors.values()))
        print(
            f"{room} omit {str(omit):4} n={len(e)} W/D={p['W']/p['D']:.3f} door fractions {p['du']/p['W']:.3f} {p['dw']/p['W']:.3f} side {p.get('qu',0)/p['D']:.3f} median={np.median(e):.3f}° p90={np.percentile(e,90):.3f}°"
        )


if __name__ == "__main__":
    for room in [329, 331, 333]:
        results(room)
