"""Cross-check the positions of doors, glazed fronts and the two braces of Б4."""

from bundle import angular_fit
import numpy as np
from source import ROOT, REPORT, read
import argparse, json, subprocess

priors = dict(
    half=(4.24, 0.4),
    back=(4.02, 0.37),
    west=(12.83, 0.57),
    east=(12.86, 0.58),
    northW=(-1.69, 0.55),
    southW=(1.42, 0.55),
    northE=(-0.67, 0.67),
    southE=(1.68, 0.56),
    ceiling=(2.91, 0.28),
    drop=(2.53, 0.28),
    top=(2.10, 0.15),
    w=(0.9, 0.14),
    e=(0.9, 0.14),
    pillar=(0.45, 0.19),
    r=(0.44, 0.13),
    d420=(-6.01, 1.15),
    d421=(2.29, 1.15),
    d422=(6.36, 1.15),
    d423=(10.87, 1.15),
    d424=(1.07, 1.15),
    d425=(-11.18, 1.15),
    end=(0.47, 0.85),
    colX=(-15.2, 0.88),
    colZ=(-0.08, 0.46),
)
poses = {34: [-8.3, 0, 1.6, -145], 40: [-0.25, 0, 1.55, -35.5], 43: [8.3, 0, 1.57, 154]}


def framework(
    half,
    back,
    west,
    east,
    northW,
    southW,
    northE,
    southE,
    ceiling,
    drop,
    top,
    w,
    e,
    pillar,
    r,
    d420,
    d421,
    d422,
    d423,
    d424,
    d425,
    end,
    colX,
    colZ,
):
    p = {}

    def pt(k, x, z, y):
        p[k] = [x, z, y]

    def edge(k, x, z, h=ceiling):
        pt(k, x, z, 0)
        pt(k + "t", x, z, h)

    for code, sign, outer, north, south in [
        ("W", -1, west, northW, southW),
        ("E", 1, east, northE, southE),
    ]:
        for tag, z, d in [("N", north, -1), ("S", south, 1)]:
            k = code + tag
            edge(k, sign * half, z)
            edge(k + "b", sign * half, back * d, drop)
            edge(k + "g", sign * (half + pillar), z)
            edge(k + "o", sign * outer, z)
            pt(k + "u", sign * half, z, drop)
        edge(code + "p", sign * (half - 0.13), south - r, 0.38)
    for i, (cx, z) in enumerate(
        [
            (d420, northW),
            (d421, -back),
            (d422, northE),
            (d423, southE),
            (d424, back),
            (d425, southW),
        ]
    ):
        for j, dx in [("l", -0.5), ("r", 0.5)]:
            edge(str(i) + j, cx + w * dx, z, top)
    for j, dz in [("n", -0.5), ("s", 0.5)]:
        edge("entry" + j, east, end + dz * e, top)
    for j, dz in [("n", -0.5), ("s", 0.5)]:
        edge("col" + j, colX, colZ + dz * 0.4)
    return p


