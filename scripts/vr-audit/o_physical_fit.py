"""О-101 and О-137. Seven independent camera poses for each lab.
Distances and sizes are relative to the small-scale Pulse map. The annotated
coordinates are on 1600 × 800 spherical panoramas. No image inputs needed.
X runs left to right while facing the corridor, Z points toward the windows.

m0/m1 = left and right door jamb, c = column, s/e = windows, hXY = hoods,
a/b = front corners of the four double-sink islands, d/e = back corners,
sXY = overhead shelving, wXY = drying panels, r0/r1 = return of the end wall, k0/k1 = cabinet in О-101. t/b denotes top/bottom.
"""

import argparse
import numpy as np
from bundle import angular_fit

# Start each door at the original door centre, with a loose prior allowing
# it to move along the entire wall. Do not mix the two sets of camera poses.


priors = dict(
    W=(11.82, 1.27),
    D=(5.74, 0.65),
    H=(2.91, 0.236),
    door=(0.635, 4),
    opening=(1.03, 0.111),
    head=(2.06, 0.066),
    tall=(2.761, 0.177),
    sill=(0.874, 0.102),
    win=(0.22, 0.182),
    col=(0.376, 0.117),
    beam=(0.394, 0.115),
    X=(5.95, 0.329),
    first=(1.74, 0.53),
    pitch=(2.8, 0.221),
    gap=(2.8, 0.23),
    last=(2.8, 0.22),
    F=(2.393, 0.295),
    R=(2.335, 0.284),
    tw=(1.537, 0.092),
    desk=(0.864, 0.052),
    rack=(1.735, 0.145),
    back=(0.697, 0.122),
    rear=(0.078, 0.091),
    dh=(0.451, 0.121),
    hook=(1.93, 0.137),
    h1=(2.522, 0.64),
    h2=(6.919, 0.621),
    ret=(0.262, 0.136),
    slot=(0.716, 0.121),
    step=(0.035, 0.041),
    L=(3.01, 0.36),
    Z=(0.88, 0.113),
    ht=(2.307, 0.147),
)


def lab(
    W,
    D,
    H,
    door,
    opening,
    head,
    tall,
    sill,
    win,
    col,
    beam,
    X,
    first,
    pitch,
    gap,
    last,
    F,
    R,
    tw,
    desk,
    rack,
    back,
    rear,
    dh,
    hook,
    h1,
    h2,
    L,
    Z,
    ht,
    ret,
    slot,
    step,
    cD=0.56,
    cH=1.98,
    cW=1.61,
):
    p = {}

    def column(key, x, z, y1=H, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0, H - step)
    column("k0", W - cD, 0.036, cH)
    column("k1", W - cD, cW, cH)
    column("sw", win, D, tall, sill)
    column("se", W - ret - win, D, tall, sill)
    column("r0", W, D - slot, H - step)
    column("r1", W - ret, D - slot, H - step)
    column("m0", door - opening / 2, 0, head)
    column("m1", door + opening / 2, 0, head)
    column("c0", X - col / 2, D - beam)
    column("c1", X + col / 2, D - beam)
    column("c2", X - col / 2, D, tall, sill)
    column("c3", X + col / 2, D, tall, sill)
    for i, x in enumerate([h1, h2]):
        j = str(i)
        for k in range(3):
            column("h" + j + str(k), x + k * L / 2, Z, ht)
        column("h" + j + "3", x, 0, ht)
        column("h" + j + "4", x + L, 0, ht)
    for j, x in enumerate(
        [first, first + pitch, first + pitch + gap, first + pitch + gap + last]
    ):
        i = str(j)
        column("a" + i, x - tw / 2, F, desk)
        column("b" + i, x + tw / 2, F, desk)
        column("d" + i, x - tw / 2, F + R, desk)
        column("e" + i, x + tw / 2, F + R, desk)
        for k in range(3):
            column(
                "s" + i + str(k), x, F + back + k * (R - rear - back) / 2, rack, desk
            )
        for q in range(2):
            column("w" + i + str(q), x + (q - 0.5) * dh, F + back, hook, rack)
    return p


