"""ITHT 167–174, an unnamed pair of rooms. Evaluate candidates on the
same partition. Coordinates of marks on equirectangular images, width
1600. X is rightwards while facing the main door, Z towards the windows.
The narrower room is to the left (X < 0) looking from the windows.
d: primary doorway, s/b: either side of the glazed inner door.
a/c/e/g: front and rear of each window pier. q: ceiling lights.
m: island partitions, h: fume cupboards, r: cabinet, book: shelving.
New observations use only the room shapes, not a plan-derived camera pose.
"""

import argparse
import numpy as np
from bundle import angular_fit


oP = dict(
    W=(9.73, 2),
    D=(5.89, 0.71),
    H=(2.91, 0.198),
    S=(2.9, 0.65),
    wall=(0.158, 0.085),
    d=(8.62, 1.4),
    dy=(2.14, 0.093),
    dw=(1.035, 0.162),
    dh=(0.988, 0.128),
    card=(1.434, 0.12),
    sw=(1.024, 0.102),
    sh=(2.127, 0.075),
    s=(1.67, 0.68),
    t=(0.093, 0.055),
    px=(2.86, 1.17),
    dist=(5.96, 0.21),
    pw=(0.441, 0.122),
    pd=(0.48, 0.142),
    wt=(2.783, 0.172),
    wb=(0.95, 0.101),
    c=(0.159, 0.088),
    f=(0.41, 0.2),
    g=(0.39, 0.191),
    tall=(1.84, 0.137),
    x=(2.66, 0.711),
    w=(4.5, 0.51),
    z=(3, 0.41),
    h=(1.51, 0.074),
    span=(0.38, 0.08),
    v=(0.076, 0.042),
    xo=(2.338, 0.43),
    zo=(0.839, 0.131),
    ho=(2.12, 0.122),
    wd=(1.46, 0.222),
    gp=(0.973, 0.142),
    rid=(0.629, 0.13),
    hw=(1.5, 0.188),
    sideh=(2.026, 0.117),
    X=(1.74, 0.19),
    Z=(2.46, 0.46),
    Y=(2.136, 0.129),
    u=(0.399, 0.079),
    pitch=(0.60, 0.022),
    qa=(0.712, 0.136),
    qb=(4.546, 0.275),
    qz=(0.557, 0.116),
)


def lab(
    W,
    D,
    H,
    S,
    wall,
    d,
    dy,
    dw,
    dh,
    card,
    sw,
    sh,
    s,
    t,
    px,
    dist,
    pw,
    pd,
    wt,
    wb,
    c,
    f,
    g,
    tall,
    x,
    w,
    z,
    h,
    span,
    v,
    xo,
    zo,
    ho,
    wd,
    gp,
    rid,
    hw,
    sideh,
    X,
    Z,
    Y,
    u,
    pitch,
    qa,
    qb,
    qz,
):
    p = {}

    def col(k, a, b, Y=H, h=0):
        p[k + "t"] = (a, b, Y)
        p[k + "b"] = (a, b, h)

    col("l", 0, 0)
    col("r", W, 0)
    col("rw", W, D, wt, wb)
    col("lw", 0, D, wt, wb)
    col("d0", d - dw / 2, 0, dy)
    col("d1", d + dw / 2, 0, dy)
    col("kn", d - dw / 2 + 0.198, -t, dh)
    col("card", d - dw / 2 - 0.177, t * 0.45, card)
    for i, a in enumerate([s - sw / 2, s + sw / 2]):
        col("s" + str(i), 0, a, sh)
        col("b" + str(i), -wall, a, sh)
    for i, a in enumerate([px, px + dist]):
        col("a" + str(i), a - pw * 0.5, D - pd, H, wb)
        col("c" + str(i), a + pw * 0.5, D - pd, H, wb)
        col("e" + str(i), a - pw * 0.5, D, wt, wb)
        col("g" + str(i), a + pw * 0.5, D, wt, wb)
    for k, a, b in [
        ("r0", W - c - f, g + 0.441),
        ("r1", W - c - f, g - 0.441),
        ("r2", W - c, g + 0.441),
    ]:
        col(k, a, b, tall)
    for i in range(4):
        for j in [0, 1]:
            col("m" + str(i) + str(j), x + w * i / 3, z + (j - 0.5) * span, h, 0.88)
    col("hr", xo + 4 * wd + gp, 0.081, ho)
    col("hs", xo + 2 * wd + gp, 0.081, ho)
    for i in range(4):
        a = xo + i * wd + (gp if i >= 2 else 0)
        for j in [0, 1]:
            col("h" + str(i) + str(j), a + wd * j, zo, ho)
    for i, a in enumerate([-wall - S, -wall]):
        col("side" + str(i), a, 0)
        col("win" + str(i), a, D, wt, wb)
    for i in range(2):
        col("hood" + str(i), -wall - S + v + i * hw, rid, sideh)
        col("sink" + str(i), -wall - S + v + hw + i * (S - hw - 2 * v), rid, 0.884)
        for j in range(5):
            col("book" + str(i) + str(j), -wall - i * u, Z + j * X / 4, Y)
    for i in [0, 1, 2, 3, 4, 6]:
        for j in [0, 1, 2]:
            if i == 6 and j != 1:
                continue
            xx = (
                qa + 3 * pitch * i
                if i < 2
                else qb + pitch * ([0, 2, 6, None, 4] if j == 1 else [0, 3, 6])[i - 2]
            )
            col("q%d%d" % (i, j), xx, qz + 3 * pitch * j)
    return p


