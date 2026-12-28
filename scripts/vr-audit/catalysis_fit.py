"""Teaching centre, ITHT, second floor, itht 145–158.

Coordinates in 1600 × 800 equirectangular images, yaw +90 points
to the window wall. The free scene scale is only a solver prior.
Use dimensionless ratios on the second-floor Pulse plan.
A pair of bearings to the same external roof corner is held out.
"""

import argparse
from functools import partial
import numpy as np
from bundle import angular_fit, ray
from rotation import rotation

# Two intermediate views and one view above the second flight.
# Head height is measured above a platform, not the lab floor.


fit = partial(angular_fit, platforms={152: "mid", 153: "top", 154: "mid"})
priors = dict(
    W=(11.82, 1.14),
    D=(5.86, 0.534),
    H=(7.21, 0.678),
    door=(1.34, 0.446),
    upper=(1.34, 0.485),
    opening=(1.044, 0.107),
    head=(2.176, 0.099),
    tall=(3.25, 0.214),
    sill=(0.889, 0.103),
    win=(0.22, 0.182),
    col=(0.531, 0.067),
    beam=(0.394, 0.115),
    X=(5.95, 0.329),
    mid=(2.383, 0.213),
    top=(4.667, 0.325),
    rail=(0.988, 0.085),
    red=(1.03, 0.099),
    first=(0.684, 0.106),
    height2=(2.067, 0.096),
    front=(1.051, 0.15),
    p0=(0.564, 0.24),
    p1=(0.962, 0.224),
    fin=(1.46, 0.232),
    back=(1.113, 0.211),
    near=(0.574, 0.083),
    far=(0.566, 0.074),
    dash=(2.33, 0.342),
    band=(0.622, 0.089),
    mark=(0.108, 0.066),
    y2=(3.902, 0.327),
    rear=(1.5, 0.248),
    opening2=(0.87, 0.097),
    central=(4.33, 0.75),
    post=(1.2, 0.26),
    sx=(8.6, 0.4),
    sz=(2.18, 0.34),
    sw=(1.24, 0.099),
    sh=(0.83, 0.061),
    pier=(0.155, 0.076),
)


