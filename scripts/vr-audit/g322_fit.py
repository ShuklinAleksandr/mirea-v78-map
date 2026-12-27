"""Estimate the longitudinal glass and 3 doorways of the Г-322 suite.

Coordinates below refer to 1800x900 sphere samples, not orthographic images.
Each line landmark has one bearing plus elevations of visible bottom,
ceiling and door head. Zero elevation entries mean occlusion. Shared joints
are observed from both rooms whenever possible. The scale comes from
structural bays and the two facades of the map (not from the photo alone).
"""

import argparse, json
import numpy as np
from scipy.optimize import least_squares
from source import REPORT, ROOT, read
from rotation import rotation

# K, L are the ends of the A glass. M, N the ends of the Б glass.
# N, P are the ends of the transverse glass in front of В.
# A1,A2,B1,B2,V1,V2 are outer jambs of the three glass doors.
# E, F are the ends of the recess, I, J the dark corridor door within.
# W*, Z* identify window piers. S*, T*, Y* are the rear partitions.
controls = {
    140: dict(
        K=(1484, 606, 304),
        A1=(1597, 668, 252, 326),
        A2=(33, 691, 225, 309),
        L=(351, 520, 376),
        Me=(423, 521, 381),
        E=(1268, 626, 0, 354),
        F=(1475, 610, 0, 368),
        I=(1286, 575, 0, 385),
        J=(1427, 571, 0, 391),
        W1=(691, 0, 312),
        W2=(644, 585, 320),
        W3=(516, 0, 385),
        W4=(502, 0, 389),
    ),
    143: dict(
        Me=(25, 528, 375),
        M=(44, 551, 361),
        B1=(244, 687, 224, 303),
        B2=(512, 697, 206, 305),
        N=(773, 550, 352),
        P=(917, 551, 350),
        V1=(798, 553, 351, 398),
        V2=(888, 553, 351, 398),
        W4=(1703, 545, 364),
        W5=(1442, 753, 152),
        W6=(1270, 763, 148),
        # 177°, narrow view. The desks hide the bottom of I.
        I=(1779, 0, 0, 435),
        J=(12, 478, 0, 435),
        K=(18, 483, 421),
        A1=(22, 484, 418, 435),
    ),
    141: dict(
        K=(469, 637, 278),
        A1=(333, 717, 191, 289),
        A2=(7, 719, 209, 301),
        L=(1563, 521, 389),
        S1=(983, 0, 389),
        S2=(1297, 0, 394),
        D1=(995, 0, 0, 425),
        D2=(1028, 517, 0, 426),
        # Cross-sights through A glass, shared with the corridor view.
        W1=(61, 536, 379),
        W2=(31, 536, 379),
        I=(390, 546, 0, 395),
    ),
    142: dict(
        K=(1310, 0, 394),
        A1=(1283, 0, 391, 423),
        A2=(1243, 0, 389, 418),
        L=(992, 0, 379),
        S1=(1584, 518, 388),
        S2=(401, 0, 255),
        D1=(1587, 518, 0, 425),
        D2=(1595, 523, 0, 422),
        W1=(1152, 0, 411),
        W2=(1134, 0, 410),
        W3=(1022, 0, 411),
    ),
    149: dict(
        M=(1403, 0, 373),
        B1=(1249, 0, 358, 403),
        B2=(1160, 556, 357, 401),
        N=(965, 0, 377),
        T1=(1769, 0, 382),
        T2=(470, 543, 367),
        G1=(205, 0, 344),
        G2=(278, 569, 343),
    ),
    150: dict(
        T2=(365, 536, 378), G2=(451, 605, 305), G1=(512, 647, 261), T1=(1064, 0, 318)
    ),
    151: dict(T2=(381, 0, 377), G2=(547, 0, 350), G1=(615, 0, 351), T1=(839, 526, 375)),
    144: dict(
        P=(1639, 593, 322),
        V2=(1675, 596, 316, 374),
        V1=(1, 598, 312, 376),
        N=(45, 595, 319),
        Y2=(576, 0, 410),
        W7=(1001, 0, 294),
        Yl=(447, 0, 402),
        Yr=(474, 0, 401),
    ),
    145: dict(
        Y1=(1429, 0, 382),
        Y2=(48, 0, 382),
        Yl=(1636, 0, 362),
        Yr=(1693, 0, 363),
        W7=(765, 0, 382),
        W8=(734, 0, 382),
    ),
    146: dict(
        Y1=(1782, 550, 358),
        Y2=(1042, 560, 347),
        Yl=(1484, 0, 192),
        Yr=(1278, 0, 205),
        Z7=(457, 0, 320),
        Z8=(500, 0, 320),
    ),
}
# Priors regularize hidden dimensions and absolute scale. Horizontal
# surfaces and jamb positions are free to disagree with the old drawing.
priors = dict(
    k=(0.65, 0.45),
    x=(8.35, 0.20),
    t=(0.28, 0.25),
    y=(16.78, 0.2),
    a=(0.0, 1.3),
    b=(0.1, 1.3),
    d=(1.34, 0.16),
    m=(1.63, 0.65),
    n=(12.61, 0.87),
    v=(2.51, 0.94),
    h=(3, 0.22),
    r=(2.15, 0.135),
    e=(2.45, 0.42),
    w=(1.38, 0.19),
    j=(0.86, 0.24),
    ww=(0.43, 0.095),
    s=(0.49, 0.12),
    ra=(-7.16, 1.5),
    rb=(-7.14, 1.5),
    rd=(0.65, 0.4),
    g=(12.73, 1.32),
    gw=(1, 0.24),
    rc=(-7.14, 1.5),
    l=(21.1, 0.89),
    lw=(1, 0.26),
    u=(25.13, 0.21),
)
starts = {
    140: [1.68, 1.76, 1.55, 90],
    143: [12.64, 2.77, 1.6, 12],
    141: [1.49, -1.23, 1.55, -119],
    142: [6.51, -5.62, 1.6, 43],
    149: [12.17, -2.62, 1.55, 25],
    150: [12.37, -6.76, 1.55, 123],
    151: [12.69, -8.65, 1.55, 148],
    144: [18.5, 2.1, 1.55, 16],
    145: [21.1, -1.65, 1.55, 121],
    146: [21.1, -6.58, 1.55, -4],
}


