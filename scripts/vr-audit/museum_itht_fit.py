"""ITHT museum, local estimate for each hall. +Z points to the gallery door.
Pixel positions measured at width 1600. Unconstrained camera roll, pitch and
azimuth apart from the weak priors in bundle.py. No pixels needed to rerun.
"""

import argparse
from pathlib import Path
import numpy as np
from bundle import angular_fit
import json
from rotation import rotation
from d313_fit import image_ray

# Left and right here (l/r) are as viewed on entry facing the windows.
priors = dict(
    width=(6.1, 1.1),
    depth=(6.2, 1.1),
    height=(2.91, 0.37),
    door=(0.9, 0.12),
    head=(2.07, 0.08),
    dx=(0.12, 0.31),
    recess=(0.36, 0.2),
    widthN=(1.34, 0.3),
)


def boxRoom(width, depth, height, door, head, dx, recess, widthN):
    w = width / 2
    pts = {}
    for s, k in ((-1, "l"), (1, "r")):
        x = dx + s * door / 2
        pts[k + "head"] = [x, 0, head]
        pts[k + "foot"] = [x, 0, 0]
        pts[k + "niche"] = [dx + s * widthN / 2, -recess, head + 0.13]
        pts[k + "base"] = [dx + s * widthN / 2, -recess, 0]
        pts[k + "dc"] = [s * w, -recess, height]
        pts[k + "wc"] = [s * w, -depth, height]
    return pts


exP = dict(
    **priors,
    clock=(2.49, 0.12),
    clockX=(0.5, 0.16),
    screenX=(-0.5, 0.6),
    screenZ=(0.7, 0.35),
    screenW=(1.35, 0.2),
    screenH=(0.82, 0.15),
    screenY=(2.16, 0.33),
    tableX=(0, 0.6),
    tableZ=(2.0, 0.56),
    tableD=(0.83, 0.16),
    tableW=(1.79, 0.27),
    tableH=(0.74, 0.06),
    lectX=(1.09, 0.37),
    lectZ=(1.34, 0.4),
    lectW=(0.66, 0.17),
    lectH=(1.11, 0.12),
    caseGap=(0.86, 0.23),
    caseTop=(2.24, 0.23),
    flagX=(-1.95, 0.62),
    flagZ=(0.87, 0.37),
    flagY=(2.31, 0.21),
    flagD=(0.88, 0.29),
)


def exhibition(
    clock,
    clockX,
    screenX,
    screenZ,
    screenW,
    screenH,
    screenY,
    tableX,
    tableZ,
    tableD,
    tableW,
    tableH,
    lectX,
    lectZ,
    lectW,
    lectH,
    caseGap,
    caseTop,
    flagX,
    flagZ,
    flagY,
    flagD,
    **room
):
    pts = boxRoom(**room)
    d = -room["depth"]
    pts["clock"] = [room["dx"] + clockX, -room["recess"] - 0.07, clock]
    for s, k in ((-1, "l"), (1, "r")):
        pts[k + "screen"] = [
            screenX + s * screenW / 2,
            d + screenZ,
            screenY + screenH / 2,
        ]
        pts[k + "video"] = [
            screenX + s * screenW / 2,
            d + screenZ,
            screenY - screenH / 2,
        ]
        pts[k + "desk"] = [tableX + s * tableW / 2, d + tableZ + tableD / 2, tableH]
        pts[k + "deskB"] = [tableX + s * tableW / 2, d + tableZ - tableD / 2, tableH]
        pts[k + "lect"] = [lectX + s * lectW / 2, -lectZ, lectH]
        pts[k + "ledge"] = [s * caseGap, -room["recess"] - 0.06, caseTop]
        pts[k + "flag"] = [flagX + s * flagD / 2, d + flagZ, flagY]
    return pts