marks = {
    34: [
        ("WSo", 635, 534),
        ("WSot", 635, 357),
        ("WNo", 832, 532),
        ("WNot", 832, 364),
        ("WNg", 1491, 546),
        ("WNgt", 1491, 353),
        ("WN", 1517, 528),
        ("WS", 1707, 541),
        ("WSg", 1717, 546),
        ("WSgt", 1717, 352),
        ("Wp", 1666, 546),
        ("5r", 544, 603),
        ("5rt", 544, 371),
        ("5l", 596, 569),
        ("5lt", 596, 389),
        ("0l", 1357, 618),
        ("0lt", 1357, 366),
        ("0r", 1430, 583),
        ("0rt", 1430, 381),
        ("ESt", 1645, 413),
        ("ES", 1645, 476),
        ("EN", 1577, 478),
        ("ENt", 1577, 413),
        ("coln", 761, 527),
        ("cols", 736, 527),
    ],
    40: [
        ("WS", 57, 532),
        ("WSu", 57, 357),
        ("WN", 265, 542),
        ("WNu", 265, 352),
        ("WNb", 402, 519),
        ("WNbt", 402, 373),
        ("ENb", 851, 516),
        ("ENbt", 851, 375),
        ("EN", 993, 539),
        ("ENu", 993, 354),
        ("ES", 1193, 535),
        ("ESu", 1193, 357),
        ("ESbt", 1300, 377),
        ("WSbt", 1728, 375),
        ("1l", 764, 533),
        ("1lt", 764, 412),
        ("1r", 801, 527),
        ("1rt", 801, 415),
        ("4rt", 1336, 416),
        ("4lt", 1377, 413),
        ("entryn", 1049, 475),
        ("entrys", 1068, 475),
        ("ENo", 1049, 475),
        ("ESo", 1101, 475),
        ("coln", 184, 474),
        ("cols", 176, 474),
    ],
    43: [
        ("ESo", 228, 537),
        ("ESot", 227, 359),
        ("ENo", 22, 540),
        ("ENot", 22, 356),
        ("ESg", 899, 537),
        ("ESgt", 898, 354),
        ("ES", 920, 537),
        ("EN", 1087, 528),
        ("ENg", 1103, 541),
        ("ENgt", 1103, 356),
        ("3r", 277, 572),
        ("3rt", 277, 387),
        ("3l", 335, 605),
        ("3lt", 335, 369),
        ("2l", 1153, 580),
        ("2lt", 1153, 387),
        ("2r", 1208, 608),
        ("2rt", 1208, 371),
        ("entryn", 23, 540),
        ("entrynt", 23, 405),
        ("entrys", 94, 543),
        ("entryst", 94, 404),
        ("WS", 992, 478),
        ("WN", 1042, 478),
        ("WSt", 992, 412),
        ("WNt", 1042, 412),
    ],
}


