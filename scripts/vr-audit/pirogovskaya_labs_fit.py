"""Rectify seven teaching rooms against actual luminaires, not panorama pixel widths.

All quantities are in relative ceiling modules, no claim of metric scale.
The gridded results are independent of the MP-1 plan and the search index.
Run after caching the ИТХТ photographs, see docs/vr-audit/pirogovskaya-labs.md.
"""

from panoramas import tours, walk, image_url
from source import local, CACHE
import numpy as np, cv2, views
from d313_fit import image_ray
from rotation import rotation
from scipy.optimize import least_squares


def grid_norm(n, frame, yaw):
    s = 800
    f = 139
    square = n in range(198, 204)
    lab = n in (65, 66)
    if square:
        s = 1000
        f = 148
    if lab:
        s = 1080
        f = 151
    if n in range(67, 73):
        s = 1080
        f = 158 if n != 72 else 140
    im = views.perspective(frame, s, yaw, 90, f)
    plane = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    mask = cv2.morphologyEx(
        (plane > 218).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)
    )
    cnt, _, stats, pt = cv2.connectedComponentsWithStats(mask)
    centers = [
        a
        for (x, y, w, h, area), a in zip(stats, pt)
        if (350 if square or n in range(67, 73) else 740) < area < 7600
        and 0.7 < w / h < 1.4
    ]
    pairs = []
    if n == 72:
        assert len(centers) == 4, (n, len(centers))
        # One nearly collinear set. Not enough to recover the room shape.
        return None
    if 67 <= n <= 71:
        # Partial ceiling views from the continuous extrusion bay. The local
        # y origin follows the first visible row in this crop, not a doorway.
        seeds = {
            67: (485, 145, 143, 145, 7),
            68: (480, 380, 134, 131, 6),
            69: (351, 441, 134, 127, 5),
            70: (360, 63, 142, 146, 7),
            71: (390, 38, 124, 122, 6),
        }
        x0, y0, dx, dy, rows = seeds[n]
        for j in range(rows):
            for k in range(3):
                q = np.array([x0 + dx * k - (11 * j if n == 71 else 0), y0 + dy * j])
                pixel = min(centers, key=lambda xy: np.linalg.norm(xy - q))
                if np.linalg.norm(pixel - q) < 55:
                    pairs.append(
                        (image_ray(pixel, [yaw, 90, f, s]), (3 * k - 3, 3 * j))
                    )
        assert len(pairs) >= 12, (n, len(pairs))
    elif square or lab:
        # Fit the points in their own ceiling lattice, allowing occluded
        # lamps at the projector, machines or the crop. Seed only the row
        # and column identities. The actual centroids come from the sphere.
        layouts = {
            198: (4, 4, 394, 292, 72, 74),
            199: (4, 4, 432, 467, 71, 74),
            200: (4, 4, 315, 460, 73, 74),
            201: (6, 6, 152, 148, 78, 79),
            202: (6, 6, 242, 388, 78, 78),
            203: (6, 6, 519, 277, 76, 76),
            65: (3, 6, 458, 253, 169, 110),
            66: (3, 6, 357, 33, 160, 106),
        }
        nx, ny, x0, y0, dx, dy = layouts[n]
        for j in range(ny):
            for k in range(nx):
                expected = np.array(
                    [
                        x0 + dx * k - (11 * j if n == 203 else 0),
                        y0 + dy * j + (11 * k if n == 203 else 0),
                    ]
                )
                pixel = min(centers, key=lambda xy: np.linalg.norm(xy - expected))
                if np.linalg.norm(pixel - expected) < min(dx, dy) * 0.43:
                    pairs.append(
                        (
                            image_ray(pixel, [yaw, 90, f, s]),
                            ((k - (nx - 1) * 0.5) * (3 if lab else 2), 2 * j),
                        )
                    )
        assert len(pairs) > 0.67 * nx * ny
    else:
        assert len(centers) == 12, (n, len(centers))
        centers = sorted(centers, key=lambda xy: xy[1])
        i = 0
        for j in range(8):
            row = sorted(centers[i : i + 1 + j % 2], key=lambda xy: xy[0])
            for k, xy in enumerate(row):
                pairs.append((image_ray(xy, [yaw, 90, f, s]), (k * 2 - (j % 2), j)))
            i += len(row)
    # The lamp rows increase along the second axis. Camera Z denotes
    # positive distance below the ceiling plane.
    normals = np.array([p[0] for p in pairs])
    truth = np.array([p[1] for p in pairs])

    def loss(args):
        X, Y, Z, yaw, p, r = args
        rays = normals @ rotation([yaw, p, r]).T
        return ((rays[:, :2] / rays[:, 2:] * Z + [X, Y]) - truth).flatten()

    # Looking upward reverses the lateral direction.
    truth[:, 0] *= -1
    start = [0, 5 if n in [43, 45, 194, 196] else 2, 4, 90 - yaw, 0, 0]
    res = least_squares(loss, start)
    return res.x, np.mean(np.abs(loss(res.x))), len(pairs)


