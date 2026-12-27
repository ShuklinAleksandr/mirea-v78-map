"""Debug view of a selected map region. +X right, +Z down, one scale on both axes."""

from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Polygon, Point, LineString, box
from source import CACHE, read


def plan(
    campus,
    level,
    bounds,
    size,
    graph=True,
    labels=True,
    snapshot="effective",
    font=None,
):
    data = read(CACHE / snapshot / (campus + ".json"))
    f = next(item for item in data["maps"] if item["level"] == level)
    g = data["graph"]
    x, z, u, v = bounds
    view = box(x, z, u, v)
    scale = min(size / (u - x), size / (v - z))
    frame = Image.new(
        "RGB", (round((u - x) * scale), round((v - z) * scale)), "#faf7f0"
    )
    draw = ImageDraw.Draw(frame)
    if not font:
        fonts = [
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "C:/Windows/Fonts/arial.ttf",
        ]
        font = next((str(s) for s in fonts if Path(s).is_file()), "DejaVuSans.ttf")
    small = ImageFont.truetype(font, 12)
    big = ImageFont.truetype(font, 15)

    def cv(a):
        return (round((a[0] - x) * scale), round((a[1] - z) * scale))

    def dot(p, r, color):
        a, b = cv(p)
        draw.ellipse([a - r, b - r, a + r, b + r], fill=color)

    def line(p, q, width, color):
        draw.line([cv(p), cv(q)], width=width, fill=color)

    def label(p, text, offset, color, large=False):
        a, b = cv(p)
        draw.text(
            (a, b + offset),
            text,
            fill=color,
            anchor="mm",
            font=big if large else small,
            stroke_width=1,
            stroke_fill="white",
        )

    captions = []
    for p in f["polygons"]:
        shape = Polygon(p["points"], p.get("holes", []))
        if not shape.intersects(view):
            continue
        color = "#deedf6" if p.get("roomId") else "#e2f4eb"
        draw.polygon([cv(a) for a in p["points"]], color, "#bfbdaf")
        for hole in p.get("holes", []):
            draw.polygon([cv(a) for a in hole], "white")
        part = shape.intersection(view)
        if part.area * scale**2 > 260:
            anchor = part.representative_point().coords[0]
            text = p["id"].split("-")[-1]
            if p.get("label"):
                text = p["label"][:22] + " · " + text
            captions.append((anchor, text, 0, "#153650", True))
    for item in f.get("cutouts", []):
        draw.polygon([cv(a) for a in item["points"]], "#bdc1d9")
    for wall in f["walls"]:
        line(wall["a"], wall["b"], max(1, min(5, round(scale * 0.1))), "#26363a")
    nodes = {n["id"]: n for n in g["nodes"] if n["floorId"] == f["id"]}
    if graph:
        for edge in g["edges"]:
            a = nodes.get(edge["from"])
            b = nodes.get(edge["to"])
            if not (a and b):
                continue
            disabled = not edge["eligible"] or edge["id"] in data["blocked"]
            line(a["position"], b["position"], 1, "#e49793" if disabled else "#94b6bf")
    for door in f["doors"]:
        a, b = door["a"], door["b"]
        p = [(s + t) / 2 for s, t in zip(a, b)]
        line(a, b, 3, "#1d9d4f")
        if labels and view.covers(Point(p)):
            captions.append((p, "d" + door["id"].split("-")[-1], -9, "#137444"))
    for n in nodes.values():
        p = n["position"]
        if not view.covers(Point(p)):
            continue
        if graph and n["kind"] not in ("stairs", "landing"):
            dot(p, 2, "#357990")
        if n["kind"] in ("stairs", "landing"):
            dot(p, 5, "#db3588")
            refs = [
                e["id"].split(":")[-1]
                for e in g["edges"]
                if e["kind"] == "stairs" and n["id"] in (e["from"], e["to"])
            ]
            captions.append(
                (p, ("+".join(refs) or n.get("shaftId", "?")), 12, "#b22361", True)
            )
    if labels:
        for cap in captions:
            label(*cap)
        step = 1 if scale > 38 else 5 if scale > 7 else 20
        for a in range(int(x // step * step), int(u + 1), step):
            label([a, z], str(a), 9, "#544349")
        for b in range(int(z // step * step), int(v + 1), step):
            label([x + 18 / scale, b], str(b), 0, "#544349")
    frame.save(CACHE / "plan.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("campus")
    parser.add_argument("level", type=int)
    parser.add_argument("bounds", nargs=4, type=float)
    parser.add_argument("--size", type=int, default=950)
    parser.add_argument("--no-graph", action="store_true")
    parser.add_argument("--no-labels", action="store_true")
    parser.add_argument("--snapshot", default="effective")
    parser.add_argument("--font")
    args = parser.parse_args()
    plan(
        args.campus,
        args.level,
        args.bounds,
        args.size,
        not args.no_graph,
        not args.no_labels,
        args.snapshot,
        args.font,
    )
