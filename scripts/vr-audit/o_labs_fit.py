"""ИТХТ, second-floor analytical labs. Optical checks, not a length survey.
Local X increases from О-204 towards О-203. The corridor wall has Z near
zero. Report door and furniture locations as fractions of the mapped wall.
Use only authored bearings. No tour assets or network needed at runtime.
"""

import argparse
import numpy as np
from bundle import angular_fit

# Small room. m = main door, s = side doorway, w = window,
# p = electrical panel, a = desk, d/e = the two banks of balances.


def scale(
    W,
    D,
    H,
    winL,
    winR,
    sill,
    head,
    door,
    opening,
    side,
    pair,
    x1,
    z1,
    x2,
    z2,
    P,
    hE,
    ex,
    ew,
    eh,
    ez,
    tall,
    depth,
    first,
    last,
    pitch,
    sideHead,
    off,
    wx,
):
    p = {}

    def column(key, x, z, y1=H, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0)
    column("sw", 0, D)
    column("se", W, D)
    column("m0", door - opening / 2, 0, head)
    column("m1", door + opening / 2, 0, head)
    column("s0", 0, side - pair / 2, sideHead)
    column("s1", 0, side + pair / 2, sideHead)
    column("w0", winL, D, tall, sill)
    column("w1", W - winR, D - wx, tall, sill)
    column("p0", ex - ew / 2, ez, hE + eh / 2, hE - eh / 2)
    column("p1", ex + ew / 2, ez, hE + eh / 2, hE - eh / 2)
    for i, (x, z) in enumerate([(x1, z1), (x2, z1), (x2, z2), (x1, z2)]):
        column("a" + str(i), x, z, P)
    for s in [-1, 1]:
        x = 0 if s < 0 else W
        k = "e" if s > 0 else "d"
        for i in range(5):
            fz = (first if s > 0 else last) + i * pitch
            p[k + str(i)] = (x - s * depth, fz, P)
            p[k + "w" + str(i)] = (x - s * off, fz, P)
    return p


p203 = dict(
    W=(3.47, 0.727),
    D=(6.75, 1.235),
    H=(3.07, 0.42),
    winL=(0.134, 0.15),
    winR=(0.13, 0.14),
    sill=(0.905, 0.11),
    head=(2.071, 0.056),
    door=(2.2, 0.73),
    opening=(1.03, 0.14),
    side=(1.45, 0.64),
    pair=(0.996, 0.105),
    x1=(0.071, 0.095),
    z1=(0.074, 0.095),
    x2=(1.13, 0.22),
    z2=(0.75, 0.13),
    P=(0.782, 0.08),
    hE=(1.734, 0.23),
    ex=(1.393, 0.39),
    ew=(0.331, 0.11),
    eh=(0.311, 0.123),
    ez=(0.128, 0.065),
    tall=(2.723, 0.19),
    depth=(0.649, 0.11),
    first=(1.34, 0.4),
    last=(1.945, 0.265),
    pitch=(1.01, 0.131),
    off=(0.018, 0.027),
    wx=(0.21, 0.183),
    sideHead=(2.008, 0.076),
)
c203 = {175: [2.42, 1.11, 1.55, -59], 176: [1.6, 4.51, 1.55, -18]}
m203 = {
    175: [
        ("m0t", 567, 258),
        ("m0b", 563, 677),
        ("m1t", 808, 292),
        ("m1b", 804, 628),
        ("s0t", 187, 351),
        ("s0b", 187, 585),
        ("s1t", 73, 354),
        ("s1b", 74, 566),
        ("nwt", 320, 243),
        ("neb", 831, 616),
        ("net", 841, 192),
        ("p0t", 425, 298),
        ("p0b", 425, 363),
        ("p1t", 499, 279),
        ("p1b", 499, 348),
        ("a0t", 319, 491),
        ("a1t", 430, 551),
        ("a2t", 297, 603),
        ("a3t", 240, 503),
        ("w1t", 1353, 339),
        ("w0t", 1486, 338),
        ("w1b", 1350, 442),
        ("w0b", 1488, 437),
        ("ew0", 1100, 553),
        ("e0", 1196, 634),
        ("e4", 1378, 445),
        ("d0", 17, 518),
        ("dw0", 71, 491),
        ("d1", 1534, 481),
        ("d2", 1496, 459),
        ("d3", 1473, 447),
        ("d4", 1459, 439),
    ],
    176: [
        ("m0t", 494, 361),
        ("m0b", 493, 499),
        ("m1t", 558, 364),
        ("m1b", 557, 495),
        ("s0t", 365, 368),
        ("s1t", 326, 362),
        ("nwt", 393, 312),
        ("net", 568, 318),
        ("p0t", 460, 368),
        ("p0b", 460, 385),
        ("p1t", 481, 368),
        ("p1b", 481, 386),
        ("a2t", 451, 452),
        ("a3t", 380, 449),
        ("w1t", 1126, 276),
        ("w0t", 1423, 271),
        ("w1b", 1129, 483),
        ("w0b", 1424, 474),
        ("e0", 560, 469),
        ("e1", 609, 507),
        ("e2", 746, 574),
        ("e3", 1016, 574),
        ("e4", 1151, 508),
        ("ew2", 794, 520),
        ("ew3", 968, 521),
        ("ew4", 1092, 492),
        ("d0", 384, 486),
        ("d1", 301, 552),
        ("d2", 40, 607),
        ("d3", 1429, 541),
        ("d4", 1361, 484),
        ("dw0", 324, 476),
        ("dw1", 228, 510),
        ("dw2", 55, 526),
        ("dw3", 1496, 508),
    ],
}


