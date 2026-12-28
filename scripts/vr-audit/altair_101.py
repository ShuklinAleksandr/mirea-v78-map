"""Altair 101. Shared bearings of three doors, wall corners,
column grid, projection screen and two simulators on the first floor.
Coordinates are in the registered inset. Orthogonalized end walls are
priors, not surveyed lengths. X increases to room 108, Z to the lobby.
"""

import numpy as np
from bundle import angular_fit, preview

priors = dict(
    w=(14.45, 0.42),
    d=(13.92, 0.47),
    dx=(0, 0.35),
    dw=(1.61, 0.14),
    side=(1.45, 0.24),
    sw=(1.42, 0.22),
    dh=(2.108, 0.099),
    ct=(2.834, 0.18),
    cw=(4.72, 0.38),
    cz=(4.79, 0.49),
    cx=(0, 0.28),
    cy=(0, 0.35),
    ss=(4.15, 0.62),
    sb=(0.765, 0.19),
    st=(2.61, 0.18),
    redX=(2.35, 0.72),
    redY=(0.19, 0.51),
    yellowX=(-5.73, 0.65),
    yellowY=(0.25, 0.84),
)
cams = {
    2: [-0.48, 2.52, 1.58, -33],
    3: [-4.19, 3.14, 1.58, 58],
    4: [-4.61, 0.417, 1.59, 181],
    5: [-0.13, -2.015, 1.58, -147],
    6: [4.11, -0.26, 1.58, 191],
    7: [4.02, 3.74, 1.58, -105],
}


def model(
    w,
    d,
    dx,
    dw,
    side,
    sw,
    dh,
    ct,
    cw,
    cz,
    cx,
    cy,
    ss,
    sb,
    st,
    redX,
    redY,
    yellowX,
    yellowY,
):
    p = dict(
        r=[redX, redY, 1.1],
        y=[yellowX, yellowY, 1.06],
        rb=[redX, redY, 0],
        yb=[yellowX, yellowY, 0],
    )
    for i, s in enumerate([-1, 1]):
        name = "w" if s < 0 else "e"
        for j, t in enumerate([-1, 1]):
            tag = name + ("n" if t < 0 else "s")
            for k, h in [("b", 0), ("t", ct)]:
                p[tag + k] = [s * w / 2, t * d / 2, h]
                p["c" + tag + k] = [cx + s * cw / 2, cy + t * cz / 2, h]
                p["d" + name + str(j) + k] = [
                    s * w / 2,
                    -d / 2 + side + t * sw / 2,
                    dh if h else 0,
                ]
        for k, h in [("b", 0), ("t", dh)]:
            p["f" + str(i) + k] = [dx + s * dw / 2, d / 2, h]
        for k, h in [("b", sb), ("t", st)]:
            p["s" + str(i) + k] = [s * ss / 2, -d / 2 + 0.065, h]
    return p


marks = {
    2: {
        "f1b": (778, 292),
        "f0b": (840, 292),
        "f1t": (778, 221),
        "f0t": (840, 221),
        "esb": (629, 274),
        "est": (629, 213),
        "cwsb": (160, 310),
        "cesb": (481, 317),
        "r": (419, 259),
        "rb": (419, 307),
        "y": (186, 267),
    },
    3: {
        "wsb": (641, 281),
        "wst": (641, 202),
        "cwsb": (209, 345),
        "cwnb": (96, 273),
        "cesb": (271, 260),
        "esb": (332, 257),
        "f1b": (398, 272),
        "f1t": (398, 228),
        "f0b": (422, 276),
        "f0t": (422, 227),
        "y": (939, 274),
        "yb": (939, 308),
    },
    4: {
        "wnb": (619, 269),
        "wnt": (619, 213),
        "dw1b": (588, 284),
        "dw0b": (608, 279),
        "dw1t": (588, 217),
        "dw0t": (608, 220),
        "wsb": (291, 275),
        "wst": (291, 212),
        "cwsb": (171, 300),
        "cwnb": (794, 338),
        "f0b": (148, 264),
        "f0t": (148, 232),
        "y": (386, 273),
        "s0b": (751, 264),
        "s0t": (751, 221),
    },
    5: {
        "wnb": (482, 264),
        "wnt": (482, 216),
        "enb": (778, 264),
        "ent": (778, 216),
        "cwnb": (417, 320),
        "cenb": (852, 320),
        "dw1b": (452, 264),
        "dw0b": (471, 262),
        "dw1t": (452, 233),
        "dw0t": (471, 232),
        "de0b": (795, 266),
        "de1b": (818, 267),
        "de0t": (795, 231),
        "de1t": (818, 229),
        "s0b": (587, 269),
        "s1b": (677, 269),
        "s0t": (587, 215),
        "s1t": (677, 215),
        "y": (334, 250),
    },
    6: {
        "enb": (748, 269),
        "ent": (748, 213),
        "de0b": (756, 278),
        "de1b": (774, 282),
        "de0t": (756, 216),
        "de1t": (774, 213),
        "esb": (115, 261),
        "est": (115, 222),
        "cenb": (568, 332),
        "cesb": (253, 298),
        "r": (296, 270),
        "rb": (296, 313),
        "s1b": (612, 263),
        "s1t": (612, 223),
        "wnb": (512, 259),
    },
    7: {
        "esb": (880, 291),
        "est": (880, 212),
        "wsb": (241, 265),
        "wst": (241, 216),
        "f0b": (207, 275),
        "f1b": (186, 280),
        "f0t": (207, 229),
        "f1t": (186, 225),
        "cwsb": (340, 271),
        "cesb": (427, 316),
        "r": (455, 274),
        "rb": (455, 292),
        "y": (353, 258),
    },
}
coords = {n: [(k, *v, 960) for k, v in row.items()] for n, row in marks.items()}


