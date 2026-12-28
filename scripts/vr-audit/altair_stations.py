"""Altair, 1st floor. Test the handedness of the three electronics labs
without telling the fitter which side the door is on. The data are (x,y)
in the tour previews. Metres are approximate and local to the inset plan.
"""

from altair_upper import report


def labs():
    # Facing the door, its host is x=0, z increases to the observer's right.
    # A and B face us. D and C are the far corners, beside the windows.
    def model(w, d, h, m, leaf, height, reveal):
        pts = {}
        for label, x, z in [("A", 0, 0), ("B", 0, w), ("C", -d, w), ("D", -d, 0)]:
            pts[label] = (x, z, 0)
            pts[label + "t"] = (x, z, h)
        for k, t in enumerate([-1, 1]):
            z = m + t * leaf / 2
            pts["e" + str(k)] = (reveal, z, 0)
            pts["t" + str(k)] = (reveal, z, height)
        return pts

    priors = dict(
        w=(4.85, 0.32),
        d=(7.43, 0.44),
        h=(2.76, 0.18),
        m=(2.42, 1.96),
        leaf=(0.836, 0.068),
        height=(2.05, 0.076),
        reveal=(0.19, 0.089),
    )
    data = [
        (
            {49: [-1.6, 2.38, 1.42, 39], 50: [-5.01, 2.09, 1.55, -58]},
            {
                49: dict(
                    At=(149, 200),
                    Bt=(420, 192),
                    Ct=(730, 220),
                    Dt=(844, 220),
                    t0=(327, 208),
                    t1=(375, 210),
                    e0=(327, 332),
                    e1=(375, 323),
                ),
                50: dict(
                    At=(571, 218),
                    Bt=(701, 218),
                    Ct=(31, 201),
                    Dt=(273, 201),
                    t0=(664, 229),
                    t1=(683, 229),
                    e0=(664, 281),
                    e1=(683, 281),
                ),
            },
        ),
        (
            {53: [-1.3, 1.83, 1.53, -42], 55: [-4.88, 2.22, 1.52, -3]},
            {
                53: dict(
                    At=(437, 185),
                    Bt=(760, 197),
                    Ct=(43, 223),
                    Dt=(157, 223),
                    t0=(502, 204),
                    t1=(560, 201),
                    e0=(502, 342),
                    e1=(560, 351),
                ),
                55: dict(
                    At=(410, 208),
                    Bt=(582, 202),
                    Ct=(920, 214),
                    Dt=(157, 213),
                    t0=(440, 225),
                    t1=(458, 225),
                    e0=(440, 281),
                    e1=(458, 281),
                ),
            },
        ),
        (
            {57: [-1.8, 3.0, 1.47, -161], 58: [-4.84, 2.19, 1.54, -168]},
            {
                57: dict(
                    At=(820, 197),
                    Bt=(135, 178),
                    Ct=(471, 218),
                    Dt=(578, 218),
                    t0=(938, 198),
                    t1=(47, 201),
                    e0=(938, 346),
                    e1=(47, 351),
                ),
                58: dict(
                    At=(861, 214),
                    Bt=(20, 214),
                    Ct=(345, 201),
                    Dt=(558, 201),
                    t0=(927, 227),
                    t1=(947, 227),
                    e1=(947, 279),
                ),
            },
        ),
    ]
    for cameras, marks in data:
        p, _ = report(marks, cameras, priors, model)
        print("Door, fraction from the left looking out", round(p["m"] / p["w"], 3))


def coding():
    # Coordinates from the north-west corner, +x east, +z south.
    # Neither the width of the south door nor its offset use the plan.
    # A,B,C,D = SW,NW,NE,SE. F at the central pier. G = south door.
    priors = dict(
        w=(9.8, 0.85),
        d=(9.8, 0.85),
        h=(2.76, 0.18),
        m=(4.9, 3.0),
        width=(1.54, 0.21),
        height=(2.05, 0.094),
        small=(0.88, 0.08),
        r=(6.92, 1.98),
        cx=(4.92, 0.47),
        cz=(4.91, 0.47),
        j=(0.20, 0.135),
    )

    def model(w, d, h, m, width, height, small, r, cx, cz, j):
        pts = {}
        # At A and D measure the projecting corners of two posts. D is
        # on the room side of the recess behind the small table (view 60).
        for label, x, z in [
            ("A", 0.273, d - 0.238),
            ("B", 0, 0),
            ("C", w, 0),
            ("D", w - 1.11, d - 0.264),
            ("F", cx, cz),
            ("W", 0.132, cz),
            ("N", cx, 0.132),
            ("E", w - 0.132, cz),
            ("S", cx, d - 0.132),
        ]:
            pts[label] = (x, z, 0)
            pts[label + "t"] = (x, z, h)
        for k, t in enumerate([-1, 1]):
            x = m - t * width / 2
            z = r + t * small / 2
            pts["g" + str(k)] = (x, d + j, 0)
            pts["gt" + str(k)] = (x, d + j, height)
            pts["s" + str(k)] = (w + j, z, 0)
            pts["st" + str(k)] = (w + j, z, height)
        return pts

    cameras = {
        59: [2.8, 8.35, 1.56, 244],
        60: [7.95, 8.16, 1.59, 170],
        61: [7.51, 2.52, 1.55, 14],
        62: [2.48, 2.32, 1.55, -63],
    }
    rows = {
        59: dict(
            At=(217, 184),
            A=(215, 321),
            Bt=(505, 226),
            Ct=(656, 222),
            Dt=(822, 216),
            Ft=(633, 209),
            St=(870, 189),
            S=(870, 315),
            gt0=(955, 209),
            gt1=(113, 204),
            g0=(955, 331),
            g1=(113, 335),
            st0=(787, 231),
            st1=(802, 231),
            s0=(787, 267),
            s1=(802, 267),
        ),
        60: dict(
            At=(483, 222),
            A=(483, 269),
            Ct=(817, 224),
            Dt=(199, 187),
            D=(199, 318),
            Et=(887, 203),
            E=(887, 292),
            Ft=(665, 203),
            St=(407, 196),
            gt0=(446, 228),
            gt1=(461, 230),
            g0=(446, 279),
            g1=(461, 276),
            st0=(85, 220),
            st1=(115, 221),
            s0=(85, 303),
            s1=(115, 297),
        ),
        61: dict(
            Bt=(19, 221),
            Ct=(309, 203),
            Dt=(654, 223),
            Et=(551, 203),
            E=(551, 299),
            Ft=(804, 199),
            gt0=(753, 232),
        ),
        62: dict(
            At=(939, 219),
            Bt=(292, 207),
            Ct=(608, 220),
            Nt=(522, 205),
            N=(522, 302),
            Wt=(66, 204),
            W=(66, 307),
            Ft=(785, 200),
            gt0=(878, 231),
            gt1=(906, 231),
            g0=(878, 266),
            g1=(906, 266),
        ),
    }
    p, _ = report(rows, cameras, priors, model)
    print("Double door, fraction from the west", round(p["m"] / p["w"], 3))


if __name__ == "__main__":
    labs()
    coding()
