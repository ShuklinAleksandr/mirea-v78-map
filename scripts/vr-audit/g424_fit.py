"""Cross-check the ray picks for Г-424-1 (1600 × 800 panoramas).

Camera guesses and priors use the local room axes of the floor plan.
See docs/vr-audit/g-labs.md for the source images and limitations.
"""

import numpy as np
from bundle import angular_fit
from radio_labs_fit import surface


Q = dict(
    width=(8.4, 1.42),
    depth=(10.4, 1.95),
    height=(2.91, 0.26),
    doorx=(4.76, 1.1),
    leaf=(0.88, 0.16),
    doorheight=(2.04, 0.12),
    pier=(4.15, 0.66),
    pierw=(0.44, 0.15),
    pierd=(0.38, 0.19),
    sill=(0.78, 0.13),
    screenx=(2.94, 0.88),
    screenw=(1.87, 0.23),
    screentop=(2.62, 0.25),
    screenb=(1.08, 0.22),
    beam=(6.15, 0.88),
)


def model(
    width,
    depth,
    height,
    doorx,
    leaf,
    doorheight,
    pier,
    pierw,
    pierd,
    sill,
    screenx,
    screenw,
    screentop,
    screenb,
    beam,
):
    pts = {}

    def tag(k, x, y, top=height, bottom=0):
        pts[k] = (x, y, bottom)
        pts[k + "1"] = (x, y, top)
        pts[k + "s"] = (x, y, sill)

    tag("A", 0, 0)
    tag("B", width, 0)
    tag("C", 0, depth)
    tag("D", width, depth)
    tag("L", doorx - leaf / 2, 0, doorheight)
    tag("R", doorx + leaf / 2, 0, doorheight)
    tag("S", screenx - screenw / 2, 0.055, screentop, screenb)
    tag("T", screenx + screenw / 2, 0.055, screentop, screenb)
    tag("P", pier - pierw / 2, depth - pierd)
    tag("U", pier - pierw / 2, depth)
    tag("Q", pier + pierw / 2, depth - pierd)
    tag("V", pier + pierw / 2, depth)
    tag("E", 0, beam)
    tag("F", width, beam)
    return pts


cams = {
    197: [6.15, 2.4, 1.56, 107],
    198: [2.15, 8.52, 1.54, 200],
    199: [6.21, 8.52, 1.56, 216],
}
marks = {
    197: [
        ("A1", 1239, 338),
        ("B1", 121, 279),
        ("C1", 903, 358),
        ("D1", 680, 351),
        ("L", 1449, 534),
        ("R", 1537, 541),
        ("L1", 1449, 345),
        ("R1", 1537, 342),
        ("S", 1319, 405),
        ("S1", 1319, 306),
        ("T", 1438, 409),
        ("T1", 1438, 272),
        ("P1", 807, 352),
        ("Q1", 797, 352),
        ("E1", 1005, 342),
        ("F1", 606, 303),
    ],
    198: [
        ("A1", 1048, 356),
        ("B1", 1259, 361),
        ("C1", 546, 265),
        ("D1", 1574, 338),
        ("Us", 88, 456),
        ("U1", 88, 250),
        ("P1", 48, 242),
        ("Cs", 545, 450),
        ("L1", 1189, 387),
        ("R1", 1215, 387),
        ("S1", 1141, 362),
        ("T1", 1188, 362),
        ("T", 1188, 400),
        ("E1", 959, 301),
        ("F1", 1398, 335),
    ],
    199: [
        ("A1", 901, 365),
        ("B1", 1100, 357),
        ("C1", 599, 334),
        ("D1", 1593, 267),
        ("Vs", 471, 454),
        ("V1", 471, 245),
        ("Q1", 513, 232),
        ("L", 1023, 440),
        ("R", 1049, 440),
        ("L1", 1023, 386),
        ("R1", 1049, 386),
        ("S1", 974, 361),
        ("T1", 1020, 361),
        ("S", 974, 401),
        ("T", 1020, 401),
        ("E1", 773, 338),
        ("F1", 1204, 291),
    ],
}

tops = {
    197: [
        (88, 512),
        (336, 591),
        (560, 533),
        (643, 477),
        (690, 452),
        (710, 439),
        (792, 435),
        (805, 445),
        (836, 465),
        (878, 488),
        (974, 536),
        (992, 527),
        (1168, 551),
        (1151, 463),
        (1204, 434),
    ],
    198: [
        (449, 510),
        (645, 575),
        (906, 535),
        (994, 491),
        (1035, 462),
        (1067, 445),
        (1155, 434),
        (1177, 448),
        (1216, 467),
        (1275, 516),
        (1329, 549),
        (1524, 582),
    ],
    199: [
        (87, 522),
        (443, 515),
        (672, 573),
        (888, 521),
        (954, 469),
        (991, 441),
        (1076, 442),
        (1091, 456),
        (1112, 477),
        (1154, 509),
        (1225, 549),
        (1454, 584),
    ],
}


def verify():
    for omit in (None, *cams):
        p, cameras, errors = angular_fit(Q, cams, marks, model, width=1600, omit=omit)
        sample = np.concatenate(list(errors.values()))
        ratio = p["width"] / (p["depth"] + p.get("recess", 0))
        print(
            f"omit {omit} n={len(sample)} W/D={ratio:.4f} door={p['doorx']/p['width']:.4f} median={np.median(sample):.3f}° p90={np.percentile(sample,90):.3f}° max={np.max(sample):.3f}°"
        )
        if omit is None:
            for i, c in cameras.items():
                print(
                    i,
                    "worktops",
                    np.array([surface(c, *pt) for pt in tops[i]]).round(2).tolist(),
                )


if __name__ == "__main__":
    verify()
