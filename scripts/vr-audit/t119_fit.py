"""ITHT 35–42, T-119. Only bearings and soft priors, no imagery needed.
Frame +x toward the monitors, +z from microscope wall to exterior windows.
The observed distant frame q0/q1 and probable handle q2 are tested as a
hypothesis. Neither they nor the dark far door define a walking threshold.
"""

import argparse
import os

os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"
import numpy as np
from bundle import angular_fit, preview

oP = dict(
    W=(17.89, 0.978),
    D=(5.774, 0.315),
    H=(2.88, 0.252),
    tall=(2.723, 0.172),
    sill=(0.892, 0.092),
    win=(0.199, 0.142),
    col=(0.467, 0.11),
    beam=(0.514, 0.173),
    X=(5.937, 0.357),
    Y=(11.91, 0.37),
    P=(7.85, 0.61),
    R=(11.45, 0.65),
    Z=(1.714, 0.339),
    head=(2.053, 0.076),
    low=(0.849, 0.096),
    ap=(0.19, 0.084),
    width=(0.884, 0.105),
    space=(0.215, 0.063),
    opening=(0.97, 0.103),
    front=(13.576, 0.761),
    end=(16.26, 0.621),
    mid=(3.093, 0.486),
    desk=(0.785, 0.083),
    tw=(1.315, 0.17),
    bevel=(0.287, 0.081),
    first=(8.248, 0.627),
    last=(9.747, 0.439),
    back=(4.179, 0.367),
    rack=(1.681, 0.136),
    deep=(2.88, 0.262),
    bench=(0.843, 0.081),
    cabin=(2.12, 0.1),
    deep0=(0.416, 0.11),
    wide=(1.206, 0.073),
    left=(15.261, 0.61),
    right=(0.464, 0.251),
    hood=(2.268, 0.13),
    depth=(0.814, 0.071),
    h0=(0.212, 0.189),
    h1=(3.872, 0.425),
    h2=(2.436, 0.254),
    hl=(1.774, 0.13),
    a=(1.2, 0.371),
    u=(1.089, 0.153),
    v=(0.212, 0.095),
    cab=(5.721, 0.418),
    cabd=(0.514, 0.102),
    cabw=(1.326, 0.181),
    cabh=(1.874, 0.156),
    wg=(1.996, 0.069),
    lamp=(1.782, 0.115),
    lid=(1.872, 0.128),
    LE=(1.241, 0.143),
    off=(0.454, 0.139),
    seam=(0.112, 0.08),
    return1=(0.498, 0.231),
    jog=(0.048, 0.096),
    sl=(0.81, 0.131),
    b1=(0.006, 0.105),
    b2=(0.243, 0.092),
    sl1=(0.14, 0.114),
    step=(0.86, 0.18),
    steel=(8.68, 0.54),
    steelz=(0.603, 0.102),
    steely=(1.87, 0.1),
    steelw=(1.2, 0.1),
    track=(0.041, 0.15),
    shift=(0.74, 0.139),
    cabtop=(1.967, 0.15),
    hh=(1.911, 0.142),
    hx=(1.48, 0.46),
    hz=(-3.07, 0.75),
    hw=(1.13, 0.205),
    sx=(3.91, 0.56),
    sy=(1.637, 0.117),
    px=(0.187, 0.093),
    ph=(1.882, 0.078),
    p0=(9.93, 0.77),
    po=(1.02, 0.101),
    pz=(0.115, 0.84),
    jz=(0.006, 0.047),
    pl=(1.02, 0.088),
    by=(0.909, 0.135),
)


