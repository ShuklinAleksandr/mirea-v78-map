"""Estimate the *local* layout of the situation room from MIREA 251–256.

This does not locate the building or create a door. Read
docs/vr-audit/situation-centre.md for the independent plan references.
(x, y) observations use equirectangular 1400 × 700 previews, zero-based
from top left. Local coordinates are (across, towards windows, height)
from the left corner of the video wall as seen by a seated participant.
Lengths get their scale from loose priors (mean, std.dev) in metres.
The last digit is for comparing fits, not for construction or surveying.

A B C D are the room corners, J K door jambs, L R screen wall returns,
G H display corners, F the side wall break. Sw, Se and End are the ends
of sills. W E are mullions on the column axes. P Q denote columns with
corners a..d. M N are ends of the desk, r on its rear edge. 1 = upper point.
"""

import argparse
import numpy as np
from bundle import angular_fit, ray
from rotation import rotation

Q = dict(
    width=(17, 4),
    depth=(11, 3),
    leaf=(1.45, 0.25),
    doorheight=(2.12, 0.10),
    doorx=(1.64, 0.8),
    returnx=(2.57, 0.8),
    north=(0.63, 0.37),
    east=(2.31, 0.91),
    screen=(8.5, 2.1),
    screenw=(6.1, 1.3),
    top=(3.17, 0.37),
    bottom=(0.8, 0.22),
    pier=(0.55, 0.09),
    gap=(5.6, 1.2),
    cx=(8.6, 1.7),
    cz=(5.7, 1.4),
    capital=(3.03, 0.31),
    sill=(0.86, 0.11),
    stop=(0.45, 0.25),
    proj=(-0.24, 0.21),
    side_break=(5.5, 0.9),
    deskx=(8.62, 1.1),
    deskz=(4.79, 0.9),
    deskw=(6.8, 1.6),
    deskd=(0.85, 0.26),
    deskh=(0.76, 0.05),
)


def model(
    width,
    depth,
    leaf,
    doorheight,
    doorx,
    returnx,
    north,
    east,
    screen,
    screenw,
    top,
    bottom,
    pier,
    gap,
    cx,
    cz,
    capital,
    sill,
    stop,
    proj,
    side_break,
    deskx,
    deskz,
    deskw,
    deskd,
    deskh,
):
    pts = {}

    def post(n, x, z, y=0, h=None):
        pts[n] = (x, z, y)
        if h is not None:
            pts[n + "1"] = (x, z, h)

    post("J", doorx - leaf / 2, 0, 0, doorheight)
    post("K", doorx + leaf / 2, 0, 0, doorheight)
    post("A", 0, 0)
    post("B", width, 0)
    post("C", width, depth)
    post("D", -proj, depth)
    post("L", returnx, north)
    post("R", width - east, north)
    post("G", screen - screenw / 2, north, bottom, top)
    post("H", screen + screenw / 2, north, bottom, top)
    post("F", 0, side_break)
    post("Sw", -proj, depth, sill)
    post("Se", width, depth, sill)
    post("End", -proj, side_break + stop, sill)
    post("W", cx - gap / 2, depth, sill)
    post("E", cx + gap / 2, depth, sill)
    for name, x in (("P", cx - gap / 2), ("Q", cx + gap / 2)):
        for k, s, t in [
            ("", 0, 0),
            ("a", -1, -1),
            ("b", 1, -1),
            ("c", 1, 1),
            ("d", -1, 1),
        ]:
            post(name + k, x + s * pier / 2, cz + t * pier / 2, 0, capital)
    for name, x in (("M", deskx - deskw / 2), ("N", deskx + deskw / 2)):
        post(name, x, deskz - deskd / 2, 0, deskh)
        post(name + "r", x, deskz + deskd / 2, 0, deskh)
    return pts