poses101 = {
    21: [10.24, 1.4, 1.55, -161],
    22: [7.23, 1.55, 1.55, -114],
    23: [4.33, 1.45, 1.55, -62],
    24: [1.65, 1.42, 1.55, -55],
    25: [3.03, 3.54, 1.55, -122],
    26: [5.93, 3.59, 1.55, -109],
    27: [8.66, 3.5, 1.55, -150],
}

marks101 = {
    21: [
        ("m0t", 1066, 304),
        ("m1t", 1218, 323),
        ("m1b", 1218, 581),
        ("swt", 565, 369),
        ("set", 200, 332),
        ("seb", 195, 441),
        ("c1t", 478, 338),
        ("b0t", 638, 423),
        ("a3t", 439, 531),
        ("b3t", 104, 537),
        ("w31t", 233, 332),
        ("w30t", 301, 332),
        ("a2t", 598, 450),
        ("b2t", 567, 468),
        ("b2b", 566, 533),
        ("h11t", 752, 318),
        ("c0t", 498, 346),
        ("h10t", 711, 349),
        ("r0t", 156, 311),
        ("r1t", 181, 311),
        ("k0t", 1220, 327),
        ("k0b", 1220, 582),
        ("k1t", 1499, 285),
        ("k1b", 1499, 650),
        ("net", 1250, 235),
    ],
    22: [
        ("swt", 249, 365),
        ("set", 1389, 347),
        ("c0t", 103, 322),
        ("c1t", 78, 309),
        ("c3t", 58, 325),
        ("c3b", 58, 441),
        ("b1t", 284, 469),
        ("a1t", 321, 454),
        ("b1b", 284, 539),
        ("b0t", 337, 436),
        ("a0t", 350, 430),
        ("b3t", 1235, 449),
        ("a3t", 1270, 466),
        ("a3b", 1271, 537),
        ("w21t", 1541, 330),
        ("w20t", 13, 331),
        ("h11t", 997, 275),
        ("h12t", 1093, 319),
        ("h02t", 453, 345),
        ("h01t", 420, 366),
        ("s11t", 194, 382),
        ("seb", 1384, 427),
        ("k1t", 1182, 367),
        ("k1b", 1182, 490),
    ],
    23: [
        ("swt", 65, 341),
        ("set", 1199, 357),
        ("c1t", 1358, 312),
        ("c0t", 1381, 309),
        ("c2t", 1396, 327),
        ("b0t", 155, 478),
        ("a0t", 201, 451),
        ("b0b", 155, 550),
        ("b2t", 1122, 450),
        ("a2t", 1154, 468),
        ("a2b", 1154, 533),
        ("a1t", 1598, 551),
        ("b1t", 1251, 531),
        ("w11t", 1407, 332),
        ("w10t", 1479, 332),
        ("h00t", 360, 330),
        ("h00b", 360, 548),
        ("h01t", 462, 266),
        ("h10t", 995, 340),
        ("h11t", 1025, 365),
        ("s21t", 1240, 381),
        ("seb", 1199, 427),
        ("a3t", 1104, 430),
        ("b3t", 1097, 426),
        ("k1t", 1065, 383),
        ("k1b", 1065, 451),
    ],
    24: [
        ("swt", 1528, 337),
        ("set", 1141, 368),
        ("c0t", 1229, 329),
        ("c1t", 1214, 338),
        ("a0t", 0, 553),
        ("w01t", 1397, 331),
        ("w00t", 1462, 331),
        ("b1t", 1096, 453),
        ("a1t", 1136, 473),
        ("a1b", 1141, 545),
        ("a2t", 1074, 435),
        ("h01t", 932, 305),
        ("h10t", 1006, 372),
        ("s20t", 1099, 385),
        ("b0t", 1242, 531),
        ("b2t", 1061, 423),
        ("h02t", 975, 342),
    ],
    25: [
        ("swt", 397, 311),
        ("swb", 397, 464),
        ("c0t", 1420, 287),
        ("c1t", 1405, 290),
        ("c2t", 1480, 301),
        ("h00t", 863, 351),
        ("h01t", 955, 349),
        ("h02t", 1047, 354),
        ("h00b", 862, 505),
        ("h01b", 955, 508),
        ("h02b", 1047, 491),
        ("h10t", 1150, 367),
        ("s00t", 708, 344),
        ("s01t", 520, 326),
        ("s02t", 343, 353),
        ("s10t", 1157, 347),
        ("s11t", 1330, 329),
        ("s12t", 1500, 352),
        ("b0t", 849, 488),
        ("e0t", 236, 514),
        ("d1t", 1597, 515),
        ("a1t", 1017, 490),
        ("set", 1374, 365),
    ],
    26: [
        ("swt", 391, 356),
        ("h00t", 661, 361),
        ("h01t", 703, 357),
        ("h02t", 791, 346),
        ("h00b", 661, 476),
        ("h02b", 791, 500),
        ("h10t", 950, 345),
        ("h12t", 1084, 363),
        ("h10b", 950, 505),
        ("h12b", 1084, 479),
        ("s10t", 635, 347),
        ("s11t", 444, 330),
        ("s12t", 278, 355),
        ("s20t", 1105, 346),
        ("s21t", 1273, 335),
        ("s22t", 1441, 356),
        ("d2t", 1504, 506),
        ("a2t", 965, 487),
        ("e1t", 181, 512),
        ("b1t", 766, 492),
        ("set", 1343, 352),
        ("h11t", 1034, 354),
    ],
    27: [
        ("set", 37, 306),
        ("seb", 37, 467),
        ("c3t", 553, 299),
        ("h00t", 802, 377),
        ("h10t", 978, 354),
        ("h11t", 1069, 347),
        ("h12t", 1164, 354),
        ("h10b", 978, 494),
        ("h11b", 1069, 504),
        ("h12b", 1164, 497),
        ("m0t", 1178, 368),
        ("m1t", 1225, 371),
        ("m0b", 1178, 486),
        ("s20t", 871, 349),
        ("s21t", 685, 331),
        ("s22t", 514, 349),
        ("s30t", 1318, 350),
        ("s31t", 1488, 330),
        ("s32t", 60, 350),
        ("e2t", 425, 510),
        ("b2t", 994, 481),
        ("a3t", 1197, 488),
        ("d3t", 148, 511),
        ("h02t", 873, 362),
        ("r0t", 1567, 294),
        ("r1t", 1576, 284),
        ("k1t", 1293, 363),
        ("k0t", 1227, 372),
    ],
}
poses137 = {
    28: [10.8, 1.52, 1.55, -73],
    29: [7.68, 1.53, 1.55, -50],
    30: [4.59, 1.54, 1.55, -56],
    31: [1.85, 1.55, 1.55, -55],
    32: [3.35, 4.2, 1.55, -57],
    33: [6.05, 4.21, 1.55, -55],
    34: [8.99, 4.24, 1.55, -57],
}