def lab(
    W,
    D,
    H,
    tall,
    sill,
    win,
    col,
    beam,
    X,
    Y,
    P,
    R,
    Z,
    head,
    low,
    ap,
    width,
    space,
    opening,
    front,
    end,
    mid,
    desk,
    tw,
    bevel,
    first,
    last,
    back,
    rack,
    deep,
    bench,
    cabin,
    deep0,
    wide,
    left,
    right,
    hood,
    depth,
    h0,
    h1,
    h2,
    hl,
    a,
    u,
    v,
    cab,
    cabd,
    cabw,
    cabh,
    wg,
    lamp,
    lid,
    LE,
    off,
    seam,
    return1,
    jog,
    sl,
    b1,
    b2,
    sl1,
    step,
    steel,
    steelz,
    steely,
    steelw,
    track,
    shift,
    cabtop,
    hh,
    hx,
    hz,
    hw,
    sx,
    sy,
    px,
    ph,
    p0,
    po,
    pz,
    jz,
    pl,
    by,
):
    p = {}

    def column(key, x, z, y1=H, y0=0):
        p[key + "t"] = (x, z, y1)
        p[key + "b"] = (x, z, y0)

    column("nw", 0, 0)
    column("ne", W, 0)
    column("sw", win, D, tall, sill)
    column("se", W - win, D, tall, sill)
    for i, x in enumerate([X, Y]):
        for k in range(2):
            j = str(i) + str(k)
            column("p" + j, x + (k - 0.5) * col, D - beam)
            column("c" + j, x + (k - 0.5) * (col + seam * 2), D, tall, sill)
    column("l", P, Z)
    column("r", R, Z)
    for i, x in enumerate(
        [
            P + ap,
            P + ap + width,
            P + ap + width + space,
            P + ap + 2 * width + space,
            P + ap + 2 * (width + space),
            P + ap + 2 * (width + space) + opening,
        ]
    ):
        column("w" + str(i), x, Z, wg if i < 4 else head, low if i < 4 else 0)
    for i, (x, z) in enumerate(
        [
            (front, mid - tw / 2 + bevel),
            (front + bevel, mid - tw / 2),
            (end - bevel, mid - tw / 2),
            (end, mid - tw / 2 + bevel),
            (end, mid + tw / 2 - bevel),
            (end - bevel, mid + tw / 2),
            (front + bevel, mid + tw / 2),
            (front, mid + tw / 2 - bevel),
        ]
    ):
        column("t" + str(i), x, z, desk)
    for i, (x, z) in enumerate(
        [
            (first, back - deep / 2 + b2),
            (first + b2, back - deep / 2),
            (last - b2, back - deep / 2),
            (last, back - deep / 2 + bevel),
            (last, back + deep / 2 - bevel),
            (last - bevel, back + deep / 2),
            (first + bevel, back + deep / 2),
            (first, back + deep / 2 - bevel),
        ]
    ):
        column("d" + str(i), x, z, bench)
    for i, z in enumerate([back - deep / 2 + off, back + b1, back + deep / 2 - sl1]):
        column("s" + str(i), (first + last) / 2 + track, z, rack, bench)
    column("f0", first, back + deep / 2, bench)
    column("f1", last, back + deep / 2, bench)
    for i in range(2):
        column("e" + str(i), left + wide * i, deep0, cabin)
        column("k" + str(i), W - deep0, right + wide * i, cabin)
        column("g" + str(i), cab + cabw * i, cabd, cabh)
        column("v" + str(i), R + return1 + sl * i, shift, cabtop)
    for i, x in enumerate([h0, h1, h2]):
        j = str(i)
        x0 = depth if i < 2 else W - step
        column(
            "h" + j + "2", x0 + jog, x - (LE if i == 2 else 0), hood if i < 2 else lamp
        )
        column("h" + j + "0", x0, x, hood if i < 2 else lid)
        column("h" + j + "1", x0, x + (hl if i < 2 else LE), hood if i < 2 else lid)
    for i in range(3):
        for k in range(2):
            column("y" + str(i) + str(k), a + (u + v) * i + u * k, 0, head, low)
    for i in range(3):
        column("j" + str(i), steel - steelw * i / 2, steelz, steely)
    column("dark0", hx - hw / 2, hz, hh)
    column("dark1", hx + hw / 2, hz, hh)
    column("arrow", sx, hz, sy)
    column("q0", p0, pz, ph)
    column("q1", p0 + po, pz, ph)
    column("q2", p0 + px, pz + jz, pl)
    column("g2", cab, cabd - by, cabh)
    return p