exC = {
    9: [0, -1.3, 1.56, 120],
    10: [0, -3.3, 1.55, 110],
    11: [-1.6, -3.4, 1.55, 95],
    12: [1.6, -3.5, 1.55, 120],
}
exM = {
    9: [
        ("rhead", 580, 320),
        ("lhead", 751, 316),
        ("rfoot", 584, 625),
        ("lfoot", 754, 626),
        ("rniche", 514, 272),
        ("lniche", 811, 261),
        ("rbase", 521, 676),
        ("lbase", 817, 677),
        ("rdc", 336, 300),
        ("ldc", 1011, 279),
        ("lwc", 1356, 341),
        ("rwc", 16, 343),
        ("clock", 537, 185),
        ("rledge", 392, 334),
        ("lledge", 935, 315),
        ("rscreen", 1512, 343),
        ("lscreen", 1440, 343),
        ("lvideo", 1442, 383),
        ("rvideo", 1511, 383),
        ("lflag", 1390, 361),
        ("rflag", 1431, 359),
        ("ldesk", 1400, 478),
        ("rdesk", 1555, 482),
        ("ldeskB", 1417, 462),
        ("rdeskB", 1533, 461),
        ("llect", 318, 580),
        ("rlect", 309, 510),
    ],
    10: [
        ("rhead", 672, 356),
        ("lhead", 746, 356),
        ("rfoot", 675, 515),
        ("lfoot", 748, 515),
        ("rniche", 664, 344),
        ("lniche", 760, 344),
        ("rbase", 667, 539),
        ("lbase", 761, 539),
        ("rdc", 475, 312),
        ("ldc", 917, 306),
        ("lwc", 1307, 317),
        ("rwc", 79, 318),
        ("clock", 674, 303),
        ("rledge", 582, 355),
        ("lledge", 820, 353),
        ("rscreen", 1536, 302),
        ("lscreen", 1418, 303),
        ("lvideo", 1422, 367),
        ("rvideo", 1533, 367),
        ("lflag", 1341, 337),
        ("rflag", 1411, 332),
        ("ldesk", 1278, 542),
        ("rdesk", 56, 585),
        ("ldeskB", 1359, 504),
        ("llect", 626, 473),
        ("rlect", 558, 465),
    ],
    11: [
        ("rhead", 616, 368),
        ("lhead", 678, 366),
        ("rfoot", 619, 516),
        ("lfoot", 680, 520),
        ("rniche", 594, 359),
        ("rbase", 601, 532),
        ("rdc", 473, 334),
        ("ldc", 871, 299),
        ("lwc", 1384, 307),
        ("rwc", 150, 334),
        ("clock", 600, 323),
        ("rledge", 535, 372),
        ("lledge", 746, 349),
        ("rscreen", 60, 316),
        ("rvideo", 54, 371),
        ("lvideo", 1550, 368),
        ("lflag", 1458, 330),
        ("rflag", 1532, 329),
        ("rdesk", 217, 515),
        ("rdeskB", 149, 493),
        ("llect", 543, 459),
        ("rlect", 505, 453),
    ],
    12: [
        ("lhead", 833, 366),
        ("lfoot", 830, 510),
        ("lniche", 858, 358),
        ("lbase", 856, 525),
        ("rdc", 559, 286),
        ("ldc", 964, 330),
        ("lwc", 1273, 335),
        ("rwc", 50, 309),
        ("clock", 789, 312),
        ("lledge", 901, 368),
        ("rledge", 692, 345),
        ("rscreen", 1441, 309),
        ("lscreen", 1344, 327),
        ("lvideo", 1352, 379),
        ("rvideo", 1446, 374),
        ("lflag", 1292, 357),
        ("rflag", 1344, 351),
        ("ldesk", 1198, 510),
        ("rdesk", 1393, 602),
        ("rdeskB", 1446, 541),
        ("ldeskB", 1280, 499),
        ("llect", 771, 477),
        ("rlect", 693, 478),
    ],
}