oC = {
    167: [8.66, 1.3, 1.53, 31],
    168: [8.3, 4.36, 1.56, 194],
    169: [4.83, 4.53, 1.54, 94],
    170: [1.55, 4.47, 1.54, -23],
    171: [1.44, 1.61, 1.55, 123],
    174: [4.37, 1.54, 1.55, 119],
    172: [-1.6, 1.64, 1.54, 41],
    173: [-1.53, 4.47, 1.56, 19],
}

oM = {
    167: [
        ("d0t", 199, 305),
        ("d1t", 375, 313),
        ("rt", 500, 261),
        ("c1t", 981, 316),
        ("a1t", 1005, 323),
        ("c0t", 1284, 352),
        ("a0t", 1294, 353),
        ("s0t", 1448, 391),
        ("s1t", 1429, 391),
        ("d0b", 199, 601),
        ("d1b", 375, 592),
        ("knt", 237, 510),
        ("cardt", 173, 424),
        ("r0t", 568, 393),
        ("r1t", 468, 393),
        ("r0b", 562, 589),
        ("r1b", 467, 561),
        ("m30t", 1310, 398),
        ("m31t", 1285, 398),
        ("hrt", 141, 330),
        ("q20t", 1491, 315),
        ("q30t", 1524, 252),
        ("q40t", 191, 97),
        ("h31t", 62, 291),
    ],
    168: [
        ("d0t", 1142, 371),
        ("d1t", 1203, 371),
        ("d0b", 1142, 498),
        ("d1b", 1203, 498),
        ("cardt", 1132, 410),
        ("r0t", 1279, 399),
        ("r1t", 1250, 399),
        ("a0t", 675, 329),
        ("c0t", 681, 332),
        ("c1t", 95, 223),
        ("a1t", 136, 222),
        ("s0t", 827, 394),
        ("s1t", 807, 394),
        ("h30t", 1050, 371),
        ("h31t", 1117, 370),
        ("h31b", 1117, 505),
        ("q20t", 934, 331),
        ("q21t", 844, 312),
        ("q22t", 724, 304),
        ("q30t", 1022, 310),
        ("q31t", 890, 281),
        ("q32t", 694, 223),
        ("q41t", 1178, 210),
        ("q42t", 178, 65),
        ("q61t", 987, 234),
        ("knt", 1155, 451),
        ("m31t", 889, 395),
        ("h00t", 883, 385),
        ("h11t", 936, 382),
        ("h20t", 991, 371),
        ("h31b", 1116, 512),
        ("rt", 1270, 326),
        ("m00t", 811, 399),
        ("m10t", 828, 398),
        ("m20t", 858, 397),
    ],
    169: [
        ("a1t", 454, 323),
        ("c1t", 449, 324),
        ("a0t", 1070, 220),
        ("c0t", 1031, 215),
        ("g0t", 974, 234),
        ("s0t", 1353, 383),
        ("s1t", 1320, 383),
        ("r1t", 224, 391),
        ("r0t", 250, 391),
        ("m01t", 1376, 393),
        ("h31t", 177, 373),
        ("q00t", 1395, 334),
        ("q01t", 1313, 320),
        ("q02t", 1201, 313),
        ("q10t", 1481, 314),
        ("q11t", 1384, 278),
        ("q20t", 1592, 303),
        ("q21t", 1588, 225),
        ("q22t", 1099, 31),
        ("q30t", 119, 310),
        ("q31t", 145, 243),
        ("q32t", 413, 220),
        ("q41t", 286, 308),
        ("q42t", 408, 299),
        ("q61t", 238, 280),
        ("m31t", 218, 387),
        ("m11t", 1496, 388),
        ("m21t", 76, 386),
        ("h00t", 1470, 375),
        ("h11t", 1583, 371),
        ("h20t", 70, 364),
        ("lt", 1409, 347),
    ],
    170: [
        ("c1t", 910, 351),
        ("a1t", 906, 351),
        ("a0t", 1073, 202),
        ("c0t", 1026, 202),
        ("e0t", 1128, 236),
        ("lwt", 1508, 252),
        ("lwb", 1511, 486),
        ("m01t", 620, 378),
        ("m10t", 698, 388),
        ("m20t", 748, 395),
        ("m30t", 785, 397),
        ("h00t", 501, 365),
        ("h01t", 573, 365),
        ("h11t", 625, 372),
        ("q01t", 318, 245),
        ("q02t", 59, 184),
        ("q10t", 532, 301),
        ("q11t", 560, 225),
        ("q12t", 918, 117),
        ("q20t", 640, 319),
        ("q21t", 728, 290),
        ("q22t", 873, 273),
        ("q31t", 770, 317),
        ("q32t", 884, 323),
        ("s0t", 346, 367),
        ("s1t", 302, 357),
        ("lt", 387, 322),
        ("m00t", 600, 383),
    ],
    171: [
        ("lwt", 759, 322),
        ("lwb", 758, 459),
        ("a0t", 585, 317),
        ("c0t", 559, 317),
        ("a1t", 394, 354),
        ("c1t", 388, 354),
        ("m00t", 465, 385),
        ("m10t", 390, 387),
        ("m20t", 359, 388),
        ("m30t", 337, 390),
        ("h00t", 51, 300),
        ("h01t", 149, 327),
        ("h11t", 199, 360),
        ("q00t", 1236, 179),
        ("q10t", 124, 186),
        ("q20t", 208, 276),
        ("q30t", 235, 318),
        ("lt", 1297, 255),
        ("s1t", 955, 339),
        ("s0t", 1110, 332),
        ("m01t", 491, 388),
        ("m11t", 412, 388),
    ],
    172: [
        ("b0b", 549, 617),
        ("b1b", 706, 617),
        ("win1t", 937, 326),
        ("win0t", 1117, 328),
        ("win1b", 937, 452),
        ("win0b", 1117, 454),
        ("hood1t", 201, 302),
        ("sink1t", 417, 511),
        ("book10t", 817, 285),
        ("book11t", 865, 312),
        ("book12t", 892, 324),
        ("book13t", 913, 345),
        ("book00t", 775, 303),
        ("side1t", 363, 262),
        ("b0t", 545, 330),
        ("b1t", 710, 332),
        ("book10b", 819, 632),
        ("r1t", 580, 398),
        ("m30t", 645, 397),
        ("m00t", 680, 396),
    ],
    173: [
        ("win0t", 1284, 259),
        ("win1t", 941, 263),
        ("win0b", 1284, 500),
        ("win1b", 941, 498),
        ("book14t", 757, 260),
        ("book13t", 663, 259),
        ("book12t", 571, 275),
        ("book10t", 457, 315),
        ("book11t", 502, 290),
        ("side0t", 227, 324),
        ("side1t", 389, 322),
        ("hood0t", 211, 366),
        ("hood0b", 217, 499),
        ("hood1t", 312, 366),
        ("hood1b", 313, 508),
        ("sink1t", 396, 449),
        ("sink1b", 395, 502),
        ("b0t", 425, 368),
        ("b0b", 423, 519),
    ],
    174: [
        ("s0t", 1073, 376),
        ("s1t", 1020, 376),
        ("a0t", 770, 321),
        ("c0t", 745, 320),
        ("c1t", 451, 346),
        ("a1t", 461, 346),
        ("m00t", 905, 392),
        ("m21t", 586, 388),
        ("m30t", 451, 389),
        ("h00t", 1155, 347),
        ("hst", 51, 326),
        ("q00t", 1112, 308),
        ("q10t", 1143, 243),
        ("q20t", 1471, 88),
        ("q30t", 210, 234),
        ("q40t", 245, 303),
        ("h11t", 1441, 228),
        ("h20t", 151, 314),
        ("r0t", 258, 394),
        ("r0b", 255, 465),
        ("h31t", 231, 363),
        ("h01t", 1220, 310),
        ("m11t", 759, 389),
        ("lwt", 877, 344),
        ("lwb", 873, 441),
        ("lt", 1158, 324),
    ],
}


