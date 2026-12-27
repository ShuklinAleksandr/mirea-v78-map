"""Identify the approach to Б3 from scene 004. Local X to the right
when facing the stair, Z back toward А. Approximate, single station.
Samples on an object from a different projection check pixel selection,
not the independence of two views. A group of leaves is wider than its
Pulse point portal. Only the centre of the frame is used as a control.
"""

import json
import argparse
from source import ROOT, REPORT, read
from floor_fit import plane, world
from scipy.optimize import least_squares
import numpy as np

views = [
    ([-24, -14, 98, 720], [[298, 388], [410, 388], [525, 388], [206, 429], [272, 428]]),
    ([119, -12, 88, 696], [[288, 409], [338, 388], [389, 364], [198, 452], [57, 516]]),
    ([173, -13, 84, 680], [[284, 387], [349, 380], [264, 357], [145, 343], [48, 347]]),
    ([-124, -12, 91, 668], [[99, 368], [163, 372], [287, 382], [393, 386]]),
    (
        [-62, -12, 85, 632],
        [
            [374, 386],
            [441, 399],
            [216, 373],
            [375, 406],
            [260, 370],
            [303, 380],
            [343, 371],
        ],
    ),
]
views += [
    ([-159, -10, 54, 621], [[291, 357], [377, 378], [198, 335]]),
    ([166, -20, 60, 605], [[287, 303], [373, 292], [257, 259]]),
    ([100, -12, 69, 604], [[369, 378], [432, 355]]),
    (
        [-69, -23, 76, 576],
        [
            [397, 298],
            [462, 310],
            [224, 273],
            [396, 319],
            [274, 274],
            [318, 287],
            [359, 271],
        ],
    ),
]

rays = [plane(*v) for v in views]
# A: threshold, split between leaves, wall and mirror feet.
# B: left door, return and wall bases. C: pier, stair threshold.
# D: opposite doorway and wall. E: mirror, railing and exhibit base.
# F–J: other projections of both doors, pier, railing and base.


def survey():
    floor = read(ROOT / "public/data/campuses/v-78/v-78-floor2.json")
    assert (
        floor["source"]["svgSha256"]
        == "e8e8a7a002e4370f6213b041fadc92d7244dfc3acf9eee12d6f49c78d3adb828"
    )
    doors = {int(d["id"].split("-")[-1]): d for d in floor["doors"]}
    origin = np.array([168.949259062, -10.58102621])
    u = np.array([0.9383863046, 0.3455881122])
    axes = np.array([u, [-u[1], u[0]]])

    def xy(p):
        return (np.array(p) - origin) @ axes.T

    def centre(i):
        d = doors[i]
        return xy([d["a"], d["b"]]).mean(axis=0)

    link, left, right, stair = map(centre, [421, 103, 110, 135])
    hall = xy(
        next(p for p in floor["polygons"] if p["id"] == "v-78-floor2-area-103")[
            "points"
        ]
    )

    def near(x, z):
        return hall[np.argmin(np.linalg.norm(hall - [x, z], axis=1))]

    mirror = (near(3.7, 18.3) + near(4.1, 18.3)) / 2
    corner = near(-0.23, 10.38)
    other = near(6.7, 10.6)

    def errors(q):
        a, b, c, d, e, *_ = [world(r, q) for r in rays]
        return np.r_[
            a[:3, 1] - link[1],
            b[[0, 1, 3, 4], 0] - left[0],
            d[:4, 0] - right[0],
            b[:2, 1].mean() - left[1],
            d[:2, 1].mean() - right[1],
            a[[0, 2], 0].mean() - link[0],
            b[2, 1] - corner[1],
            c[3:5].mean(axis=0) - stair,
            e[:2, 0].mean() - mirror[0],
        ]

    def solve(skip=None):
        result = least_squares(
            lambda q: errors(q) if skip is None else np.delete(errors(q), skip),
            [2.8, 14.57, 1.51, -109],
            loss="soft_l1",
            f_scale=0.26,
        )
        assert result.success
        return result.x

    def estimates(q):
        a, b, c, d, e, f, g, h, j = [world(r, q) for r in rays]
        return np.vstack([c[:2].mean(axis=0), c[2], e[2:4], e[4:].mean(axis=0)])

    q = solve()
    a, b, c, d, e, f, g, h, j = [world(r, q) for r in rays]
    repeats = np.linalg.norm(
        np.vstack([g - c[:3], j - e, f[:2] - d[:2], h - b[:2], a[3:] - e[:2]]), axis=1
    )
    err = np.abs(errors(q))
    withheld = [estimates(solve(i)) for i in range(len(err))]
    spread = np.max(np.linalg.norm(np.array(withheld) - estimates(q), axis=2), axis=0)

    def rnd(a):
        return np.round(a, 4).tolist()

    return dict(
        scene="mirea-004",
        photo="IMG_3217",
        floor=floor["id"],
        baseLayout="v78-Б-2-ЛК2",
        roomDoors=[103, 110],
        stairDoor=135,
        passageDoor=421,
        controls=views,
        cameraXZHeightYaw=rnd(q),
        residuals=rnd(err),
        repeatError=rnd(repeats),
        omittedCoordinateMaxShift=rnd(spread),
        noticeFront=rnd(c[:2]),
        noticeRearCorner=rnd(c[2]),
        mirrorFront=rnd(e[:2]),
        handrailPosts=rnd(e[2:4]),
        baseEdges=rnd(e[4:]),
        passageFrameAndSplit=rnd(a[:3]),
        oppositeCornerOffset=rnd(f[2] - other),
        sideDoorZDifference=rnd(b[:2, 1].mean() - d[:2, 1].mean()),
        doorDistancePlan=rnd(left[1] - right[1]),
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    report = survey()
    assert max(report["residuals"]) < 0.46 and max(report["repeatError"]) < 0.23
    assert max(report["omittedCoordinateMaxShift"]) < 0.18
    assert abs(report["sideDoorZDifference"] - report["doorDistancePlan"]) < 0.18
    # The adjoining corridor's corner is not a reliable control. Preserve the plan.
    assert -1.32 < report["oppositeCornerOffset"][1] < -0.93
    path = REPORT / "b-lobby-fit.json"
    if parser.parse_args().check:
        assert read(path) == json.loads(json.dumps(report))
    else:
        path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(
        "Б3 · nine crops, 18 constraints, worst holdout shift",
        max(report["omittedCoordinateMaxShift"]),
    )


if __name__ == "__main__":
    main()
