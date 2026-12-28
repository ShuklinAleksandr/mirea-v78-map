"""Survey of В-203 and В-316, mirea 04-12-2025. All lengths approximate.

Run python3 scripts/vr-audit/v_rooms_fit.py from the repository root.
Coordinates are measured on equirectangular images of width 1500 (В-203)
or square perspective crops of a 1400-wide reference (В-316). The digits
0 and 1 denote foot and top. J/K are the frosted entry, P the pier in 203,
S/T and U/V the two opaque doors. In 316 L/R are the glass sides, H the
folding wall joint, M/N and P/Q the window return. These checks do not
establish what is beyond any closed door or confirm a neighbouring label.
"""

from bundle import angular_fit, ray, rotation
import numpy as np

Q = dict(
    width=(8.4, 1),
    depth=(5.3, 1),
    height=(2.88, 0.17),
    door=(2.08, 0.06),
    high=(2.28, 0.17),
    span=(1.34, 0.3),
    center=(1.6, 0.6),
    side=(0.66, 0.25),
    rear=(3, 0.5),
    leaf=(0.86, 0.08),
    pier=(4.3, 0.7),
    proj=(0.31, 0.1),
)


def model(width, depth, height, door, high, span, center, side, rear, leaf, pier, proj):
    pts = {}

    def post(n, x, z, h=None):
        pts[n + "0"] = (x, z, 0)
        pts[n + "1"] = (x, z, h or height)

    post("A", 0, 0)
    post("B", width, 0)
    post("C", width, depth)
    post("D", 0, depth)
    post("P", pier, proj)
    post("J", center - span / 2, 0, high)
    post("K", center + span / 2, 0, high)
    post("S", width, side - leaf / 2, door)
    post("T", width, side + leaf / 2, door)
    post("U", rear + leaf / 2, depth, door)
    post("V", rear - leaf / 2, depth, door)
    return pts


marks203 = {
    106: [
        ("J0", 594, 621),
        ("J1", 587, 241),
        ("K0", 1006, 633),
        ("K1", 1011, 215),
        ("A1", 558, 157),
        ("B0", 1176, 427),
        ("C1", 1297, 331),
        ("D1", 133, 288),
        ("P0", 1150, 506),
        ("P1", 1152, 249),
        ("S1", 1181, 359),
        ("T1", 1212, 360),
        ("S0", 1180, 427),
        ("T0", 1210, 427),
        ("U1", 1414, 355),
        ("V1", 1464, 354),
    ],
    107: [
        ("J1", 766, 338),
        ("K1", 824, 328),
        ("K0", 824, 477),
        ("A1", 761, 298),
        ("P0", 952, 518),
        ("P1", 953, 239),
        ("B1", 1254, 305),
        ("C1", 1456, 303),
        ("D1", 548, 296),
        ("S1", 1258, 355),
        ("T1", 1305, 354),
        ("U1", 346, 317),
        ("V1", 446, 329),
    ],
}
poses203 = {106: [1.32, 0.56, 1.56, -101], 107: [4.58, 2, 1.54, -156]}


def cast(pose, x, y, h=0, n=1500):
    r = rotation(pose[3:]) @ ray(x, y, n)
    return (pose[:2] + (h - pose[2]) * r[:2] / r[2]).round(2)


L = dict(
    width=(8.9, 0.45),
    depth=(8.55, 0.45),
    height=(3.05, 0.25),
    soffit=(2.65, 0.18),
    glass=(2.58, 0.15),
    door=(2.12, 0.06),
    offset=(3.165, 1),
    span=(1.34, 0.26),
    inset=(1.9, 0.55),
    right=(0.41, 0.2),
    panel=(4.45, 1.0),
    bay=(2.46, 0.65),
    post=(0.63, 0.18),
    side=(0.52, 0.2),
)


def lab(
    width,
    depth,
    height,
    soffit,
    glass,
    door,
    offset,
    span,
    inset,
    right,
    panel,
    bay,
    post,
    side,
):
    o = {}

    def pair(n, x, z, h=None):
        o[n + "1"] = (x, z, h or height)
        o[n + "0"] = (x, z, 0)

    pair("A", 0, 0)
    pair("B", width, 0)
    pair("C", width, depth)
    pair("D", 0, depth)
    pair("J", offset - span / 2, 0, door)
    pair("K", offset + span / 2, 0, door)
    pair("L", inset, 0, glass)
    pair("R", width - right, 0, glass)
    pair("H", panel, depth, soffit)
    pair("M", width, depth - bay, soffit)
    pair("N", width, depth - bay - post, soffit)
    pair("P", width - side, depth - bay, soffit)
    pair("Q", width - side, depth - bay - post, soffit)
    pair("S", 0, depth, soffit)
    pair("T", width, depth, soffit)
    return o


def frame(view, points):
    yaw, pitch, fov, side = view
    out = []
    for label, x, y in points:
        xx, b = ((np.array([x, y]) + 0.5) * 2 / side - 1) * np.tan(np.deg2rad(fov / 2))
        t = np.deg2rad(pitch)
        z = np.cos(t) + b * np.sin(t)
        az, el = np.arctan2(xx, z) + np.deg2rad(yaw), np.arctan2(
            np.sin(t) - b * np.cos(t), np.hypot(xx, z)
        )
        out.append(
            (label, ((az * 700 / np.pi + 700) % 1400) - 0.5, 349.5 - el * 700 / np.pi)
        )
    return out