def candidates():
    # Keep the fingerprint independent of any corrected door coordinate.
    from collections import defaultdict
    from shapely import Polygon
    from source import ROOT, read

    base = ROOT / "public/data"
    g = read(base / "routing/v-86.json")
    nodes = {n["id"]: n for n in g["nodes"]}
    links = defaultdict(list)
    for edge in g["edges"]:
        if edge["kind"] != "door":
            continue
        a, b = [nodes[edge[k]]["areaId"] for k in ("from", "to")]
        links[a].append(b)
        links[b].append(a)
    for level in range(1, 7):
        f = read(base / f"campuses/v-86/v-86-floor{level}.json")
        rooms = {r["id"]: r for r in f["polygons"] if r.get("kind") == "room"}
        for k, r in rooms.items():
            if len(links[k]) != 1:
                continue
            u = links[k][0]
            if u not in rooms or len(links[u]) != 2:
                continue
            if len([h for h in links[u] if h not in rooms]) != 1:
                continue
            a, b = Polygon(rooms[u]["points"]), Polygon(r["points"])
            D = a.boundary.intersection(b.boundary).length
            if D < 1 or a.area < b.area or b.area > 0.922 * D**2:
                continue
            yield level, u, k, a.area / D**2, b.area / D**2, a.area / b.area