marks137 = {
    28: [
        ("m0t", 697, 299),
        ("m1t", 822, 320),
        ("m1b", 822, 565),
        ("m0b", 706, 597),
        ("neb", 847, 556),
        ("set", 1350, 329),
        ("seb", 1350, 435),
        ("a3t", 43, 557),
        ("w31t", 1390, 318),
        ("w30t", 1468, 318),
        ("b2t", 157, 472),
        ("a2t", 191, 451),
        ("b2b", 157, 542),
        ("b1t", 201, 432),
        ("a1t", 213, 421),
        ("c0t", 60, 350),
        ("c1t", 46, 338),
        ("swt", 129, 365),
        ("b3t", 1214, 548),
        ("h02t", 280, 368),
        ("h01t", 268, 371),
        ("s21t", 59, 378),
        ("s22t", 7, 378),
        ("w21t", 126, 368),
        ("r0t", 1328, 313),
        ("r1t", 1338, 314),
        ("net", 850, 251),
    ],
    29: [
        ("swt", 116, 361),
        ("set", 1264, 344),
        ("seb", 1264, 423),
        ("c0t", 1556, 314),
        ("c1t", 1530, 312),
        ("c3t", 1519, 330),
        ("b2t", 1229, 537),
        ("w20t", 1474, 324),
        ("w21t", 1402, 324),
        ("b1t", 175, 474),
        ("a1t", 213, 446),
        ("b1b", 175, 539),
        ("b0t", 224, 438),
        ("a0t", 231, 430),
        ("b3t", 1110, 439),
        ("a3t", 1140, 465),
        ("a3b", 1140, 527),
        ("h12t", 998, 331),
        ("h12b", 998, 504),
        ("h11t", 957, 297),
        ("h02t", 330, 343),
        ("h01t", 305, 359),
        ("s11t", 84, 376),
        ("s12t", 37, 379),
        ("s31t", 1238, 376),
        ("s32t", 1288, 379),
        ("swb", 116, 428),
        ("a2t", 48, 561),
    ],
    30: [
        ("swt", 37, 349),
        ("swb", 37, 433),
        ("set", 1198, 361),
        ("seb", 1198, 427),
        ("c0t", 1365, 319),
        ("c1t", 1341, 321),
        ("c2t", 1381, 328),
        ("b0t", 156, 474),
        ("a0t", 196, 446),
        ("b0b", 156, 539),
        ("a1t", 51, 538),
        ("b1t", 1263, 538),
        ("w10t", 1495, 330),
        ("w11t", 1423, 330),
        ("b2t", 1105, 442),
        ("a2t", 1146, 468),
        ("a2b", 1146, 530),
        ("a3t", 1093, 429),
        ("b3t", 1083, 423),
        ("h00t", 315, 339),
        ("h01t", 356, 306),
        ("h10t", 997, 343),
        ("h11t", 1021, 363),
        ("s01t", 68, 375),
        ("s02t", 20, 379),
        ("s21t", 1236, 376),
        ("s22t", 1284, 379),
        ("h10b", 997, 500),
    ],
    31: [
        ("swt", 1522, 332),
        ("set", 1181, 366),
        ("c0t", 1246, 336),
        ("c1t", 1235, 339),
        ("a0t", 49, 534),
        ("b0t", 1257, 534),
        ("w00t", 1488, 326),
        ("w01t", 1422, 326),
        ("b1t", 1116, 442),
        ("a1t", 1153, 468),
        ("a1b", 1153, 531),
        ("b2t", 1092, 419),
        ("a2t", 1104, 429),
        ("h02t", 989, 320),
        ("h10t", 1032, 367),
        ("h12t", 1042, 375),
        ("s11t", 1245, 375),
        ("s12t", 1293, 378),
        ("h02b", 989, 521),
    ],
    32: [
        ("swt", 66, 298),
        ("swb", 66, 460),
        ("set", 1105, 365),
        ("h00t", 544, 344),
        ("h01t", 641, 339),
        ("h02t", 737, 344),
        ("h00b", 544, 503),
        ("h01b", 641, 509),
        ("h02b", 737, 504),
        ("h10t", 905, 368),
        ("h11t", 940, 374),
        ("s00t", 424, 343),
        ("s01t", 227, 325),
        ("s02t", 55, 347),
        ("s10t", 897, 346),
        ("s11t", 1066, 334),
        ("s12t", 1221, 350),
        ("e0t", 1555, 509),
        ("a1t", 764, 485),
        ("d1t", 1309, 503),
        ("b0t", 570, 490),
    ],
    33: [
        ("swt", 151, 347),
        ("set", 1131, 345),
        ("h01t", 452, 352),
        ("h02t", 515, 345),
        ("h02b", 515, 493),
        ("h10t", 787, 350),
        ("h11t", 847, 358),
        ("h10b", 787, 495),
        ("s10t", 417, 346),
        ("s11t", 237, 330),
        ("s12t", 68, 347),
        ("s20t", 890, 353),
        ("s21t", 1050, 341),
        ("s22t", 1207, 355),
        ("b1t", 558, 485),
        ("e1t", 1573, 513),
        ("a2t", 758, 479),
        ("d2t", 1290, 506),
    ],
    34: [
        ("set", 1199, 296),
        ("seb", 1199, 461),
        ("h00t", 358, 379),
        ("h02t", 405, 375),
        ("h10t", 584, 343),
        ("h11t", 681, 343),
        ("h12t", 768, 350),
        ("h10b", 584, 503),
        ("h11b", 681, 504),
        ("h12b", 768, 497),
        ("m0t", 767, 362),
        ("m1t", 811, 365),
        ("s20t", 438, 345),
        ("s21t", 261, 328),
        ("s22t", 77, 346),
        ("s30t", 879, 349),
        ("s31t", 1036, 335),
        ("s32t", 1210, 350),
        ("e2t", 1574, 519),
        ("b2t", 578, 481),
        ("a3t", 755, 477),
        ("d3t", 1294, 515),
        ("c1t", 134, 285),
        ("c3t", 82, 297),
        ("r0t", 1149, 300),
        ("r1t", 1154, 298),
    ],
}
cases = {
    101: (poses101, marks101, 1.245, 10.864, 5.13, 0.9241, 0.0834, 165),
    137: (poses137, marks137, 0.635, 10.9, 5.305, 0.9342, 0.0797, 167),
}