def model(
    k, x, t, y, a, b, d, m, n, v, h, r, e, w, j, ww, s, ra, rb, rd, g, gw, rc, l, lw, u
):
    pts = dict(
        K=(k, a),
        L=(x, a),
        Me=(x, b),
        M=(x + t, b),
        N=(y, b),
        P=(y, 4.31 - s),
        Q=(k, 4.31 - s),
        A1=(m - d / 2, a),
        A2=(m + d / 2, a),
        B1=(n - d / 2, b),
        B2=(n + d / 2, b),
        V1=(y, v - d / 2),
        V2=(y, v + d / 2),
        E=(k, e + w / 2),
        F=(k, e - w / 2),
        I=(k - j, e + w / 2),
        J=(k - j, e - w / 2),
        S1=(0, ra),
        S2=(x, ra),
        T1=(x + t, rb),
        T2=(y, rb),
        D1=(rd - 0.425, ra),
        D2=(rd + 0.425, ra),
        G1=(g - gw / 2, rb),
        G2=(g + gw / 2, rb),
        Y1=(y, rc),
        Y2=(u, rc),
        Yl=(l - lw / 2, rc),
        Yr=(l + lw / 2, rc),
        R=(u, 4.31 - s),
    )
    for i, xw in enumerate([3.9, 8.35, 12.59, 21.04]):
        for q in range(2):
            pts["W" + str(2 * i + q + 1)] = (xw + (q - 0.5) * ww, 4.31 - s)
            pts["Z" + str(2 * i + q + 1)] = (xw + (q - 0.5) * ww, -9.66 + s)
    return pts


def ray(x, z):
    phi, el = np.deg2rad([(x - 899.5) / 5, (449.5 - z) / 5])
    return [np.cos(phi) * np.cos(el), np.sin(phi) * np.cos(el), np.sin(el)]


