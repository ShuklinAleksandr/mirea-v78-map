"""Independently verify furniture bounds against the full internal polylines.

Run furniture.mjs and furniture.mjs --raw first. To compare the layouts, repeat
both with --before after preparing the reference checkout used by ui.mjs.
"""

import argparse
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
from source import CACHE, REPORT, ROOT, read, save


def measure(walks, key):
    data = read(CACHE / f"furniture-{key}.json")
    assert set(walks) == set(data)
    rows = []
    for name in sorted(walks):
        spec = walks[name]
        d = data[name]
        segments = [
            LineString([spec["points"][k] for k in spec["sides"][i : i + 2]])
            for i in range(0, len(spec["sides"]), 2)
        ]
        curve = unary_union(segments)
        shapes = [Polygon(s["points"]) for s in d["shapes"]]
        distances = [curve.distance(p) for p in shapes]
        rows.append(
            dict(
                room=name,
                label=d["label"],
                links=len(segments),
                envelopes=len(shapes),
                crossing=sum(s < 1e-5 for s in distances),
                insideMargin=sum(s < 0.45 - 1e-6 for s in distances),
                closest=round(min(distances), 4) if distances else None,
            )
        )
    counts = {
        tag: sum(d[tag] for d in rows)
        for tag in ["links", "envelopes", "crossing", "insideMargin"]
    }
    counts["rooms"] = len(rows)
    counts["roomsCrossed"] = sum(d["crossing"] > 0 for d in rows)
    counts["roomsInsideMargin"] = sum(d["insideMargin"] > 0 for d in rows)
    if "effective" in key:
        assert not counts["insideMargin"], [r for r in rows if r["insideMargin"]]
    print(key, counts)
    return dict(counts=counts, rooms=rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", action="store_true")
    args = parser.parse_args()
    walks = read(ROOT / "src/data/room-walks.json")
    keys = ["effective", "effective-raw"]
    if args.compare:
        keys.extend(["original", "original-raw"])
    report = {k: measure(walks, k) for k in keys}
    save(CACHE / "furniture-check.json", report)
    if args.compare:
        # Keep the metric counts and per-room comparison, without model
        # meshes, generated CAD, browser dumps or any photographs.
        tidy = {k: t["counts"] for k, t in report.items()}
        tidy["cutaway"] = [
            dict(
                room=r["room"],
                label=r["label"],
                links=r["links"],
                before=prev["crossing"],
                after=r["crossing"],
                minimumAfter=r["closest"],
            )
            for r, prev in zip(
                report["effective"]["rooms"], report["original"]["rooms"]
            )
        ]
        save(REPORT / "furniture.json", tidy)
