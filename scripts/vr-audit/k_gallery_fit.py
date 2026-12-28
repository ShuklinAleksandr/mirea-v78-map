"""Gallery looking towards Р (white screen with clock) and Л (oak doors).
Coordinates are relative to the back wall at the bust. X to the right,
Z towards the turnstiles. Frames (yaw, pitch, field, side) on ИТХТ 1–2.
"""

import numpy as np
from bundle import angular_fit
from d313_fit import image_ray

P = dict(
    west=(10.57, 2.1),
    east=(20.15, 3.8),
    W=(4.78, 0.6),
    E=(4.99, 0.6),
    dz1=(0, 0.32),
    dz2=(0, 0.32),
    D=(2.44, 0.36),
    B=(0.81, 0.16),
    A=(1.74, 0.22),
    H=(2.12, 0.18),
    height=(2.84, 0.23),
    drop=(1.75, 0.32),
    outer=(1.09, 0.38),
    inner=(2.50, 0.6),
    right=(3.91, 0.4),
    clock=(2.46, 0.21),
    el=(1.46, 0.51),
    ew=(2.35, 0.5),
)
C = {1: [-0.53, 10.15, 1.52, 66], 2: [-0.11, 3.42, 1.54, 69]}


def model(
    west,
    east,
    W,
    E,
    dz1,
    dz2,
    D,
    B,
    A,
    H,
    height,
    drop,
    outer,
    inner,
    right,
    clock,
    el,
    ew,
):
    d = {"c": (0, 0, 0), "ct": (0, 0, A)}
    for i, j in [(-1, "l"), (1, "r")]:
        for s, k in [(-1, "a"), (1, "b")]:
            for y, h in [(0, ""), (H, "t")]:
                d[j + k + h] = (i * D + s * B / 2, 0, y)
    for y, t in [(0, ""), (height, "t")]:
        for l, z in [("wn", dz1), ("ws", dz1 + W), ("en", dz2), ("es", dz2 + E)]:
            d[l + t] = (-west if l[0] == "w" else east, z, y)
    for y, t in [(0, ""), (H, "t")]:
        for l, z in [
            ("wa", outer),
            ("wb", inner),
            ("wc", right),
            ("ea", el),
            ("eb", el + ew),
        ]:
            d[l + t] = (
                -west if l[0] == "w" else east,
                z + (dz1 if l[0] == "w" else dz2),
                y,
            )
    d["clock"] = (-west, dz1 + (outer + right) * 0.5, clock)
    return {
        f"{i}{k}": np.array(v) + [0, 0, drop if i == 1 else 0]
        for k, v in d.items()
        for i in C
    }


frames = [
    (
        2,
        (116, 0, 45, 704),
        dict(
            ws=(150, 455),
            wst=(150, 271),
            wn=(475, 441),
            wnt=(475, 273),
            wc=(221, 451),
            wct=(222, 309),
            wb=(329, 448),
            wbt=(328, 310),
            wa=(419, 446),
            wat=(418, 311),
            clock=(320, 285),
        ),
    ),
    (
        2,
        (-68, 0, 31, 704),
        dict(
            en=(113, 379),
            ent=(113, 259),
            es=(387, 376),
            est=(387, 254),
            ea=(191, 378),
            eat=(191, 285),
            eb=(320, 377),
            ebt=(320, 284),
        ),
    ),
    (
        2,
        (198, 0, 108, 702),
        dict(
            la=(132, 450),
            lb=(199, 450),
            lat=(132, 300),
            lbt=(199, 300),
            ra=(543, 450),
            rb=(612, 450),
            rat=(543, 300),
            rbt=(612, 300),
            c=(366, 450),
            ct=(366, 314),
        ),
    ),
    (
        1,
        (157, 10, 38, 633),
        dict(
            ws=(52, 460),
            wst=(52, 262),
            wn=(307, 450),
            wnt=(307, 313),
            wb=(218, 454),
            wbt=(218, 338),
            wa=(280, 451),
            wat=(280, 344),
            clock=(216, 314),
        ),
    ),
    (
        1,
        (195, 9, 83, 711),
        dict(
            ct=(442, 330),
            lat=(317, 336),
            lbt=(356, 335),
            rat=(554, 327),
            rbt=(597, 326),
        ),
    ),
]


def bearings(frames):
    out = {i: [] for i in C}
    for i, angle, d in frames:
        for k, xy in d.items():
            r = image_ray(xy, angle)
            out[i].append(
                (
                    str(i) + k,
                    799.5 + np.arctan2(r[1], r[0]) * 800 / np.pi,
                    399.5 - np.arcsin(r[2]) * 800 / np.pi,
                )
            )
    return out


M = bearings(frames)


def fit(priors=P, marks=M, noise=0.006):
    p, c, d = angular_fit(priors, C, marks, model, width=1600, noise=noise)
    return p, c, d


# Joint fit in a common room frame. Register fractions along the two end
# screens rather than imposing a reconstructed total length on the plan.
# The shot from the turnstiles sees the left screen obliquely. The back
# wall in the other direction is partly hidden there by columns and rails.
def metrics(p):
    return np.array(
        [
            p["west"] / p["east"],
            (p["outer"] + p["inner"]) / 2 / p["W"],
            (p["inner"] - p["outer"]) / p["W"],
            (p["el"] + p["ew"] * 0.5) / p["E"],
            p["ew"] / p["E"],
        ]
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    p, c, d = fit()
    err = np.concatenate(list(d.values()))
    print(
        len(err),
        "rays, degrees P50/P90/max",
        np.percentile(err, [50, 90, 100]).round(3),
    )
    print(
        "West / east distance, west centre + span, east centre + span",
        metrics(p).round(3),
    )
    if args.check:
        assert (
            len(err) == 43
            and np.median(err) < 0.49
            and np.percentile(err, 90) < 1.02
            and max(err) < 1.4
        )
        delta = [0.047, 0.031, 0.019, 0.016, 0.018]
        target = [10.57 / 20.15, 0.305, 0.275, 0.516, 0.471]

        def check(q):
            assert (np.abs(metrics(q) - target) < delta).all()

        check(p)
        # Also test the single best view, a loose prior near the next partition
        # and leave out 16 measurements one at a time (jambs and corners).
        q, _, _ = angular_fit(P, {2: C[2]}, M, model, width=1600, noise=0.006)
        check(q)
        q, _, _ = fit(priors={**P, "west": (21, 3)})
        check(q)
        for i in [1, 2]:
            for key, *_ in M[i]:
                if key[1:] not in (
                    "wn",
                    "ws",
                    "wnt",
                    "wst",
                    "en",
                    "es",
                    "ent",
                    "est",
                    "ea",
                    "eb",
                    "wa",
                    "wb",
                ) or (i == 1 and key[1:] in ("wa", "wb")):
                    continue
                q, _, _ = fit(marks={**M, i: [m for m in M[i] if m[0] != key]})
                check(q)