oC = {
    35: [12.684, 3.08, 1.55, -51],
    36: [14.15, 4.41, 1.55, -50],
    37: [16.58, 4.21, 1.55, -108],
    38: [16.37, 1.64, 1.55, 168],
    39: [8.11, 2.973, 1.55, 34],
    40: [6.352, 3.72, 1.55, 31],
    41: [3.15, 3.85, 1.55, 26],
    42: [2.427, 1.719, 1.55, 37],
}

oM = {
    35: [
        ("lb", 400, 513),
        ("w0t", 404, 378),
        ("w0b", 404, 467),
        ("w1t", 450, 367),
        ("w1b", 450, 481),
        ("w2t", 473, 364),
        ("w2b", 473, 489),
        ("w3t", 575, 357),
        ("w3b", 575, 505),
        ("w4t", 606, 342),
        ("w4b", 607, 584),
        ("w5t", 726, 333),
        ("w5b", 726, 584),
        ("rb", 838, 545),
        ("k0t", 973, 376),
        ("k1t", 1024, 376),
        ("h21t", 1132, 390),
        ("set", 1139, 355),
        ("p11b", 1250, 520),
        ("p10b", 1284, 546),
        ("d2t", 393, 502),
        ("d3t", 371, 528),
        ("t0t", 950, 482),
        ("e0t", 883, 366),
        ("e1t", 930, 372),
        ("h22t", 1040, 372),
        ("h20t", 1077, 390),
        ("t1t", 935, 471),
        ("t7t", 1000, 491),
        ("t6t", 1046, 482),
        ("t5t", 1047, 441),
        ("t4t", 1028, 438),
        ("c01t", 120, 342),
        ("c00t", 162, 351),
        ("swt", 200, 367),
        ("h10t", 263, 395),
        ("h00t", 351, 395),
        ("c11t", 1245, 318),
        ("c10t", 1325, 299),
        ("s0t", 302, 403),
        ("s1t", 150, 400),
        ("s2t", 52, 400),
        ("j0t", 553, 375),
        ("j1t", 509, 379),
        ("j2t", 476, 381),
        ("q2t", 642, 439),
    ],
    36: [
        ("w4t", 387, 382),
        ("w4b", 388, 488),
        ("w5t", 409, 378),
        ("w5b", 409, 496),
        ("rb", 449, 507),
        ("e0t", 688, 362),
        ("e1t", 775, 362),
        ("k1t", 948, 354),
        ("h21t", 1175, 382),
        ("set", 1179, 320),
        ("seb", 1179, 468),
        ("t1t", 528, 502),
        ("t2t", 789, 500),
        ("h20t", 1050, 377),
        ("h22t", 971, 350),
        ("t6t", 405, 575),
        ("t7t", 415, 529),
        ("h00t", 330, 398),
        ("d2t", 325, 440),
        ("d2b", 325, 472),
        ("d3t", 313, 443),
        ("d3b", 313, 477),
        ("s0t", 295, 405),
        ("s1t", 241, 405),
        ("s2t", 187, 406),
        ("c11t", 61, 301),
        ("v0t", 500, 375),
        ("v0b", 500, 500),
        ("v1t", 535, 372),
        ("v1b", 535, 500),
        ("swt", 228, 384),
        ("t0t", 463, 508),
        ("k0t", 862, 362),
        ("t4t", 907, 545),
        ("t3t", 891, 511),
    ],
    37: [
        ("t0t", 664, 460),
        ("t1t", 712, 461),
        ("t4t", 895, 573),
        ("e0t", 875, 357),
        ("e1t", 967, 357),
        ("k0t", 1066, 349),
        ("k1t", 1147, 331),
        ("h22t", 1171, 308),
        ("w4t", 653, 380),
        ("w5t", 665, 378),
        ("t5t", 774, 598),
        ("t3t", 911, 525),
        ("t7t", 632, 469),
        ("h00t", 622, 392),
        ("d2t", 609, 424),
        ("d2b", 609, 453),
        ("d3t", 600, 426),
        ("d3b", 600, 456),
        ("s0t", 587, 398),
        ("s1t", 546, 398),
        ("lb", 623, 442),
        ("c11t", 433, 333),
        ("set", 1573, 291),
        ("v0t", 729, 375),
        ("v1t", 750, 373),
        ("t6t", 616, 476),
    ],
    38: [
        ("e0t", 1031, 319),
        ("e1t", 1267, 293),
        ("k0t", 1550, 311),
        ("k1t", 186, 324),
        ("set", 373, 339),
        ("seb", 373, 455),
        ("rb", 822, 493),
        ("t1t", 781, 475),
        ("t6t", 694, 461),
        ("h20t", 320, 385),
        ("h21t", 368, 392),
        ("t2t", 677, 625),
        ("t3t", 501, 618),
        ("t4t", 477, 558),
        ("t0t", 758, 464),
        ("v0t", 880, 368),
        ("v0b", 880, 488),
        ("h22t", 212, 337),
        ("c11t", 608, 346),
        ("c10t", 650, 354),
    ],
    39: [
        ("g0t", 216, 380),
        ("g0b", 216, 526),
        ("g1t", 315, 380),
        ("g1b", 315, 526),
        ("lb", 351, 577),
        ("w0t", 384, 362),
        ("w0b", 384, 498),
        ("w1t", 464, 366),
        ("w1b", 464, 479),
        ("w2t", 482, 369),
        ("w2b", 482, 474),
        ("w3t", 526, 375),
        ("w3b", 526, 458),
        ("w4t", 535, 371),
        ("w5t", 550, 374),
        ("swt", 1360, 346),
        ("h11t", 1399, 383),
        ("h10t", 1475, 383),
        ("h01t", 1540, 389),
        ("h00t", 1597, 388),
        ("h20t", 674, 391),
        ("d1t", 462, 524),
        ("d0t", 462, 573),
        ("s2t", 918, 390),
        ("f0t", 974, 479),
        ("f0b", 972, 559),
        ("c01t", 1108, 277),
        ("c00t", 1187, 288),
        ("y00t", 47, 379),
        ("y01t", 72, 378),
        ("y10t", 81, 376),
        ("y11t", 113, 375),
        ("y20t", 123, 372),
        ("y21t", 154, 372),
        ("j0t", 433, 382),
        ("j1t", 404, 381),
        ("dark0t", 93, 393),
        ("dark1t", 113, 393),
        ("q0t", 453, 381),
        ("q1t", 486, 381),
    ],
    40: [
        ("h00t", 74, 387),
        ("y00t", 109, 378),
        ("y01t", 148, 374),
        ("y10t", 161, 372),
        ("y11t", 209, 371),
        ("y20t", 222, 371),
        ("y21t", 275, 371),
        ("g0t", 376, 384),
        ("g1t", 437, 386),
        ("g1b", 437, 498),
        ("lb", 500, 505),
        ("w0t", 508, 377),
        ("w0b", 508, 448),
        ("w1t", 538, 380),
        ("w1b", 538, 443),
        ("w4t", 567, 379),
        ("w5t", 578, 381),
        ("d0t", 565, 454),
        ("h11t", 1363, 372),
        ("h11b", 1363, 513),
        ("h10t", 1495, 374),
        ("h10b", 1495, 517),
        ("h01t", 1580, 383),
        ("swt", 1328, 333),
        ("g0b", 377, 510),
        ("s0t", 616, 395),
        ("s1t", 693, 394),
        ("s2t", 774, 393),
        ("f0t", 794, 450),
        ("c01t", 819, 314),
        ("c00t", 906, 281),
        ("y00b", 109, 433),
        ("y01b", 148, 433),
        ("y10b", 161, 434),
        ("y11b", 209, 434),
        ("y20b", 222, 433),
        ("y21b", 275, 433),
        ("dark0t", 144, 393),
        ("dark1t", 174, 393),
        ("arrowt", 242, 400),
        ("q1t", 521, 386),
    ],
    41: [
        ("h01t", 109, 367),
        ("h01b", 109, 543),
        ("h00t", 191, 388),
        ("h00b", 191, 492),
        ("y00t", 218, 373),
        ("y01t", 268, 372),
        ("y10t", 282, 372),
        ("y11t", 332, 372),
        ("y20t", 346, 373),
        ("y21t", 386, 373),
        ("g0t", 481, 384),
        ("g1t", 516, 386),
        ("g1b", 516, 466),
        ("lb", 567, 469),
        ("w0t", 571, 381),
        ("w0b", 571, 435),
        ("w1t", 586, 381),
        ("w1b", 586, 433),
        ("w4t", 599, 382),
        ("w5t", 607, 382),
        ("swb", 1275, 475),
        ("h11t", 1300, 337),
        ("h11b", 1300, 565),
        ("h10t", 1599, 339),
        ("c00t", 809, 320),
        ("y00b", 218, 433),
        ("y01b", 268, 432),
        ("y10b", 282, 432),
        ("y11b", 332, 431),
        ("y20b", 346, 430),
        ("y21b", 386, 429),
        ("dark0t", 225, 390),
        ("dark1t", 260, 390),
        ("arrowt", 329, 397),
    ],
    42: [
        ("y00t", 113, 329),
        ("y00b", 113, 466),
        ("y01t", 221, 312),
        ("y01b", 221, 473),
        ("y10t", 260, 316),
        ("y10b", 260, 477),
        ("y11t", 375, 326),
        ("y11b", 375, 465),
        ("y20t", 400, 340),
        ("y20b", 400, 460),
        ("y21t", 472, 352),
        ("y21b", 472, 453),
        ("h11t", 1126, 374),
        ("h11b", 1126, 492),
        ("h10t", 1180, 365),
        ("h10b", 1180, 530),
        ("h01t", 1307, 331),
        ("h00t", 1596, 348),
        ("g2t", 580, 377),
        ("g1t", 614, 377),
        ("lb", 685, 475),
        ("c01t", 856, 353),
        ("c00t", 892, 342),
        ("swt", 1144, 344),
        ("dark0t", 160, 381),
        ("dark1t", 218, 380),
        ("arrowt", 331, 392),
    ],
}


