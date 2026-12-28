"""ИТХТ, sixth floor. Bearings on two blue rooms, scenes 102–110.

Use relative dimensions, no inferred link from the stairs. In both rooms
local z runs from the corridor towards the windows. The doorway marked
О-608 lies on the right when standing at 607's entrance. Its position on
the return wall is measured from the corridor. For О-604, x increases
towards the projection screen. For О-607, x increases towards a bank
of glass-fronted cabinets. 1600 px spherical images, not perspective UV.
"""

import argparse
import numpy as np
from bundle import angular_fit


def classroom(
    W,
    D,
    H,
    door,
    opening,
    head,
    wx,
    wz,
    sill,
    win,
    screenStart,
    screenEnd,
    base,
    hScreen,
    sx,
    bx,
    bz,
    span,
    top,
    board,
    hx,
    hz,
    hw,
    hh,
    sink,
    counter,
    ex,
    ez,
    eh,
    ew,
    ey,
    front,
    cabinet,
    deep,
    high,
    px,
    pz,
    py,
):
    p = {}

    def column(k, x, z, y1=H, y0=0):
        p[k + "t"] = (x, z, y1)
        p[k + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0)
    column("se", W, D)
    column("sw", 0, D)
    column("door0", door - opening / 2, 0, head)
    column("door1", door + opening / 2, 0, head)
    column("winL", W - wx, D, win, sill)
    column("winR", wz, D, win, sill)
    column("s0", W - sx, screenStart, hScreen, base)
    column("s1", W - sx, screenEnd, hScreen, base)
    column("b0", W - bx, bz, top, top - board)
    column("b1", W - bx, bz + span, top, top - board)
    column("hl", hx - hw, hz, hh, counter)
    column("hr", hx, hz, hh, counter)
    column("he", hx, 0.036, hh, counter)
    column("sink", hx + sink, hz, counter)
    column("sinkBack", hx + sink, 0.018, counter)
    column("p0", ex - ew / 2, ez, ey + eh / 2, ey - eh / 2)
    column("p1", ex + ew / 2, ez, ey + eh / 2, ey - eh / 2)
    column("c0", deep, D - front, high)
    column("c1", deep, D - front - cabinet, high)
    p["beam"] = (px, pz, py)
    return p


