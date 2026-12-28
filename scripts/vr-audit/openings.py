"""Compile only manually matched breaks on a second plan. No gap search by
room number. A photograph or fitted panorama sets the relative position.
Endpoints, normals, units and clearances come from the existing metric plans.
"""

from __future__ import annotations

import argparse
from collections import defaultdict
import json
from math import dist
import statistics
import subprocess

from shapely.geometry import LineString, Point, Polygon

from source import ROOT, REPORT, read, sha

# [catalogue suffix, label, adjoining area or suite suffix,
#  native full wall index, photo, dimension, wall endpoints and both
#  jambs in the original JPG pixels, clearance to hall centreline, grade].
# Wall runs from the first control to the second. Direction matters.
# IMG_3157: last bay is wider on the photo. The return at x=614
# still fixes the end of the common wall with the fourth named office.
MEASUREMENTS = {
    # Old Ninja floor 2 has a clear opening in the bay between 248 and
    # 252. Use its identity by neighbours, NOT the disputed room number.
    # stromynka_vr_fit.py gives u=.428, span ~.92 m on the opposite axis.
    ("s-20", 2): [
        ("204", "254б", 127, 18, "strominka-046", "u", [1, 0, 0.4905, 0.3655], 0, "B"),
    ],
    ("v-78", 3): [
        ("cut", "Г-423", 198, 1054, 3157, "y", [566, 444, 536, 508], 0, "B"),
        ("cv2", "Г-418", 199, 1096, 3157, "y", [1069, 1025, 1061, 1036], 0, "B"),
        ("cux", "Г-424-1", "cvi", 1075, 3157, "x", [285, 417, 325, 358], 1.7, "A"),
        ("cv0", "Г-424-2", "cvi", 1090, 3157, "x", [417, 483, 432, 465], 1.7, "A"),
        ("cv1", "Г-424-3", "cvi", 1095, 3157, "x", [483, 549, 496, 532], 1.7, "A"),
        ("cvf", "Г-424-4", "cvi", 1168, 3157, "x", [549, 614, 569, 599], 1.7, "B"),
    ],
}


def norm(xy):
    return [round(v, 7) for v in xy]


def plan_keys(path):
    js = """import fs from 'node:fs'; import {planOutlineKey} from './src/data/plan-guard.js';
 const f=JSON.parse(fs.readFileSync(process.argv[1]));
 console.log(JSON.stringify(Object.fromEntries(f.polygons.map(p=>[p.id,planOutlineKey(p)]))));"""
    return json.loads(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", js, str(path)], cwd=ROOT
        )
    )


