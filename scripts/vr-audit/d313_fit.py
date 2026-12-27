"""Register the glass partition, outer entry and computer rows of Д-313.

Replicate the perspective views with views.py (mirea, 286, 287, 288).
All square controls are column, row pairs at the original perspective size.
Equirectangular controls use pixel centres of a 1600x800 sample of the same
sphere. No local panorama or access token is needed to reproduce this fit.

A and B are the corners of the window wall, C is beside the flags. From the
short wall, the glass follows P-H-R-J. G is the far jamb on the diagonal
starting at H. T and U are the corridor jambs, L/Q/M the blue ceiling beam.
Indices 0,1,2 mark floor, door head and suspended ceiling. For each pose fit
origin and three angles independently. Points on the foreground door leaf,
hidden corners and the corridor side of the glass have not been treated as
measured controls. Absolute scale and mild skew come from the two joined
room outlines. Soft constraints on heights and proportions only regularize
a visual reconstruction. No fitted dimension is a physical measurement.
"""

from __future__ import annotations
import argparse
import json
from source import ROOT, REPORT, read

# D-313. Lower-case pixel y is from the top of the selected square view.
import numpy as np
from scipy.optimize import least_squares

# CORRIDOR wall door (T U), wall corners (A B C), diagonal (H G R),
# side panels (P to H, R to J), opening edge beam (L Q M).
frames = [
    (
        0,
        (-20, -10, 120, 730),
        dict(T0=(307, 625), U0=(519, 591), T1=(277, 175), U1=(578, 190)),
    ),
    (
        0,
        (-142, -5, 96, 696),
        dict(A2=(226, 278), H0=(291, 400), R0=(371, 597), R2=(379, 84)),
    ),
    (0, (36, -1, 83, 584), dict(U1=(207, 140), C2=(389, 191))),
    (0, (93, 0, 102, 720), dict(B2=(518, 303))),
    (
        1,
        (4, -7, 112, 696),
        dict(
            P0=(198, 458),
            P2=(174, 191),
            H0=(244, 539),
            H2=(212, 101),
            G0=(353, 545),
            G2=(365, 89),
        ),
    ),
    (
        1,
        (100, 0, 72, 689),
        dict(
            R0=(126, 546),
            R2=(126, 177),
            T0=(179, 461),
            U0=(256, 448),
            T1=(178, 293),
            U1=(257, 299),
            C2=(398, 279),
        ),
    ),
    (1, (141, 0, 85, 632), dict(B2=(421, 257))),
    (1, (-103, 0, 85, 592), dict(A2=(420, 186))),
    (
        2,
        (-151, 2, 70, 684),
        dict(T1=(329, 320), U1=(415, 317), M2=(301, 272), J2=(251, 281), R2=(166, 271)),
    ),
    (
        2,
        (157, 3, 68, 680),
        dict(A2=(151, 301), H2=(327, 290), G2=(367, 284), R2=(656, 250)),
    ),
    (2, (17, -4, 102, 696), dict(B2=(410, 151), B0=(415, 513))),
]
# Extra points from a rectilinear grid in the original equirectangular view.
eq = [
    dict(J2=(416, 254), J0=(416, 581), M2=(518, 193), Q2=(1515, 356)),
    dict(L2=(44, 304)),
    dict(C2=(304, 353), C0=(302, 470), Q2=(1342, 328)),
]


def image_ray(uv, frame):
    if frame is None:
        yaw, el = (uv[0] - 799.5) * np.pi / 800, (399.5 - uv[1]) * np.pi / 800
    else:
        y, p, fov, s = frame
        x, b = ((np.array(uv) + 0.5) * 2 / s - 1) * np.tan(np.deg2rad(fov / 2))
        t = np.deg2rad(p)
        z = np.cos(t) + b * np.sin(t)
        yaw, el = np.arctan2(x, z) + np.deg2rad(y), np.arctan2(
            np.sin(t) - b * np.cos(t), np.hypot(x, z)
        )
    return np.array([np.cos(yaw) * np.cos(el), np.sin(yaw) * np.cos(el), np.sin(el)])


def rotation(angles):
    y, p, r = np.deg2rad(angles)
    c, s = np.cos(y), np.sin(y)
    cp, sp = np.cos(p), np.sin(p)
    cr, sr = np.cos(r), np.sin(r)
    return (
        np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
        @ np.array([[cp, 0, -sp], [0, 1, 0], [sp, 0, cp]])
        @ np.array([[1, 0, 0], [0, cr, -sr], [0, sr, cr]])
    )


def model(v):
    W, Z, P, Hx, Hz, Rx, Rz, Jx, Gw, Dx, Dw, Bi, Bo, roof, door, drop = v[:16]
    room = dict(
        A=(0.075, Z),
        B=(W, Z),
        C=(W - 0.16, 0),
        P=(0.048, P),
        H=(Hx, Hz),
        R=(Rx, Rz),
        J=(Jx, 0.018),
        T=(Dx - Dw / 2, 0.016),
        U=(Dx + Dw / 2, 0.016),
        M=(Bo, 0.015),
        L=(Bi, Z),
        Q=(Bo, Z),
    )
    room["G"] = np.array(room["H"]) + (np.array(room["R"]) - room["H"]) * Gw
    return {
        name + str(i): [*p, d]
        for name, p in room.items()
        for i, d in enumerate([0, door, roof - (drop if name == "J" else 0)])
    }


