"""Inventory all components of the active graph, including unused waypoints.
Structural connectivity permits crossing rooms. It is an upper bound on
policy-compliant routes. Report those separately using the JS route planner.
"""

from __future__ import annotations
from collections import Counter, defaultdict
from pathlib import Path
from source import CACHE, REPORT, read, save

CAMPUSES = ("v-78", "v-86", "s-20", "mp-1")


def inspect(campus, version="effective"):
    snapshot = read(CACHE / version / (campus + ".json"))
    graph = snapshot["graph"]
    excluded = set(snapshot["blocked"])
    rooms = graph["rooms"]
    nodes = {n["id"]: n for n in graph["nodes"]}
    assert len(nodes) == len(graph["nodes"]), campus
    neighbours = {n: set() for n in nodes}
    for edge in graph["edges"]:
        if edge["id"] in excluded or not edge["eligible"]:
            continue
        a, b = edge["from"], edge["to"]
        assert edge["bidirectional"], "Use directed reachability for " + edge["id"]
        neighbours[a].add(b)
        neighbours[b].add(a)
    entrances = [k for k, r in rooms.items() if r.get("kind") == "entrance"]
    entrance = next(
        k for k in entrances if rooms[k]["label"] in ("Вход", "Главный вход")
    )
    origin = rooms[entrance]["nodeId"]
    attached = defaultdict(list)
    for k, r in rooms.items():
        attached[r.get("nodeId")].append(k)
    components = []
    visited = set()
    for first in [origin] + sorted(neighbours):
        if first in visited:
            continue
        pending = [first]
        component = {first}
        while pending:
            for n in neighbours[pending.pop()]:
                if n not in component:
                    component.add(n)
                    pending.append(n)
        visited.update(component)
        targets = sorted(k for n in component for k in attached[n])
        components.append(
            dict(
                start=first,
                nodes=len(component),
                destinations=targets,
                floors=sorted(set(nodes[n]["floorId"] for n in component)),
                kinds=dict(Counter(nodes[n]["kind"] for n in sorted(component))),
                doors=sum(nodes[n]["kind"] == "door" for n in component),
                entries=sorted(set(targets) & set(entrances)),
                members=sorted(component) if first != origin else [],
            )
        )
    assert len(visited) == len(nodes)
    reachable = set(components[0]["destinations"])
    missing = [{"id": k, **r} for k, r in sorted(rooms.items()) if k not in reachable]
    return dict(
        campus=campus,
        entrance=entrance,
        nodes=len(visited),
        targets=len(rooms),
        mainNodes=components[0]["nodes"],
        reachable=len(reachable),
        count=len(components),
        singletons=sum(1 for c in components if c["nodes"] == 1),
        outside=missing,
        components=components,
    )


def compare(campus):
    before = inspect(campus, "baseline")
    current = inspect(campus)
    old = set(before["components"][0]["destinations"])
    new = set(current["components"][0]["destinations"])
    current["added"] = sorted(new - old)
    current["lost"] = sorted(old - new)
    current["baseline"] = {
        k: before[k]
        for k in ("targets", "mainNodes", "count", "reachable", "singletons")
    }
    return current


def run():
    report = [compare(c) for c in CAMPUSES]
    for r in report:
        print(
            r["campus"],
            "components",
            r["count"],
            "single",
            r["singletons"],
            "structural",
            r["reachable"],
            "/",
            r["targets"],
            "gained",
            len(r["added"]),
            "lost",
            len(r["lost"]),
            r["lost"][:10],
        )
    save(CACHE / "components.json", report)


if __name__ == "__main__":
    run()