hiP = dict(
    **priors,
    groupX=(0, 0.21),
    frontShift=(0, 0.17),
    frontX=(1.68, 0.22),
    frontW=(1.18, 0.17),
    frontD=(0.83, 0.24),
    frontY=(2.23, 0.17),
    frontB=(1.39, 0.14),
    statueX=(0, 0.24),
    statueZ=(1.12, 0.32),
    statueY=(1.9, 0.18),
    lecternX=(0, 0.22),
    lecternZ=(2.5, 0.4),
    lecternW=(0.71, 0.13),
    lecternY=(1.06, 0.14),
    sideD=(1.22, 0.25),
    sideX=(1.15, 0.42),
    sideY=(1.17, 0.11),
    sideW=(0.64, 0.11),
)


def history(
    groupX,
    frontShift,
    frontX,
    frontW,
    frontD,
    frontY,
    frontB,
    statueX,
    statueZ,
    statueY,
    lecternX,
    lecternZ,
    lecternW,
    lecternY,
    sideD,
    sideX,
    sideY,
    sideW,
    **room
):
    pts = boxRoom(**room)
    d = -room["depth"]
    pts["head"] = [statueX, d + statueZ, statueY]
    for s, k in ((-1, "l"), (1, "r")):
        for j, suffix in ((1, "out"), (-1, "in")):
            pts[k + suffix] = [
                frontShift + s * (frontX + j * frontW / 2),
                -frontD,
                frontY,
            ]
            pts[k + suffix + "b"] = [
                frontShift + s * (frontX + j * frontW / 2),
                -frontD,
                frontB,
            ]
            pts[k + "medal" + suffix] = [
                groupX + s * (sideX + j * sideW / 2),
                d + sideD + sideW / 2,
                sideY,
            ]
        pts[k + "book"] = [lecternX + s * lecternW / 2, d + lecternZ, lecternY]
    return pts


hiC = {
    3: [0.1, -2, 1.58, 50],
    4: [1.65, -4.72, 1.55, 5],
    5: [1.55, -2.14, 1.55, 5],
    6: [-1.6, -4.9, 1.59, 39],
    7: [-1.62, -3.96, 1.59, 53],
    8: [-1.64, -2.21, 1.59, 79],
}
hiM = {
    3: [
        ("rfoot", 949, 544),
        ("lfoot", 1040, 542),
        ("rbase", 943, 570),
        ("lbase", 1056, 564),
        ("rdc", 748, 288),
        ("ldc", 1219, 301),
        ("rwc", 301, 325),
        ("rout", 772, 329),
        ("rin", 877, 310),
        ("routb", 772, 417),
        ("rinb", 877, 421),
        ("linb", 1119, 422),
        ("loutb", 1203, 417),
        ("head", 165, 385),
        ("lbook", 115, 502),
        ("rbook", 215, 501),
        ("lmedalout", 49, 456),
        ("lmedalin", 99, 459),
        ("rmedalin", 242, 456),
        ("rmedalout", 287, 454),
    ],
    4: [
        ("lfoot", 1128, 485),
        ("lbase", 1149, 493),
        ("rbase", 1093, 497),
        ("ldc", 1229, 337),
        ("rdc", 933, 301),
        ("lwc", 1516, 335),
        ("rwc", 272, 289),
        ("rout", 979, 347),
        ("rin", 1056, 348),
        ("routb", 980, 415),
        ("rinb", 1057, 414),
        ("linb", 1174, 409),
        ("loutb", 1215, 406),
        ("head", 1558, 374),
        ("lbook", 1412, 475),
        ("rbook", 1418, 510),
        ("rmedalout", 126, 511),
        ("rmedalin", 33, 500),
    ],
    5: [
        ("lfoot", 1175, 524),
        ("lbase", 1211, 542),
        ("rbase", 1130, 568),
        ("ldc", 1295, 323),
        ("lwc", 1584, 349),
        ("rwc", 251, 326),
        ("rout", 905, 290),
        ("rin", 1083, 290),
        ("routb", 905, 429),
        ("rinb", 1083, 428),
        ("linb", 1245, 411),
        ("loutb", 1295, 410),
        ("head", 86, 392),
        ("lbook", 4, 469),
        ("rbook", 62, 477),
        ("rmedalout", 193, 459),
        ("rmedalin", 150, 461),
    ],
    6: [
        ("rfoot", 945, 475),
        ("lfoot", 977, 476),
        ("rbase", 932, 480),
        ("lbase", 993, 485),
        ("rwc", 583, 336),
        ("rdc", 855, 349),
        ("ldc", 1093, 328),
        ("rout", 867, 375),
        ("rin", 904, 371),
        ("routb", 868, 413),
        ("rinb", 905, 413),
        ("lin", 1003, 363),
        ("lout", 1062, 362),
        ("linb", 1004, 412),
        ("loutb", 1063, 413),
        ("head", 650, 384),
        ("lbook", 790, 474),
        ("rbook", 751, 458),
        ("lmedalout", 691, 551),
        ("lmedalin", 677, 503),
    ],
    7: [
        ("rfoot", 869, 505),
        ("rbase", 842, 515),
        ("rdc", 767, 339),
        ("rwc", 493, 346),
        ("lwc", 200, 309),
        ("ldc", 1118, 272),
        ("routb", 771, 414),
        ("rinb", 801, 416),
        ("lin", 943, 329),
        ("lout", 1059, 322),
        ("linb", 944, 421),
        ("loutb", 1060, 421),
        ("head", 449, 392),
        ("lbook", 513, 473),
        ("rbook", 543, 461),
        ("lmedalout", 367, 470),
        ("lmedalin", 412, 463),
    ],
    8: [
        ("rfoot", 791, 529),
        ("rbase", 746, 539),
        ("rdc", 686, 331),
        ("rwc", 418, 349),
        ("lwc", 173, 327),
        ("ldc", 1159, 217),
        ("routb", 686, 415),
        ("rinb", 709, 417),
        ("lin", 857, 282),
        ("lout", 1071, 261),
        ("linb", 859, 437),
        ("loutb", 1074, 440),
        ("head", 365, 392),
        ("lbook", 400, 455),
        ("rbook", 432, 448),
        ("lmedalout", 290, 448),
        ("lmedalin", 328, 443),
    ],
}

