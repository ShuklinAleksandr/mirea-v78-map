"""А-61. Fit relative proportions in the hall, independently of the SVG.

x positive to the right facing the main screen. d increases from the
screens to the back wall. s/b are upper/lower screen corners, p/q and
i/j the small boards, 1/2 picture centres, v/m the two stacked front
heads, H/I the two rear heads at the ends of the side descents. The
rear pair faces the audience cross aisle, perpendicular to the front
pair. Use these observations only for shape, never for a surveyed door.
"""

import numpy as np
from bundle import angular_fit
from d313_fit import image_ray


def hall(
    U,
    first,
    rowpitch,
    rowrise,
    seat,
    W,
    D,
    door,
    dd,
    dh,
    du,
    sw,
    sy,
    sh,
    cbx,
    cbw,
    cby,
    cbh,
    gallery,
    art1,
    art2,
    ah,
    side,
    lh,
    hw,
    ht,
    pt,
    bend,
    gw,
    off,
    low,
    cover,
):
    a = {"rear": [0, D, ah]}
    for j in range(10):
        a["desk" + str(j)] = [-U, first + rowpitch * j, seat + rowrise * j]
    for s, k in [(-1, "l"), (1, "r")]:
        x = s * W * 0.5
        a.update(
            {
                k + "s": [s * sw * 0.5, 0, sy + sh],
                k + "b": [s * sw * 0.5, 0, sy],
                k + "f": [x - s * cover, 0, pt],
                k + "t": [x, 0, ht],
                k + "e": [x, D, ht],
                k + "m": [x, door, dh],
                k + "v": [x, door, du + gallery],
                k + "u": [x, door, gallery],
                k + "x": [x, door, 0],
                k + "h": [x - s * off, side, lh - low],
                k + "d": [x - s * off, side, -low],
                k + "1": [x, art1, ah],
                k + "2": [x, art2, ah],
                k + "g": [x - s * gw, bend, gallery],
            }
        )
        for i in [-1, 1]:
            a[k + ("p" if i == 1 else "q")] = [s * cbx + i * cbw / 2, 0, cby + cbh]
            a[k + ("j" if i == 1 else "i")] = [s * cbx + i * cbw / 2, 0, cby]
            a[k + ("M" if i == 1 else "N")] = [x, door + i * dd * 0.5, dh]
            a[k + ("H" if i == 1 else "I")] = [
                x - s * (off + i * hw * 0.5),
                side,
                lh - low,
            ]
            a[k + ("V" if i == 1 else "U")] = [x, door + i * dd * 0.5, du + gallery]
    return a


