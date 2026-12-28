"""Wall, window, and door checks in the three ИРИ labs, mirea 014–016, 020–022, 031–033.
Observations refer to 1600 × 800 equirectangular images. X grows to
the right when facing the recessed door, z from that wall to the windows.
A/B/C/D are room corners, J/K the door frame, L/R the mouth of the
recess, P/Q and U/V the window pier. Suffix 1 = upper point, s = sill.
A separate floorplan with a single door controls connectivity in each case."""

from bundle import angular_fit, ray
from rotation import rotation
import numpy as np

defaults = dict(
    width=(11.2, 2.4),
    depth=(7.85, 2.1),
    height=(2.88, 0.27),
    doorx=(7.86, 1.3),
    doorheight=(2.09, 0.1),
    leaf=(1.34, 0.2),
    recess=(0.8, 0.34),
    mouth=(1.45, 0.29),
    soffit=(2.22, 0.13),
    pier=(5.57, 0.96),
    pierw=(0.61, 0.14),
    pierd=(0.39, 0.16),
    sill=(0.83, 0.11),
)


def model(
    width,
    depth,
    height,
    doorx,
    doorheight,
    leaf,
    recess,
    mouth,
    soffit,
    pier,
    pierw,
    pierd,
    sill,
):
    pts = {}

    def pair(n, x, z, h=height):
        pts[n] = (x, z, 0)
        pts[n + "1"] = (x, z, h)
        pts[n + "s"] = (x, z, sill)

    pair("A", 0, 0)
    pair("B", width, 0)
    pair("C", 0, depth)
    pair("D", width, depth)
    pair("J", doorx - leaf / 2, -recess, doorheight)
    pair("K", doorx + leaf / 2, -recess, doorheight)
    pair("L", doorx - mouth / 2, 0, soffit)
    pair("R", doorx + mouth / 2, 0, soffit)
    pair("P", pier - pierw / 2, depth - pierd)
    pair("Q", pier + pierw / 2, depth - pierd)
    pair("U", pier - pierw / 2, depth)
    pair("V", pier + pierw / 2, depth)
    return pts


def b210():
    Q = defaults.copy()
    cams = {
        14: [7.86, 1.54, 1.55, 196],
        15: [2.05, 4.41, 1.55, 302],
        16: [7.86, 4.41, 1.55, 334],
    }
    marks = {
        14: [
            ("D1", 214, 350),
            ("C1", 552, 362),
            ("J", 1063, 525),
            ("K", 1196, 525),
            ("J1", 1063, 325),
            ("K1", 1196, 325),
            ("L", 1007, 598),
            ("R", 1250, 599),
            ("L1", 1007, 271),
            ("R1", 1250, 273),
            ("Q1", 408, 346),
            ("P1", 437, 348),
            ("Vs", 402, 420),
            ("Ds", 218, 420),
        ],
        15: [
            ("C1", 1588, 306),
            ("A1", 565, 323),
            ("B1", 952, 359),
            ("D1", 1148, 363),
            ("L1", 878, 371),
            ("R1", 906, 374),
            ("R", 906, 442),
            ("P1", 1240, 312),
            ("Q1", 1204, 332),
            ("Us", 1248, 435),
        ],
        16: [
            ("A1", 249, 358),
            ("B1", 699, 330),
            ("D1", 1100, 322),
            ("J1", 485, 365),
            ("J", 485, 460),
            ("K1", 545, 365),
            ("K", 545, 460),
            ("L", 479, 473),
            ("R", 555, 473),
            ("L1", 479, 357),
            ("R1", 555, 357),
            ("Q1", 1465, 298),
            ("P1", 1503, 308),
            ("Vs", 1440, 441),
            ("Ds", 1105, 429),
        ],
    }
    return Q, cams, marks


def b202():
    Q = defaults.copy()
    Q.update(
        width=(8.85, 2.4), depth=(5.35, 1.57), doorx=(1.42, 0.84), pier=(2.51, 0.94)
    )
    cams = {
        20: [1.22, 1.17, 1.55, 254],
        21: [1.53, 3.8, 1.55, 177],
        22: [7.01, 2.88, 1.55, 58],
    }
    marks = {
        20: [
            ("L1", 671, 243),
            ("L", 678, 672),
            ("R", 1016, 692),
            ("J", 786, 590),
            ("K", 944, 608),
            ("B1", 1274, 359),
            ("C1", 173, 344),
            ("D1", 1456, 368),
            ("J1", 788, 307),
            ("K1", 949, 301),
        ],
        21: [
            ("A1", 1005, 329),
            ("B1", 1341, 361),
            ("C1", 493, 256),
            ("D1", 1527, 364),
            ("L1", 1032, 359),
            ("R1", 1094, 359),
            ("J1", 1039, 366),
            ("K1", 1091, 366),
            ("J", 1039, 475),
            ("K", 1091, 475),
            ("L", 1026, 493),
            ("R", 1094, 494),
        ],
        22: [("B1", 350, 314), ("D1", 879, 285), ("C1", 1338, 359)],
    }
    return Q, cams, marks


