"""Verify reviewed inner doors against the source graph and the matching floor plan."""
from pathlib import Path
import json
from shapely.geometry import LineString, Polygon


def apply_plan_entrances(graph, floors, reference_path):
    reference = json.loads(Path(reference_path).read_text())
    if graph["source"]["sha256"] != reference["sourceSha256"]:
        raise ValueError("Source revision changed; review V-78 entrance evidence")

    rooms = graph["rooms"]
    hall = rooms[reference["hall"]]
    if hall["label"] != "Холл космоцента" or hall["floorId"] != "v-78-floor3":
        raise ValueError("Source hall identity changed")
    hall["kind"] = "hall"
    sidewalk = reference["sidewalk"]
    street = rooms[sidewalk]
    polygons = floors[street["floorId"]]["polygons"]
    if not any(p.get("roomId") == sidewalk and p["kind"] == "outdoor"
               and p.get("classification", {}).get("confidence") == "source-label" for p in polygons):
        raise ValueError("Missing labelled public sidewalk on floor plan")
    street["kind"] = "circulation"

    nodes = {n["id"]: n for n in graph["nodes"]}
    edges = {e["id"]: e for e in graph["edges"]}
    doors = {d["id"]: d for floor in floors.values() for d in floor["doors"]}
    for record in reference["entrances"]:
        room, via = record["room"], record["via"]
        floor = floors[rooms[room]["floorId"]]
        edge = edges[record["edge"]]
        a, b = (nodes[edge[k]] for k in ("from", "to"))
        door = doors[record["opening"]]
        opening = LineString([door["a"], door["b"]])
        crossing = LineString([a["position"], b["position"]])
        if not (room != via and a["floorId"] == b["floorId"] == rooms[via]["floorId"] == floor["id"]
                and {a["areaId"], b["areaId"]} == {room, via} and edge["kind"] == "door"
                and edge["eligible"] and edge["bidirectional"] and edge["sourceId"]
                and door in floor["doors"] and crossing.distance(opening) <= 0.03):
            raise ValueError(f"Unverified door edge {record}")
        for area_id in (room, via):
            outlines = [Polygon(p["points"], p.get("holes", [])).boundary for p in floor["polygons"]
                        if (p.get("roomId") or p["id"]) == area_id]
            if not any(boundary.buffer(0.035).covers(opening) for boundary in outlines):
                raise ValueError(f"Opening moved off room boundary {record}")
        if "entranceVia" in rooms[room]:
            raise ValueError(f"Multiple parent chains for {room}")
        rooms[room]["entranceVia"] = via
        rooms[room]["entranceEdge"] = edge["id"]

    for first in rooms:
        seen = {first}
        room = first
        while "entranceVia" in rooms[room]:
            room = rooms[room]["entranceVia"]
            if room in seen:
                raise ValueError(f"Cyclic entrance chain from {first}")
            seen.add(room)


def plan_building(room_id, rooms, outlines, footprints):
    room = rooms[room_id]
    if room.get("building"):
        return room["building"], "catalogue"
    # A continuous common wall of at least half a metre with numbered rooms
    # from exactly one building is reported as a geometric attribution.
    geom = outlines[room_id]
    touching = set()
    for other, area in outlines.items():
        r = rooms.get(other, {})
        if r.get("floorId") == room["floorId"] and r.get("building"):
            if geom.boundary.intersection(area.boundary).length >= 0.5:
                touching.add(r["building"])
    if len(touching) == 1:
        return touching.pop(), "shared-plan-wall"
    # Detached floor footprints that contain numbered rooms of only one
    # building identify that block. A joined footprint spanning two wings,
    # or an unnumbered sports block, supplies no building assignment.
    fid = room["floorId"]
    containers = [fp for fp in footprints[fid] if fp.covers(geom.representative_point())]
    if len(containers) == 1:
        fp = containers[0]
        buildings = {rooms[other]["building"] for other, area in outlines.items()
                     if rooms[other]["floorId"] == fid and rooms[other]["building"]
                     and fp.covers(area.representative_point())}
        if len(buildings) == 1:
            return buildings.pop(), "single-building-footprint"
    # A landmark in this layer can establish a direction without establishing
    # ownership of the room itself. Leave its building explicitly unassigned.
    return None, "not-assigned"