def compare(samples, check):
    rows = list(candidates())
    for i, r in enumerate(samples):
        ranked = sorted(
            (np.linalg.norm(np.log(r[[0, 1, 3]] / np.array(q[3:]))), q) for q in rows
        )
        if i == 0:
            for err, (lv, main, side, *ratio) in ranked:
                print(lv, main, side, np.round(ratio, 4), round(err, 4))
        if check:
            assert ranked[0][1][1].endswith("--4fe") and ranked[0][1][2].endswith(
                "--4eo"
            )
            assert 0.796 < r[4] < 0.869 and 0.305 < r[6] < 0.339
    return rows


def fit_check(check=True):
    pvals = []

    def fit(tag="all", drop="", omit=None, prior=oP):
        marks = {i: [s for s in rows if s[0][0] not in drop] for i, rows in oM.items()}
        p, cameras, errors = angular_fit(prior, oC, marks, lab, width=1600, omit=omit)
        a = np.concatenate(list(errors.values()))
        W, D, S = p["W"], p["D"], p["S"]
        v = [
            W / D,
            S / D,
            W / S,
            (W + 0.5 * p["wall"]) / (S + 0.5 * p["wall"]),
            p["d"] / W,
            p["dw"] / W,
            p["s"] / D,
            p["sw"] / D,
        ]
        print(
            tag,
            len(a),
            "W/D S/D W/S adjusted outer,width inner,width",
            np.round(v, 5),
            "errors",
            np.percentile(a, [50, 95, 100]).round(2),
        )
        if tag == "all":
            print({k: round(float(n), 4) for k, n in p.items()})
        pvals.append(v)
        if check:
            if tag == "all":
                assert len(a) == 206 and len(cameras) == 8
                assert (
                    np.median(a) < 0.89
                    and np.percentile(a, 95) < 2.13
                    and a.max() < 5.2
                )
            assert np.median(a) < 1.07 and np.percentile(a, 95) < 2.8 and a.max() < 6.7

    fit()
    for i in oC:
        fit("without " + str(i), omit=i)
    for k in ["q", "h", "m", "acge", "qhm", "qhrm"]:
        fit("drop " + k, drop=k)
    for ratio, side in [(1.48, 0.488), (1.61, 0.469), (1.00, 0.5), (2, 0.4)]:
        fit(
            "prior %.2f" % ratio,
            prior=dict(
                oP, W=(ratio * 6, 0.68), S=(side * 6, 0.32), d=(4.0, 4), s=(2.7, 1.43)
            ),
        )
    compare(np.array(pvals), check)
    print("ranges", np.round(np.min(pvals, 0), 4), np.round(np.max(pvals, 0), 4))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    fit_check(parser.parse_args().check)
