"""Two mirror-image returns in the Altair building, Вернадского 86с2.
Perspective views read from altair, at (yaw, pitch, HFOV, width). The
horizontal tread sequence below is directly visible from the lobby. Other
angles check which of the two runs reaches the upper hall. The complete
upper profile and the exit to the lower passage are not visible.
X towards the back wall, Y to the right as seen from the turnstiles.
Length scale regularized by the upper opening, not a measured dimension.
"""

from bundle import angular_fit
from d313_fit import image_ray
import numpy as np


def marks(views):
    groups = {}
    for n, frame, anchors in views:
        for name, pt in anchors.items():
            a, b, c = image_ray(pt, frame)
            groups.setdefault(n, []).append(
                (
                    name,
                    799.5 + np.arctan2(b, a) * 800 / np.pi,
                    399.5 - np.arcsin(c) * 800 / np.pi,
                    1600,
                )
            )
    return groups


right = [
    (
        16,
        [152, -18, 69, 800],
        {
            **{
                f"t{i}": p
                for i, p in enumerate(
                    [
                        (447, 640),
                        (439, 558),
                        (430, 490),
                        (425, 434),
                        (420, 385),
                        (415, 343),
                        (411, 307),
                        (407, 275),
                        (404, 247),
                        (402, 225),
                    ]
                )
            },
            "foot0": (230, 681),
            "foot1": (662, 666),
            "start0": (228, 648),
            "start1": (666, 632),
            "turn0": (299, 225),
            "turn1": (505, 225),
        },
    ),
    (
        16,
        [152, 0, 90, 800],
        {
            "turn0": (330, 407),
            "turn1": (473, 407),
            "first0": (264, 544),
            "first1": (609, 539),
            "last0": (330, 318),
            "last1": (470, 319),
        },
    ),
    (
        17,
        [52, -21, 94, 800],
        {
            "top0": (276, 517),
            "top1": (510, 502),
            "back0": (318, 352),
            "back1": (519, 350),
            "railBack0": (316, 296),
            "railBack1": (518, 294),
            "railEnd0": (233, 366),
            "railEnd1": (541, 372),
            "well0": (231, 513),
            "well1": (566, 583),
            "apron0": (332, 447),
            "apron1": (432, 446),
            "wall": (381, 448),
            "post0": (325, 493),
            "post1": (443, 488),
        },
    ),
    (
        1,
        [217, 9, 47, 735],
        {
            f"u{i}": p
            for i, p in enumerate(
                [
                    (277, 487),
                    (297, 466),
                    (319, 443),
                    (341, 420),
                    (364, 396),
                    (389, 372),
                    (413, 349),
                ]
            )
        },
    ),
]
left = [
    (
        44,
        [32, -10, 47, 800],
        {
            **{
                f"t{i}": p
                for i, p in enumerate(
                    [
                        (390, 555),
                        (394, 509),
                        (398, 466),
                        (402, 427),
                        (406, 392),
                        (408, 360),
                        (410, 330),
                        (412, 304),
                        (414, 280),
                        (416, 258),
                        (417, 235),
                    ]
                )
            },
            "foot0": (547, 587),
            "foot1": (222, 579),
            "start0": (549, 561),
            "start1": (222, 549),
            "turn0": (515, 235),
            "turn1": (311, 235),
        },
    ),
    (
        44,
        [32, 0, 67, 800],
        {
            "turn0": (480, 401),
            "turn1": (349, 401),
            "first0": (508, 486),
            "first1": (286, 491),
            "last0": (478, 324),
            "last1": (350, 325),
        },
    ),
    (
        45,
        [152, -6, 57, 712],
        {
            f"l{i+1}": p
            for i, p in enumerate(
                [
                    (541, 471),
                    (514, 456),
                    (485, 441),
                    (454, 424),
                    (420, 406),
                    (384, 383),
                    (346, 362),
                    (305, 338),
                    (252, 310),
                    (194, 278),
                ]
            )
        },
    ),
    (
        18,
        [56, -22, 91, 800],
        {
            "top0": (480, 438),
            "top1": (295, 443),
            "back0": (433, 325),
            "back1": (234, 330),
            "railBack0": (432, 276),
            "railBack1": (235, 278),
            "railEnd0": (504, 322),
            "railEnd1": (280, 330),
            "well0": (516, 429),
            "well1": (276, 476),
            "apron0": (419, 410),
            "apron1": (338, 411),
            "wall": (375, 409),
            "post0": (423, 437),
            "post1": (326, 440),
        },
    ),
]
poses = {
    16: [-1.76, 0.59, 1.58, -152],
    17: [-2.66, -0.81, 4.92, -52],
    44: [-3.1, -0.72, 1.59, -32],
    18: [-3.2, 0.98, 4.95, -56],
    1: [-2.4, -4.58, 1.57, -177],
    45: [2.04, -3.22, 1.59, -41],
}
priors = dict(
    w=(1.44, 0.084),
    run=(2.65, 0.3),
    mid=(1.61, 0.17),
    rise=(3.34, 0.24),
    landing=(1.38, 0.21),
    step=(0.34, 0.22),
    rail=(0.92, 0.1),
    rim=(0.24, 0.15),
    near=(0.1, 0.12),
)