rays = [
    [
        (k, image_ray(val, f))
        for ii, f, cs in frames + [(j, None, obs) for j, obs in enumerate(eq)]
        if ii == i
        for k, val in cs.items()
    ]
    for i in range(3)
]
priors = {
    0: (11.82, 0.095),
    1: (8.43, 0.09),
    7: (5.12, 0.7),
    8: (0.20, 0.04),
    9: (6.46, 0.3),
    10: (1.24, 0.23),
    12: (5.65, 1.0),
    13: (3.05, 0.26),
    14: (2.2, 0.19),
    15: (0.19, 0.12),
}


def residual(v, skip=None):
    pts = model(v)
    data = []
    for i, rs in enumerate(rays):
        if skip == i:
            continue
        cam = v[16 + i * 6 : 22 + i * 6]
        truth = np.array([pts[name] for name, r in rs]) - cam[:3]
        truth /= np.linalg.norm(truth, axis=1)[:, None]
        fit = np.array([r for k, r in rs]) @ rotation(cam[3:]).T
        dist = truth - fit
        data += list(dist.flatten() / 0.009)
        data += [cam[4] / 1.3, cam[5] / 1.3, (cam[2] - 1.56) / 0.24]
    data += [(v[j] - x) / s for j, (x, s) in priors.items()]
    return np.array(
        data
        + [
            (v[7] - v[5]) / 0.08,
            (v[12] - v[11] - 0.84) / 0.27,
            (v[5] - v[11]) / 0.15,
            (v[2] - v[4]) / 0.1,
        ]
    )


v0 = [
    11.82,
    8.43,
    5.1,
    1.48,
    5.14,
    5.2,
    1.67,
    5.18,
    0.2,
    7.3,
    1.35,
    5.34,
    6.12,
    3,
    2.2,
    0.15,
    6.91,
    1,
    1.65,
    -64.5,
    0,
    0,
    3.2,
    5.69,
    1.65,
    -139,
    0,
    0,
    10.5,
    6.13,
    1.66,
    30.57,
    0,
    0,
]
out = least_squares(residual, v0, loss="soft_l1")
v = out.x


def tri(i, fi, ps, j, fj, qs):
    def xyz(k, f, pts):
        cam = v[16 + k * 6 : 22 + k * 6]
        return cam[:3], np.array([rotation(cam[3:]) @ image_ray(p, f) for p in pts])

    c1, r1 = xyz(i, fi, ps)
    c2, r2 = xyz(j, fj, qs)
    new = []
    for a, b in zip(r1, r2):
        t0, t1 = np.linalg.lstsq(np.stack([a, -b], axis=1), c2 - c1, rcond=None)[0]
        p = c1 + a * t0
        q = c2 + b * t1
        new.append([*((p + q) / 2), np.linalg.norm(p - q)])
    return np.array(new)


front = [135, -11, 75, 772]
back = [179, -17, 105, 740]
ps = [
    [
        [196, 339],
        [236, 340],
        [284, 343],
        [333, 347],
        [391, 349],
        [449, 354],
        [514, 362],
        [591, 368],
    ],
    [
        [67, 352],
        [106, 356],
        [155, 361],
        [208, 368],
        [272, 374],
        [344, 384],
        [425, 403],
        [536, 416],
    ],
]
qs = [
    [
        [712, 379],
        [633, 387],
        [554, 395],
        [473, 394],
        [366, 397],
        [254, 401],
        [152, 395],
        [43, 397],
    ],
    [
        [557, 341],
        [517, 338],
        [464, 338],
        [410, 338],
        [355, 339],
        [299, 338],
        [245, 338],
        [192, 338],
    ],
]
left = [115, -11, 94, 776]
ql = [
    [
        [237, 395],
        [312, 388],
        [379, 380],
        [433, 378],
        [483, 373],
        [521, 368],
        [571, 367],
        [600, 366],
    ],
    [[256, 468], [390, 446], [504, 431], [579, 418], [637, 408], [688, 399]],
]
three = [
    [176, 281],
    [206, 291],
    [244, 301],
    [300, 318],
    [366, 349],
    [484, 383],
    [676, 438],
]
rear = [
    [650, 352],
    [553, 349],
    [463, 345],
    [380, 344],
    [306, 341],
    [235, 338],
    [167, 337],
    [92, 335],
]
rearPose = [161, -8, 59, 708]
far = [125, -26, 105, 711]
side = [177, -16, 82, 650]
last = [[182, 425], [356, 398], [503, 377]]


