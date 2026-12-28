"""Б-217. Bearings in mirea-017, 018 and 019.

Default images 1600 × 800, optional fourth item gives width (3200).
J/K = door, G/H = glass partition, L/R = locker bank, N/E = net,
P/Q = window columns, W/T = ceiling returns of the braced bay,
S = crowns of the visible seat arches. The seat indices are local
model indices, not a record of inventory numbers. Unseen parts of
a row are constrained by its axes. No inference of exits from seats.
Coordinates start in the window corner on the wall with the lockers,
+x along them, +z towards the net. The jambs are recessed.
"""

import numpy as np
from bundle import angular_fit

Q = dict(
    width=(15, 4),
    depth=(17, 4),
    height=(3.0, 0.38),
    doorx=(3.25, 0.84),
    leaf=(1.34, 0.25),
    doorheight=(2.12, 0.1),
    recess=(0.6, 0.29),
    netx=(4, 1),
    netz=(4, 1),
    netend=(0.22, 0.19),
    locker=(5, 0.88),
    lockerw=(3, 0.91),
    lockerd=(0.48, 0.13),
    lockerh=(1.86, 0.13),
    serverx=(2, 0.5),
    serverz=(3, 0.7),
    px=(0.53, 0.1),
    pz=(0.52, 0.1),
    z1=(5.4, 0.84),
    z2=(11, 0.95),
)

Q.update(
    lx=(4.3, 0.8),
    rx=(9.2, 0.9),
    wx=(1.1, 0.37),
    tx=(0.67, 0.17),
    wz=(0.8, 0.22),
    pz2=(0.54, 0.12),
    px2=(0.47, 0.12),
    rowheight=(1.79, 0.09),
)
for k, x in enumerate([4.78, 6.53, 8.94, 10.64, 13.13]):
    Q[f"x{k}"] = (x, 0.78)
for k, z in enumerate([0.94, 2.52, 4.62, 6.75, 9.12, 11.31, 13.11, 14.95]):
    Q[f"zrow{k}"] = (z, 0.89)


def model(
    width,
    depth,
    height,
    doorx,
    leaf,
    doorheight,
    recess,
    netx,
    netz,
    netend,
    locker,
    lockerw,
    lockerd,
    lockerh,
    serverx,
    serverz,
    px,
    pz,
    z1,
    z2,
    lx,
    rx,
    wx,
    tx,
    wz,
    pz2,
    px2,
    rowheight,
    **q,
):
    pts = {}

    def pair(n, x, z, h=height):
        pts[n] = (x, z, 0)
        pts[n + "1"] = (x, z, h)

    pair("A", 0, 0)
    pair("B", width, 0)
    pair("C", 0, depth)
    pair("D", width, depth)
    pair("J", doorx - leaf / 2, -recess, doorheight)
    pair("K", doorx + leaf / 2, -recess, doorheight)
    pair("L", locker, lockerd, lockerh)
    pair("R", locker + lockerw, lockerd, lockerh)
    pair("N", netx, depth - netz)
    pair("E", netend, depth - netz)
    pair("G", serverx, serverz)
    pair("H", serverx, 0)
    for i, (z, x, b) in enumerate([(z1, px, pz), (z2, px2, pz2)]):
        pair("P" + str(i), x, z + b / 2)
        pair("Q" + str(i), x, z - b / 2)
        pair("U" + str(i), 0, z + b / 2)
    for side, x, dx0 in [("W", lx, wx), ("T", rx, tx)]:
        for i, (dx, dz) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
            pts[side + str(i)] = (x + dx * dx0 / 2, z1 + dz * wz / 2, height)
    rows = [[2, 3, 4], [4], range(5), range(5), range(5), range(5), [4], range(5)]
    k = 0
    for i, cols in enumerate(rows):
        for j in cols:
            k += 1
            pts[f"S{k}"] = (q[f"x{j}"], q[f"zrow{i}"], rowheight)
    return pts


