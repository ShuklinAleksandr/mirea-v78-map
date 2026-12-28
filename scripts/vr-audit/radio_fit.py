"""Radio gallery in mirea-005…008, 1400×700 equirectangular images.

J and K mark the glass door, P and Q the display under the high windows,
S and U the spiral on the poster side. Suffix 1 denotes the top of
a feature. z grows from the glass door toward the windows, x from the
posters to the wall with instruments. This tests the shape, not its
address. A measured drawing cannot be inferred from these priors.
"""

from bundle import angular_fit
import numpy as np

Q = dict(
    width=(2.65, 0.8),
    depth=(11, 3.8),
    leaf=(1.68, 0.22),
    doorheight=(2.12, 0.10),
    doorx=(1.31, 0.45),
    height=(2.78, 0.34),
    sill=(1.97, 0.2),
    screen=(1.31, 0.44),
    screenw=(0.88, 0.21),
    top=(1.85, 0.21),
    low=(1.25, 0.25),
    spiral=(2.15, 0.85),
    span=(1.21, 0.2),
)


def model(
    width,
    depth,
    leaf,
    doorheight,
    doorx,
    height,
    sill,
    screen,
    screenw,
    top,
    low,
    spiral,
    span,
):
    pts = {}

    def post(n, x, z, y=0, h=None):
        pts[n] = (x, z, y)
        if h is not None:
            pts[n + "1"] = (x, z, h)

    post("J", doorx - leaf / 2, 0, 0, doorheight)
    post("K", doorx + leaf / 2, 0, 0, doorheight)
    post("A", 0, 0, 0, height)
    post("B", width, 0, 0, height)
    post("D", width, depth, sill, height)
    post("C", 0, depth, 0, height)
    post("T", 0, depth, sill)
    post("P", screen + screenw / 2, depth, low, top)
    post("Q", screen - screenw / 2, depth, low, top)
    post("S", 0, spiral - span / 2, 0, height)
    post("U", 0, spiral + span / 2, 0, height)
    return pts


cams = {
    5: [1.32, 1.56, 1.56, 173],
    6: [1.29, 3.7, 1.56, 160],
    7: [1.31, 6.33, 1.56, 153],
    8: [1.34, 8.7, 1.56, 166],
}
marks = {
    5: [
        ("J", 970, 533),
        ("J1", 970, 294),
        ("K", 1210, 525),
        ("K1", 1210, 294),
        ("A", 925, 517),
        ("A1", 925, 252),
        ("B1", 1248, 255),
        ("C", 407, 385),
        ("T", 407, 340),
        ("C1", 407, 322),
        ("D", 350, 340),
        ("D1", 350, 322),
        ("P", 371, 354),
        ("P1", 371, 344),
        ("Q", 390, 354),
        ("Q1", 390, 344),
        ("S", 857, 546),
        ("U", 657, 547),
    ],
    6: [
        ("J", 1079, 446),
        ("J1", 1079, 328),
        ("K", 1186, 445),
        ("K1", 1186, 328),
        ("A", 1055, 444),
        ("A1", 1055, 299),
        ("B1", 1208, 299),
        ("C", 470, 400),
        ("T", 470, 342),
        ("C1", 470, 317),
        ("D", 378, 342),
        ("D1", 378, 317),
        ("P", 421, 362),
        ("P1", 421, 347),
        ("Q", 446, 362),
        ("Q1", 446, 347),
        ("S", 1049, 454),
        ("U", 1004, 493),
    ],
    7: [
        ("J", 1128, 412),
        ("J1", 1128, 336),
        ("K", 1190, 412),
        ("K1", 1190, 336),
        ("A", 1110, 414),
        ("A1", 1110, 319),
        ("B1", 1202, 319),
        ("C", 510, 424),
        ("T", 510, 336),
        ("C1", 510, 289),
        ("D", 364, 336),
        ("D1", 364, 290),
        ("P", 438, 366),
        ("P1", 438, 344),
        ("Q", 476, 366),
        ("Q1", 476, 344),
        ("S", 1109, 416),
        ("U", 1094, 429),
    ],
    8: [
        ("J", 1081, 396),
        ("J1", 1081, 337),
        ("K", 1132, 396),
        ("K1", 1132, 337),
        ("A", 1071, 396),
        ("A1", 1071, 325),
        ("B1", 1141, 325),
        ("C", 513, 485),
        ("T", 513, 327),
        ("C1", 513, 249),
        ("D", 262, 327),
        ("D1", 262, 249),
        ("P", 367, 387),
        ("P1", 367, 338),
        ("Q", 453, 387),
        ("Q1", 453, 338),
        ("S", 1070, 398),
        ("U", 1064, 402),
    ],
}


def check(omit):
    shape, _, errors = angular_fit(Q, cams, marks, model, width=1400, omit=omit)
    sample = np.concatenate(list(errors.values()))
    print(
        f"omit {str(omit):4} n={len(sample)} W/D={shape['width']/shape['depth']:.3f} "
        f"door fraction {shape['doorx']/shape['width']:.3f} "
        f"median={np.median(sample):.3f}° p90={np.percentile(sample,90):.3f}°"
    )


if __name__ == "__main__":
    for omit in [None, *cams]:
        check(omit)