def estimate():
    plan = read(ROOT / "public/data/campuses/v-78/v-78-floor2.json")
    assert (
        plan["source"]["svgSha256"]
        == "e8e8a7a002e4370f6213b041fadc92d7244dfc3acf9eee12d6f49c78d3adb828"
    )
    p, q = [
        next(p for p in plan["polygons"] if p["id"].endswith("--" + suffix))
        for suffix in ("a5r", "a5z")
    ]
    origin = q["points"][6]
    u = np.array(p["points"][8]) - origin
    u /= np.linalg.norm(u)

    def local(a):
        return (np.asarray(a) - origin) @ np.array([u, [-u[1], u[0]]]).T

    A, B, C = local(p["points"][6:9])
    door = next(d for d in plan["doors"] if d["id"].endswith("-door-309"))
    center = local(np.mean([door["a"], door["b"]], axis=0))
    assert (
        np.linalg.norm(center - [6.46, 0.015]) < 0.01
        and abs(B[0] - 11.82) < 0.05
        and abs(B[1] - 8.43) < 0.01
    )
    # The room scale is a property of the map. Omitting a camera tests
    # sensitivity to the remaining controls, not true confidence intervals.
    omitted = []
    for skip in range(3):
        fits = least_squares(lambda x: residual(x, skip=skip), v, loss="soft_l1")
        a = fits.x
        omitted.append(
            dict(
                omit=f"mirea-{286+skip}",
                doorX=round(float(a[9]), 2),
                H=a[3:5].round(2).tolist(),
                R=a[5:7].round(2).tolist(),
            )
        )
    assert min(t["doorX"] for t in omitted) > center[0] + 0.72
    pts = model(v)
    errors = []
    for i, rs in enumerate(rays):
        cam = v[16 + i * 6 : 22 + i * 6]
        for k, r in rs:
            obs = rotation(cam[3:]) @ r
            aim = np.array(pts[k]) - cam[:3]
            angle = np.rad2deg(
                np.arccos(np.clip(obs @ (aim / np.linalg.norm(aim)), -1.0, 1.0))
            )
            errors.append(angle)
    assert max(errors) < 2.0 and np.median(errors) < 0.75
    # The screen casing and the front face have slightly different depths.
    # Fit centres to independent views, cross-check fourteen again from 286.
    sets = [tri(1, front, p, 2, back, q) for p, q in zip(ps, qs)]
    check = [tri(1, front, p, 0, left, q) for p, q in zip(ps, ql)]
    cross = np.concatenate(
        [
            np.linalg.norm(t[:, :2] - a[: len(t), :2], axis=1)
            for t, a in zip(check, sets)
        ]
    )
    part = tri(1, far, three, 2, rearPose, rear)
    end = tri(1, side, last, 2, rearPose, rear[-3:])
    assert np.max(np.abs(part[-2:, :2] - end[:2, :2])) < 0.04
    sets.append(np.vstack([part, end[-1:]]))
    assert max(t[:, 3].max() for t in sets) < 0.125 and max(cross) < 0.25
    rows = []
    for t in sets:
        xy = t[:, :2]
        avg = xy.mean(axis=0)
        axis = np.linalg.svd(xy - avg, full_matrices=False)[2][0]
        if axis[1] < 0:
            axis = -axis
        along = (xy - avg) @ axis
        fit = np.column_stack([np.ones(8), np.arange(8)])
        coef = np.linalg.lstsq(fit, along, rcond=None)[0]
        projected = avg + np.outer(fit @ coef, axis)
        rows.append(
            dict(
                points=xy.round(2).tolist(),
                center=avg.round(2).tolist(),
                direction=axis.round(3).tolist(),
                pitch=round(float(coef[1]), 3),
                maxRegularizationMetres=round(
                    float(np.max(np.linalg.norm(projected - xy, axis=1))), 2
                ),
            )
        )
    return dict(
        scenes=["mirea-286", "mirea-287", "mirea-288"],
        rooms=[p["id"], q["id"]],
        status="approximate-plan-registration-not-surveyed",
        frame=dict(
            origin=origin,
            axisU=u.round(8).tolist(),
            corners=[A.round(3).tolist(), B.round(3).tolist(), C.round(3).tolist()],
        ),
        doorCenterBefore=center.round(3).tolist(),
        doorCenterX=round(float(v[9]), 2),
        doorWidth=round(float(v[10]), 2),
        glass={k: np.array(pts[k + "0"][:2]).round(2).tolist() for k in "PHGRJ"},
        leaveOneViewOut=omitted,
        controls=len(errors),
        medianDegrees=round(float(np.median(errors)), 2),
        maxDegrees=round(float(max(errors)), 2),
        rows=rows,
        repeatScreenCount=len(cross),
        repeatScreenMaxShift=round(float(max(cross)), 2),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    cfg = parser.parse_args()
    data = estimate()
    outpath = REPORT / "d313-fit.json"
    if cfg.check:
        assert read(outpath) == data, "room control changed"
    else:
        outpath.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(
        data["controls"],
        data["medianDegrees"],
        data["glass"],
        data["doorCenterX"],
        data["repeatScreenMaxShift"],
    )
    for row in data["rows"]:
        print(
            row["center"],
            row["direction"],
            row["pitch"],
            row["maxRegularizationMetres"],
        )
