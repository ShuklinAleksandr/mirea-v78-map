"""Teaching rooms К-112 and К-113, local bearings at width 1600.
Back wall X=0, screen X=L, high windows Z=0, corridor Z=D.
Rounded lengths are fit parameters. The floor plans remain authoritative
for the position and length of each common corridor wall.
"""

import numpy as np
from bundle import angular_fit
import argparse

P = dict(
    ledge=(0.12, 0.13),
    setback=(0.19, 0.13),
    L=(9.2, 1.58),
    D=(7.1, 1.45),
    recess=(1.75, 0.4),
    offset=(0.038, 0.063),
    opening=(1.02, 0.13),
    head=(2.045, 0.055),
    wall=(0.94, 0.37),
    beam=(1.36, 0.44),
    ceiling=(2.81, 0.37),
    drop=(0.62, 0.26),
    rear=(0.48, 0.21),
    sill=(4.34, 0.72),
    winH=(1.34, 0.3),
    soffit=(0.27, 0.14),
    lip=(0.23, 0.12),
    pillar=(0.066, 0.084),
    winA=(0.26, 0.26),
    winB=(0.26, 0.26),
    trim=(0.15, 0.11),
    along=(2.66, 0.59),
    screen=(2.96, 0.5),
    high=(3.47, 0.53),
    low=(1.8, 0.4),
    inset=(0.121, 0.083),
    projector=(5.28, 1.1),
    pz=(2.72, 0.56),
    ph=(3.17, 0.54),
    ac=(2.48, 1.3),
    ah=(3.21, 0.43),
    socket=(0.849, 0.13),
    tail=(0.78, 0.47),
    back=(2.2, 1.0),
    left=(4.63, 0.67),
)


