"""А-154. Bearings to extraction skirts, cabinets and lighting in six
spheres (1600 × 800 pixel sampling). X increases from entrance wall to
windows. D increases towards the blue rollers against the end wall.
The two near-identical presses under the hoods front and far have
independent gauges clk and clock. Do not solve them as a single point.
Desk and lamp positions only. No exterior opening or precise dimension.
"""

from bundle import angular_fit
import numpy as np

frames = [
    (
        204,
        dict(
            fuse=(406, 413),
            door=(501, 368),
            roller=(1597, 387),
            drum=(151, 380),
            press=(773, 329),
            small=(810, 375),
            cabinet=(885, 329),
            front=(1000, 394),
            hood=(1031, 386),
            far=(1031, 396),
            mix=(1117, 388),
            window=(1415, 387),
            east=(1285, 387),
            a=(1050, 371),
            b=(1087, 371),
            c=(1117, 371),
            d=(1152, 371),
        ),
    ),
    (
        205,
        dict(
            roller=(173, 397),
            drum=(261, 397),
            press=(375, 386),
            small=(430, 395),
            front=(519, 389),
            clk=(628, 413),
            hood=(869, 361),
            far=(967, 392),
            blue=(1011, 392),
            mix=(1154, 381),
            window=(90, 393),
            east=(1541, 386),
            da=(333, 343),
            db=(267, 343),
            dc=(212, 344),
            dd=(172, 346),
            a=(1029, 351),
            b=(1096, 351),
            c=(1150, 351),
            d=(1207, 356),
        ),
    ),
    (
        206,
        dict(
            drum=(278, 398),
            press=(346, 393),
            small=(369, 398),
            far=(659, 387),
            clock=(748, 408),
            hood=(449, 369),
            blue=(920, 394),
            mix=(1280, 348),
            da=(325, 362),
            db=(283, 362),
            dc=(248, 362),
            dd=(213, 362),
        ),
    ),
    (
        207,
        dict(
            roller=(269, 397),
            east=(191, 390),
            far=(672, 394),
            clock=(711, 406),
            hood=(546, 385),
            blue=(821, 393),
            mix=(915, 349),
            window=(235, 397),
            da=(366, 362),
            db=(327, 362),
            dc=(294, 362),
            dd=(252, 362),
        ),
    ),
    (
        208,
        dict(
            roller=(286, 395),
            drum=(396, 396),
            fuse=(449, 414),
            door=(487, 388),
            press=(541, 387),
            small=(586, 395),
            cabinet=(627, 359),
            front=(709, 395),
            hood=(826, 386),
            far=(891, 395),
            mix=(1021, 384),
            window=(193, 387),
            east=(1350, 343),
            da=(450, 340),
            db=(393, 331),
            dc=(336, 326),
            dd=(253, 324),
        ),
    ),
    (
        209,
        dict(
            roller=(242, 369),
            drum=(531, 390),
            door=(601, 381),
            press=(726, 381),
            small=(759, 390),
            cabinet=(799, 360),
            front=(890, 394),
            hood=(940, 391),
            far=(966, 395),
            blue=(992, 395),
            mix=(1059, 386),
            window=(1301, 372),
            east=(1181, 383),
            da=(578, 306),
            a=(1040, 372),
            b=(1074, 372),
            c=(1107, 376),
        ),
    ),
]
oP = {
    "W": (9.8, 1.3),
    "D": (17.5, 2.1),
    "cl": (1.38, 0.29),
    "light": (2.94, 0.34),
    "from_end": (1.1, 0.59),
    "start": (1.1, 0.74),
    "from_side": (1.15, 0.56),
    "doorZ": (1.33, 0.46),
    "dh": (2.15, 0.095),
    "boxX": (1, 0.51),
    "boxH": (1.56, 0.32),
    "along": (0.78, 0.28),
    "cabZ": (5.3, 0.96),
    "cabH": (2.2, 0.24),
}
spots = {
    "drum": (-2.2, 1.1),
    "roller": (2.0, 1.2),
    "press": (-3.9, 3.8),
    "small": (-4.2, 5.2),
    "front": (-3.75, 8.75),
    "hood": (-4.0, 11.1),
    "far": (-3.7, 11.8),
    "blue": (-3.9, 15.2),
    "mix": (1.67, 15.0),
    "window": (3.66, 4.14),
    "east": (3.79, 7),
}
for k, (x, z) in spots.items():
    oP[k + "X"] = (x, 1.08)
    oP[k + "D"] = (z, 1.46)
    oP[k + "H"] = (1.87, 0.17)


def hall(
    W,
    D,
    cl,
    light,
    from_end,
    start,
    from_side,
    doorZ,
    dh,
    boxX,
    boxH,
    along,
    cabZ,
    cabH,
    **args
):
    l, r = -W / 2, W / 2
    keys = {
        "door": [l, D - doorZ, dh],
        "fuse": [l + boxX, D, boxH],
        "clk": [args["frontX"], D - args["frontD"] - 0.81, cl],
        "clock": [args["farX"], D - args["farD"] - 0.81, cl],
        "cabinet": [l + along, D - cabZ, cabH],
    }
    for i, k in enumerate("abcd"):
        x = l + from_side + i / 3 * (W - 2 * from_side)
        keys[k] = [x, start, light]
        keys["d" + k] = [x, D - from_end, light]
    for k in spots:
        keys[k] = [args[k + "X"], D - args[k + "D"], args[k + "H"]]
    return keys


oM = {i: [(k, *v) for k, v in points.items()] for i, points in frames}
oC = {
    204: [-1.6, 14, 1.58, 209],
    205: [-1.9, 9, 1.6, 210],
    206: [-1.98, 3.4, 1.55, 210],
    207: [2.3, 3.6, 1.55, 213],
    208: [2, 8, 1.55, 213],
    209: [2, 14.4, 1.55, 210],
}


def solve(include=True):
    # At the remote end the strips overlap the transverse duct.
    marks = {
        n: [q for q in points if include or q[0] not in ("a", "b", "c", "d")]
        for n, points in oM.items()
    }
    return angular_fit(oP, oC, marks, hall, width=1600)


if __name__ == "__main__":
    for include in [True, False]:
        p, cams, errors = solve(include)
        print("remote corners", include)
        for i, e in errors.items():
            print(i, "median", round(float(np.median(e)), 2), "max", round(max(e), 2))
        print(
            sum(len(e) for e in errors.values()),
            np.percentile(np.concatenate(list(errors.values())), [50, 90, 95, 100]),
        )
        print("Relative to room width from centreline, depth from door end")
        for k in spots:
            print(k, np.round([p[k + "X"] / p["W"], p[k + "D"] / p["D"]], 3))
