"""Stromynka 111.2, 112 and 114. Compare the observed room proportions
before registering any furniture. Rays from original, unmirrored VR. Local
+x to the right facing the exit. z=0 at the door, not the inner reveal.
Perspective marks are (yaw, pitch, horizontal FOV, side, controls).
"""

import numpy as np
from bundle import angular_fit
from d313_fit import image_ray


def controls(*views):
    out = []
    for y, p, f, s, obs in views:
        for key, point in obs.items():
            a, b, h = image_ray(point, (y, p, f, s))
            out.append(
                (
                    key,
                    (np.arctan2(b, a) * 800 / np.pi + 799.5) % 1600,
                    399.5 - np.arctan2(h, np.hypot(a, b)) * 800 / np.pi,
                )
            )
    return out


marks = {
    62: controls(
        (
            194,
            90,
            163,
            575,
            dict(
                c0=(385, 270),
                c1=(161, 261),
                f0=(395, 472),
                f1=(147, 490),
                l0=(358, 293),
                l1=(194, 293),
                l2=(364, 450),
                l3=(183, 452),
            ),
        ),
        (
            14,
            -13,
            97,
            521,
            dict(d0=(162, 52), d1=(357, 55), b0=(190, 411), b1=(325, 410)),
        ),
    ),
    63: controls(
        (
            -144,
            90,
            164,
            561,
            dict(
                c0=(440, 123),
                c1=(219, 143),
                f0=(446, 326),
                f1=(227, 326),
                l0=(411, 160),
                l1=(251, 172),
                l2=(418, 303),
                l3=(258, 304),
            ),
        ),
        (40, -2, 88, 521, dict(d0=(120, 216), n0=(77, 202), n1=(169, 202))),
    ),
    64: controls(
        (
            179,
            90,
            156,
            575,
            dict(
                c0=(388, 144),
                c1=(201, 149),
                f0=(366, 391),
                f1=(209, 388),
                l0=(316, 215),
                l1=(256, 214),
                l2=(313, 348),
                l3=(253, 349),
            ),
        ),
        (
            2,
            -4,
            90,
            521,
            dict(
                d0=(243, 204),
                d1=(296, 204),
                b0=(244, 339),
                b1=(296, 339),
                n0=(208, 169),
                n1=(321, 169),
                u0=(212, 364),
                u1=(320, 363),
            ),
        ),
        (
            -174,
            3,
            111,
            450,
            dict(a0=(310, 167), a1=(243, 166), a2=(182, 163), a3=(96, 157)),
        ),
    ),
    65: controls(
        (
            -102,
            90,
            159,
            575,
            dict(
                c0=(361, 245),
                c1=(211, 243),
                f0=(359, 448),
                f1=(210, 446),
                l0=(308, 282),
                l1=(253, 281),
                l2=(303, 402),
                l3=(251, 403),
            ),
        ),
        (
            79,
            -16,
            112,
            521,
            dict(
                d0=(213, 128),
                d1=(320, 132),
                b0=(225, 361),
                b1=(300, 362),
                u0=(137, 457),
                u1=(348, 453),
            ),
        ),
        (
            -93,
            0,
            95,
            422,
            dict(a0=(244, 164), a1=(193, 163), a2=(150, 161), a3=(87, 159)),
        ),
    ),
    66: controls(
        (
            -93,
            90,
            150,
            575,
            dict(
                c0=(381, 53),
                c1=(173, 59),
                f0=(382, 356),
                f1=(173, 356),
                l0=(308, 117),
                l1=(232, 114),
                l2=(307, 287),
                l3=(232, 289),
            ),
        ),
        (
            89,
            1,
            77,
            521,
            dict(
                d0=(236, 229),
                d1=(287, 229),
                b0=(234, 361),
                b1=(285, 361),
                n0=(202, 197),
                n1=(305, 200),
                u0=(201, 375),
                u1=(303, 375),
            ),
        ),
    ),
}


def model(
    W,
    D,
    ct,
    dw,
    dh,
    du,
    depth,
    nw,
    gap,
    nh,
    axis,
    span,
    lo,
    hi,
    win=0,
    pitch=0,
    shift=0,
    ww=0,
):
    pts = {}
    for i, k in enumerate([-1, 1]):
        pts["c" + str(i)] = [i * W, depth, ct]
        pts["f" + str(i)] = [i * W, D, ct]
        for l in [0, 1]:
            pts[("d" if l else "b") + str(i)] = [du + dw * 0.5 * k, 0, dh * l]
            pts[("n" if l else "u") + str(i)] = [du - gap + nw * 0.5 * k, depth, nh * l]
            pts["l" + str(2 * l + i)] = [
                axis + 0.5 * span * k,
                (hi if l else lo),
                ct - 0.04,
            ]
            pts["a" + str(2 * l + i)] = [
                shift + (l - 0.5) * pitch + ww * 0.5 * k,
                D - 0.07,
                win,
            ]
    return pts


cameras = {
    62: [3.6, 1.3, 1.57, 256],
    63: [5, 5.1, 1.57, 233],
    64: [2.51, 3.8, 1.5, 271],
    65: [2.2, 1.58, 1.5, 192],
    66: [2.3, 4.7, 1.52, 181],
}


def solve(label, lock=False):
    sensors = label == 111
    W, D, which = {
        111: (10.534, 6.042, [62, 63]),
        112: (5.039, 6.09, [64]),
        114: (5.23, 6.058, [65, 66]),
    }[label]
    w = W if not sensors else 7
    priors = dict(
        W=(W, 0.001) if lock else (w, 1.4),
        D=(D, 0.001) if lock else (D, 1.25),
        ct=(2.88, 0.313),
        dw=(0.851, 0.107),
        dh=(2.044, 0.129),
        du=(w * 0.46, 1.13),
        depth=(0.778, 0.27),
        nw=(1.34, 0.201),
        gap=(0.17, 0.145),
        nh=(2.276, 0.176),
        axis=(w * 0.5, 0.46),
        span=(5 if sensors else 1.77, 0.44),
        lo=(1.61, 0.527),
        hi=(5.18, 0.73),
    )
    if not sensors:
        priors.update(
            win=(2.445, 0.222),
            pitch=(2.54, 0.56),
            shift=(w * 0.5, 0.37),
            ww=(1.446, 0.189),
        )
    return angular_fit(
        priors,
        {i: cameras[i] for i in which},
        {i: marks[i] for i in which},
        model,
        width=1600,
    )


if __name__ == "__main__":
    for label in (111, 112, 114):
        for lock in [False, True]:
            p, cams, errors = solve(label, lock)
            e = np.concatenate(list(errors.values()))
            print(
                label,
                "fixed" if lock else "free",
                len(e),
                "median",
                round(np.median(e), 3),
                "90%",
                round(np.percentile(e, 90), 3),
                "W/D",
                round(p["W"] / p["D"], 3),
                "door centre",
                round(p["du"] / p["W"], 3),
            )
            print({k: round(float(n), 3) for k, n in p.items()})
            for i, err in errors.items():
                print(
                    i,
                    cams[i].round(2),
                    " ".join(
                        f"{n}:{d:.2f}" for (n, *_), d in zip(marks[i], err) if d > 1.55
                    ),
                )