def b215():
    Q = defaults.copy()
    Q.update(width=(11.78, 2.4), depth=(5.36, 1.52), doorx=(1.87, 0.88))
    cams = {
        31: [1.85, 1.07, 1.55, 289],
        32: [5.47, 2.71, 1.55, 109],
        33: [9.61, 2.77, 1.55, 53],
    }
    marks = {
        31: [
            ("A1", 444, 252),
            ("C1", 29, 348),
            ("D1", 1254, 367),
            ("J", 649, 573),
            ("K", 815, 574),
            ("L", 564, 650),
            ("R", 892, 650),
            ("J1", 644, 329),
            ("K1", 814, 324),
            ("L1", 558, 276),
            ("R1", 895, 267),
            ("P1", 1370, 349),
            ("Q1", 1341, 352),
        ],
        32: [
            ("B1", 88, 353),
            ("C1", 911, 351),
            ("D1", 349, 351),
            ("L", 1151, 469),
            ("L1", 1151, 372),
            ("R1", 1186, 367),
            ("P1", 733, 277),
            ("Q1", 661, 266),
            ("V1", 651, 296),
        ],
        33: [
            ("B1", 281, 317),
            ("D1", 806, 305),
            ("A1", 1422, 368),
            ("C1", 1274, 368),
            ("P1", 1234, 340),
            ("Q1", 1215, 332),
            ("L1", 1429, 385),
            ("R1", 1444, 383),
        ],
    }
    return Q, cams, marks


# Visible worktop corners at an approximate height. Kept apart from the
# wall fits. No worktop can alter the fit of a doorway, recess or window.
worktops = {
    14: [(116, 572), (296, 433), (366, 433), (550, 572), (655, 483)],
    15: [(556, 473), (680, 451), (743, 468), (1380, 465)],
    16: [(446, 468), (596, 467), (1231, 470), (1373, 469), (891, 586)],
    20: [(68, 456), (168, 456), (1318, 521), (1496, 513), (1374, 456), (1580, 548)],
    21: [(137, 626), (560, 540), (1148, 495), (1255, 601), (1360, 547), (1514, 453)],
    22: [
        (108, 519),
        (270, 488),
        (356, 582),
        (866, 596),
        (955, 479),
        (1094, 470),
        (1287, 448),
        (1186, 584),
    ],
    31: [(453, 599), (1173, 538), (1243, 529), (1302, 511), (1344, 503), (1402, 476)],
    32: [
        (103, 451),
        (331, 452),
        (660, 511),
        (780, 489),
        (911, 440),
        (1130, 434),
        (1127, 474),
        (1165, 469),
        (1333, 568),
        (1359, 526),
        (1402, 534),
        (1397, 578),
        (1037, 483),
        (1085, 481),
        (975, 483),
        (930, 482),
        (692, 594),
        (554, 608),
        (260, 492),
        (312, 491),
        (136, 496),
        (193, 499),
    ],
    33: [
        (243, 507),
        (389, 603),
        (851, 503),
        (1027, 504),
        (1226, 476),
        (1111, 564),
        (1202, 623),
        (1307, 477),
        (1359, 477),
        (1407, 625),
        (1521, 586),
        (1428, 482),
        (1592, 557),
    ],
}


def surface(c, x, y):
    vector = rotation(c[3:]) @ ray(x, y, 1600)
    return c[:2] + (0.76 - c[2]) * vector[:2] / vector[2]


def verify(survey):
    Q, cams, marks = survey()
    p, cameras, errors = angular_fit(Q, cams, marks, model, width=1600)
    sample = np.concatenate(list(errors.values()))
    print(
        f"{survey.__name__} n={len(sample)} W/D={p['width']/(p['depth']+p['recess']):.3f} door fraction {p['doorx']/p['width']:.3f} median={np.median(sample):.3f}° p90={np.percentile(sample,90):.3f}°"
    )
    for i, c in cameras.items():
        print(
            i,
            "worktops",
            np.array([surface(c, *pt) for pt in worktops[i]]).round(2).tolist(),
        )


if __name__ == "__main__":
    for sample in [b202, b210, b215]:
        verify(sample)