def inspect(number, check=False, leave_one_out=False):
    poses, marks, initial, width, depth, centre, span, n = cases[number]
    model = {**priors, "door": (initial, 4.0)}
    if number == 101:
        model.update(cD=(0.57, 0.108), cH=(1.981, 0.083), cW=(1.597, 0.146))
    for skip in [None, *(poses if leave_one_out else [])]:
        p, cameras, errors = angular_fit(
            model, poses, marks, lab, width=1600, omit=skip
        )
        u = p["door"] / p["W"]
        gap = p["opening"] / p["W"]
        residuals = np.concatenate(list(errors.values()))
        print(
            "О-" + str(number),
            skip or "all",
            len(residuals),
            "median, p90, max (degrees)",
            np.percentile(residuals, [50, 90, 100]).round(3),
            "door centre and width",
            round(u, 4),
            round(gap, 4),
        )
        if check:
            assert 0.898 < u < 0.96 and 0.072 < gap < 0.092
            assert 1.87 < p["W"] / p["D"] < 2.1
            assert (
                np.median(residuals) < 1.17
                and np.percentile(residuals, 90) < 2.33
                and max(residuals) < 4.4
            )
        if skip is not None:
            continue
        X = lambda x: round(float(x * width / p["W"]), 3)
        Z = lambda z: round(float(z * depth / p["D"]), 3)
        print(
            "heads, hoods, pier (X)",
            {
                k: X(p[k])
                for k in [
                    "door",
                    "opening",
                    "first",
                    "pitch",
                    "gap",
                    "last",
                    "tw",
                    "h1",
                    "h2",
                    "L",
                    "X",
                    "col",
                    "ret",
                ]
            },
        )
        print(
            "offsets and lengths (Z)",
            {k: Z(p[k]) for k in ["F", "R", "Z", "beam", "slot"]},
        )
        print("cameras", {i: (X(c[0]), Z(c[1])) for i, c in cameras.items()})
        if check:
            assert len(residuals) == n and len(cameras) == 7
            assert abs(u - centre) < 0.0006 and abs(gap - span) < 0.0006
            assert abs(p["X"] / p["W"] - 0.5) < 0.011
            assert X(p["h2"] + p["L"]) < X(p["door"] - p["opening"] / 2)
            assert Z(p["F"] + p["R"]) < depth - 0.22
            assert X(min(p["pitch"], p["gap"], p["last"]) - p["tw"]) > 1.18
            for k in [min(poses), max(poses)]:
                assert sum(label.startswith("m") for label, *_ in marks[k]) >= 2


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--check", action="store_true")
    args.add_argument("--leave-one-out", action="store_true")
    options = args.parse_args()
    for number in cases:
        inspect(number, options.check, options.leave_one_out)
