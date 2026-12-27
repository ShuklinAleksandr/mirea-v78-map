"""Т-310, local bearings on the four ITHT spheres at width 1600.
Axis +X along the gallery wall, +Z to the gallery, third coordinate up.
East and west identify the drawing sides, not geographic directions.
"""

import argparse
import numpy as np
from bundle import angular_fit, preview

tP = dict(
    width=(5.65, 1.08),
    depth=(6.1, 1.12),
    height=(3.0, 0.38),
    door=(1.15, 0.18),
    head=(2.06, 0.08),
    jamb=(0.29, 0.21),
    coldGap=(0.22, 0.13),
    coldW=(0.65, 0.11),
    coldH=(2.08, 0.16),
    coldD=(0.65, 0.12),
    sinkGap=(0.23, 0.16),
    sinkW=(1.26, 0.23),
    sinkD=(0.71, 0.14),
    sinkH=(0.86, 0.08),
    southW=(1.91, 0.28),
    southH=(2.0, 0.15),
    southD=(0.83, 0.15),
    blueZ=(2.18, 0.53),
    blueW=(1.77, 0.27),
    blueH=(2.21, 0.2),
    blueD=(0.92, 0.17),
    eastZ=(0.87, 0.39),
    eastW=(1.58, 0.3),
    eastH=(1.78, 0.2),
    eastD=(0.51, 0.13),
    eastTop=(2.18, 0.17),
    westTrim=(0.54, 0.18),
    eastTrim=(0.33, 0.16),
    blindTop=(2.65, 0.18),
    blindGap=(0.29, 0.16),
    sill=(0.82, 0.12),
    mullion=(2.76, 0.28),
    x=(2.87, 0.23),
    w=(1.35, 0.17),
    z=(3.05, 0.34),
    length=(1.52, 0.21),
    bench=(0.84, 0.08),
    shelf=(1.46, 0.11),
    shelfWidth=(0.24, 0.04),
    scaleW=(1, 0.15),
    scaleD=(0.65, 0.14),
    scaleH=(0.75, 0.07),
    pc=(0.74, 0.07),
    pcD=(0.89, 0.16),
    pcW=(1.5, 0.15),
    inset=(0.005, 0.028),
    wallGap=(0.10, 0.09),
)


def lab(
    width,
    depth,
    height,
    door,
    head,
    jamb,
    coldGap,
    coldW,
    coldH,
    coldD,
    sinkGap,
    sinkW,
    sinkD,
    sinkH,
    southW,
    southH,
    southD,
    blueZ,
    blueW,
    blueH,
    blueD,
    eastZ,
    eastW,
    eastH,
    eastD,
    eastTop,
    westTrim,
    eastTrim,
    blindTop,
    blindGap,
    sill,
    mullion,
    x,
    w,
    z,
    length,
    bench,
    shelf,
    shelfWidth,
    scaleW,
    scaleD,
    scaleH,
    pc,
    pcD,
    pcW,
    inset,
    wallGap,
):
    p = {}

    def front(key, x, z, dx, dz, h, f=0):
        for side, r in [("a", 0), ("b", 1)]:
            for v, k in [("t", h), ("b", f)]:
                p[key + side + v] = [x + dx * r, z + dz * r, k]

    front("room", width, 0, -width, 0, height)
    front("win", 0, -depth, width, 0, height)
    front("door", width - jamb, 0, -door, 0, head)
    cold = width - jamb - door - coldGap
    front("cold", cold, -coldD, -coldW, 0, coldH, 0.03)
    sink = cold - coldW - sinkGap
    front("sink", sink, -sinkD, -sinkW + wallGap, 0, sinkH, 0.10)
    hood = sink - sinkW
    front("s", hood, -southD, -southW, 0, southH, 0.03)
    front("blue", blueD, -blueZ, 0, -blueW, blueH)
    front("east", width - eastD, -eastZ - eastW, 0, eastW, eastH, 0.08)
    p["et"] = [width - eastD, -eastZ - eastW, eastTop]
    front("blinds", westTrim, -depth, width - eastTrim - westTrim, 0, blindTop, sill)
    front("pier", mullion - blindGap * 0.5, -depth, blindGap, 0, blindTop, sill)
    front("near", x - w / 2, -z, w, 0, bench)
    front("far", x - w / 2, -z - length, w, 0, bench)
    front("desk", x - pcW / 2, -z - length - pcD, pcW, 0, pc)
    front("scale", x - scaleW / 2, -z + scaleD, scaleW, 0, scaleH)
    for side, k in [("w", -1), ("e", 1)]:
        front(side, x + k * shelfWidth / 2, -z - inset, 0, -length + inset * 2, shelf)
    return p