def prepare():
    return {
        i: [
            (name, k, ray(x, value))
            for name, (x, *ys) in cs.items()
            for k, value in enumerate(ys)
            if value
        ]
        for i, cs in controls.items()
    }


observations = prepare()


def unpack(v):
    p = dict(zip(priors, v))
    poses = {
        i: v[len(priors) + 6 * j : len(priors) + 6 * j + 6]
        for j, i in enumerate(controls)
    }
    return p, poses


def evaluate(v):
    p, poses = unpack(v)
    pts = model(**p)
    heights = (0, p["h"], p["r"])
    for i, marks in observations.items():
        cam = poses[i]
        world = np.array([[*pts[name], heights[k]] for name, k, _ in marks]) - cam[:3]
        world = world / np.linalg.norm(world, axis=1)[:, None]
        rays = np.array([r for _, _, r in marks])
        yield i, world - rays @ rotation(cam[3:]).T


def residual(v, skip=None):
    p, poses = unpack(v)
    data = []
    for i, delta in evaluate(v):
        if i == skip:
            continue
        data.extend((delta / 0.011).flatten())
        x, z, c, yaw, pitch, roll = poses[i]
        data.extend([(c - 1.6) / 0.17, pitch / 0.9, roll / 0.9])
    data.extend([(p[k] - m) / s for k, (m, s) in priors.items()])
    return data


def solve(skip=None):
    v0 = [x for x, s in priors.values()] + [
        value for i in controls for value in [*starts[i], 0.0, 0.0]
    ]
    out = least_squares(residual, v0, args=(skip,), loss="soft_l1", max_nfev=100)
    return out.x


def preview():
    v = solve()
    p, poses = unpack(v)
    print({k: round(float(n), 3) for k, n in p.items()})
    for i, delta in evaluate(v):
        deg = np.rad2deg(np.linalg.norm(delta, axis=1))
        print(
            i,
            poses[i].round(2),
            "median",
            round(np.median(deg), 2),
            "bad",
            " ".join(
                f"{n}{j}:{d:.2f}"
                for d, (n, j, r) in zip(deg, observations[i])
                if d > 1.3
            ),
        )


def estimate():
    raw = read(ROOT / "public/data/campuses/v-78/v-78-floor2.json")
    rooms = {p["id"].split("-")[-1]: p for p in raw["polygons"]}
    a = rooms["a46"]["points"][4]
    b = rooms["a50"]["points"][2]
    J = np.subtract(b, a)
    assert a == [-34.139, -55.1926] and abs(np.linalg.norm(J) - 16.78) < 0.01
    v = solve()
    p, poses = unpack(v)
    angles = {
        i: np.degrees(2 * np.arcsin(0.5 * np.linalg.norm(delta, axis=1)))
        for i, delta in evaluate(v)
    }
    all_angles = np.concatenate(list(angles.values()))

    def values(d):
        return {k: round(float(n), 2) for k, n in d.items()}

    return dict(
        floor=raw["id"],
        status="approximate-plan-registration-not-surveyed",
        frame=dict(origin=a, axisU=(J / np.linalg.norm(J)).round(8).tolist()),
        scenes={
            f"mirea-{i:03d}": dict(
                controls=len(arr),
                medianDegrees=round(float(np.median(arr)), 2),
                maxDegrees=round(float(max(arr)), 2),
                pose=poses[i].round(2).tolist(),
            )
            for i, arr in angles.items()
        },
        controls=len(all_angles),
        medianDegrees=round(float(np.median(all_angles)), 2),
        maxDegrees=round(float(max(all_angles)), 2),
        estimate=values(p),
        leaveOneViewOut=[
            dict(
                omit=f"mirea-{i:03d}",
                **values(
                    {
                        k: value
                        for k, value in unpack(solve(i))[0].items()
                        if k in "abmnve"
                    }
                ),
            )
            for i in controls
        ],
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    cfg = parser.parse_args()
    data = estimate()
    dest = REPORT / "g322-fit.json"
    if cfg.check:
        assert data == read(dest), "control or estimate changed"
    else:
        dest.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(data["controls"], data["medianDegrees"], data["maxDegrees"], data["estimate"])
