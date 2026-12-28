"""Least-squares fits of room-scale features to observed bearings.
Each tuple is (feature, x, y, image_width). Coordinates in equirectangular
panoramas. Unknown structure, camera poses and registration have explicit
priors. All lengths are estimates tied to the input floor, never certified.
"""

import numpy as np
from scipy.optimize import least_squares
from rotation import rotation


def ray(x, y, width):
    phi, el = (2 * np.pi / width) * np.array([x + 0.5 - width / 2, width / 4 - 0.5 - y])
    return np.array([np.cos(phi) * np.cos(el), np.sin(phi) * np.cos(el), np.sin(el)])


def angular_fit(
    priors,
    cameras,
    marks,
    model,
    omit=None,
    width=1680,
    noise=0.012,
    platforms=None,
    initial=None,
):
    bearings = {}
    for i, series in marks.items():
        bearings[i] = np.array(
            [ray(x, y, w[0] if w else width) for _, x, y, *w in series]
        )

    def unpack(v):
        p = dict(zip(priors, v))
        poses = {
            i: v[len(priors) + 6 * j : len(priors) + 6 * j + 6]
            for j, i in enumerate(cameras)
        }
        return p, poses

    def errors(p, cams):
        pts = model(**p)
        for i, cam in cams.items():
            if i == omit:
                continue
            world = np.stack([pts[name] for name, *_ in marks[i]]) - cam[:3]
            world /= np.linalg.norm(world, axis=1)[:, None]
            yield i, world - bearings[i] @ rotation(cam[3:]).T

    def residual(v):
        p, cams = unpack(v)
        r = [(p[k] - m) / sd for k, (m, sd) in priors.items()]
        for i, delta in errors(p, cams):
            r.extend((delta / noise).ravel())
            _, _, height, _, pitch, roll = cams[i]
            # Keep camera height relative to the deck under the tripod,
            # including multi-level observations inside a single room.
            if platforms and i in platforms:
                height -= p[platforms[i]]
            r.extend([(height - 1.55) / 0.18, pitch / 1.1, roll / 1.1])
        return r

    init = [(initial or {}).get(k, x) for k, (x, _) in priors.items()] + [
        v for pose in cameras.values() for v in [*pose, 0.0, 0.0]
    ]
    result = least_squares(residual, init, loss="soft_l1", max_nfev=135)
    p, cams = unpack(result.x)
    angles = {
        i: np.degrees(2 * np.arcsin(0.5 * np.linalg.norm(delta, axis=1)))
        for i, delta in errors(p, cams)
    }
    return p, cams, angles


def preview(priors, cameras, marks, model, **options):
    p, cams, errors = angular_fit(priors, cameras, marks, model, **options)
    print({k: round(float(n), 3) for k, n in p.items()})
    for i, e in errors.items():
        print(
            i,
            cams[i].round(2),
            "median",
            round(np.median(e), 2),
            "residuals >1.6°",
            " ".join(f"{n}:{d:.2f}" for (n, *_), d in zip(marks[i], e) if d > 1.6),
        )
    print(
        sum(len(e) for e in errors.values()),
        np.median(np.concatenate(list(errors.values()))),
    )