p604 = dict(
    W=(5.9, 1.26),
    D=(5.94, 1.18),
    H=(3.31, 0.478),
    door=(4.5, 1.17),
    opening=(1.017, 0.12),
    head=(2.109, 0.073),
    wx=(0.17, 0.18),
    wz=(0.32, 0.224),
    sill=(0.875, 0.155),
    win=(3.1, 0.414),
    screenStart=(1.03, 0.59),
    screenEnd=(4.235, 0.71),
    base=(0.803, 0.175),
    hScreen=(3.055, 0.33),
    sx=(0.126, 0.093),
    bx=(0.525, 0.216),
    bz=(1.51, 0.65),
    span=(1.613, 0.31),
    top=(1.94, 0.163),
    board=(1.163, 0.223),
    hx=(2.88, 0.97),
    hz=(0.852, 0.191),
    hw=(1.57, 0.352),
    hh=(2.15, 0.236),
    sink=(1.224, 0.524),
    counter=(0.895, 0.11),
    ex=(3.555, 0.747),
    ez=(0.11, 0.051),
    eh=(0.331, 0.069),
    ew=(0.677, 0.145),
    ey=(2.04, 0.23),
    front=(0.173, 0.252),
    cabinet=(2.421, 0.424),
    deep=(0.48, 0.093),
    high=(1.984, 0.232),
    px=(1.18, 0.36),
    pz=(2.875, 0.619),
    py=(2.641, 0.264),
)
c604 = {102: [4.627, 1.12, 1.55, -69], 103: [1.36, 3.951, 1.55, -5]}
m604 = {
    102: [
        ("nwt", 300, 325),
        ("net", 775, 186),
        ("neb", 775, 627),
        ("set", 1401, 309),
        ("swt", 61, 339),
        ("door0t", 568, 314),
        ("door1t", 761, 320),
        ("door0b", 568, 645),
        ("door1b", 761, 633),
        ("s0t", 1095, 149),
        ("s0b", 1099, 588),
        ("s1t", 1388, 317),
        ("s1b", 1394, 449),
        ("b0t", 1242, 278),
        ("b0b", 1246, 587),
        ("b1t", 1387, 359),
        ("b1b", 1392, 471),
        ("winLt", 1403, 322),
        ("winLb", 1403, 435),
        ("winRt", 50, 349),
        ("winRb", 50, 432),
        ("hlt", 281, 355),
        ("hrt", 310, 325),
        ("het", 399, 337),
        ("hrb", 309, 502),
        ("heb", 399, 483),
        ("sinkt", 395, 593),
        ("sinkBackt", 516, 521),
        ("p0t", 424, 324),
        ("p0b", 424, 365),
        ("p1t", 514, 297),
        ("p1b", 514, 349),
        ("c0t", 55, 393),
        ("c1t", 158, 392),
        ("beam", 145, 346),
    ],
    103: [
        ("nwt", 326, 320),
        ("net", 603, 335),
        ("set", 900, 311),
        ("swt", 1467, 229),
        ("door0t", 568, 378),
        ("door1t", 600, 380),
        ("s0t", 655, 340),
        ("s0b", 653, 431),
        ("s1t", 815, 324),
        ("s1b", 816, 441),
        ("b0t", 665, 377),
        ("b0b", 665, 432),
        ("b1t", 761, 374),
        ("b1b", 761, 442),
        ("winLt", 903, 328),
        ("winLb", 903, 446),
        ("winRt", 1412, 239),
        ("winRb", 1412, 488),
        ("hlt", 451, 364),
        ("hrt", 521, 365),
        ("hrb", 522, 444),
        ("hlb", 450, 448),
        ("sinkt", 578, 439),
        ("p0t", 532, 373),
        ("p0b", 532, 387),
        ("p1t", 563, 375),
        ("p1b", 563, 389),
        ("c0t", 1450, 381),
        ("c1t", 246, 383),
        ("beam", 324, 276),
    ],
}


def bench(
    W,
    D,
    H,
    door,
    opening,
    head,
    side,
    pair,
    innerHead,
    sill,
    top,
    gapL,
    gapR,
    piA,
    piB,
    piW,
    piD,
    hx,
    hz,
    hw,
    hh,
    boxX,
    boxZ,
    bw,
    bH,
    ex,
    ez,
    deskW,
    deskD,
    teacher,
    ax,
    az,
    bx,
    bz,
    cx,
    cz,
    rack,
    rackH,
    rackW,
    depth,
    span,
    offset,
    sideTable,
    shelf,
    rise,
    fz,
):
    p = {}

    def column(k, x, z, y1=H, y0=0):
        p[k + "t"] = (x, z, y1)
        p[k + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0)
    column("se", W, D)
    column("sw", 0, D)
    column("m0", door - opening / 2, 0, head)
    column("m1", door + opening / 2, 0, head)
    column("s0", 0, side - pair / 2, innerHead)
    column("s1", 0, side + pair / 2, innerHead)
    column("wl", 0 + gapL, D, top, sill)
    column("wr", W - gapR, D, top, sill)
    for i, x in enumerate([piA, piB]):
        column("p" + str(i) + "l", x + piW / 2, D - piD)
        column("p" + str(i) + "r", x - piW / 2, D - piD)
    column("h0", hx, hz, hh)
    column("h1", hx + hw, hz, hh)
    column("h2", hx, 0.051, hh)
    column("a0", boxX, boxZ, bH)
    column("a1", boxX + bw, boxZ, bH)
    column("a2", boxX + bw, 0.044, bH)
    # Teacher desk at right-hand end of the long wall
    for i, (x, z) in enumerate(
        [(ex, ez), (ex + deskW, ez), (ex + deskW, ez + deskD), (ex, ez + deskD)]
    ):
        column("t" + str(i), x, z, teacher)
    # Three freestanding laboratory benches.
    for n, x, z in [("a", ax, az), ("b", bx, bz), ("c", cx, cz)]:
        for i in range(3):
            p[n + "r" + str(i)] = (x, z + rack * i / 2, rackH)
        for i in range(2):
            for j in range(2):
                column(
                    n + "s" + str(i) + str(j),
                    x + span * (i - 0.5),
                    z - offset + j * depth,
                    sideTable,
                )
                p[n + "p" + str(i) + str(j)] = (
                    x + rackW * (i - 0.5),
                    z + rack * j,
                    rackH,
                )
    # Long bench at the eastern end (x=0), on the right when entering.
    for i in range(3):
        column("st" + str(i), shelf, fz + (D - fz - 0.24) * i / 2, rise, sideTable)
    return p


