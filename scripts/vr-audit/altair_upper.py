"""Altair upper floor. Distances are estimates in the inset plan frame.
The observations are (x,y) in the original 960 px tour previews.
Keep individual jambs distinguishable even with sliding panels open.
"""

import numpy as np
from bundle import angular_fit


def report(rows, cameras, priors, model, noise=0.025):
    marks = {n: [(k, *v, 960) for k, v in row.items()] for n, row in rows.items()}
    params, poses, errors = angular_fit(priors, cameras, marks, model, noise=noise)
    all_err = np.concatenate(list(errors.values()))
    print(
        len(all_err),
        "bearings, median/p90/max in degrees",
        np.percentile(all_err, [50, 90, 100]).round(3),
    )
    print({k: round(float(v), 3) for k, v in params.items()})
    for n, pose in poses.items():
        print(
            n,
            pose.round(3),
            [
                (name, round(float(d), 1))
                for name, d in zip(rows[n], errors[n])
                if d > 4.5
            ],
        )
    if __import__("os").environ.get("CHECK"):
        from rotation import rotation

        for n, pose in poses.items():
            ds = []
            for (name, x, y, _), d in zip(marks[n], errors[n]):
                u, v, h = (np.array(model(**params)[name]) - pose[:3]) @ rotation(
                    pose[3:]
                )
                x1 = int(480 + 960 * np.arctan2(v, u) / (2 * np.pi))
                y1 = int(240 - 960 * np.arctan2(h, np.hypot(u, v)) / (2 * np.pi))
                if d > 2.9:
                    ds.append(f"{name} {x},{y}>{x1},{y1}")
            print(n, *ds)
    return params, poses


def partition():
    """207а–г. X=0 along the east face. Z=0 at the а/б partition."""
    cameras = {
        19: [-1.6, 1.32, 1.5, 171],
        20: [-1.37, -2.36, 1.56, 194],
        21: [-1.3, -7.03, 1.55, 117],
        40: [-1.25, -11.72, 1.58, 49],
        41: [-95.1 + 87, -11.57, 1.54, 10],
    }
    priors = dict(
        w=(9.52, 0.40),
        a=(4.94, 0.27),
        b=(4.7, 0.26),
        c=(4.7, 0.26),
        d=(4.63, 0.27),
        h=(2.63, 0.17),
        gap=(0.882, 0.08),
        door=(2.54, 0.18),
        ab=(0.83, 0.24),
        bc=(0.83, 0.24),
        cd=(0.83, 0.24),
        glass=(1.63, 0.18),
        vc=(2.34, 0.4),
        vh=(2.117, 0.094),
        storage=(1.16, 0.41),
        left=(0.834, 0.18),
        right=(0.855, 0.17),
    )

    def model(
        w, a, b, c, d, h, gap, door, ab, bc, cd, glass, vc, vh, storage, left, right
    ):
        pts = {}

        def p(key, x, z, top=h):
            pts[key] = (x, z, 0)
            pts[key + "t"] = (x, z, top)

        for k, z in zip("ABCDE", [a, 0, -b, -b - c, -b - c - d]):
            p(k + "w", -w, z)
            p(k + "e", 0, z)
        for k, z, x in zip(
            "bceg", [0, -b, -b - c, -b - c - d], [-ab, -bc, -cd, -w + storage]
        ):
            for side, t in enumerate([-1, 1]):
                p(k + str(side), x + t * gap / 2, z, vh if k == "g" else door)
        for i, k in enumerate([-1, 1]):
            p("v" + str(i), 0, vc - b - c + k * glass / 2, vh)
            p("d" + str(i), 0, left + k * gap / 2, door)
            p("r" + str(i), 0, -right + k * gap / 2, door)
        return pts

    rows = {
        19: dict(
            Aw=(466, 266),
            Awt=(466, 215),
            Bwt=(550, 215),
            b0t=(764, 151),
            b0=(764, 352),
            b1t=(840, 159),
            b1=(840, 339),
            Be=(858, 344),
            d0=(870, 341),
            d0t=(870, 152),
        ),
        20: dict(
            Bwt=(406, 211),
            Cwt=(490, 211),
            b1t=(172, 181),
            b1=(172, 318),
            b0t=(212, 179),
            b0=(212, 317),
            Be=(160, 319),
            r1t=(147, 173),
            r1=(147, 320),
            c0t=(681, 181),
            c0=(681, 313),
            c1t=(731, 183),
            c1=(731, 316),
            Ce=(741, 319),
        ),
        21: dict(
            Cwt=(608, 217),
            Dwt=(698, 217),
            c1t=(372, 182),
            c1=(372, 317),
            c0t=(417, 180),
            c0=(417, 319),
            Ce=(360, 320),
            e0t=(886, 182),
            e0=(886, 314),
            e1t=(932, 184),
            e1=(932, 314),
            De=(957, 319),
            v0=(82, 357),
            v1=(243, 360),
            v0t=(82, 202),
            v1t=(243, 202),
        ),
        40: dict(
            Dwt=(792, 214),
            Ewt=(880, 214),
            e1=(543, 317),
            e1t=(543, 181),
            e0t=(590, 178),
            e0=(590, 316),
            De=(523, 315),
            Ee=(217, 310),
        ),
        41: dict(
            g0t=(186, 204),
            g1t=(240, 207),
            g0=(186, 319),
            g1=(240, 319),
            Det=(487, 213),
            Eet=(406, 213),
        ),
    }
    return report(rows, cameras, priors, model)


if __name__ == "__main__":
    partition()