oP = dict(
    U=(2.3, 0.22),
    first=(8.6, 0.41),
    rowpitch=(0.84, 0.086),
    rowrise=(0.38, 0.066),
    seat=(0.79, 0.16),
    W=(16, 2),
    D=(18, 2.4),
    door=(1.8, 0.7),
    dd=(1.4, 0.15),
    dh=(2.35, 0.17),
    du=(2.35, 0.17),
    sw=(9, 1.3),
    sy=(4.3, 0.51),
    sh=(4, 0.78),
    cbx=(2.8, 0.74),
    cbw=(1.3, 0.36),
    cby=(1.08, 0.38),
    cbh=(2.4, 0.5),
    gallery=(4, 0.6),
    art1=(6, 1.4),
    art2=(12, 1.8),
    ah=(6.1, 0.84),
    side=(10.5, 1.8),
    lh=(2.28, 0.2),
    hw=(1.46, 0.17),
    ht=(9.9, 1.25),
    pt=(4.3, 0.62),
    bend=(1.25, 0.78),
    gw=(1.75, 0.39),
    off=(0.84, 0.22),
    low=(0.56, 0.15),
    cover=(1, 0.4),
)
oC = {
    58: [0, 1.35, 1.55, -10],
    59: [0, 7.35, 1.55, 187],
    57: [-7, 7.4, 1.55, 178],
    64: [7, 7.4, 1.55, 233],
    60: [-3.85, 17, 5.6, 116],
    62: [3.85, 17, 5.6, 104],
    61: [-7, 9, 5.6, 295],
    63: [7, 9, 5.6, 245],
}
frames = [
    [
        58,
        dict(
            lN=(55, 362),
            lM=(7, 362),
            lU=(55, 229),
            lV=(7, 229),
            l1=(1466, 264),
            l2=(1383, 303),
            lI=(1394, 373),
            lH=(1371, 373),
            lb=(98, 245),
            rb=(797, 245),
            lp=(146, 262),
            lq=(104, 311),
            rq=(749, 264),
            rp=(788, 310),
            lj=(146, 477),
            li=(104, 447),
            ri=(749, 477),
            rj=(788, 447),
            rN=(835, 362),
            rM=(885, 362),
            rU=(835, 229),
            rV=(885, 229),
            r1=(1027, 269),
            r2=(1108, 308),
            rI=(1096, 373),
            rH=(1120, 373),
            rear=(1245, 318),
            re=(1152, 281),
            le=(1348, 281),
        ),
    ],
    [
        59,
        dict(
            r2=(126, 260),
            rear=(376, 270),
            l2=(626, 260),
            l1=(807, 241),
            lv=(961, 273),
            lm=(961, 377),
            ls=(1052, 235),
            rs=(1286, 235),
            lb=(1052, 328),
            rb=(1286, 328),
            lf=(1010, 331),
            rf=(1328, 331),
            lq=(1069, 369),
            lp=(1103, 367),
            li=(1069, 429),
            lj=(1103, 430),
            rq=(1234, 367),
            rp=(1269, 369),
            ri=(1234, 430),
            rj=(1269, 429),
            rm=(1381, 375),
            rv=(1381, 268),
            r1=(1536, 236),
            lg=(1014, 318),
            rg=(1332, 318),
        ),
    ],
    [
        57,
        dict(
            r2=(96, 316),
            rear=(256, 294),
            lI=(465, 324),
            lH=(362, 324),
            ld=(411, 534),
            ls=(1273, 227),
            rs=(1437, 280),
            lb=(1273, 321),
            rb=(1437, 349),
            lq=(1285, 367),
            lp=(1320, 369),
            li=(1285, 430),
            lj=(1320, 427),
            rq=(1407, 377),
            rp=(1425, 379),
            ri=(1407, 422),
            rj=(1425, 421),
            rm=(1487, 385),
            rv=(1487, 312),
            r1=(1587, 310),
            rf=(1454, 351),
            rg=(1455, 355),
        ),
    ],
    [
        64,
        dict(
            rI=(79, 326),
            rH=(176, 324),
            rd=(128, 533),
            rear=(306, 288),
            l2=(476, 309),
            l1=(585, 301),
            lm=(689, 384),
            lv=(689, 307),
            ls=(741, 275),
            rs=(915, 221),
            lb=(741, 347),
            rb=(915, 318),
            lq=(754, 377),
            lp=(772, 374),
            li=(754, 422),
            lj=(772, 423),
            rq=(865, 366),
            rp=(900, 364),
            ri=(865, 426),
            rj=(900, 427),
            lf=(721, 352),
            lg=(721, 357),
        ),
    ],
    [
        60,
        dict(
            r1=(108, 386),
            r2=(205, 383),
            rv=(52, 387),
            rm=(52, 448),
            l2=(1310, 353),
            l1=(1406, 377),
            lv=(1440, 382),
            lm=(1440, 448),
            lf=(1451, 427),
            ls=(1492, 369),
            lb=(1492, 427),
            lq=(1498, 448),
            lp=(1518, 448),
            li=(1498, 478),
            lj=(1518, 478),
            rq=(1579, 448),
            rp=(1595, 448),
            ri=(1579, 476),
            rj=(1595, 476),
            lg=(1464, 415),
            rg=(26, 416),
        ),
    ],
    [
        62,
        dict(
            l2=(1227, 377),
            l1=(1324, 385),
            lv=(1380, 386),
            lm=(1380, 448),
            lf=(1403, 426),
            ls=(1428, 371),
            lb=(1428, 427),
            rs=(1539, 368),
            rb=(1539, 427),
            lq=(1436, 449),
            lp=(1452, 449),
            li=(1436, 475),
            lj=(1452, 475),
            rq=(1514, 448),
            rp=(1532, 448),
            ri=(1514, 477),
            rj=(1532, 477),
            rv=(1594, 382),
            rm=(1594, 448),
            r1=(25, 376),
            r2=(125, 363),
            lg=(1405, 416),
            rg=(1564, 416),
        ),
    ],
    [
        61,
        dict(
            l1=(505, 329),
            ls=(626, 342),
            rs=(764, 354),
            lb=(626, 429),
            rb=(764, 422),
            lq=(636, 461),
            lp=(662, 459),
            li=(636, 499),
            lj=(662, 497),
            rq=(737, 453),
            rp=(754, 451),
            ri=(737, 482),
            rj=(754, 480),
            rf=(792, 423),
            rm=(815, 447),
            rv=(815, 374),
            r1=(901, 378),
            r2=(1012, 380),
            rear=(1186, 374),
            l2=(1566, 285),
            rg=(785, 420),
        ),
    ],
    [
        63,
        dict(
            r1=(1014, 336),
            rs=(895, 346),
            ls=(754, 355),
            rb=(895, 434),
            lb=(754, 425),
            rq=(857, 463),
            rp=(883, 465),
            ri=(857, 502),
            rj=(883, 504),
            lq=(765, 456),
            lp=(782, 457),
            li=(765, 485),
            lj=(782, 488),
            lf=(726, 426),
            lm=(703, 451),
            lv=(703, 378),
            l1=(618, 378),
            l2=(508, 377),
            rear=(331, 370),
            r2=(1536, 290),
            lg=(733, 423),
        ),
    ],
]
oM = {i: [(k, *v) for k, v in points.items()] for i, points in frames}
# Ends of the ten central writing tables, in the same rectilinear
# projection of 061, with two distinct step edges per row.
for j, pixel in enumerate(
    [
        (81, 632),
        (150, 595),
        (221, 560),
        (289, 522),
        (364, 484),
        (439, 447),
        (511, 408),
        (588, 370),
        (654, 339),
        (731, 305),
    ]
):
    a, b, h = image_ray(pixel, [55, -31, 88, 781])
    oM[61].append(
        (
            "desk" + str(j),
            799.5 + 800 * np.arctan2(b, a) / np.pi,
            399.5 - 800 * np.arctan2(h, np.hypot(a, b)) / np.pi,
        )
    )
settings = dict(width=1600, platforms={i: "gallery" for i in [60, 61, 62, 63]})


def solve(omit=None):
    return angular_fit(oP, oC, oM, hall, omit=omit, **settings)


if __name__ == "__main__":
    p, cams, errors = solve()
    print({k: round(float(n), 3) for k, n in p.items()})
    print(
        sum(len(e) for e in errors.values()),
        np.percentile(np.concatenate(list(errors.values())), [50, 90, 95, 100]),
    )
    for i, e in errors.items():
        print(
            i,
            "median",
            round(float(np.median(e)), 2),
            " ".join(f"{n}:{d:.2f}" for (n, *_), d in zip(oM[i], e) if d > 1.3),
        )
        q = solve(i)[0]
        print(
            "held out",
            i,
            "W/D, gallery/D, rear door/D, screen/W",
            np.round(
                [
                    q["W"] / q["D"],
                    q["gallery"] / q["D"],
                    q["side"] / q["D"],
                    q["sw"] / q["W"],
                ],
                3,
            ),
        )
