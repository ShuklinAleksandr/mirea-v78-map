"""Audit the runtime MP-1 fills after maps.mjs. No imports from the builder."""

from collections import Counter
from shapely import LineString, Point, Polygon, STRtree, unary_union
from source import CACHE, ROOT, REPORT, read, save


def shape(record):
    return Polygon(record["points"], record.get("holes", []))


def report(sheet):
    raw = read(ROOT / "public/data/campuses/mp-1" / (sheet["id"] + ".json"))
    additions = read(ROOT / "src/data/pirogovskaya-navigation.json")[sheet["id"]][
        "fills"
    ]
    old = list(map(shape, raw["polygons"] + additions))
    recorded = unary_union(old)
    tree = STRtree(old)
    conflicts = sum(
        poly.intersection(old[j]).area > 0.005
        for i, poly in enumerate(old)
        for j in tree.query(poly)
        if i < j
    )
    polygons = list(map(shape, sheet["polygons"]))
    rebuilt = unary_union(polygons)
    walls = [LineString([w["a"], w["b"]]) for w in sheet["walls"]]
    wall = unary_union(walls)
    width = wall.buffer(0.0015, quad_segs=1)
    delta = rebuilt.symmetric_difference(recorded).area
    duplicates = sum(p.area for p in polygons) - rebuilt.area
    overlap = sum(w.length for w in walls) - wall.length
    assert delta < 0.0002 and duplicates < 0.0002 and overlap < 0.0001, (
        sheet["id"],
        delta,
        duplicates,
        overlap,
    )
    names = {p["id"] for p in raw["polygons"] if p.get("roomId")}
    picked = set()
    merged = []
    source_counts = Counter(p["id"] for p in raw["polygons"])
    for row, p in zip(sheet["polygons"], polygons):
        assert p.is_valid and p.area > 1e-8, row["id"]
        assert row["id"] not in picked
        picked.add(row["id"])
        if row.get("center"):
            assert p.covers(Point(row["center"])), row["id"]
        if not (
            row.get("roomId") or row.get("sourceRoomId") or row["id"].endswith("-rear")
        ):
            continue
        assert p.boundary.difference(width).length < 0.009, ("open", row["id"])
        assert wall.intersection(p.buffer(-0.002)).length < 0.009, ("inside", row["id"])
        if row["id"] in names:
            names.remove(row["id"])
        if row.get("legacyRoomIds") or source_counts[row["id"]] > 1:
            merged.append(
                dict(
                    id=row["id"],
                    label=row["label"],
                    sourceParts=source_counts[row["id"]],
                    replaces=row.get("legacyRoomIds", []),
                )
            )
    names.difference_update(p["id"] for p in sheet["markers"] if p.get("corridorSign"))
    assert not names, names
    return dict(
        id=sheet["id"],
        beforeIntersections=int(conflicts),
        afterFaces=len(polygons),
        footprintDelta=round(delta, 8),
        doubleArea=round(duplicates, 8),
        repeatedLine=round(overlap, 8),
        merged=merged,
    )


if __name__ == "__main__":
    data = read(CACHE / "effective/mp-1.json")
    rows = [report(f) for f in data["maps"]]
    print(
        [
            (r["id"], r["beforeIntersections"], len(r["merged"]), r["footprintDelta"])
            for r in rows
        ]
    )
    assert sum(r["beforeIntersections"] for r in rows) == 556
    save(REPORT / "pirogovskaya-contours.json", rows)