cams = {
    17: [3.35, 2.25, 1.55, 193],
    18: [2.31, 11.3, 1.55, 119],
    19: [12.3, 13.7, 1.55, 146],
}
marks = {
    17: [
        ("J", 1075, 520),
        ("J1", 1075, 331),
        ("K", 1196, 529),
        ("K1", 1196, 325),
        ("B1", 1541, 367),
        ("G", 592, 580),
        ("G1", 592, 248),
        ("H", 1000, 556),
        ("H1", 1000, 258),
        ("P01", 955, 726, 3200),
        ("Q01", 985, 710, 3200),
        ("P11", 900, 752, 3200),
        ("Q11", 905, 751, 3200),
        ("C", 879, 849, 3200),
        ("C1", 879, 763, 3200),
        ("N", 782, 862, 3200),
        ("R1", 2981, 750, 3200),
        ("L", 2661, 1238, 3200),
        ("L1", 2661, 676, 3200),
        ("R", 2981, 1024, 3200),
        ("T1", 329, 736, 3200),
        ("T0", 358, 733, 3200),
        ("W1", 538, 717, 3200),
        ("W0", 638, 710, 3200),
        ("W3", 652, 721, 3200),
        ("S1", 3106, 771, 3200),
        ("S2", 3124, 778, 3200),
        ("S3", 3132, 785, 3200),
        ("S4", 19, 785, 3200),
        ("S5", 527, 753, 3200),
        ("S6", 360, 761, 3200),
        ("S7", 232, 774, 3200),
        ("S8", 173, 780, 3200),
        ("S9", 114, 784, 3200),
        ("S10", 643, 770, 3200),
        ("S11", 474, 771, 3200),
        ("S13", 278, 782, 3200),
    ],
    18: [
        ("J", 1451, 431),
        ("J1", 1451, 383),
        ("K", 1479, 431),
        ("K1", 1479, 383),
        ("C", 800, 467),
        ("C1", 800, 343),
        ("D1", 367, 373),
        ("N", 645, 575),
        ("E", 915, 505),
        ("G", 1445, 440),
        ("G1", 1445, 362),
        ("L", 1493, 432),
        ("L1", 1493, 393),
        ("P01", 1290, 318),
        ("Q01", 1327, 333),
        ("P1", 1873, 1034, 3200),
        ("Q1", 1967, 1051, 3200),
        ("Q0", 2651, 964, 3200),
        ("P0", 2580, 998, 3200),
        ("U01", 2508, 651, 3200),
        ("U11", 1874, 622, 3200),
        ("T2", 340, 718, 3200),
        ("T3", 323, 719, 3200),
        ("W2", 183, 662, 3200),
        ("S10", 3108, 768, 3200),
        ("S15", 134, 732, 3200),
        ("S16", 295, 760, 3200),
        ("S20", 550, 722, 3200),
        ("S26", 1041, 758, 3200),
        ("S27", 905, 766, 3200),
        ("S28", 792, 774, 3200),
        ("S29", 748, 779, 3200),
        ("S30", 692, 786, 3200),
    ],
    19: [
        ("D1", 350, 317),
        ("C1", 1698, 748, 3200),
        ("B1", 1347, 378),
        ("N", 1834, 879, 3200),
        ("P11", 1851, 755, 3200),
        ("Q11", 1877, 755, 3200),
        ("P1", 1851, 860, 3200),
        ("Q1", 1877, 860, 3200),
        ("P01", 2024, 755, 3200),
        ("Q01", 2054, 756, 3200),
        ("T2", 2437, 683, 3200),
        ("T3", 2382, 689, 3200),
        ("W2", 2176, 725, 3200),
        ("W3", 2126, 731, 3200),
        ("S2", 2573, 785, 3200),
        ("S4", 2691, 785, 3200),
        ("S8", 2550, 780, 3200),
        ("S9", 2712, 780, 3200),
        ("S13", 2527, 775, 3200),
        ("S14", 2738, 773, 3200),
        ("S18", 2470, 754, 3200),
        ("S19", 2807, 756, 3200),
        ("S20", 1950, 780, 3200),
        ("S21", 1991, 770, 3200),
        ("S22", 2099, 750, 3200),
        ("S23", 2335, 720, 3200),
        ("S24", 2937, 722, 3200),
        ("S25", 235, 663, 3200),
        ("S26", 1700, 775, 3200),
        ("S27", 1660, 768, 3200),
        ("S28", 1544, 747, 3200),
        ("S29", 1324, 718, 3200),
        ("S30", 706, 716, 3200),
    ],
}


def check(omit=None):
    p, _, e = angular_fit(Q, cams, marks, model, width=1600, omit=omit)
    sample = np.concatenate(list(e.values()))
    ratio = p["width"] / (p["depth"] + p["recess"])
    fraction = p["doorx"] / p["width"]
    print(
        f"omit {str(omit):4} n={len(sample)} W/D={ratio:.3f} door fraction {fraction:.3f} median={np.median(sample):.3f}° p90={np.percentile(sample,90):.3f}°"
    )
    if omit is None:
        print({k: round(float(v), 3) for k, v in p.items()})


if __name__ == "__main__":
    for omit in [None, *cams]:
        check(omit)