tC = {
    141: (4.72, -1.7, 1.55, 135),
    142: (4.35, -4.33, 1.55, 125),
    143: (1.77, -3.41, 1.55, 130),
    144: (1.53, -1.74, 1.55, 130),
}
tM = {
    141: [
        ("roomat", 458, 231),
        ("roomab", 472, 560),
        ("doorat", 493.31, 355.26),
        ("doorbt", 659.17, 339.76),
        ("doorab", 501.03, 570.19),
        ("coldat", 695, 300),
        ("coldbt", 818, 311),
        ("coldab", 702, 656),
        ("coldbb", 821, 631),
        ("sinkat", 879.80, 526.05),
        ("sinkbt", 949.17, 478.56),
        ("sat", 950, 351),
        ("sbt", 993, 365),
        ("sab", 951, 541),
        ("sbb", 994, 490),
        ("blueat", 1151, 352),
        ("bluebt", 1240, 364),
        ("blueab", 1150, 501),
        ("eastbt", 443, 373),
        ("eastbb", 450, 631),
        ("eastat", 86, 375),
        ("eastab", 87, 645),
        ("et", 95, 285),
    ],
    142: [
        ("doorat", 581.83, 373.88),
        ("doorbt", 657.42, 371.3),
        ("doorbb", 658.59, 493.47),
        ("coldat", 668.23, 364.84),
        ("coldbt", 711.2, 364.8),
        ("coldab", 670.64, 513.5),
        ("coldbb", 713.22, 509.91),
        ("sinkat", 735, 451),
        ("sinkab", 735, 506),
        ("sinkbt", 801, 445),
        ("sat", 814, 368),
        ("sbt", 883, 376),
        ("sab", 814, 492),
        ("sbb", 883, 473),
        ("blueat", 985, 349),
        ("bluebt", 1116, 352),
        ("eastbt", 585, 388),
        ("eastbb", 587.77, 506.85),
    ],
    143: [
        ("roomab", 434.54, 474.37),
        ("doorat", 439.17, 386.26),
        ("doorab", 443.91, 476.38),
        ("coldat", 470.63, 377.12),
        ("coldbt", 503.65, 373.95),
        ("coldab", 475.43, 501.71),
        ("coldbb", 506.63, 506.58),
        ("sinkat", 520, 458),
        ("sinkab", 523, 509),
        ("sat", 613, 364),
        ("sbt", 743, 360),
        ("sab", 613, 521),
        ("sbb", 744, 507),
        ("blueat", 817, 252),
        ("bluebt", 1287, 265),
        ("eastbt", 422, 397),
        ("eastbb", 424, 485),
    ],
    144: [
        ("roomat", 351, 305),
        ("coldat", 361.15, 360.21),
        ("coldbt", 391.66, 352.18),
        ("coldab", 363, 552),
        ("coldbb", 396, 580),
        ("sinkat", 392.67, 517.41),
        ("sat", 619, 281),
        ("sbt", 934, 345),
        ("sab", 620, 686),
        ("sbb", 934, 586),
        ("blueat", 1320, 306),
        ("bluebt", 1395, 353),
        ("blueab", 1310, 593),
        ("bluebb", 1388, 530),
        ("eastat", 200, 394),
        ("eastbt", 319.5, 393.95),
        ("eastab", 200, 509),
        ("eastbb", 320.54, 509.25),
        ("et", 205, 367),
    ],
}
tM[141] += [
    ("blindsat", 1249.48, 344.81),
    ("blindsbt", 1534.64, 333.87),
    ("pierat", 1355.48, 334.19),
    ("pierbt", 1374.85, 332.27),
    ("pierbb", 1376.13, 445.13),
    ("scaleat", 1162.18, 507.32),
    ("scalebt", 1230.99, 565.49),
    ("nearbt", 1333.73, 521.92),
    ("farbt", 1392.72, 466),
    ("eat", 1259.70, 417.84),
    ("ebt", 1345.06, 412.28),
    ("deskbt", 1409.31, 451.3),
]
tM[142] += [
    ("blindsat", 1156.99, 330.84),
    ("pierat", 1260.43, 287.71),
    ("pierbt", 1291.16, 282.34),
    ("pierbb", 1293.79, 485.4),
    ("farbt", 1221.29, 584.09),
    ("ebt", 1161.77, 425.8),
    ("deskbt", 1349.97, 517.37),
]
tM[143] += [
    ("blindsbt", 131.03, 340.12),
    ("farat", 38.31, 591.03),
    ("nearat", 465.94, 575.57),
    ("scaleat", 492.05, 531.67),
    ("wbt", 117.23, 438.37),
    ("wat", 389.97, 433.98),
]
tM[144] += [
    ("blindsbt", 51.87, 349.97),
    ("pierat", 1515.53, 333.25),
    ("pierbt", 1531.85, 334.97),
    ("pierab", 1511.03, 451.17),
    ("pierbb", 1533, 449.7),
    ("nearat", 1531.21, 528.07),
    ("farat", 1501.04, 471.27),
    ("deskat", 1487.36, 455.98),
    ("scaleat", 30.8, 579.74),
    ("scalebt", 130.38, 523.52),
    ("wbt", 1546.25, 416.06),
    ("wat", 37.05, 426.78),
]


# The threshold is moved on the native common side, not on the fitted
# metric model. The recovered room aspect constrains this correspondence.
def check():
    for omit in (None, *tM):
        p, _, e = angular_fit(tP, tC, tM, lab, width=1600, omit=omit)
        u = 1 - (p["jamb"] + p["door"] * 0.5) / p["width"]
        w = p["door"] / p["width"]
        aspect = p["width"] / p["depth"]
        delta = np.hstack(list(e.values()))
        m = np.median(delta)
        q = np.quantile(delta, 0.95)
        print(
            f"omit {omit}   n={len(delta)}   centre={u:.4f}   width={w:.4f}   aspect={aspect:.4f}   median={m:.3f}°   p95={q:.3f}°"
        )
        assert 0.835 < u < 0.842 and 0.203 < w < 0.217 and 1 < aspect < 1.035
        assert m < 0.65 and q < 1.65
        if omit is None:
            assert len(delta) == 114
            assert abs(p["x"] / p["width"] - 0.515) < 0.006
            assert abs(p["z"] / p["depth"] - 0.533) < 0.006
            assert abs(p["mullion"] / p["width"] - 0.497) < 0.006


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    if parser.parse_args().check:
        check()
    else:
        preview(tP, tC, tM, lab, width=1600)