def estimate(omit=None):
    p, cams, errors = angular_fit(oP, oC, oM, lab, width=1600, noise=0.018, omit=omit)
    obs = np.concatenate(list(errors.values()))

    def register(x, z):
        return np.array([67.6095 + x * 12.078 / p["W"], z * 3.86 / p["D"]])

    q = register(p["p0"] + p["po"] / 2, p["pz"])
    door = register(
        p["P"] + p["ap"] + 2 * (p["width"] + p["space"]) + 0.5 * p["opening"], p["Z"]
    )
    print(
        "omit",
        omit,
        "rays",
        len(obs),
        "angle",
        np.percentile(obs, [50, 95, 100]).round(3),
        "inner",
        door.round(3),
        "hypothesis",
        q.round(3),
        "W/D",
        round(p["W"] / p["D"], 3),
    )
    return p, obs, door, q


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    p, obs, door, q = estimate()
    if args.check:
        assert (
            len(obs) == 269 and np.median(obs) < 0.86 and np.percentile(obs, 95) < 2.57
        )
        assert np.max(obs) < 8.7 and 2.8 < p["W"] / p["D"] < 3.02
        assert abs(p["X"] / p["W"] - 0.33) < 0.02 and abs(p["Y"] / p["W"] - 0.66) < 0.02
        for omit in oC:
            _, r, d, c = estimate(omit)
            assert np.median(r) < 0.98 and np.percentile(r, 95) < 2.9
            assert np.linalg.norm(d - door) < 0.12
            assert abs(c[0] - q[0]) < 0.13
            # The far jamb is set back relative to the plan's common line.
            # This is not a measurement of a door on that line.
            assert 0.18 < c[1] < 0.53
    else:
        print({k: round(v, 3) for k, v in p.items()})
        print("Room coordinates after registration to the plan, approximated")
        for key, (x, z, y) in lab(**p).items():
            if key.endswith("t"):
                print(key, np.round([x * 12.078 / p["W"], z * 3.86 / p["D"], y], 3))


if __name__ == "__main__":
    main()