def frames():
    info, d = next(t for t in tours() if t[0]["key"] == "itht")
    states = list(walk(d).values())
    for n, yaw in [
        (43, 90),
        (44, 98),
        (196, -25),
        (197, -25),
        (45, -70),
        (46, 42),
        (194, -25),
        (195, -25),
        (198, -27),
        (199, -21),
        (200, -27),
        (201, -32),
        (202, -34),
        (203, -22),
        (65, 152),
        (66, 148),
        (67, 65),
        (68, 13),
        (69, 18),
        (70, 64),
        (71, 155),
        (72, 4),
    ]:
        frame = cv2.imread(str(local(image_url(info, states[n - 1])[0])))
        fit = grid_norm(n, frame, yaw)
        if fit is not None:
            yield n, frame, fit


def resample(img, cam, plane):
    x, y, z = plane
    a, b, h = np.moveaxis(
        (np.stack((x, y, z), axis=-1) - cam[:3] * [1, 1, -1]) @ rotation(cam[3:]), -1, 0
    )
    mh, mw = img.shape[:2]
    u = np.arctan2(b, a) / (2 * np.pi) + 0.5
    v = 0.5 - np.arctan2(h, np.hypot(a, b)) / np.pi
    return cv2.remap(
        img,
        (u * mw - 0.5).astype("f"),
        (v * mh - 0.5).astype("f"),
        cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_WRAP,
    )


# Independent picks on the rectified front wall. Pixels are relative to
# the per-frame crop (5.8 by 6.8 grid modules, 0.018 module per pixel).
# Door jambs, fuse box centre, outlet, wall switch, sounder, lower sockets.
controls = {
    44: [(213, 169), (303, 169), (151, 179), (159, 268), (197, 277), (262, 59)],
    197: [(213, 169), (303, 169), (155, 179), (163, 268), (198, 276), (261, 59)],
    46: [
        (200, 170),
        (290, 170),
        (159, 173),
        (140, 266),
        (185, 274),
        (228, 56),
        (139, 330),
    ],
    195: [
        (200, 170),
        (288, 170),
        (158, 173),
        (140, 266),
        (184, 274),
        (228, 56),
        (140, 330),
    ],
}

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--inspect",
        action="store_true",
        help="Reproject locally for review, outside the app and Git",
    )
    args = parser.parse_args()
    count = 0
    for n, img, (cam, err, used) in frames():
        count += used
        print(n, used, cam.round(3), round(err, 4))
        if err > 0.05:
            raise ValueError(n)
        if args.inspect:
            out = CACHE / "ceiling-fit"
            out.mkdir(exist_ok=True)
            if n in [43, 44, 45, 46, 194, 195, 196, 197]:
                x, h = np.meshgrid(
                    np.arange(2.9, -2.9, -0.018), np.arange(-0.0, -6.8, -0.018)
                )
                cv2.imwrite(
                    str(out / f"face-{n}.png"), resample(img, cam, [x, h * 0 + 8.13, h])
                )
            x, y = np.meshgrid(np.arange(-7.0, 7.0, 0.025), np.arange(-3, 24, 0.025))
            for label, z in [("ceiling", 0.0), ("work", -cam[2] - 1.13)]:
                cv2.imwrite(
                    str(out / f"{label}-{n}.png"), resample(img, cam, [x, y, y * 0 + z])
                )
    print("centres", count)
    for a, b in [(44, 197), (46, 195), (44, 46), (197, 195)]:
        k = min(len(controls[a]), len(controls[b]))
        e = (
            np.linalg.norm(
                np.array(controls[a][:k]) - np.array(controls[b][:k]), axis=1
            )
            * 0.018
        )
        print(
            a,
            b,
            "median/max displacement in grid units",
            np.round([np.median(e), np.max(e)], 3),
        )