def hall():
    """X toward 206, Z toward the lobby. Plan origin at the middle of
    the wall with the large screen. The pillars, the four side openings
    and the school are determined from the angles, not the marker IDs."""
    priors = dict(
        w=(13.96, 0.28),
        depth=(13.413, 0.35),
        height=(2.1, 0.1),
        door=(0.87, 0.08),
        pair=(1.34, 0.19),
        grey=(1.27, 0.15),
        small=(0.88, 0.12),
        towards=(2.38, 0.55),
        rear=(10.93, 1.34),
        opposite=(11.02, 0.52),
        left=(2.34, 0.26),
        back=(0.985, 0.15),
        strip=(2.043, 0.14),
        face=(4.07, 0.27),
        school=(5.96, 0.81),
        wing=(7.92, 0.34),
        sw=(4.81, 0.42),
        base=(1.625, 0.197),
        top=(4.43, 0.405),
        px=(2.49, 0.26),
        z0=(4.24, 0.47),
        z1=(9.13, 0.53),
        col=(0.53, 0.08),
        middle=(6.61, 0.511),
    )
    cameras = {
        22: [-0.19, 9.79, 1.532, 102],
        23: [-3.226, 2.38, 1.558, 29],
        24: [3.118, 2.37, 1.559, 29],
        25: [8.27, 6.81, 1.6, 43],
        28: [11.867, 5.483, 1.55, -63],
    }

    def model(
        w,
        depth,
        height,
        door,
        pair,
        grey,
        small,
        towards,
        rear,
        opposite,
        left,
        back,
        strip,
        face,
        school,
        wing,
        sw,
        base,
        top,
        px,
        z0,
        z1,
        col,
        middle,
    ):
        pts = {}

        def p(key, x, z):
            pts[key] = (x, z, 0)
            pts[key + "t"] = (x, z, height)

        for i, k in enumerate([-1, 1]):
            s = str(i)
            p("g" + s, grey * k + door / 2, depth)
            p("i" + s, grey * k - door / 2, depth)
            p("f" + s, (w / 2 - back) * k - grey / 2, 0)
            p("a" + s, (w / 2 - back) * k + grey / 2, 0)
            p("r" + s, w / 2, rear + pair / 2 * k)
            p("e" + s, w / 2, towards + small / 2 * k)
            p("m" + s, -w / 2, opposite + pair / 2 * k)
            p("n" + s, -w / 2, left + door / 2 * k)
            p("u" + s, w / 2 + strip, school + door / 2 * k)
            p("b" + s, w / 2 + strip + wing * i, face)
            p("c" + s, w / 2 + strip + wing * i, depth)
            p("y" + s, w / 2, middle + col / 2 * k)
            pts["s" + s] = (k * sw / 2, 0.132, base)
            pts["t" + s] = (k * sw / 2, 0.132, top)
            for j, t in enumerate([-1, 1]):
                for l, q in enumerate([-1, 1]):
                    p("k" + s + str(j) + str(l), k * px + t * col / 2, z0 + q * col / 2)
                    p("l" + s + str(j) + str(l), k * px + t * col / 2, z1 + q * col / 2)
        p("edge", w / 2, depth)
        return pts

    rows = {
        22: dict(
            g1t=(370, 221),
            i1t=(405, 220),
            g0t=(484, 220),
            i0t=(522, 222),
            s0=(896, 239),
            s1=(10, 239),
            t0=(896, 191),
            t1=(10, 191),
            f0t=(841, 235),
            a0t=(852, 235),
            f1t=(54, 235),
            a1t=(64, 235),
            n1t=(820, 234),
            n0t=(829, 234),
            e0t=(84, 235),
            e1t=(94, 235),
            m1t=(656, 232),
            m0t=(679, 232),
            r0t=(211, 232),
            r1t=(234, 232),
            l001=(751, 305),
            l011=(764, 314),
            l010=(792, 309),
            l100=(119, 298),
            l101=(145, 307),
            l111=(157, 303),
        ),
        23: dict(
            s0=(114, 228),
            s1=(347, 235),
            n1t=(880, 225),
            n0t=(902, 225),
            n1=(880, 279),
            n0=(902, 279),
            f0=(941, 276),
            a0=(954, 281),
            f0t=(941, 225),
            a0t=(954, 223),
            e0t=(393, 232),
            e1t=(408, 232),
            e0=(393, 261),
            e1=(408, 261),
            k110=(457, 276),
            k100=(464, 280),
            k101=(481, 279),
        ),
        24: dict(
            s0=(922, 239),
            s1=(43, 231),
            e0=(380, 299),
            e1=(421, 299),
            e0t=(380, 226),
            e1t=(421, 226),
            f1=(276, 312),
            a1=(311, 300),
            f1t=(276, 213),
            a1t=(311, 220),
            n0t=(891, 233),
            n1t=(880, 233),
            n0=(891, 257),
            n1=(880, 257),
            k100=(778, 305),
            k111=(738, 315),
            y0=(484, 295),
            y1=(504, 290),
            r0t=(593, 234),
            r1t=(600, 235),
        ),
        25: dict(
            b0=(181, 289),
            c0=(590, 278),
            edge=(641, 281),
            u0t=(205, 218),
            u1t=(231, 212),
            u0=(205, 301),
            u1=(231, 316),
            r1t=(674, 218),
            r0t=(700, 211),
            r1=(674, 301),
            r0=(700, 321),
        ),
        28: dict(
            b0=(280, 310),
            b1=(673, 298),
            u1t=(143, 219),
            u0t=(182, 218),
            u0=(182, 307),
            c0t=(47, 228),
        ),
    }
    return report(rows, cameras, priors, model)


if __name__ == "__main__":
    hall()