def lab(
    W,
    D,
    H,
    door,
    upper,
    opening,
    head,
    tall,
    sill,
    win,
    col,
    beam,
    X,
    mid,
    top,
    rail,
    front,
    p0,
    p1,
    fin,
    back,
    near,
    far,
    dash,
    band,
    mark,
    y2,
    rear,
    opening2,
    central,
    post,
    red,
    first,
    height2,
    sx,
    sz,
    sw,
    sh,
    pier,
):
    p = {}

    def column(key, x, z, y1=H, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("b0", sx, sz, sh)
    column("b1", sx + sw, sz, sh)
    column("r0", W, rear - opening2 / 2, height2)
    column("r1", W, rear + opening2 / 2, height2)
    for k, x in enumerate([win, X - col / 2, X + col / 2, W - win]):
        column("w" + str(k), x, D, tall, sill)
        column("u" + str(k), x, D, tall + y2, sill + y2)
    for k, x in enumerate([X - col / 2, X + col / 2]):
        column("p" + str(k), x, D - beam)
    column("m0", door - opening / 2, 0, head)
    column("m1", door + opening / 2, 0, head)
    column("d0", upper - opening / 2, 0, head + y2, y2)
    column("d1", upper + opening / 2, 0, head + y2, y2)
    for i, (x, z) in enumerate(
        [(front, D - p0), (front, fin), (W - back, D - p1), (W - back, fin)]
    ):
        column("t" + str(i), x, z, top + rail, top)
    for i, (x, z) in enumerate(
        [
            (front, D - p0 - pier),
            (front, fin),
            (W - back, D - p1),
            (W - back, fin),
            (central, post),
        ]
    ):
        column("g" + str(i), x, z, mid, 0)
    column("s0", W - back - band, D - p1 - dash, mid + red, mid)
    column("s1", W - back - band, D - p1 - dash - near, mid + red, mid)
    column("s2", W - back - band, fin, top + rail, top)
    column("s3", W - back, fin, top + rail, top)
    column("a0", W - back, D - p1 - far, mid + red, mid)
    column("a1", W - back, D - p1 - dash, mid + red, mid)
    column("s4", W - back, D - p1 - dash - near, mid + red, mid)
    column("s5", W - back - band, D - p1 - dash - near + mark, mid + red, mid)
    column("f2", W - back, D - p1 - dash, mid, 0)
    column("h0", W - back - first, D - p1 - far, red, 0)
    column("h1", W - back - first, D - p1, red, 0)
    column("h2", W - back, D - p1, mid + red, mid)
    return p


poses = {
    145: [1.442, 1.39, 1.52, 109],
    146: [4.22, 2.84, 1.52, 124],
    147: [4.73, 4.87, 1.52, 121],
    148: [6.291, 3.54, 1.55, -104],
    149: [7.69, 3.54, 1.55, 118],
    150: [7.47, 5.04, 1.56, 107],
    151: [8.90, 1.94, 1.52, 123],
    152: [10.87, 4.68, 3.89, 116],
    153: [10.7, 2.1, 6.17, 117.0],
    154: [9.32, 0.68, 3.89, 124],
    155: [6.46, 2.08, 1.55, 120],
    156: [3.625, 1.376, 1.55, 123],
    157: [2.792, 3.01, 1.55, 118],
    158: [1.619, 3.92, 1.55, 116.0],
}

marks = {
    145: [
        ("m0t", 1279, 279),
        ("m1t", 1571, 252),
        ("t2b", 369, 348),
        ("g2t", 369, 397),
        ("u3t", 381, 305),
        ("u2t", 441, 264),
        ("u2b", 442, 315),
        ("w2b", 442, 430),
        ("p0t", 454, 228),
        ("u1t", 466, 259),
        ("u1b", 466, 310),
        ("w1t", 462, 354),
        ("w1b", 462, 437),
        ("g4b", 291, 511),
        ("t2t", 367, 323),
        ("w2t", 444, 355),
    ],
    146: [
        ("m0t", 1204, 366),
        ("m1t", 1246, 361),
        ("m0b", 1204, 478),
        ("m1b", 1246, 490),
        ("g1t", 1147, 374),
        ("g0t", 902, 376),
        ("g4b", 1451, 597),
        ("g4t", 1450, 326),
        ("t0b", 885, 268),
        ("t0t", 883, 233),
        ("t1t", 1153, 210),
        ("t1b", 1153, 250),
        ("d0t", 1215, 207),
        ("d1t", 1243, 190),
        ("u1t", 554, 165),
        ("u1b", 554, 224),
        ("u0t", 874, 211),
        ("u0b", 874, 267),
        ("w1t", 551, 314),
        ("w1b", 550, 455),
        ("w0t", 870, 340),
        ("w0b", 870, 432),
        ("w2t", 500, 327),
        ("w2b", 500, 444),
        ("t3b", 199, 307),
        ("g1b", 1146, 489),
        ("g0b", 899, 479),
    ],
    147: [
        ("m0t", 1267, 373),
        ("m1t", 1301, 367),
        ("m0b", 1267, 466),
        ("m1b", 1301, 476),
        ("d0t", 1274, 244),
        ("d1t", 1301, 229),
        ("t0b", 1003, 255),
        ("t0t", 1000, 212),
        ("g1t", 1225, 373),
        ("g4b", 1433, 512),
        ("g4t", 1433, 366),
        ("w1t", 520, 263),
        ("w1b", 519, 476),
        ("w0t", 970, 333),
        ("u0b", 968, 258),
        ("t3b", 151, 313),
        ("t2b", 297, 309),
        ("t2t", 299, 278),
        ("t3t", 151, 285),
        ("t1t", 1233, 248),
        ("t1b", 1234, 280),
        ("g0t", 1014, 374),
    ],
    148: [
        ("t0t", 434, 260),
        ("t0b", 436, 296),
        ("t1t", 600, 271),
        ("t1b", 601, 303),
        ("g0t", 439, 379),
        ("g1t", 589, 378),
        ("d0t", 644, 254),
        ("d1t", 663, 245),
        ("t2t", 1371, 236),
        ("t2b", 1371, 276),
        ("g2t", 1360, 383),
        ("t3b", 1154, 293),
        ("t3t", 1153, 266),
        ("r0t", 1138, 387),
        ("r1t", 1163, 386),
        ("w0t", 406, 339),
    ],
    149: [
        ("r0t", 148, 381),
        ("r1t", 188, 378),
        ("r0b", 147, 477),
        ("r1b", 188, 480),
        ("t2t", 450, 236),
        ("t2b", 450, 273),
        ("t3b", 186, 241),
        ("a0t", 423, 311),
        ("a0b", 423, 379),
        ("a1t", 296, 296),
        ("a1b", 296, 370),
        ("w3t", 458, 351),
        ("w3b", 458, 438),
        ("p0t", 817, 152),
        ("t0t", 967, 289),
        ("t0b", 968, 317),
        ("t1t", 1117, 282),
        ("t1b", 1118, 313),
        ("t3t", 192, 209),
        ("g2t", 447, 380),
    ],
    150: [
        ("g2t", 258, 370),
        ("a0t", 208, 296),
        ("a0b", 208, 365),
        ("w3b", 300, 454),
        ("w2b", 937, 542),
        ("w3t", 304, 330),
        ("u2b", 930, 124),
        ("t2b", 262, 238),
        ("h2t", 245, 295),
    ],
    151: [
        ("r1t", 270, 362),
        ("r1b", 271, 525),
        ("u3t", 568, 216),
        ("u3b", 569, 265),
        ("u2t", 819, 211),
        ("u2b", 818, 270),
        ("w3t", 568, 343),
        ("w2t", 821, 337),
        ("w1t", 858, 340),
        ("u0t", 957, 281),
        ("u0b", 957, 318),
        ("t0t", 971, 306),
        ("t0b", 971, 339),
        ("g0t", 976, 387),
        ("g1t", 1078, 382),
        ("t2b", 592, 276),
        ("g2t", 584, 375),
        ("a0t", 582, 318),
        ("a0b", 582, 375),
        ("a1t", 476, 264),
        ("a1b", 479, 355),
        ("s1b", 458, 325),
        ("s4b", 409, 341),
        ("s0t", 524, 231),
        ("f2b", 479, 558),
        ("s0b", 522, 341),
        ("s5t", 479, 201),
        ("h2t", 590, 320),
        ("b0t", 921, 556),
        ("b1t", 571, 604),
    ],
    152: [
        ("t0t", 1029, 373),
        ("t0b", 1029, 397),
        ("t1t", 1126, 374),
        ("t1b", 1127, 396),
        ("g0t", 1031, 453),
        ("g1t", 1126, 451),
        ("d0t", 1151, 357),
        ("d1t", 1159, 351),
        ("w2t", 956, 457),
        ("w2b", 956, 530),
        ("w0b", 1021, 472),
        ("g2t", 728, 648),
        ("a0t", 817, 612),
        ("h2t", 751, 544),
        ("s0t", 1310, 500),
        ("a1t", 1375, 511),
        ("s5t", 1336, 480),
        ("s2b", 1368, 375),
    ],
    153: [
        ("t0t", 1024, 422),
        ("t0b", 1027, 447),
        ("t1t", 1120, 424),
        ("t1b", 1123, 451),
        ("g0t", 1026, 495),
        ("d0t", 1143, 399),
        ("t2t", 702, 467),
        ("t2b", 701, 550),
        ("u2t", 933, 364),
        ("u2b", 933, 449),
        ("u0t", 1010, 384),
        ("p0t", 976, 358),
        ("s2t", 1370, 481),
        ("s2b", 1376, 564),
        ("s3t", 1436, 486),
        ("s3b", 1433, 575),
        ("d1t", 1159, 399),
        ("u3b", 623, 477),
        ("u0b", 1014, 439),
        ("g1t", 1120, 500),
        ("b0t", 1170, 661),
    ],
    154: [
        ("t0t", 910, 362),
        ("t0b", 910, 394),
        ("g0t", 911, 445),
        ("t2t", 548, 338),
        ("t2b", 550, 378),
        ("a0t", 538, 433),
        ("a1b", 462, 530),
        ("s0t", 493, 478),
        ("s0b", 497, 567),
        ("s5t", 462, 494),
        ("s1b", 455, 590),
        ("u3t", 525, 295),
        ("u3b", 527, 359),
        ("u2t", 778, 294),
        ("u2b", 776, 364),
        ("u1t", 798, 298),
        ("u1b", 798, 369),
        ("w3t", 526, 437),
        ("w3b", 525, 516),
        ("w2t", 780, 436),
        ("w1t", 797, 436),
        ("w1b", 797, 511),
        ("u0t", 899, 327),
        ("u0b", 899, 377),
        ("p1t", 780, 268),
        ("p0t", 797, 268),
        ("f2b", 462, 640),
        ("g2t", 550, 493),
        ("a0b", 538, 504),
        ("r0t", 211, 516),
        ("r1t", 276, 516),
        ("h2t", 549, 439),
        ("h0b", 573, 583),
        ("h1b", 580, 571),
        ("b0t", 779, 687),
        ("b1t", 548, 689),
    ],
    155: [
        ("t2t", 415, 278),
        ("t2b", 415, 308),
        ("g2t", 407, 390),
        ("g2b", 405, 470),
        ("a0t", 389, 341),
        ("a0b", 389, 388),
        ("a1t", 304, 330),
        ("a1b", 303, 384),
        ("r0t", 193, 387),
        ("r1t", 222, 386),
        ("r0b", 193, 463),
        ("r1b", 222, 465),
        ("u2t", 620, 187),
        ("u2b", 621, 256),
        ("u1t", 663, 186),
        ("u1b", 663, 255),
        ("w2t", 621, 336),
        ("w2b", 621, 449),
        ("w1t", 663, 334),
        ("w1b", 663, 448),
        ("w3t", 421, 363),
        ("w3b", 421, 436),
        ("g4t", 1173, 346),
        ("g4b", 1173, 584),
    ],
    156: [
        ("m0t", 1164, 357),
        ("m1t", 1200, 350),
        ("m0b", 1165, 500),
        ("g1t", 1062, 364),
        ("g1b", 1066, 515),
        ("t0t", 797, 244),
        ("t0b", 797, 279),
        ("t1b", 1066, 211),
        ("t1t", 1063, 175),
        ("u2t", 504, 228),
        ("u2b", 504, 269),
        ("u1t", 524, 211),
        ("w2t", 501, 351),
        ("w2b", 500, 444),
        ("w1t", 524, 344),
        ("w1b", 525, 444),
        ("u0t", 799, 217),
        ("w0t", 797, 348),
        ("m1b", 1203, 514),
        ("u1b", 524, 265),
        ("u0b", 798, 271),
    ],
    157: [
        ("m0t", 1346, 356),
        ("m1t", 1420, 344),
        ("m0b", 1348, 525),
        ("m1b", 1424, 533),
        ("g4b", 125, 520),
        ("g4t", 125, 365),
        ("t2t", 330, 313),
        ("t2b", 329, 338),
        ("t3b", 207, 331),
        ("t3t", 207, 309),
        ("g2t", 329, 391),
        ("w1t", 421, 338),
        ("w1b", 421, 435),
        ("w0t", 742, 319),
        ("w0b", 739, 453),
        ("u0t", 743, 174),
        ("u0b", 742, 232),
        ("p0t", 407, 203),
        ("w2t", 396, 355),
        ("w2b", 395, 434),
    ],
    158: [
        ("m0t", 1369, 367),
        ("m1t", 1428, 361),
        ("m0b", 1370, 483),
        ("m1b", 1431, 496),
        ("d0t", 1391, 188),
        ("d1t", 1431, 183),
        ("g4t", 51, 376),
        ("g1t", 1352, 356),
        ("t2t", 299, 315),
        ("t2b", 298, 336),
        ("t3b", 185, 333),
        ("t3t", 185, 311),
        ("g2t", 297, 390),
        ("u3t", 306, 283),
        ("u3b", 307, 321),
        ("u1t", 382, 206),
        ("u1b", 382, 256),
        ("w0t", 788, 292),
        ("w1t", 377, 345),
    ],
}


def check_roof(p, cams):
    # Not used by angular_fit. Approximate common C-wing corner and
    # low roof in the plan axes. Exterior OSM ways 500407797, 500407815.
    # Align to the facade corner, not to the centroid of the campus.
    # Sight lines carry no range measurement.
    offsets = []
    for i, pixel in [(147, (557, 451)), (150, (638, 449))]:
        c = cams[i]
        a, b, _ = rotation(c[3:]) @ ray(*pixel, 1600)
        observed = np.degrees(np.arctan2(-a, b))

        def bearing(length, start):
            x = -11.2 - 4.65 * (1 - c[1] / p["D"])
            z = -10.44 - start - length * c[0] / p["W"]
            return np.degrees(np.arctan2(-17.43 - z, -4.95 - x))

        long_room, small_room = bearing(9.46, 0), bearing(4.52, 9.46)
        offsets.append((i, observed, long_room, small_room))
    return np.array(offsets)


def inspect(check=False):
    for omit in [None, *poses]:
        p, cams, errors = fit(priors, poses, marks, lab, width=1600, omit=omit)
        r = np.concatenate(list(errors.values()))
        W, D = p["W"], p["D"]
        step = p["mid"] / p["top"]
        props = [W / D, p["door"] / W, p["upper"] / W, step, p["X"] / W]
        print(
            "all" if not omit else str(omit),
            len(r),
            np.round(props, 4),
            np.percentile(r, [50, 95, 100]).round(3),
        )
        if check:
            assert 1.87 < W / D < 2.17
            assert 0 < p["door"] / W < 0.143 and 0 < p["upper"] / W < 0.168
            assert 0.44 < step < 0.55 and 0.446 < p["X"] / W < 0.564
            assert (
                p["fin"] < D - p["p1"] - p["dash"] - p["near"] < D - p["p1"] - p["far"]
            )
            assert np.median(r) < 1.36 and np.percentile(r, 95) < 3.15 and max(r) < 5.9
        if not omit:
            roof = check_roof(p, cams)
            print("exterior", roof.round(2))
            if check:
                assert len(cams) == 14 and len(r) == 299
                assert np.all(abs(roof[:, 1] - roof[:, 2]) < 8)
                assert np.all(abs(roof[:, 1] - roof[:, 3]) > 25)
            print(
                "plan",
                {
                    k: (float(round(9.46 * x / W, 3)), float(round(4.65 * z / D, 3)))
                    for k, (x, z, y) in lab(**p).items()
                    if k.endswith("t")
                },
            )
            print(
                "tripods",
                {
                    i: [
                        float(round(9.46 * c[0] / W, 3)),
                        float(round(4.65 * c[1] / D, 3)),
                    ]
                    for i, c in cams.items()
                },
            )


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--check", action="store_true")
    inspect(args.parse_args().check)