cams = {
    251: [1.6, 3.8, 1.56, 65],
    252: [8.6, 3.0, 1.56, 64],
    253: [12.77, 5.25, 1.56, -127],
    254: [12, 10.22, 1.56, -157],
    255: [8.8, 9, 1.56, -54],
    256: [3.7, 8.35, 1.56, 110],
}
marks = {
    251: [
        ("J", 57, 436),
        ("J1", 57, 326),
        ("K", 138, 439),
        ("K1", 138, 326),
        ("L", 174, 451),
        ("R", 395, 374),
        ("G", 285, 385),
        ("G1", 285, 262),
        ("H", 384, 364),
        ("H1", 384, 309),
        ("D", 835, 400),
        ("F", 921, 478),
        ("A", 21, 434),
        ("Pb", 526, 425),
        ("Pa", 534, 431),
        ("Sw", 835, 374),
        ("End", 906, 399),
        ("W", 678, 365),
        ("Pd", 552, 428),
        ("Pa1", 526, 275),
        ("Pd1", 552, 278),
        ("M", 410, 421),
        ("M1", 410, 389),
        ("Mr", 437, 429),
        ("Mr1", 437, 393),
    ],
    252: [
        ("L", 1234, 405),
        ("R", 368, 399),
        ("G", 1278, 388),
        ("G1", 1278, 258),
        ("H", 323, 386),
        ("H1", 323, 253),
        ("B", 377, 385),
        ("A", 1227, 389),
        ("F", 1070, 391),
        ("W", 880, 369),
        ("E", 724, 369),
        ("P1", 998, 264),
        ("Q1", 605, 262),
        ("M", 1155, 493),
        ("M1", 1155, 434),
        ("N", 442, 489),
        ("N1", 442, 433),
    ],
    253: [
        ("L", 560, 384),
        ("R", 915, 425),
        ("G", 587, 372),
        ("G1", 587, 303),
        ("H", 800, 393),
        ("H1", 800, 258),
        ("B", 988, 405),
        ("Qc", 304, 551),
        ("Qb", 374, 573),
        ("Qa", 401, 541),
        ("E", 165, 366),
    ],
    254: [
        ("R", 1040, 389),
        ("G", 832, 365),
        ("G1", 832, 307),
        ("H", 983, 374),
        ("H1", 983, 301),
        ("Qc", 958, 441),
        ("Qd", 932, 438),
        ("Q1", 946, 273),
        ("E", 380, 447),
        ("W", 588, 372),
        ("Sw", 609, 363),
        ("End", 697, 363),
        ("K", 800, 373),
        ("F", 700, 375),
        ("C", 1397, 419),
    ],
    255: [
        ("L", 403, 376),
        ("R", 708, 386),
        ("G", 453, 366),
        ("G1", 453, 293),
        ("H", 659, 371),
        ("H1", 659, 296),
        ("Sw", 118, 371),
        ("End", 249, 367),
        ("Se", 981, 377),
        ("E", 1075, 391),
        ("W", 19, 383),
        ("D", 119, 383),
        ("C", 980, 398),
        ("P1", 346, 243),
        ("Q1", 769, 249),
    ],
    256: [
        ("J", 1208, 388),
        ("J1", 1208, 337),
        ("K", 1243, 389),
        ("K1", 1243, 337),
        ("L", 1253, 395),
        ("G", 1321, 370),
        ("G1", 1321, 293),
        ("F", 1067, 438),
        ("W", 398, 393),
        ("E", 287, 373),
        ("Sw", 741, 387),
        ("End", 1045, 389),
        ("A", 1192, 387),
        ("C", 261, 369),
        ("P1", 34, 258),
    ],
}


def fit(points):
    return angular_fit(Q, cams, points, model, width=1400)


def summary(errors):
    return " / ".join(f"{e:.2f}°" for e in np.percentile(errors, [50, 90, 100]))


def stress():
    # Keep every camera constrained and score each held-out observation
    # once. Do not initialize any run from parameters fitted to all rays.
    estimates = []
    errors = []
    for k in range(8):
        training = {
            i: [t for j, t in enumerate(rows) if j % 8 != k]
            for i, rows in marks.items()
        }
        params, poses, _ = fit(training)
        estimates.append(params)
        points = model(**params)
        for i, cam in poses.items():
            for name, x, y in marks[i][k::8]:
                d = points[name] - cam[:3]
                predicted = d / np.linalg.norm(d)
                observed = rotation(cam[3:]) @ ray(x, y, 1400)
                errors.append(
                    np.degrees(np.arccos(np.clip(predicted @ observed, -1, 1)))
                )
    print(f"Held out {len(errors)} rays. Median / p90 / max", summary(errors))
    for key in ("width", "depth", "gap", "cx", "cz", "doorx", "screenw"):
        a = [p[key] for p in estimates]
        print(f"{key} range {min(a):.3f} .. {max(a):.3f} m")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--stress", action="store_true", help="eight fits, omitting every eighth ray"
    )
    args = parser.parse_args()
    params, poses, errors = fit(marks)
    print({k: round(float(n), 3) for k, n in params.items()})
    for i, values in errors.items():
        print(i, "pose", poses[i].round(2), "median / p90 / max", summary(values))
    all_rays = np.concatenate(list(errors.values()))
    print(f"Fitted {len(all_rays)} rays. Median / p90 / max", summary(all_rays))
    if len(all_rays) != 98 or not (np.median(all_rays) < 0.6 and max(all_rays) < 5):
        raise SystemExit("Check observations against the original panoramas.")
    if args.stress:
        stress()