def solve(side, verbose=False):
    photos = right if side > 0 else left
    n = 10 if side > 0 else 11

    def model(w, run, mid, rise, landing, step, rail, rim, near):
        d = run + landing
        points = {"wall": (d, -side * w * 0.5, mid)}
        for j in [0, 1]:
            y = side * w * j
            u = side * w * (j - 1)
            b = side * (w + rim) * (2 * j - 1)
            z = side * (w + rim) * (j - 1)
            p = side * ((w - 0.114) * j + 0.057)
            points.update(
                {
                    f"foot{j}": (0, y, 0),
                    f"start{j}": (0, y, mid / n),
                    f"turn{j}": (run, y, mid),
                    f"first{j}": (near, p, rail + mid / n),
                    f"last{j}": (run, p, rail + mid),
                    f"top{j}": (step, u, rise),
                    f"apron{j}": (d, u, mid),
                    f"post{j}": (run, p - side * w, mid),
                    f"back{j}": (d, b, rise),
                    f"railBack{j}": (d, b, rise + rail),
                    f"well{j}": (step - j * (0.53 if side > 0 else 0.38), z, rise),
                    f"railEnd{j}": (step, z, rise + rail),
                }
            )
        for i in range(n):
            x = run * i / (n - 1)
            h = mid * (i + 1) / n
            points[f"t{i}"] = (x, side * w * 0.5, h)
            points[f"l{i}"] = (x, side * w, h)
        # Partial profile from the side in scene 001.
        for i in range(7):
            points[f"u{i}"] = (
                run - (run - step) * i / 10,
                -side * w,
                mid + (rise - mid) * (i + 1) / 11,
            )
        return points

    ctrl = marks(photos)
    p, cams, angles = angular_fit(
        priors,
        {i: poses[i] for i in ctrl},
        ctrl,
        model,
        noise=0.009,
        platforms={17: "rise", 18: "rise"},
    )
    if verbose:
        print({k: round(float(v), 3) for k, v in p.items()})
        for i, err in angles.items():
            print(
                i,
                cams[i].round(2),
                *[
                    key + ":" + str(round(float(d), 1))
                    for (key, *_), d in zip(ctrl[i], err)
                    if d > 1.2
                ],
            )
    a = np.concatenate(list(angles.values()))
    print(
        "right" if side > 0 else "left",
        len(a),
        np.percentile(a, [50, 90, 100]).round(3),
    )
    return p, a


if __name__ == "__main__":
    for side in [1, -1]:
        solve(side, True)