def directions(priors, cameras, coords, model, noise):
    p, poses, errors = angular_fit(priors, cameras, coords, model, noise=noise)
    err = np.concatenate(list(errors.values()))
    print(
        len(err),
        "bearings, median/p90/max in degrees",
        np.percentile(err, [50, 90, 100]).round(3),
    )
    print("parameters", {k: round(float(v), 3) for k, v in p.items()})
    return p, poses


if __name__ == "__main__":
    print("101, relative to centre of laboratory")
    directions(priors, cams, coords, model, 0.022)


def vestibule():
    """Separate check from the three views in the lobby. X=0 is the
    centre line of the registered entrance, Z=0 the wall of room 101."""
    prior = dict(
        fx=(-0.08, 0.54),
        fw=(1.61, 0.14),
        height=(2.05, 0.08),
        pw=(4.63, 0.32),
        px=(0, 0.48),
        pz=(5.23, 0.33),
        depth=(10.304, 0.55),
        right=(0.04, 0.71),
        gw=(2.56, 0.37),
        back=(8.33, 0.26),
        wx=(-0.475, 0.56),
        sp=(0.81, 0.11),
        guide=(6.6, 0.245),
    )
    cams = {
        1: [-0.1, 7.44, 1.58, 94],
        16: [5.27, 5.75, 1.55, 117.7],
        44: [-5.06, 6.99, 1.55, -88],
    }

    def model(fx, fw, height, pw, px, pz, depth, right, gw, back, wx, sp, guide):
        p = {}
        for i, s in enumerate([-1, 1]):
            p["p" + str(i)] = [px + s * pw / 2, pz, 0]
            for k, h in [("t", height), ("b", 0)]:
                p["f" + str(i) + k] = [fx + s * fw / 2, 0, h]
                p["g" + str(i) + k] = [right + s * gw / 2, depth, h]
            p["s" + str(i)] = [wx + s * sp, back, 0]
            p["q" + str(i)] = [s * 5.31, guide, 0]
        p["s"] = [wx, back, 0]
        p["a"] = [fx, guide, 0]
        p["b"] = [fx, 0.94, 0]
        return p

    marks = {
        1: {
            "p0": (789, 310),
            "p1": (147, 311),
            "f0b": (931, 276),
            "f1b": (8, 276),
            "f0t": (931, 228),
            "f1t": (8, 228),
            "g1t": (410, 219),
            "g0t": (522, 219),
            "s": (535, 332),
            "s1": (472, 344),
            "b": (949, 279),
        },
        16: {
            "p1": (652, 311),
            "f0b": (741, 263),
            "f0t": (741, 231),
            "f1b": (760, 269),
            "f1t": (760, 228),
            "g1t": (522, 232),
            "s1": (561, 271),
            "s": (568, 269),
            "q0": (625, 254),
            "a": (627, 275),
        },
        44: {
            "p0": (709, 292),
            "p1": (770, 265),
            "q0": (535, 368),
            "q1": (800, 253),
            "a": (782, 280),
            "s0": (873, 279),
            "s": (861, 279),
        },
    }
    coords = {n: [(k, *v, 960) for k, v in row.items()] for n, row in marks.items()}
    return directions(prior, cams, coords, model, 0.025)


if __name__ == "__main__":
    print("Lobby, relative to the axis of the entrance")
    vestibule()