def classroom(
    ledge,
    setback,
    L,
    D,
    recess,
    offset,
    opening,
    head,
    wall,
    beam,
    ceiling,
    drop,
    rear,
    sill,
    winH,
    soffit,
    lip,
    pillar,
    winA,
    winB,
    trim,
    along,
    screen,
    high,
    low,
    inset,
    projector,
    pz,
    ph,
    ac,
    ah,
    socket,
    tail,
    back,
    left,
):
    p = {}

    def column(key, x, z, y1, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("a", L, D, ceiling)
    column("l", L - offset, D, head)
    column("r", L - offset - opening, D, head)
    column("j", L - recess, D, ceiling)
    column("k", L - recess, D - wall, ceiling)
    column("s", L - inset, along - screen / 2, high, low)
    column("e", L - inset, along + screen / 2, high, low)
    column("wa", winA, -setback, sill + winH, sill)
    column("wb", L - winB, -setback, sill + winH, sill)
    for i in range(1, 8):
        q = (L - winB - winA) * i / 8
        column("m" + str(i), winA + q, -setback, sill + winH, sill)
    column("front", L, 0, sill + winH + soffit, sill - ledge)
    column("rear", rear, 0, sill + winH + soffit, sill - ledge)
    column("fx", L, D - beam, ceiling + drop, ceiling)
    column("bx", rear, D - beam, ceiling + drop, ceiling)
    column("bw", rear, lip, ceiling + drop, ceiling)
    column("rw", rear + pillar, D - wall, ceiling)
    column("w", 0, 0, ceiling)
    column("u", 0, D - wall, ceiling)
    p["pr"] = (L - projector, pz, ph)
    p["ac"] = (L - ac, 0.115, ah)
    p["rail"] = (L - winB, trim, socket)
    p["sr"] = (L - tail, 0.105, socket)
    p["out"] = (back, D - wall - 0.035, socket)
    p["out2"] = (left, D - wall - 0.035, socket)
    return p


def desks(X, Z, W, H, T, Pitch, Rear19, Rear20, **p):
    q = classroom(**p)
    for r in range(2):
        for i, key in enumerate("ab"):
            for j, corner in enumerate("01"):
                q["d" + str(r) + key + corner] = (
                    p["L"] - X - Pitch * r - W * j,
                    Z + T * (i - 0.5),
                    H,
                )
    q["baseA"] = (0, Rear19, 0)
    q["baseB"] = (0, Rear20, 0)
    return q


def room112():
    kP = P.copy()
    kC = {
        18: (7.05, 2.77, 1.56, 205),
        19: (3.78, 3.8, 1.55, -99),
        20: (3.4, 1.96, 1.55, 92),
    }
    kM = {
        18: [
            ("lt", 194, 375),
            ("rt", 257, 373),
            ("lb", 197, 488),
            ("rb", 257, 491),
            ("jb", 296, 490),
            ("kb", 303, 517),
            ("kt", 303, 322),
            ("fxb", 156, 308),
            ("fxt", 147, 253),
            ("bxb", 574, 366),
            ("bxt", 573, 342),
            ("rwt", 566, 369),
            ("bwb", 751, 369),
            ("rearb", 761, 321),
            ("et", 103, 191),
            ("eb", 107, 360),
            ("st", 1217, 193),
            ("sb", 1221, 366),
            ("pr", 661, 299),
            ("ac", 855, 286),
            ("rail", 1125, 466),
            ("frontb", 1145, 224),
            ("frontt", 1139, 160),
            ("wbt", 1120, 180),
            ("wbb", 1119, 231),
            ("wat", 777, 270),
            ("wab", 773, 312),
            ("out2", 382, 455),
        ],
        19: [
            ("st", 1190, 317),
            ("sb", 1190, 385),
            ("et", 1318, 310),
            ("eb", 1318, 383),
            ("fxb", 1368, 350),
            ("fxt", 1368, 315),
            ("pr", 986, 155),
            ("ac", 987, 284),
            ("wbt", 1124, 259),
            ("wbb", 1125, 303),
            ("wat", 777, 221),
            ("wab", 771, 277),
            ("frontb", 1143, 309),
            ("frontt", 1138, 254),
            ("rail", 1140, 426),
            ("bxt", 399, 266),
            ("bxb", 399, 318),
            ("bwb", 751, 346),
            ("rearb", 761, 279),
            ("reart", 764, 213),
            ("rwt", 371, 331),
            ("rwb", 375, 497),
            ("out", 189, 490),
        ],
        20: [
            ("st", 323, 305),
            ("sb", 323, 380),
            ("et", 451, 311),
            ("eb", 451, 381),
            ("lt", 527, 383),
            ("lb", 527, 447),
            ("kt", 538, 350),
            ("fxb", 488, 356),
            ("fxt", 488, 327),
            ("ac", 93, 210),
            ("pr", 672, 153),
            ("frontb", 248, 284),
            ("frontt", 251, 226),
            ("wbt", 235, 229),
            ("wbb", 235, 270),
            ("wat", 1312, 169),
            ("wab", 1312, 222),
            ("bxt", 901, 305),
            ("bxb", 909, 343),
            ("reart", 1283, 163),
            ("rearb", 1286, 236),
            ("bwb", 1265, 328),
            ("rwt", 889, 350),
            ("out", 778, 439),
            ("out2", 577, 432),
        ],
    }

    kP.update(
        dict(
            X=(2.7, 0.58),
            Z=(3.38, 0.43),
            W=(0.59, 0.07),
            H=(0.715, 0.065),
            T=(1.23, 0.12),
            Pitch=(1.25, 0.25),
            Rear19=(4, 0.35),
            Rear20=(2.5, 0.4),
        )
    )
    kM[18].extend(
        [
            ("d0b0", 544.5, 542.6),
            ("d0a0", 756.2, 548),
            ("d0b1", 575, 509),
            ("d0a1", 729, 513),
            ("d1b0", 596, 485),
            ("d1a0", 713, 488),
            ("d1b1", 607, 472),
            ("d1a1", 704, 472),
        ]
    )
    kM[19].extend(
        [
            ("d0a0", 1170, 460),
            ("d0b0", 1258, 468),
            ("d0b1", 1249, 482),
            ("d0a1", 1153, 469.5),
            ("d1a0", 1117, 483),
            ("d1b0", 1233, 505),
            ("d1b1", 1210, 538),
            ("d1a1", 1080, 497),
            ("baseA", 533, 505),
        ]
    )
    kM[20].extend(
        [
            ("d0a0", 385, 465),
            ("d0a1", 394, 481),
            ("d0b1", 492, 467),
            ("d1a0", 411, 504),
            ("d1b0", 527, 480),
            ("d1a1", 437, 538),
            ("baseB", 1092, 508),
        ]
    )

    return kP, kC, kM, desks


def room113():
    kP = {
        **P,
        "rear": (0, 0.01),
        "low": (1.47, 0.22),
        "D": (7.23, 1.26),
        "ac": (0.09, 0.083),
        "ah": (3.96, 0.29),
        "left": (6.7, 0.76),
    }
    kC = {
        15: (7.72, 2.50, 1.5, 202),
        16: (2.79, 1.93, 1.5, -169),
        17: (2.78, 4.54, 1.5, -148),
    }
    kM = {
        15: [
            ("lt", 257, 374),
            ("rt", 326, 374),
            ("lb", 260, 492),
            ("rb", 326, 494),
            ("jb", 358, 491),
            ("kb", 379, 518),
            ("kt", 379, 326),
            ("fxb", 233, 303),
            ("fxt", 232, 252),
            ("bxb", 623, 366),
            ("bxt", 622, 338),
            ("ut", 610, 371),
            ("st", 1175, 247),
            ("sb", 1176, 417),
            ("eb", 134, 434),
            ("pr", 751, 283),
            ("frontb", 1150, 230),
            ("frontt", 1154, 153),
            ("wbt", 1134, 179),
            ("wbb", 1136, 230),
            ("wat", 811, 278),
            ("wab", 810, 316),
            ("reart", 801, 270),
            ("rearb", 801, 321),
            ("rail", 1135, 465),
            ("out2", 457, 444),
        ],
        16: [
            ("st", 1513, 337),
            ("sb", 1515, 399),
            ("et", 23, 338),
            ("eb", 23, 397),
            ("fxt", 72, 338),
            ("fxb", 70, 363),
            ("lt", 110, 383),
            ("kt", 113, 364),
            ("bxt", 445, 289),
            ("bxb", 445, 333),
            ("ut", 434, 345),
            ("out", 282, 433),
            ("pr", 1591, 213),
            ("frontb", 1476, 309),
            ("wbt", 1460, 264),
            ("wbb", 1456, 288),
            ("wat", 1014, 145),
            ("wab", 1004, 186),
            ("rearb", 979, 194),
            ("rail", 1487, 425),
            ("out2", 146, 425),
        ],
        17: [
            ("st", 1421, 340),
            ("sb", 1422, 398),
            ("et", 1530, 333),
            ("eb", 1531, 398),
            ("fxt", 1589, 329),
            ("fxb", 1587, 358),
            ("bxt", 582, 225),
            ("bxb", 582, 286),
            ("ut", 555, 311),
            ("reart", 1040, 198),
            ("rearb", 1041, 269),
            ("frontb", 1395, 319),
            ("wat", 1051, 209),
            ("wab", 1051, 267),
            ("wbt", 1380, 266),
            ("wbb", 1379, 308),
            ("pr", 1341, 238),
            ("out", 229, 482),
            ("rail", 1402, 420),
        ],
    }

    for i, parts in [
        (
            15,
            [
                (825, 306),
                (844, 294),
                (870, 281),
                (902, 267),
                (944, 252),
                (1002, 237),
                (1068, 229),
            ],
        ),
        (
            16,
            [
                (1094, 167),
                (1199, 166),
                (1293, 185),
                (1353, 209),
                (1398, 237),
                (1423, 258),
                (1442, 275),
            ],
        ),
        (
            17,
            [
                (1100, 261),
                (1155, 260),
                (1208, 263),
                (1254, 270),
                (1296, 280),
                (1330, 290),
                (1356, 300),
            ],
        ),
    ]:
        kM[i].extend([("m%db" % j, x, y) for j, (x, y) in enumerate(parts, 1)])
    return kP, kC, kM, classroom


def ratios(p):
    return np.array(
        [
            (p["offset"] + p["opening"] / 2) / p["L"],
            p["opening"] / p["L"],
            p["recess"] / p["L"],
            p["wall"] / p["D"],
            p["beam"] / p["D"],
            p["along"] / p["D"],
            p["screen"] / p["D"],
        ]
    )


def run(number, check):
    priors, cams, marks, model = (room112 if number == 112 else room113)()

    def estimate(P=priors, M=marks, omit=None):
        p, _, e = angular_fit(P, cams, M, model, width=1600, omit=omit)
        return ratios(p), np.concatenate(list(e.values()))

    expected = 100 if number == 112 else 87
    base, err = estimate()
    print(
        number,
        len(err),
        "rays",
        np.percentile(err, [50, 90, 100]).round(3),
        "relative centre, door, recess, depth, beam, screen centre, screen",
        base.round(4),
    )
    if not check:
        return
    assert (
        len(err) == expected
        and np.median(err) < 0.65
        and np.percentile(err, 90) < 1.55
        and max(err) < 3.05
    )

    # Distinguish the old schematic central mark from a return at the screen
    # wall. A very short pier at the corner is left in the application.
    def verify(r):
        assert 0.046 < r[0] < 0.082 and 0.090 < r[1] < 0.138
        assert 0.135 < r[2] < 0.231 and 0.11 < r[3] < 0.19
        assert abs(r[0] - base[0]) < 0.016

    for i in [*cams, None]:
        verify(estimate(omit=i)[0])
    for ratio in [0.81, 1.22]:
        shifted = {
            **priors,
            **{k: (priors[k][0] * ratio, priors[k][1]) for k in ("L", "D")},
        }
        verify(estimate(P=shifted)[0])
    # Check that the corners and mullions of the high windows are not
    # driving the door fit when viewed at grazing incidence.
    filtered = {
        i: [m for m in pts if not m[0].startswith(("wa", "wb", "m", "front", "rear"))]
        for i, pts in marks.items()
    }
    verify(estimate(M=filtered)[0])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for number in [112, 113]:
        run(number, args.check)