# H is the middle of the hall. X runs from Б-425 to Б-423. Y is the
# side with the rows of seats. N/S/W/E below are local, not geographic.
def generate():
    floor = read(ROOT / "public/data/campuses/v-78/v-78-floor3.json")
    graph = read(ROOT / "public/data/routing/v-78.json")
    source = {n["id"]: n for n in graph["nodes"]}
    edges = {
        int(e["id"].split(":")[-1]): e
        for e in graph["edges"]
        if e["id"].split(":")[-1].isdigit()
    }
    p, cams, errors = angular_fit(
        priors, poses, marks, framework, width=1776, noise=0.0105
    )
    v = np.concatenate(list(errors.values()))
    assert np.median(v) < 0.6 and np.quantile(v, 0.9) < 1.9
    report = dict(
        rays=len(v),
        medianDeg=round(np.median(v), 3),
        p90Deg=round(np.quantile(v, 0.9), 3),
        maxDeg=round(max(v), 3),
        controls={
            str(i): {
                "camera": c.round(3).tolist(),
                "residualsDeg": errors[i].round(2).tolist(),
            }
            for i, c in cams.items()
        },
        estimate={k: round(v, 4) for k, v in p.items()},
    )
    u = np.array([1.0, 0.3346])
    u /= np.linalg.norm(u)
    axes = np.stack([u, [-u[1], u[0]]])
    origin = np.array([183.653, -41.5276])

    def inv(q):
        return (np.array(q) - origin) @ axes.T

    def plan(x, z):
        return np.array([x, z]) @ axes + origin

    def r(q):
        return np.array(q).round(7).tolist()

    ids = {
        (
            s["id"].split("--")[-1] if "--" in s["id"] else "#" + s["id"].split("-")[-1]
        ): np.array(s["points"])
        for s in floor["polygons"]
    }
    original = ids["css"].copy()
    new = original.copy()
    # Keep the outline shared with the corridor at Б-402. The north corner
    # moves to its existing inside endpoint. Drop one redundant 0.32 m seam.
    assert np.allclose(original[1], ids["#82"][5])
    new[1] = ids["#82"][4]
    for i, x in [(2, "northE"), (12, "southE")]:
        a, b = (original[2], original[3]) if i == 2 else (original[12], original[11])
        new[i] = a + (b - a) * ((p[x] - inv(a)[1]) / inv(b - a + origin)[1])
    # Register each door as a fraction of the full front. Outer endpoints
    # are held by the adjoining plan, regardless of lens tilt and scale.
    labels = ["420", "421", "422", "423", "424", "425", "exit", "open", "sealed"]
    bindings = [
        (74, 19643, 6, 5),
        (80, 19666, 4, 3),
        (103, 19676, 2, 1),
        (84, 19659, 12, 0),
        (88, 19668, 10, 11),
        (76, 19678, 8, 9),
        (110, 19652, 1, 0),
        (104, 19677, 6, 7),
        (111, 19650, None, None),
    ]
    changes = []
    stats = []
    for label, (idx, number, i, j) in zip(labels, bindings):
        old = floor["doors"][idx]
        assert old["id"] == "v-78-floor3-door-" + str(idx)
        edge = edges[number]
        pair = [source[edge[k]] for k in ("from", "to")]
        xy = np.array([old["a"], old["b"]])
        ends = np.array([n["position"] for n in pair])
        after = xy.copy()
        points = ends.copy()
        if i is not None:
            a, b = new[i], new[j]
            tangent = (b - a) / np.linalg.norm(b - a)
            if (xy[1] - xy[0]) @ tangent < 0:
                tangent = -tangent
            if label == "open":
                after = np.array([b, a])
                mid = a + (b - a) * ((0.41 - inv(a)[1]) / (inv(b)[1] - inv(a)[1]))
            else:
                if label == "exit":
                    # Flush against the return at the end of the stripe front.
                    fraction = (p["end"] - p["northE"]) / (p["southE"] - p["northE"])
                else:
                    m = {
                        "420": [-p["west"], -p["half"]],
                        "425": [-p["west"], -p["half"]],
                        "422": [p["half"], p["east"]],
                        "423": [p["half"], p["east"]],
                    }.get(label, [-p["half"], p["half"]])
                    fraction = (p["d" + label] - m[0]) / (m[1] - m[0])
                mid = a + fraction * (b - a)
                after = np.array([mid - 0.4 * tangent, mid + 0.4 * tangent])
            normal = np.array([-tangent[1], tangent[0]])
            delta = ends[0] - ends[1]
            if normal @ delta < 0:
                normal = -normal
            normal *= np.linalg.norm(delta) / 2
            points = np.array([mid + normal, mid - normal])
            assert np.linalg.norm(np.mean(after, axis=0) - a) >= 0.4
            stats.append(
                dict(
                    name=label,
                    old=inv(np.mean(xy, axis=0)).round(2).tolist(),
                    registration=inv(mid).round(2).tolist(),
                )
            )
        changes.append(
            dict(
                id=idx,
                role=label,
                edge=number,
                door=edge["sourceId"],
                cells=[n["id"].split(":")[2] for n in pair],
                before=r(xy),
                after=r(after),
                source=r(ends),
                positions=r(points),
            )
        )
    report["registration"] = stats
    walls = {}
    for key, list_ in {
        "wave": [517, 518],
        "points": [658, 659],
        "stripes": [653, 654],
        "mesh": [573, 574],
        "leaves": [606, 607, 619, 620, 550, 551],
        "roundels": [519, 575, 655, 660],
        "windows": [521, 618, 670, 572, 691],
        "drop": [549, 656, 657],
    }.items():
        walls[key] = [[floor["walls"][n][i] for i in ("a", "b")] for n in list_]
    return report, dict(
        walls=walls,
        shift=[{"a": r(original[i]), "b": r(new[i])} for i in [1, 2, 12]],
        portals=changes,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    report, patch = generate()
    for path, doc in [
        (REPORT / "cosmos-fit.json", report),
        (ROOT / "src/data/cosmos-portals.json", patch),
    ]:
        if args.check:
            assert read(path) == doc, path
        else:
            data = json.dumps(doc, ensure_ascii=False, indent=2) + "\n"
            if path.parent == ROOT / "src/data":
                data = subprocess.run(
                    [
                        "node",
                        str(ROOT / "node_modules/prettier/bin/prettier.cjs"),
                        "--stdin-filepath",
                        str(path),
                    ],
                    cwd=ROOT,
                    input=data,
                    text=True,
                    capture_output=True,
                    check=True,
                ).stdout
            path.write_text(data)
    print(report["rays"], report["medianDeg"], report["p90Deg"], report["registration"])