def compile_floor(campus, level, rows):
    base = ROOT / "public/data"
    fid = f"{campus}-floor{level}"
    filename = base / "campuses" / campus / (fid + ".json")
    floor = read(filename)
    graph = read(base / "routing" / (campus + ".json"))
    keys = plan_keys(filename)
    assert floor["units"] == graph["units"] == "meters"
    areas = {p["id"]: p for p in floor["polygons"]}
    shape = {k: Polygon(p["points"], p.get("holes", [])) for k, p in areas.items()}
    nodes = {n["id"]: n for n in graph["nodes"] if n["floorId"] == fid}
    area_nodes = defaultdict(list)
    for n in nodes.values():
        area_nodes[n["areaId"]].append(n)
    specs = []
    evidence = []
    all_walls = [LineString([w["a"], w["b"]]) for w in floor["walls"]]
    existing = [LineString([d["a"], d["b"]]) for d in floor["doors"]]
    source_level = level - 1 if campus == "s-20" else level
    label = lambda k: (
        f"{fid}-area-{k}"
        if isinstance(k, int)
        else f"{campus}--floor-{source_level}--{k}"
    )
    verified = {}
    held = {}
    for suffix, name, out_key, index, photo, axis, marks, depth, confidence in rows:
        inside, outer = label(suffix), label(out_key)
        assert (
            inside not in verified
            and areas[inside]["label"] == name == graph["rooms"][inside]["label"]
        )
        assert not any(n["kind"] == "door" for n in area_nodes[inside]), inside
        assert areas[inside]["building"] == graph["rooms"][inside]["building"]
        assert outer not in graph["rooms"] or depth > 0
        wall = floor["walls"][index]
        line = all_walls[index]
        assert wall["source"] == "source-svg-boundary"
        assert {
            k for k in [inside, outer] if shape[k].boundary.buffer(0.001).covers(line)
        } == {inside, outer}, name
        s, t, a, b = marks
        assert 0 < (a - s) / (t - s) < (b - s) / (t - s) < 1
        frac = ((a + b) / 2 - s) / (t - s)
        center = line.interpolate(frac, normalized=True)
        cx, cz = center.coords[0]
        dx, dz = [(q - p) / line.length for p, q in zip(wall["a"], wall["b"])]
        normal = (-dz, dx)
        side = lambda d: norm((cx + d * normal[0], cz + d * normal[1]))
        if not shape[outer].contains(Point(side(0.25))):
            normal = (dz, -dx)
        first, second, approach = side(-0.25), side(0.25), side(depth or 0.25)
        assert shape[inside].buffer(-0.2).covers(Point(first))
        assert (
            shape[outer]
            .buffer(-0.2)
            .covers(LineString([second, approach]) if depth else Point(second))
        )
        spans = sorted(existing, key=lambda w: w.distance(center))[:5]
        sphere = axis == "u"
        width = round(
            (
                abs(b - a) * line.length
                if sphere
                else statistics.median(w.length for w in spans)
            ),
            2,
        )
        assert min(frac, 1 - frac) * line.length > width / 2 + 0.24
        assert spans[0].distance(center) > width / 2 + 0.2
        opening = [
            norm(line.interpolate(frac * line.length + d).coords[0])
            for d in (-width / 2, width / 2)
        ]
        door = LineString([first, second])
        assert all(
            not w.intersects(door) for j, w in enumerate(all_walls) if j != index
        )

        def connect(p, key, one=False):
            visible = [
                (dist(n["position"], p), n)
                for n in area_nodes[key]
                if (
                    n["id"].endswith(":anchor")
                    or (not one and (sphere or n["kind"] == "door"))
                )
                and shape[key].buffer(-0.074).covers(LineString([n["position"], p]))
            ]
            visible.sort(key=lambda hit: hit[0])
            # Use the suite's single native entrance as well as its anchor.
            assert visible and any(
                n["id"].endswith(":anchor") for _, n in visible
            ), name
            if sphere and not one:
                # The nearest five all happen to lie north or across the
                # gallery. Keep visible matches on both sides of the portal.
                selected = []
                for sign in (-1, 1):
                    forward = [
                        (distance, n)
                        for distance, n in visible
                        if sign
                        * ((n["position"][0] - cx) * dx + (n["position"][1] - cz) * dz)
                        > 0
                    ]
                    assert forward, name
                    selected.extend(forward[:4])
            else:
                selected = visible[:5]
            assert one or not depth or any(n["kind"] == "door" for _, n in selected)
            assert (
                not one
                or len(selected) == 1
                and selected[0][1]["id"] == graph["rooms"][inside]["nodeId"]
            )
            for _, n in selected:
                held[n["id"]] = n["position"]
            return [n["id"] for _, n in selected]

        inner_nodes, outer_nodes = connect(first, inside, True), connect(
            approach, outer
        )
        entry = dict(
            room=inside,
            outer=outer,
            label=name,
            wall=[wall["a"], wall["b"]],
            opening=opening,
            inner=first,
            hall=second,
            connect=inner_nodes + outer_nodes,
        )
        if depth:
            entry["via"] = approach
        verified[inside] = Point(approach)
        specs.append(entry)
        evidence.append(
            dict(
                campus=campus,
                floor=fid,
                room=inside,
                label=name,
                via=outer,
                **(
                    dict(
                        scenes=[f"strominka-{n:03}" for n in range(46, 51)],
                        measurement="scripts/vr-audit/stromynka_vr_fit.py",
                        reference="source/maps/original/s-20/floor_2.svg",
                        referenceSha256=sha(
                            ROOT / "source/maps/original/s-20/floor_2.svg"
                        ),
                        wallFractions=[s, t],
                        gapFractions=[a, b],
                        labelConfidence="D",
                    )
                    if sphere
                    else dict(
                        photo=f"IMG_{photo}.jpg",
                        imageSha256=sha(base / "photos" / f"IMG_{photo}.jpg"),
                        axis=axis,
                        wallPixels=[s, t],
                        gapPixels=[a, b],
                    )
                ),
                wallIndex=index,
                wall=entry["wall"],
                ratio=round(frac, 6),
                center=norm((cx, cz)),
                opening=opening,
                modelWidth=width,
                widthSource=(
                    "fitted-wall-fraction"
                    if sphere
                    else "median-five-nearest-native-openings"
                ),
                confidence=confidence,
            )
        )
    for i, r in enumerate(specs):
        if "via" not in r:
            continue
        for s in specs[:i]:
            if s["outer"] == r["outer"] and "via" in s:
                assert (
                    shape[r["outer"]]
                    .buffer(-0.1)
                    .covers(LineString([r["via"], s["via"]]))
                )
    return (
        dict(
            svg=floor["source"]["svgSha256"],
            geometry=graph["source"]["geometrySha256"][fid],
            outlines={
                k: keys[k]
                for k in sorted({s[t] for s in specs for t in ["room", "outer"]})
            },
            nodes=held,
            doors=specs,
        ),
        evidence,
    )


def run(check):
    data = {}
    all_records = []
    for (campus, level), rows in MEASUREMENTS.items():
        fit, records = compile_floor(campus, level, rows)
        data[f"{campus}-floor{level}"] = fit
        all_records += records
    path = ROOT / "src/data/observed-doors.json"
    evidence = REPORT / "openings.jsonl"
    records = "".join(
        json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n"
        for r in all_records
    )
    if check:
        assert data == read(path), path
        assert records == evidence.read_text(), evidence
    else:
        pretty = subprocess.check_output(
            [ROOT / "node_modules/.bin/prettier", "--parser", "json"],
            cwd=ROOT,
            input=json.dumps(data, ensure_ascii=False).encode(),
        )
        path.write_bytes(pretty)
        evidence.write_text(records)
    print(len(all_records), "checked diagram openings", len(data), "floors")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    run(parser.parse_args().check)