# Large room. w/e = west/east hood, k = cupboards, c/d = columns,
# b = whiteboard, r = raised rails on five islands, la/ra = worktops.

oP = dict(
    W=(14.5, 2.4),
    D=(5.96, 0.97),
    H=(3.01, 0.22),
    head=(2.058, 0.066),
    door=(7.1, 1.854),
    opening=(1.03, 0.094),
    side=(1.57, 0.711),
    pair=(0.977, 0.111),
    cap=(2.047, 0.063),
    board=(0.175, 0.07),
    span=(2.35, 0.265),
    high=(2.107, 0.145),
    low=(0.907, 0.136),
    w0=(1.24, 0.487),
    hoodA=(2.823, 0.381),
    w1=(4.21, 0.563),
    book=(2.593, 0.37),
    e0=(10.516, 0.644),
    hoodB=(2.5, 0.39),
    bell=(2.104, 0.153),
    bookH=(1.948, 0.135),
    depth=(0.876, 0.125),
    bookD=(0.611, 0.138),
    split=(0.215, 0.13),
    sill=(0.875, 0.093),
    tall=(2.827, 0.141),
    c1=(3.77, 0.91),
    c2=(10.73, 1),
    col=(0.379, 0.086),
    rail=(0.377, 0.168),
    lip=(0.18, 0.13),
    xwin=(0.22, 0.21),
    staff=(8.82, 0.411),
    width=(1.835, 0.202),
    cz=(1.331, 0.32),
    desk=(0.769, 0.063),
    lx=(1.61, 0.39),
    pitch=(2.88, 0.27),
    az=(2.343, 0.189),
    dz=(2.21, 0.214),
    height=(1.661, 0.083),
    sink=(0.39, 0.115),
    wd=(1.521, 0.095),
    work=(0.854, 0.068),
    firstPitch=(2.88, 0.183),
)


def lab(
    W,
    D,
    H,
    head,
    door,
    opening,
    side,
    pair,
    cap,
    board,
    span,
    high,
    low,
    w0,
    hoodA,
    w1,
    book,
    e0,
    hoodB,
    bell,
    bookH,
    depth,
    bookD,
    split,
    sill,
    tall,
    c1,
    c2,
    col,
    rail,
    lip,
    xwin,
    staff,
    width,
    cz,
    desk,
    lx,
    pitch,
    az,
    dz,
    height,
    sink,
    wd,
    work,
    firstPitch,
):
    p = {}

    def column(key, x, z, y1=H, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0)
    column("sw", xwin, D, tall, sill)
    column("se", W - xwin, D, tall, sill)
    column("m0", door - opening / 2, split, head)
    column("m1", door + opening / 2, split, head)
    column("s0", W, side - pair / 2, cap)
    column("s1", W, side + pair / 2, cap)
    column("b0", door + opening / 2 + board, split + 0.04, high, low)
    column("b1", door + opening / 2 + board + span, split + 0.04, high, low)
    column("w0", w0, depth, bell)
    column("w1", w0 + hoodA, depth, bell)
    column("k0", w1, bookD, bookH)
    column("k1", w1 + book, bookD, bookH)
    column("k2", w1 + book, 0.036, bookH)
    column("e0", e0, depth + split, bell)
    column("e1", e0 + hoodB, depth + split, bell)
    column("e2", e0, split, bell)
    for k, x in [("c", c1), ("d", c2)]:
        column(k + "0", x - col / 2, D - rail)
        column(k + "1", x + col / 2, D - rail)
        column(k + "2", x - col / 2, D - lip)
        column(k + "3", x + col / 2, D - lip)
    for i, x in enumerate([staff - width / 2, staff + width / 2]):
        column("a" + str(i), x, cz, desk)
    for i in range(5):
        x = lx + (firstPitch - pitch if i > 0 else 0) + i * pitch
        column("r%d3" % i, x, az - sink, height, work)
        for j in range(3):
            column("r%d%d" % (i, j), x, az + dz * j / 2, height, work)
        for sign, key in [(-1, "l"), (1, "r")]:
            for j, z in enumerate([az - sink, az + dz]):
                column(key + "a%d%d" % (i, j), x + sign * wd / 2, z, work)
    return p


