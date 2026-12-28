"""Three spheres, one common aspect ratio. Compare plan shapes independently
from any current teaching use. Pixel centres on a 1600x800 equirectangular
view. The additional vertical seam on the poster wall is not a window edge.
The two comparison shapes have tight numeric bounds solely to hold them
at the dimensions of each drawing. This is not a measurement tolerance.
"""

import numpy as np
from bundle import angular_fit
from stromynka_sun_fit import lab as rectangular


def lab(margin, **args):
    return dict(rectangular(**args), col=[args["W"], args["D"] - margin, args["ct"]])


oP = dict(
    margin=(1, 0.35),
    W=(5.548, 1.12),
    D=(7.258, 1.16),
    du=(3.47, 1.41),
    dw=(0.854, 0.089),
    dh=(2.044, 0.096),
    ct=(2.84, 0.281),
    sill=(0.78, 0.116),
    high=(2.735, 0.292),
    offset=(0.55, 0.105),
    sep=(0.521, 0.096),
    wa=(1.34, 0.465),
    wb=(2.882, 0.73),
    middle=(0.375, 0.148),
    bottom=(1.12, 0.213),
    sw=(2.023, 0.391),
    sh=(1.563, 0.358),
)
oC = {
    51: [3.48, 1.475, 1.55, 315],
    52: [4.443, 5.267, 1.55, 240],
    53: [1.214, 5.18, 1.55, 341],
}
frames = [
    [
        51,
        dict(
            c0t=(240, 316),
            c1t=(852, 309),
            f1t=(1244, 356),
            f0t=(1481, 356),
            col=(1223, 350),
            d0t=(516, 332),
            d1t=(664, 336),
            e0t=(271, 295),
            e1t=(443, 208),
            e0b=(272, 427),
            e1b=(440, 458),
            w00t=(1245, 357),
            w01t=(1303, 355),
            w10t=(1352, 352),
            w11t=(1481, 352),
        ),
    ],
    [
        52,
        dict(
            c0t=(749, 351),
            c1t=(1027, 344),
            f1t=(61, 297),
            f0t=(437, 339),
            col=(1599, 256),
            d0t=(865, 384),
            d1t=(908, 383),
            d0b=(865, 487),
            d1b=(907, 491),
            e0t=(775, 356),
            e1t=(850, 351),
            e0b=(775, 413),
            e1b=(848, 417),
            w00t=(63, 300),
            w01t=(200, 291),
            w10t=(299, 302),
            w11t=(424, 339),
            w01b=(199, 463),
            w10b=(300, 466),
            w11b=(422, 431),
        ),
    ],
    [
        53,
        dict(
            c0t=(391, 333),
            c1t=(658, 359),
            f1t=(968, 351),
            f0t=(1349, 300),
            col=(920, 347),
            d0t=(550, 383),
            d1t=(583, 384),
            d0b=(550, 483),
            d1b=(581, 478),
            e0t=(452, 343),
            e1t=(542, 348),
            e0b=(451, 415),
            e1b=(538, 417),
            w00t=(970, 352),
            w01t=(1012, 334),
            w10t=(1070, 318),
            w11t=(1345, 302),
            w10b=(1070, 475),
            w11b=(1344, 482),
        ),
    ],
]
oM = {i: [(k, *v) for k, v in points.items()] for i, points in frames}

models = [
    ("free", {}),
    ("399b", dict(W=(5.846, 0.0001), D=(6.815, 0.0001))),
    ("385", dict(W=(5.124, 0.0001), D=(7.641, 0.0001))),
]


def check(name, priors, omit):
    p, cams, errors = angular_fit(oP | priors, oC, oM, lab, width=1600, omit=omit)
    e = np.concatenate(list(errors.values()))
    print(
        f"{name:6} omit={str(omit):4} n={len(e)} W/D={p['W']/p['D']:.4f} offset={p['du']/p['W']:.4f} median={np.median(e):.3f}° p90={np.percentile(e,90):.3f}°"
    )


if __name__ == "__main__":
    for omit in [None, *oC]:
        for key, priors in models:
            check(key, priors, omit)
