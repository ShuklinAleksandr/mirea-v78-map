"""Independent check of Б-502 using the inside faces of both transoms.
Equirectangular image width 1600 px. x goes from corridor to windows, y
from screen to rear, h upwards. All sizes relative to the plan scale.
"""

import numpy as np
from bundle import angular_fit


def controls(top, *items):
    return [(key, x, y + 116 - top) for key, x, y in items]


def rect(p, n, l, r, z, b):
    for k, xy in enumerate((l, r)):
        p[n + str(k)] = [*xy, z]
        p[n + str(k + 2)] = [*xy, b]


def model(
    W,
    D,
    H,
    hs,
    sw,
    xc,
    sh,
    J,
    K,
    dj,
    df,
    door,
    dw,
    dh,
    w,
    fw,
    start,
    pitch,
    ss,
    wb,
    tb,
    tt,
    t0,
    t1,
    t2,
    t3,
):
    p = {
        "a": [df, 0, H],
        "b": [W, 0, H],
        "c": [W, D, H],
        "d": [0, D, H],
        "j": [dj, J, H],
        "k": [dj, K, H],
        "jf": [dj, J, 0],
        "kf": [dj, K, 0],
    }
    rect(p, "p", [xc - sw / 2, ss], [xc + sw / 2, ss], hs, sh)
    rect(p, "b", [xc - sw * 0.49, ss], [xc + sw * 0.49, ss], sh, wb)
    rect(p, "d", [0, door + dw / 2], [0, door - dw / 2], dh, 0.02)
    rect(p, "f", [df, t1], [df, t0], tt, tb)
    rect(p, "r", [0, t3], [0, t2], tt, tb)
    for i in range(6):
        y = start + i * pitch
        rect(p, "u" + str(i), [W, y - w / 2], [W, y + w / 2], H - 0.10, fw)
    return p


marks = {
    17: controls(
        0,
        ("a", 228, 188),
        ("b", 434, 206),
        ("c", 946, 211),
        ("d", 1102, 191),
        ("p0", 270, 193),
        ("p1", 381, 202),
        ("p2", 270, 265),
        ("p3", 381, 268),
        ("b2", 270, 304),
        ("b3", 378, 304),
        ("d0", 1311, 157),
        ("d1", 1584, 151),
        ("j", 179, 57),
        ("k", 80, 8),
        ("r0", 1116, 218),
        ("r1", 1252, 97),
        ("r2", 1110, 274),
        ("r3", 1252, 244),
        ("u02", 434, 307),
        ("u03", 476, 314),
        ("u12", 499, 318),
        ("u13", 575, 323),
        ("u22", 602, 324),
        ("u23", 700, 325),
        ("u32", 742, 325),
        ("u33", 817, 320),
        ("u42", 849, 319),
        ("u43", 893, 312),
        ("u52", 908, 308),
        ("u53", 936, 304),
    ),
    18: controls(
        432,
        ("b", 223, 529),
        ("c", 624, 666),
        ("d", 730, 665),
        ("j", 818, 595),
        ("k", 790, 615),
        ("p1", 162, 432),
        ("p3", 161, 608),
        ("p0", 1132, 493),
        ("p2", 1132, 654),
        ("f0", 831, 646),
        ("f1", 1105, 607),
        ("f2", 831, 706),
        ("f3", 1105, 696),
        ("r0", 732, 689),
        ("r1", 771, 671),
        ("r2", 732, 711),
        ("r3", 771, 708),
        ("d0", 777, 695),
        ("d1", 790, 692),
        ("d2", 777, 765),
        ("d3", 790, 768),
        ("u02", 250, 797),
        ("u03", 398, 781),
        ("u12", 446, 771),
        ("u13", 518, 755),
        ("u22", 539, 751),
        ("u23", 568, 744),
        ("u32", 579, 742),
        ("u33", 598, 735),
        ("u52", 611, 733),
        ("u53", 620, 733),
    ),
    19: controls(
        864,
        ("a", 500, 1015),
        ("b", 851, 1018),
        ("c", 1418, 1097),
        ("d", 1534, 1096),
        ("j", 150, 955),
        ("k", 69, 986),
        ("jf", 150, 1279),
        ("kf", 69, 1254),
        ("p0", 549, 999),
        ("p1", 760, 997),
        ("p2", 549, 1113),
        ("p3", 760, 1111),
        ("b2", 549, 1179),
        ("b3", 753, 1182),
        ("d0", 28, 1115),
        ("d1", 70, 1109),
        ("d2", 28, 1226),
        ("d3", 70, 1240),
        ("f0", 160, 1039),
        ("f1", 489, 1067),
        ("f2", 160, 1130),
        ("f3", 489, 1134),
        ("u02", 864, 1193),
        ("u03", 951, 1204),
        ("u12", 1018, 1213),
        ("u13", 1160, 1211),
        ("u22", 1215, 1201),
        ("u23", 1291, 1186),
        ("u32", 1317, 1183),
        ("u33", 1353, 1174),
        ("u42", 1363, 1173),
        ("u43", 1383, 1169),
        ("u52", 1389, 1168),
        ("u53", 1401, 1166),
    ),
}
priors = dict(
    W=(6.3, 1.9),
    D=(13.2, 3.8),
    H=(3.19, 0.47),
    hs=(2.88, 0.41),
    sw=(3.35, 0.86),
    xc=(3.16, 1.23),
    sh=(1.34, 0.4),
    J=(4.53, 1.62),
    K=(5.70, 1.62),
    dj=(0.34, 0.26),
    df=(0.02, 0.16),
    door=(6.5, 2.1),
    dw=(1.39, 0.32),
    dh=(2.2, 0.26),
    w=(1.7, 0.4),
    fw=(0.83, 0.3),
    start=(1.31, 0.63),
    pitch=(2.14, 0.55),
    ss=(0.14, 0.12),
    wb=(0.75, 0.28),
    tb=(1.8, 0.4),
    tt=(2.78, 0.41),
    t0=(0.54, 0.56),
    t1=(5.11, 1.54),
    t2=(7.85, 2.29),
    t3=(12.7, 3.7),
)
cams = {
    17: [1.22, 6.42, 1.55, 32],
    18: [2.15, 0.85, 1.55, 116],
    19: [2.44, 3.89, 1.55, -58],
}


def solve(omit=None):
    return angular_fit(priors, cams, marks, model, width=1600, noise=0.010, omit=omit)


if __name__ == "__main__":
    p, poses, e = solve()
    print(" ".join(f"{k}={v:.2f}" for k, v in p.items()))
    for i, a in e.items():
        print(
            i,
            poses[i].round(2),
            np.round(np.median(a), 2),
            " ".join(f"{key}:{v:.1f}" for (key, *_), v in zip(marks[i], a) if v > 1.3),
        )
    print(
        sum(map(len, e.values())),
        np.percentile(np.concatenate(list(e.values())), [50, 90]),
    )

    # Independent check: register the room only by the upper windows. Hold
    # the door out of the affine fit to the gallery, then predict its station.
    for n in [None, 17, 18, 19]:
        params = solve(n)[0] if n else p
        xx = [params[k] for k in ("t0", "t1", "t2", "t3")]
        scale, offset = np.polyfit(xx, [19.33, 25.19, 29.22, 35.24], 1)
        print(
            "omit, ratio, front, rear, door, pier",
            n,
            round(params["W"] / params["D"], 3),
            round(offset, 3),
            *[
                round(offset + scale * params[key], 3)
                for key in ["D", "door", "J", "K"]
            ],
        )