oC = {
    159: [7.1, 1.9, 1.52, -89],
    160: [9.76, 1.95, 1.52, -143],
    161: [11.37, 2, 1.52, -141],
    162: [11.125, 4.27, 1.52, -70],
    163: [8.1, 4.176, 1.52, -39],
    164: [4.339, 1.962, 1.52, -15],
    165: [3.95, 4.196, 1.52, 0],
    166: [6.875, 4.247, 1.52, -106],
}
oM = {
    159: [
        ("m0t", 718, 317),
        ("m0b", 711, 606),
        ("m1t", 880, 323),
        ("m1b", 874, 601),
        ("b0t", 896, 333),
        ("b0b", 891, 510),
        ("b1t", 1067, 369),
        ("b1b", 1065, 450),
        ("k1t", 546, 319),
        ("k1b", 545, 642),
        ("k2t", 618, 342),
        ("k2b", 613, 610),
        ("e2t", 1083, 376),
        ("e0t", 1129, 374),
        ("e1t", 1149, 384),
        ("s0t", 1165, 392),
        ("s1t", 1193, 392),
        ("s1b", 1193, 448),
        ("swt", 225, 350),
        ("swb", 225, 424),
    ],
    160: [
        ("m0t", 838, 358),
        ("m0b", 837, 520),
        ("m1t", 898, 349),
        ("m1b", 897, 551),
        ("b0t", 901, 358),
        ("b0b", 901, 482),
        ("b1t", 1204, 345),
        ("b1b", 1204, 494),
        ("k2t", 796, 375),
        ("k2b", 796, 511),
        ("k1t", 760, 373),
        ("k1b", 760, 518),
        ("e0t", 1335, 340),
        ("e1t", 1426, 374),
        ("e2t", 1267, 359),
        ("s0t", 1457, 379),
        ("s1t", 1497, 378),
        ("s0b", 1458, 464),
        ("s1b", 1498, 464),
        ("swt", 578, 365),
        ("d0b", 121, 479),
        ("d1b", 104, 480),
    ],
    161: [
        ("m0t", 728, 375),
        ("m0b", 728, 460),
        ("m1t", 744, 371),
        ("b0t", 746, 373),
        ("k2t", 709, 384),
        ("e0t", 805, 333),
        ("e1t", 1242, 325),
        ("e1b", 1243, 616),
        ("s0t", 1382, 368),
        ("s1t", 1459, 365),
        ("s1b", 1463, 522),
        ("net", 1318, 306),
        ("a1t", 719, 502),
        ("a1b", 724, 565),
        ("set", 87, 328),
        ("seb", 87, 438),
        ("d0t", 255, 304),
        ("d1t", 225, 304),
        ("d0b", 258, 496),
        ("d1b", 226, 497),
        ("swt", 565, 368),
    ],
    162: [
        ("m0t", 470, 373),
        ("m1t", 494, 371),
        ("b0t", 501, 370),
        ("b1t", 592, 364),
        ("e0t", 609, 360),
        ("e0b", 609, 504),
        ("e1t", 801, 362),
        ("e1b", 795, 516),
        ("net", 895, 330),
        ("set", 1268, 313),
        ("seb", 1267, 459),
        ("swt", 273, 368),
    ],
    163: [
        ("m0t", 522, 366),
        ("m0b", 520, 481),
        ("m1t", 574, 364),
        ("m1b", 572, 491),
        ("b0t", 581, 368),
        ("b0b", 580, 450),
        ("b1t", 734, 370),
        ("b1b", 732, 450),
        ("e0t", 795, 366),
        ("e0b", 794, 510),
        ("e1t", 906, 380),
        ("e2t", 772, 371),
        ("a0t", 625, 481),
        ("a0b", 627, 541),
        ("a1t", 766, 479),
        ("a1b", 758, 527),
        ("swt", 211, 356),
        ("c1t", 130, 293),
    ],
    164: [
        ("w0t", 162, 347),
        ("w1t", 478, 273),
        ("k0t", 500, 289),
        ("k1t", 803, 367),
        ("s0t", 867, 392),
        ("s1t", 889, 392),
        ("s0b", 867, 436),
        ("s1b", 888, 437),
        ("set", 969, 373),
        ("swt", 1433, 336),
        ("swb", 1433, 444),
        ("c0t", 1126, 316),
        ("c1t", 1107, 321),
        ("c0b", 1126, 475),
        ("c1b", 1107, 472),
    ],
    165: [
        ("w0t", 192, 369),
        ("w1t", 369, 355),
        ("w1b", 365, 519),
        ("k0t", 374, 364),
        ("k0b", 375, 521),
        ("k1t", 544, 370),
        ("m1t", 576, 372),
        ("e0t", 650, 387),
        ("swt", 1399, 301),
        ("swb", 1399, 451),
    ],
    166: [
        ("m0t", 852, 360),
        ("m0b", 853, 500),
        ("m1t", 918, 365),
        ("m1b", 914, 498),
        ("b0t", 923, 369),
        ("b0b", 920, 451),
        ("b1t", 1042, 375),
        ("w1t", 643, 372),
        ("k0t", 650, 369),
        ("k0b", 649, 490),
        ("k1t", 819, 367),
        ("k1b", 814, 523),
        ("e0t", 1081, 378),
        ("swt", 341, 339),
        ("c2t", 67, 250),
    ],
}

