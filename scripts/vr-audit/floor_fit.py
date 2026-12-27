"""Ground plane fit from manually identified wall bases, not image widths.

Perspective coordinates match views.py. A level camera and a common floor are
assumptions. Fit translation, rotation AND scale to two perpendicular native
walls and independent thresholds. Check a third direction against the other
view. The spread covers the marked controls, not building or lens uncertainty.
No picture, downloaded file or fitted camera is required by the app.
"""

from __future__ import annotations
import argparse
import json
from math import cos, radians, sin, tan
import numpy as np
from scipy.optimize import least_squares
from source import ROOT, REPORT, read


def plane(view, points):
    yaw, pitch, fov, side = view
    x, y = ((np.array(points) + 0.5) * 2 / side - 1).T * tan(radians(fov / 2))
    a = radians(pitch)
    z = cos(a) + y * sin(a)
    up = -y * cos(a) + sin(a)
    assert (up < 0).all(), "above horizon"
    az = np.arctan2(x, z) + radians(yaw)
    d = -np.hypot(x, z) / up
    return np.stack((np.cos(az) * d, np.sin(az) * d), axis=1)


def world(r, q):
    x, z, h, theta = q
    a = radians(theta)
    return r @ np.array([[cos(a), -sin(a)], [sin(a), cos(a)]]) * h + (x, z)


def cyber():
    plan = read(ROOT / "public/data/campuses/v-78/v-78-floor1.json")
    assert (
        plan["source"]["svgSha256"]
        == "0bd46ad48eb9d4da130e74b4f7da51bb8ddb2eadf033c3439578f0a5286c03b9"
    )
    p = next(p for p in plan["polygons"] if p["id"] == "v-78--floor-1--6h2")
    frame = [
        [-59.53130727172852, 54.224504885140206],
        [0.9553180541869452, -0.29557979522367384],
    ]
    origin, u = frame

    def uv(p):
        return (np.array(p) - origin) @ np.array([u, [-u[1], u[0]]]).T

    corner = uv(p["points"][-2])

    def midpoint(line):
        return uv(np.mean([line["a"], line["b"]], axis=0))

    main = midpoint(next(d for d in plan["doors"] if d["id"] == "v-78-floor1-door-397"))
    panel = midpoint(
        next(
            w
            for w in plan["walls"]
            if w["a"] == [-52.9438, 58.8272] and w["b"] == [-52.6969, 59.5882]
        )
    )
    inputs = [
        # Glass return, two jambs of lateral panel, corner,
        # two jambs at signed exit. Pixel centres (column, row).
        (
            [5, -12, 100, 692],
            [[38, 455], [132, 432], [264, 402], [284, 396], [371, 464], [535, 589]],
        ),
        # Third look along the exit wall checks the same northern jamb.
        ([103, -14, 105, 708], [[311, 556], [415, 471], [461, 497], [374, 507]]),
        # Glass wall, first and second pivot, return of the fixed pane.
        ([169, -11, 110, 616], [[85, 480], [147, 466], [305, 429], [348, 421]]),
        # Foot of return wall behind the simulator, seen through the
        # printed glass. Only constrain depth (the column protrudes).
        ([-121, -16, 83, 684], [[226, 384], [340, 386], [427, 390]]),
    ]
    back = np.mean(uv(p["points"][:3]), axis=0)
    a, b, c, rear = [plane(view, pts) for view, pts in inputs]

    def errors(q):
        d = world(a, q)
        return np.r_[
            d[3] - corner,
            d[:3, 0] - panel[0],
            d[4:6, 1] - main[1],
            d[1:3, 1].mean() - panel[1],
            d[4:6, 0].mean() - main[0],
            world(rear, q)[:, 1].mean() - back[1],
        ]

    def solve(exclude=None):
        def residual(q):
            vals = errors(q)
            return vals if exclude is None else np.delete(vals, exclude)

        result = least_squares(residual, [8, 7, 1.5, 150])
        assert result.success
        return result.x

    q = solve()
    front = world(c, q)
    side = world(b, q)
    checks = np.linalg.norm(front[:2] - side[1:3], axis=1)
    loo = np.array([world(c, solve(i)) for i in range(len(errors(q)))])
    assert np.max(checks) < 0.12 and np.max(np.abs(errors(q))) < 0.5
    assert np.max(np.linalg.norm(loo - front, axis=2)) < 0.65
    return dict(
        scene="mirea-238",
        otherSide="mirea-239",
        asset=plan["source"]["svgSha256"],
        frame=frame,
        looks=[list(look) for look in inputs],
        door=main.round(3).tolist(),
        sidePanel=panel.round(3).tolist(),
        corner=corner.round(3).tolist(),
        rearDepth=round(float(back[1]), 3),
        signedResiduals=errors(q).round(3).tolist(),
        glassFront=front.round(2).tolist(),
        wallSide=side.round(2).tolist(),
        repeatProjectionDistance=checks.round(3).tolist(),
        leaveOneConstraintOutMaxShift=round(
            float(np.max(np.linalg.norm(loo - front, axis=2))), 2
        ),
        status="approximate-plan-registration-not-surveyed",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = cyber()
    out = REPORT / "ground-fit.json"
    if args.check:
        assert read(out) == data, "stale correspondence"
    else:
        out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(
        data["scene"],
        data["glassFront"],
        data["repeatProjectionDistance"],
        data["leaveOneConstraintOutMaxShift"],
    )
