"""Reconcile the actual JS matrix with the component inventory and entry tests.
See docs/vr-audit/routes.md for the commands. Raw matrices stay in the local cache.
"""

from collections import Counter, defaultdict
import csv
import json
import numpy as np
from source import CACHE, REPORT, read, save
from components import CAMPUSES


def emit(name, rows):
    with (REPORT / name).open("w") as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")) + "\n")


def entries(path):
    return {c: {r["id"]: r for r in record["rows"]} for c, record in read(path).items()}


def main():
    cur = entries(CACHE / "current-main.json")
    old = entries(CACHE / "old-main.json")
    data = {c["campus"]: c for c in read(CACHE / "components.json")}
    allrows = []
    missing = 0
    parts = []
    edits = []
    full = {}
    used = {}
    for c in CAMPUSES:
        info = data[c]
        folders = CACHE / (c + "-verified")
        result = read(folders / "summary.json")
        codes = result["codes"]
        targets = read(folders / "endpoints.json")
        n = len(targets)
        assert len(targets) == result["endpoints"] == result["checkedRows"]
        assert result["counts"]["error"] == 0 and not result["errors"]
        matrix = np.fromfile(folders / "matrix.bin", dtype=np.uint8).reshape((n, n))
        assert np.array_equal(matrix, matrix.T), c
        assert np.all((matrix == 0) <= np.eye(n, dtype=bool))
        assert np.array_equal(
            np.bincount(matrix.ravel(), minlength=len(codes)),
            [result["counts"][k] for k in codes],
        )
        positions = {r["id"]: i for i, r in enumerate(targets)}
        assert len(positions) == n
        used[c] = read(folders / "usage.json")
        summary = {
            key: result[key]
            for key in [
                "endpoints",
                "counts",
                "guidanceSteps",
                "edgesUsed",
                "edgesBothWays",
                "pairsWithBothOptions",
                "pairsWithStraightening",
            ]
        }
        summary["cells"] = n * n
        summary["ordered"] = n * (n - 1)
        summary["available"] = int(np.sum(matrix.diagonal() == 0))
        summary["asymmetric"] = int(np.sum(matrix != matrix.T))
        entry = positions[info["entrance"]]
        summary["fromEachEntrance"] = {}
        for ix, v in enumerate(targets):
            if v["kind"] == "entrance":
                summary["fromEachEntrance"][v["id"]] = dict(
                    label=v["label"],
                    results=dict(
                        Counter(codes[t] for j, t in enumerate(matrix[ix]) if ix != j)
                    ),
                )
        if c == "v-78":
            independent = CACHE / "oracle-review"
            catalog = read(independent / "rooms.json")
            indices = [positions[v["id"]] for v in catalog]
            expected = np.fromfile(
                independent / "expected-pairs.bin", dtype=np.uint8
            ).reshape((len(catalog),) * 2)
            actual = matrix[np.ix_(indices, indices)]
            assert np.array_equal(expected, actual)
            summary["independent"] = {
                "anchors": len(catalog),
                "differentEndpoints": len(catalog) * (len(catalog) - 1),
                "mismatches": int(np.sum(expected != actual)),
            }
            summary["onlyUnmapped"] = [
                [targets[i]["id"], targets[j]["id"]]
                for i, j in zip(*np.where(matrix == codes.index("no-path")))
            ]
        section = {}
        assert info["nodes"] == sum(r["nodes"] for r in info["components"])
        assert info["targets"] == sum(
            len(r["destinations"]) for r in info["components"]
        )
        for i, r in enumerate(info["components"]):
            key = c + "/" + str(i)
            parts.append(
                dict(
                    key=key,
                    main=i == 0,
                    **{k: r[k] for k in r if k != "members"},
                    **({"otherNodes": r["members"]} if i else {})
                )
            )
            for rid in r["destinations"]:
                assert rid not in section
                section[rid] = key
        summary["connectivity"] = {
            k: info[k]
            for k in [
                "baseline",
                "nodes",
                "count",
                "mainNodes",
                "targets",
                "reachable",
                "singletons",
                "added",
                "lost",
            ]
        }
        summary["connectivity"]["componentsWithDestinations"] = sum(
            bool(r["destinations"]) for r in info["components"]
        )

        def outcome(d):
            return d["go"]["outcome"] if d else "absent"

        changes = Counter()
        for k in sorted(set(old[c]) | set(cur[c])):
            r = cur[c].get(k)
            prior = old[c].get(k)
            a, b = outcome(prior), outcome(r)
            changes[a + " → " + b] += 1
            if a != b:
                edits.append(
                    dict(campus=c, id=k, label=(r or prior)["label"], before=a, after=b)
                )
            if not r:
                continue
            j = positions[k]
            assert (
                b
                == codes[matrix[entry, j]]
                == codes[matrix[j, entry]]
                == r["back"]["outcome"]
            ), k
            for leg in ["go", "back"]:
                if b == "exact":
                    assert r[leg]["via"] == k and not r[leg].get("leg")
                if b == "partial":
                    assert r[leg]["leg"] and r[leg]["via"]
            group = section.get(k, "")
            row = [
                c,
                k,
                r["label"],
                r["kind"],
                r["building"] or "",
                r.get("physicalLevel") if r.get("physicalLevel") is not None else "",
                r["floor"],
                a,
                b,
                group,
                r["go"].get("via", ""),
                r["go"].get("approach", ""),
                r["go"].get("leg", ""),
                r["go"].get("note") or r["go"].get("message", ""),
                r["back"].get("via", ""),
                r["back"].get("note") or r["back"].get("message", ""),
                ",".join(r["go"].get("stairs", [])) or "-",
                ",".join(r["back"].get("stairs", [])) or "-",
            ]
            allrows.append(row)
            if b != "exact":
                missing += 1
        summary["changes"] = dict(sorted(changes.items()))
        summary["catalogue"] = dict(Counter(outcome(r) for r in cur[c].values()))
        summary["rooms"] = dict(
            Counter(outcome(r) for r in cur[c].values() if r["kind"] == "room")
        )
        summary["roomPairs"] = {}
        rooms = [r for r in cur[c].values() if r["kind"] == "room"]
        buckets = defaultdict(Counter)
        for i, u in enumerate(rooms):
            p = positions[u["id"]]
            q = u["building"]
            level = u["physicalLevel"]
            for v in rooms[i + 1 :]:
                if not q or not v["building"]:
                    bucket = "unassigned-building"
                elif q != v["building"]:
                    bucket = "between-buildings"
                elif level is None or v["physicalLevel"] is None:
                    bucket = "unassigned-level"
                elif level == v["physicalLevel"]:
                    bucket = "same-level"
                else:
                    bucket = "different-levels"
                buckets[bucket][codes[matrix[p, positions[v["id"]]]]] += 2
        assert sum(sum(x.values()) for x in buckets.values()) == len(rooms) * (
            len(rooms) - 1
        )
        summary["roomPairs"] = dict(buckets)
        full[c] = summary
    with (REPORT / "entrances.tsv").open("w", newline="") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(
            [
                "campus",
                "id",
                "label",
                "kind",
                "building",
                "localFloor",
                "sheet",
                "before",
                "after",
                "component",
                "endId",
                "endLabel",
                "approachType",
                "goNote",
                "backStartId",
                "backNote",
                "upDownTo",
                "upDownBack",
            ]
        )
        w.writerows(
            sorted(
                allrows,
                key=lambda r: (
                    CAMPUSES.index(r[0]),
                    {"no-path": 0, "endpoint-unavailable": 1, "partial": 2, "exact": 3}[
                        r[8]
                    ],
                    r[6],
                    r[2],
                    r[1],
                ),
            )
        )
    emit("components.jsonl", parts)
    save(REPORT / "route-changes.json", edits)
    save(REPORT / "routes.json", full)
    print(
        "Matrix",
        sum(v["cells"] for v in full.values()),
        sum(v["ordered"] for v in full.values()),
        "entry",
        len(allrows),
        "non-exact",
        missing,
        "delta",
        len(edits),
    )
    for k in ["counts", "catalogue", "rooms", "changes"]:
        print(k, dict(sum((Counter(q[k]) for q in full.values()), Counter())))
    print("Steps", sum(v["guidanceSteps"] for v in full.values()))
    for c, v in full.items():
        print(
            c,
            v["connectivity"]["count"],
            v["connectivity"]["componentsWithDestinations"],
            v["roomPairs"],
        )
    stairs = []
    for r in map(json.loads, (REPORT / "stairs.jsonl").read_text().splitlines()):
        for e in r["links"]:
            eid = e.get("id") or e.get("edge")
            if not isinstance(eid, str):
                raise ValueError(e.keys())
            go, back = used[r["campus"]].get(eid, [0, 0])
            stairs.append(
                dict(
                    campus=r["campus"],
                    stair=r["id"],
                    edge=eid,
                    forward=go,
                    reverse=back,
                )
            )
    assert len(stairs) == 123
    for s in stairs:
        if s["edge"] == "mp-1:e468":
            assert s["forward"] == s["reverse"] == 0, s
        else:
            assert min(s["forward"], s["reverse"]) > 0, s
    print(
        "stair usage",
        len(stairs),
        sum(1 for v in stairs if v["forward"] and v["reverse"]),
    )
    save(REPORT / "stair-usage.json", stairs)


if __name__ == "__main__":
    main()