p607 = dict(
    W=(13.74, 2.44),
    D=(5.86, 1.083),
    H=(3.149, 0.387),
    door=(5.9, 1.92),
    opening=(1.017, 0.087),
    head=(2.056, 0.072),
    side=(1.128, 0.534),
    pair=(0.919, 0.086),
    innerHead=(2.053, 0.089),
    sill=(0.897, 0.105),
    top=(3.008, 0.335),
    gapL=(0.22, 0.182),
    gapR=(0.215, 0.164),
    piA=(5.2, 0.842),
    piB=(10.61, 1.415),
    piW=(0.401, 0.136),
    piD=(0.511, 0.152),
    hx=(7.11, 1.375),
    hz=(0.849, 0.111),
    hw=(2.169, 0.401),
    hh=(2.142, 0.201),
    boxX=(2.084, 0.916),
    boxZ=(0.562, 0.125),
    bw=(0.977, 0.21),
    bH=(1.94, 0.18),
    ex=(3.693, 0.798),
    ez=(0.896, 0.327),
    deskW=(1.366, 0.197),
    deskD=(0.755, 0.146),
    teacher=(0.81, 0.086),
    ax=(3.676, 1.185),
    az=(2.747, 0.512),
    bx=(7.451, 0.842),
    bz=(2.733, 0.473),
    cx=(11.326, 1.051),
    cz=(2.707, 0.462),
    rack=(2.657, 0.485),
    rackH=(1.761, 0.126),
    rackW=(0.25, 0.076),
    depth=(2.867, 0.468),
    span=(1.603, 0.196),
    offset=(0.112, 0.074),
    sideTable=(0.91, 0.083),
    shelf=(0.136, 0.16),
    rise=(1.868, 0.199),
    fz=(2.793, 0.442),
)
c607 = {
    104: [5.513, 1.496, 1.55, -39],
    105: [3.052, 1.334, 1.55, -47],
    106: [1.743, 3.535, 1.55, -37],
    107: [5.639, 3.442, 1.55, -34],
    108: [7.768, 3.638, 1.55, -44],
    109: [9.738, 1.394, 1.55, -51],
    110: [11.789, 3.58, 1.55, -44],
}
m607 = {
    104: [
        ("nwt", 231, 352),
        ("swt", 49, 357),
        ("m0t", 423, 329),
        ("m0b", 422, 599),
        ("m1t", 583, 313),
        ("m1b", 583, 624),
        ("s1t", 187, 385),
        ("s0t", 219, 386),
        ("s1b", 187, 451),
        ("wlt", 35, 354),
        ("wrt", 1112, 352),
        ("p0lt", 1438, 303),
        ("p0rt", 1468, 306),
        ("h0t", 801, 278),
        ("h0b", 802, 642),
        ("h1t", 928, 365),
        ("h1b", 928, 507),
        ("h2t", 725, 320),
        ("a0t", 231, 395),
        ("a1t", 255, 395),
        ("a2t", 270, 394),
        ("a1b", 256, 501),
        ("t1t", 265, 505),
        ("t1b", 267, 572),
        ("t2t", 195, 506),
        ("t3t", 188, 469),
        ("t0t", 232, 468),
        ("bp10", 1347, 372),
        ("bp00", 1389, 372),
        ("cr0", 1077, 391),
        ("cr1", 1146, 391),
        ("cr2", 1186, 391),
    ],
    105: [
        ("nwt", 325, 308),
        ("net", 1001, 360),
        ("set", 1119, 357),
        ("swt", 3, 333),
        ("m0t", 900, 363),
        ("m1t", 934, 365),
        ("m1b", 937, 492),
        ("s1t", 252, 371),
        ("s1b", 252, 509),
        ("s0t", 316, 372),
        ("s0b", 315, 503),
        ("wlt", 1593, 333),
        ("wlb", 1588, 431),
        ("wrt", 1132, 365),
        ("p0lt", 1271, 312),
        ("p0rt", 1295, 312),
        ("p0lb", 1271, 468),
        ("p0rb", 1295, 475),
        ("h0t", 986, 371),
        ("h1t", 1001, 376),
        ("h2t", 951, 378),
        ("a0t", 485, 377),
        ("a1t", 677, 375),
        ("t2t", 998, 507),
        ("t1t", 927, 498),
        ("t0t", 802, 580),
        ("ap10", 1398, 372),
        ("ap00", 1438, 373),
        ("br0", 1126, 388),
        ("br1", 1187, 388),
        ("br2", 1231, 388),
        ("st0t", 121, 393),
        ("st1t", 58, 393),
        ("st2t", 10, 393),
    ],
    106: [
        ("nwt", 474, 317),
        ("nwb", 475, 484),
        ("net", 906, 364),
        ("m0t", 794, 379),
        ("m1t", 817, 381),
        ("s1t", 451, 362),
        ("s0t", 476, 371),
        ("s0b", 474, 478),
        ("wlt", 1553, 238),
        ("wlb", 1543, 478),
        ("p0lt", 1051, 312),
        ("p0rt", 1061, 307),
        ("h0t", 849, 384),
        ("h1t", 889, 392),
        ("h2t", 835, 386),
        ("a0t", 652, 391),
        ("a1t", 706, 392),
        ("a0b", 652, 494),
        ("a1b", 700, 484),
        ("ar0", 847, 380),
        ("ar1", 980, 380),
        ("ar2", 1122, 381),
        ("as00t", 751, 493),
        ("as01t", 1180, 491),
        ("st0t", 354, 379),
        ("st1t", 169, 374),
        ("st2t", 1, 380),
    ],
    107: [
        ("nwt", 350, 340),
        ("net", 877, 355),
        ("set", 1025, 351),
        ("swt", 88, 331),
        ("m0t", 634, 367),
        ("m0b", 634, 493),
        ("m1t", 688, 370),
        ("m1b", 688, 484),
        ("s1t", 301, 383),
        ("s0t", 332, 386),
        ("wlt", 90, 344),
        ("wlb", 90, 429),
        ("p0lb", 1250, 590),
        ("p0rb", 1306, 601),
        ("h0t", 756, 363),
        ("h1t", 838, 382),
        ("h2t", 732, 372),
        ("a0t", 420, 393),
        ("a1t", 458, 392),
        ("a2t", 473, 393),
        ("a1b", 457, 491),
        ("t2t", 570, 475),
        ("t2b", 569, 532),
        ("t3t", 466, 466),
        ("t3b", 466, 519),
        ("t1t", 568, 456),
        ("ar2", 10, 382),
        ("ar1", 150, 381),
        ("ar0", 292, 385),
        ("br0", 855, 382),
        ("br1", 1000, 380),
        ("br2", 1143, 384),
        ("as10t", 404, 496),
        ("bs00t", 755, 490),
        ("bs01t", 1194, 496),
        ("st0t", 221, 395),
        ("st1t", 163, 395),
        ("st2t", 101, 395),
    ],
    108: [
        ("nwt", 281, 367),
        ("net", 800, 338),
        ("set", 1040, 331),
        ("m0t", 415, 374),
        ("m0b", 415, 478),
        ("m1t", 461, 372),
        ("m1b", 462, 485),
        ("s1t", 250, 390),
        ("s0t", 272, 390),
        ("p0lt", 51, 278),
        ("p0rt", 68, 280),
        ("p1lt", 1073, 274),
        ("p1rt", 1098, 265),
        ("h0t", 500, 361),
        ("h1t", 670, 361),
        ("h0b", 500, 508),
        ("h1b", 670, 496),
        ("br2", 7, 383),
        ("br1", 162, 383),
        ("br0", 322, 383),
        ("cr0", 830, 382),
        ("cr1", 970, 379),
        ("cr2", 1117, 382),
        ("bs10t", 414, 488),
        ("cs00t", 738, 485),
        ("cs01t", 1171, 493),
    ],
    109: [
        ("nwt", 238, 367),
        ("net", 898, 304),
        ("set", 1218, 328),
        ("swt", 118, 367),
        ("s1t", 211, 391),
        ("s0t", 232, 391),
        ("s1b", 213, 437),
        ("p0lt", 34, 329),
        ("p0rt", 47, 331),
        ("p1lt", 1331, 303),
        ("p1rt", 1352, 305),
        ("h0t", 275, 355),
        ("h1t", 460, 265),
        ("h1b", 460, 622),
        ("cr0", 1405, 371),
        ("br0", 110, 391),
        ("br1", 48, 391),
        ("br2", 6, 392),
        ("bs10t", 138, 451),
        ("bs10b", 139, 514),
    ],
    110: [
        ("nwt", 243, 363),
        ("net", 674, 312),
        ("neb", 674, 486),
        ("set", 1151, 261),
        ("swt", 124, 363),
        ("s1t", 220, 391),
        ("s0t", 237, 392),
        ("p1lb", 1499, 609),
        ("p1rb", 1551, 584),
        ("wrt", 1151, 267),
        ("wrb", 1151, 464),
        ("h0t", 319, 381),
        ("h1t", 401, 364),
        ("cr2", 10, 381),
        ("cr1", 150, 380),
        ("cr0", 316, 381),
        ("cs10t", 396, 493),
    ],
}