rM = {
    159: {
        "13": 286,
        "10": 222,
        "11": 163,
        "12": 120,
        "23": 1405,
        "20": 1477,
        "21": 1509,
        "22": 1527,
        "33": 1236,
        "30": 1271,
        "31": 1325,
        "32": 1366,
    },
    160: {"23": 599, "20": 518, "21": 452, "22": 410, "30": 70, "31": 141, "32": 183},
    161: {"33": 558, "30": 470, "31": 407, "32": 366, "40": 34, "41": 107, "42": 140},
    162: {
        "33": 519,
        "30": 454,
        "31": 295,
        "32": 159,
        "40": 981,
        "41": 1146,
        "42": 1280,
    },
    163: {
        "23": 477,
        "20": 406,
        "21": 242,
        "22": 109,
        "30": 941,
        "31": 1099,
        "32": 1230,
    },
    164: {
        "03": 1557,
        "00": 1477,
        "01": 1421,
        "02": 1383,
        "13": 994,
        "10": 1079,
        "11": 1135,
        "12": 1171,
    },
    165: {
        "03": 178,
        "00": 110,
        "01": 1526,
        "02": 1377,
        "10": 633,
        "11": 786,
        "12": 916,
    },
    166: {
        "13": 640,
        "10": 573,
        "11": 406,
        "12": 267,
        "23": 1021,
        "20": 1094,
        "21": 1255,
        "22": 1397,
    },
}
# The rails sit close to the camera horizon. Use the approximate median
# vertical pixel of their upper edge in each view, resolving posts by X.
for i, labels in rM.items():
    for k, x in labels.items():
        oM[i].append(
            (
                "r" + k + "t",
                x,
                {
                    159: 389,
                    160: 393,
                    161: 389,
                    162: 391,
                    163: 390,
                    164: 392,
                    165: 388,
                    166: 390,
                }[i],
            )
        )