marks316 = {
    76: frame(
        [150, -5, 93, 480],
        [
            ("J1", 179, 129),
            ("K1", 341, 129),
            ("J0", 182, 381),
            ("K0", 330, 382),
            ("L1", 43, 62),
            ("L0", 60, 379),
        ],
    )
    + frame(
        [-114, 2, 100, 480],
        [
            ("R1", 127, 192),
            ("R0", 120, 316),
            ("N1", 336, 212),
            ("Q1", 355, 203),
            ("M1", 377, 221),
        ],
    )
    + frame(
        [-36, 0, 85, 480],
        [
            ("H0", 204, 305),
            ("H1", 203, 205),
            ("S1", 359, 200),
            ("T1", 63, 210),
        ],
    ),
    77: frame(
        [138, 0, 103, 480],
        [
            ("J1", 200, 213),
            ("K1", 239, 213),
            ("J0", 200, 277),
            ("K0", 238, 278),
            ("L1", 170, 203),
            ("R1", 336, 203),
            ("A1", 135, 188),
        ],
    )
    + frame([-62, 0, 97, 480], [("H0", 172, 427), ("H1", 175, 121)])
    + frame([20, -7, 79, 480], [("S1", 216, 105), ("D0", 215, 330)]),
    81: frame(
        [118, 0, 78, 480],
        [
            ("A1", 155, 184),
            ("L1", 172, 196),
            ("R1", 391, 177),
            ("J1", 200, 213),
            ("K1", 241, 211),
        ],
    )
    + frame(
        [52, 2, 71, 480],
        [("H0", 137, 416), ("H1", 133, 146), ("S1", 202, 194), ("D0", 204, 335)],
    )
    + frame([-108, 0, 103, 480], [("T1", 353, 101)]),
    82: frame(
        [98, -2, 99, 480],
        [
            ("J1", 160, 203),
            ("K1", 183, 196),
            ("J0", 160, 291),
            ("K0", 185, 305),
            ("L1", 145, 191),
            ("A1", 132, 169),
            ("R1", 459, 34),
            ("R0", 455, 456),
        ],
    )
    + frame(
        [7, 0, 90, 480],
        [("H1", 166, 210), ("S1", 265, 223), ("Q0", 15, 380), ("Q1", 17, 165)],
    ),
}
poses316 = {
    76: [3.35, 2.1, 1.57, 122],
    77: [2.15, 6.8, 1.6, 120],
    81: [7.65, 7.44, 1.57, 123],
    82: [7.35, 2.1, 1.57, 132],
}

# Only unambiguous contacts. Skip the occluded foot in 106 and a duplicate
# mullion in 076. Seeds are weak metric priors, not readings of a tape.
samples203 = {
    106: [
        (
            0.75,
            [(70, 639), (288, 580), (75, 447), (1240, 454), (1279, 512), (1355, 581)],
        )
    ],
    107: [
        (
            0.75,
            [
                (50, 481),
                (195, 521),
                (295, 526),
                (460, 477),
                (792, 471),
                (949, 507),
                (1063, 511),
                (1207, 477),
            ],
        )
    ],
}
samples316 = {
    76: [
        (
            0,
            [
                (140, 535),
                (257, 552),
                (416, 491),
                (433, 481),
                (604, 484),
                (641, 572),
                (810, 530),
                (913, 548),
                (996, 568),
                (1176, 484),
                (488, 448),
                (523, 414),
            ],
        ),
        (
            0.75,
            [
                (274, 479),
                (405, 451),
                (418, 446),
                (456, 429),
                (610, 455),
                (637, 512),
                (804, 451),
                (984, 499),
                (1175, 423),
            ],
        ),
    ],
    77: [
        (
            0,
            [(730, 494), (892, 492), (943, 558), (1078, 497), (1150, 480), (1180, 459)],
        ),
        (
            0.75,
            [
                (2, 475),
                (70, 498),
                (272, 479),
                (294, 477),
                (918, 453),
                (946, 497),
                (1073, 454),
                (1333, 471),
                (1272, 409),
            ],
        ),
    ],
    81: [
        (0, [(357, 576), (811, 546), (846, 590), (1075, 563), (1210, 439)]),
        (0.75, [(856, 524), (1098, 480), (1096, 456), (1060, 464), (1141, 413)]),
    ],
    82: [
        (0, [(510, 472), (553, 478), (672, 481), (697, 509), (879, 552), (998, 558)]),
        (
            0.75,
            [(645, 419), (704, 452), (866, 477), (1000, 490), (621, 400), (603, 394)],
        ),
    ],
}


def report(label, priors, poses, marks, shape, width, samples):
    p, c, errors = angular_fit(priors, poses, marks, shape, width=width)
    angles = np.concatenate(list(errors.values()))
    print(
        label,
        len(angles),
        "controls, median / max (degrees)",
        np.round([np.median(angles), np.max(angles)], 3),
    )
    print({k: round(float(n), 3) for k, n in p.items()})
    for key, rows in samples.items():
        for h, points in rows:
            print(
                key,
                h,
                np.array([cast(c[key], x, y, h, width) for x, y in points]).tolist(),
            )


if __name__ == "__main__":
    report("В-203", Q, poses203, marks203, model, 1500, samples203)
    report("В-316", L, poses316, marks316, lab, 1400, samples316)
