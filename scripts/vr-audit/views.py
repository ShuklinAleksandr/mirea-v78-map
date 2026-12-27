"""Reproject complete spheres, locally. Yaw 0 = middle of JPEG, not geographic north."""

from __future__ import annotations

import argparse
import math
from functools import lru_cache
from urllib.parse import urljoin

import cv2
import numpy as np

from panoramas import image_url, tours, walk
from source import CACHE, Client, local, read


@lru_cache(maxsize=12)
def rays(side, yaw, pitch, fov):
    scale = math.tan(math.radians(fov / 2))
    t = ((np.arange(side, dtype=np.float32) + 0.5) * 2 / side - 1) * scale
    x, y = np.meshgrid(t, -t)
    a = math.radians(pitch)
    z = math.cos(a) - y * math.sin(a)
    up = y * math.cos(a) + math.sin(a)
    u = (np.arctan2(x, z) / (2 * math.pi) + 0.5 + yaw / 360) % 1
    v = 0.5 - np.arctan2(up, np.hypot(x, z)) / math.pi
    return u, v


def perspective(frame, side, yaw=0, pitch=0, fov=96, meta_url=None):
    u, v = rays(side, yaw, pitch, fov)
    h, w = frame.shape[:2]
    result = cv2.remap(
        frame,
        u * w - 0.5,
        np.clip(v * h - 0.5, 0, h - 1),
        cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_WRAP,
    )
    if meta_url:
        # Only tiles intersecting this view. The low resolution image fills any gaps.
        meta = read(local(meta_url))
        x = u * meta["width"]
        y = v * meta["height"]
        client = Client()
        for rect in meta["rectangles"]:
            dx, dy = x - rect["x"], y - rect["y"]
            mask = (0 <= dx) & (dx < rect["width"]) & (0 <= dy) & (dy < rect["height"])
            if not np.any(mask):
                continue
            path = client.get(urljoin(meta_url, rect["route"]), image=True)
            tile = cv2.imread(str(path))
            # Edge tiles are padded on the right, e.g. 820 usable columns out of 1638.
            tile = tile[: rect["height"], : rect["width"]]
            th, tw = tile.shape[:2]
            detail = cv2.remap(
                tile,
                dx * tw / rect["width"] - 0.5,
                dy * th / rect["height"] - 0.5,
                cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REPLICATE,
            )
            result[mask] = detail[mask]
    return result


def sheet(name, numbers, side, angle=None, detail=False):
    info, t = next(pair for pair in tours() if pair[0]["key"] == name)
    states = walk(t)
    keys = list(states)
    rows = []
    for n in numbers:
        state = states[keys[n - 1]]
        url, meta_url = image_url(info, state)
        path = local(url)
        if not path.is_file():
            raise FileNotFoundError(path)
        frame = cv2.imread(str(path))
        targets = [keys.index(link["id"]) + 1 for link in state["links"] if link["id"] in states]
        print(n, state.get("title", ""), targets, [g["title"] for g in state["groupLinks"]])
        if angle:
            result = perspective(frame, side, *angle, meta_url=meta_url if detail else None)
        else:
            views = [
                perspective(frame, side, yaw, tilt)
                for yaw, tilt in [(0, 0), (90, 0), (180, 0), (270, 0), (0, -90), (0, 90)]
            ]
            result = np.concatenate(views, axis=1)
            label = np.full((24, side * 6, 3), 28, np.uint8)
            for i, caption in enumerate(["0", "+90", "180", "-90", "floor", "ceiling"]):
                cv2.putText(
                    label,
                    f"{name} {n}   {caption}",
                    (i * side + 5, 17),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.51,
                    (208, 245, 255),
                    1,
                    cv2.LINE_AA,
                )
            result = np.concatenate([label, result])
        rows.append(result)
    dest = CACHE / "view.jpg"
    if not cv2.imwrite(str(dest), np.concatenate(rows), [cv2.IMWRITE_JPEG_QUALITY, 94]):
        raise IOError(dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tour")
    parser.add_argument("scene", nargs="+", type=int)
    parser.add_argument("--side", type=int, default=288)
    parser.add_argument("--angle", type=float, nargs=3, metavar=("YAW", "PITCH", "FOV"))
    parser.add_argument(
        "--detail", action="store_true", help="request intersecting high-resolution tiles"
    )
    args = parser.parse_args()
    sheet(args.tour, args.scene, args.side, args.angle, args.detail)