oM[164].extend(
    [
        ("ra10t", 954, 485),
        ("la10t", 1077, 575),
        ("la11t", 1226, 458),
        ("la10b", 1073, 665),
        ("ra10b", 959, 564),
        ("ra00b", 1488, 662),
        ("ra00t", 1482, 575),
        ("ra01t", 1329, 459),
    ]
)
oM[161].extend(
    [
        ("la40t", 20, 585),
        ("la41t", 196, 454),
        ("ra31t", 305, 453),
        ("ra30t", 493, 575),
        ("la40b", 22, 674),
        ("ra30b", 487, 663),
        ("la41b", 195, 512),
        ("ra31b", 314, 507),
    ]
)
oM[160].extend(
    [
        ("la30t", 66, 581),
        ("la31t", 233, 456),
        ("ra21t", 356, 456),
        ("ra20t", 540, 571),
        ("la30b", 60, 666),
        ("ra20b", 538, 658),
        ("ra21b", 356, 518),
    ]
)

oM[159].extend([("ra20t", 1307, 510), ("ra20b", 1315, 607)])
oM[166].extend([("ra10t", 722, 507), ("ra10b", 710, 599), ("la20t", 937, 509)])

oM[162].append(("nwt", 398, 370))
oM[163].extend(
    [("nwt", 372, 359), ("k2t", 485, 372), ("k1t", 469, 372), ("k1b", 470, 481)]
)
oM[164].extend([("nwt", 202, 296), ("la00t", 1, 477)])
oM[165].append(("nwt", 192, 323))


def run(number, check):
    priors, cameras, marks, model = (
        (p203, c203, m203, scale) if number == 203 else (oP, oC, oM, lab)
    )

    def estimate(P=priors, M=marks, omit=None):
        p, c, e = angular_fit(P, cameras, M, model, omit, width=1600)
        # The cupboard wall and the board wall are not exactly coplanar.
        # Retain both references to compare across the shallow return.
        k = p.get("split", 0.0)
        r = np.array(
            [
                p["door"] / p["W"],
                p["opening"] / p["W"],
                p["side"] / p["D"],
                (p["side"] - k) / (p["D"] - k),
                p["pair"] / p["D"],
            ]
        )
        return r, np.concatenate(list(e.values())), p

    base, err, p = estimate()
    print(
        number,
        len(err),
        "bearings",
        np.percentile(err, [50, 90, 100]).round(3),
        "door centre/width, shared (two datums), shared width",
        base.round(4),
    )
    if number == 204:
        xs = [p["lx"]] + [p["lx"] + p["firstPitch"] + i * p["pitch"] for i in range(4)]
        print(
            "centres, span, sink to end, pillars",
            (np.array(xs + [p["wd"]]) / p["W"]).round(4),
            np.round(
                (np.array([p["az"] - p["sink"], p["az"] + p["dz"]]) - p["split"])
                / (p["D"] - p["split"]),
                4,
            ),
            (np.array([p["c1"], p["c2"]]) / p["W"]).round(4),
        )
    if not check:
        return
    assert len(err) == (67 if number == 203 else 232)
    assert np.median(err) < 0.91 and np.percentile(err, 90) < 1.9 and err.max() < 3.35
    trials = [estimate(omit=i)[0] for i in cameras]
    for factor in [0.75, 1.25]:
        tests = {
            **priors,
            **{k: (priors[k][0] * factor, priors[k][1]) for k in ["W", "D"]},
        }
        trials.append(estimate(P=tests)[0])
    prefix = ("a", "e", "d") if number == 203 else ("r", "la")
    reduced = {
        i: [s for s in g if not s[0].startswith(prefix)] for i, g in marks.items()
    }
    trials.append(estimate(M=reduced)[0])
    # A strong start bias toward the old plan and the window, as well as a
    # flat board wall in the large room, must retain the change of side.
    old = (1.43, 0.21) if number == 203 else (7.98, 0.36)
    trials.append(estimate(P={**priors, "door": old, "side": (4.120, 0.182)})[0])
    if number == 204:
        trials.append(estimate(P={**priors, "split": (0, 0.01)})[0])
    trials = np.array([base, *trials])
    print("range", trials.min(axis=0).round(4), trials.max(axis=0).round(4))
    assert abs(trials[:, 0] - base[0]).max() < 0.025
    assert abs(base[0] - (0.7541 if number == 203 else 0.4507)) < 0.007
    assert 0.196 < trials[:, 2:4].min() and trials[:, 2:4].max() < 0.289
    assert 0.123 < trials[:, 4].min() and trials[:, 4].max() < 0.188
    return base


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    a, b = (run(n, check) for n in (203, 204))
    if check:
        assert abs(a[2] - (b[2] + b[3]) * 0.5) < 0.013
