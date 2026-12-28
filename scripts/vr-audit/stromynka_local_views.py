"""Recheck the sketches in src/ui/room-surveys.js. No floor coordinates.

Use the camera poses calculated from existing wall, ceiling and door
observations. The coordinates here are local to the photograph. The 75 cm
worktop height and the contact pixels have uncertainty. Re-run from the root
using python3 scripts/vr-audit/stromynka_local_views.py.
"""

import numpy as np
from bundle import rotation
from d313_fit import image_ray
from stromynka_instruments_fit import solve as sensors
from stromynka_polymers_fit import solve as polymers
from v_rooms_fit import cast


def report(solve, count):
    p, cams, errors = solve()
    residual = np.concatenate(list(errors.values()))
    ratio = p["W"] / p["D"]
    print(count, "rays, aspect, median", ratio, np.median(residual))
    assert len(residual) == count and np.median(residual) < 0.6
    return p, cams


def projected(pose, view, pixels, axis, plane):
    result = []
    for xy in pixels:
        r = rotation(pose[3:]) @ image_ray(xy, view)
        t = (plane - pose[axis]) / r[axis]
        assert t > 0
        result.append(pose[:2] + t * r[:2])
    return np.round(result, 2)


def main():
    p, cams = report(lambda: sensors(111), 23)
    assert 1.03 < p["W"] / p["D"] < 1.06
    # Perspective crops of the original equirectangular images.
    # Camera faces the window wall. The windows are right to left in plan.
    print(
        "111/2 windows",
        projected(
            cams[62],
            (194, -3, 83, 680),
            [(x, 235) for x in (89, 190, 282, 386, 461, 565)],
            1,
            p["D"],
        ),
    )
    print(
        "111/2 central worktops",
        projected(
            cams[63],
            (352, -23, 99, 560),
            [
                (147, 246),
                (218, 234),
                (468, 297),
                (392, 400),
                (345, 293),
                (280, 334),
                (387, 275),
            ],
            2,
            0.75,
        ),
    )
    p, cams = report(polymers, 46)
    assert 0.93 < p["W"] / p["D"] < 0.96
    # 1060 x 530, floor contacts from opposing directions.
    for k, group, pixels in [
        (
            90,
            "machines",
            [(361, 349), (379, 353), (437, 334), (474, 343), (530, 348), (462, 337)],
        ),
        (92, "machines", [(164, 418), (358, 412), (435, 432), (486, 428), (656, 406)]),
        (
            90,
            "instruments",
            [(944, 423), (1026, 441), (168, 454), (225, 420), (259, 420)],
        ),
        (90, "desks", [(314, 337), (617, 361), (671, 412), (711, 390)]),
    ]:
        print(k, group, [cast(cams[k], x, y, 0, 1060).tolist() for x, y in pixels])


if __name__ == "__main__":
    main()