def checks(number, P, C, M, F, check):
    def estimate(params=P, views=M, omit=None):
        v, c, e = angular_fit(params, C, views, F, omit, width=1600)
        main = (v["door"] / v["W"], v["opening"] / v["W"])
        if "side" in v:
            main += (v["side"] / v["D"], v["pair"] / v["D"])
        return np.array(main), np.concatenate(list(e.values())), v

    main, e, v = estimate()
    print(
        "n",
        len(e),
        "errors",
        np.percentile(e, [50, 90, 100]).round(3),
        "door centre and width",
        main.round(4),
    )
    if number == 607:
        print(
            "centres, columns",
            np.array([v[k] / v["W"] for k in ("ax", "bx", "cx", "piA", "piB")]).round(
                4
            ),
        )
    if not check:
        return
    assert len(e) == (65 if number == 604 else 194)
    assert np.median(e) < 0.9 and np.percentile(e, 90) < 2.13 and e.max() < 3.35
    trials = [estimate(omit=i)[0] for i in C]
    for factor in [0.75, 1.25]:
        tests = {**P, **{k: (P[k][0] * factor, P[k][1]) for k in ["W", "D"]}}
        trials.append(estimate(tests)[0])
    original = (
        {"door": (1.133, 0.347)}
        if number == 604
        else {"door": (7.637, 0.531), "side": (4.54, 0.299)}
    )
    trials.append(estimate({**P, **original})[0])
    # Check the result without the moveable tables and projector.
    selective = {
        i: [
            s
            for s in g
            if not s[0].startswith(
                (
                    "br",
                    "ar",
                    "cr",
                    "as",
                    "bs",
                    "cs",
                    "ap",
                    "bp",
                    "cp",
                    "t0",
                    "t1",
                    "t2",
                    "t3",
                )
                if number == 607
                else ("b0", "b1", "c0", "c1", "beam")
            )
        ]
        for i, g in M.items()
    }
    trials.append(estimate(views=selective)[0])
    trials = np.array([main, *trials])
    print(trials.round(4))

    assert np.max(np.abs(trials[:, 0] - main[0])) < 0.037
    assert abs(main[0] - (0.8969 if number == 604 else 0.462)) < 0.008
    if number == 607:
        assert 0.07 < min(trials[:, 2]) and max(trials[:, 2]) < 0.207
        assert 0.131 < min(trials[:, 3]) and max(trials[:, 3]) < 0.196


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    checks(604, p604, c604, m604, classroom, check)
    checks(607, p607, c607, m607, bench, check)