# Top slats of each seat back in a gnomonic view of frame 9. Verify the
# central gap in the middle row separately, looking straight down in #10.
backs = [
    [278, 485],
    [390, 494],
    [477, 496],
    [577, 498],
    [684, 503],
    [758, 494],
    [162, 513],
    [241, 551],
    [350, 551],
    [687, 553],
    [810, 555],
    [875, 517],
    [75, 584],
    [171, 640],
    [316, 632],
    [451, 650],
    [612, 658],
    [758, 658],
    [923, 649],
    [939, 603],
]


def assess(P, C, M, model):
    p, cams, errors = angular_fit(P, C, M, model, width=1600)
    d = np.concatenate(list(errors.values()))
    assert np.median(d) < 0.95 and np.max(d) < 3.5
    info = dict(
        bearings=len(d),
        medianDeg=round(float(np.median(d)), 2),
        maxDeg=round(float(np.max(d)), 2),
        coefficients={k: round(float(n), 3) for k, n in p.items()},
        poses={str(i): cam.round(2).tolist() for i, cam in cams.items()},
    )
    if model is exhibition:
        cam = cams[9]

        def ground(x, y):
            v = rotation(cam[3:]) @ image_ray([x, y], [153, -21, 87, 958])
            return (cam[:2] + v[:2] * (0.84 - cam[2]) / v[2]).round(2).tolist()

        info["backTopsAssumedHeight084"] = [ground(*px) for px in backs]
    return info


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    file = Path(__file__).resolve().parents[2] / "docs/vr-audit/museum-itht-fit.json"
    result = {
        "note": "Estimated local units with weak priors. Origin at gallery wall centre. X to the right on entry. Z toward the door. Vertical axis last. Use fractions of floor plan, not survey dimensions.",
        "K101": assess(hiP, hiC, hiM, history),
        "K124": assess(exP, exC, exM, exhibition),
    }
    if parser.parse_args().check:
        assert json.loads(file.read_text()) == result
    else:
        file.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(
        {
            k: (r["bearings"], r["medianDeg"], r["maxDeg"])
            for k, r in result.items()
            if isinstance(r, dict)
        }
    )
