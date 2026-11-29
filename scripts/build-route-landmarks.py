#!/usr/bin/env python3
"""Locate fallback destinations at identifiable, reachable public-facing doors."""
import json
import subprocess
from collections import defaultdict
from pathlib import Path
from shapely.geometry import Point, LineString, Polygon
from shapely.ops import unary_union
from lib.plan_entrances import plan_building

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads((ROOT / path).read_bytes())


def shape(record):
    return Polygon(record["points"], record.get("holes", [])).buffer(0)


graph = read("public/data/routing/v-78.json")
rooms = graph["rooms"]
floors = {fid: read(f"public/data/campuses/v-78/{fid}.json") for fid in graph["floors"]}
# Use the production graph including confirmed corridors, stair restrictions
# and endpoint-only approaches. A merely nearby graph node is never a door.
js = """
import fs from 'node:fs';
import {findRoute} from './src/data/routing.js';
const graph = JSON.parse(fs.readFileSync('public/data/routing/v-78.json'));
const reached = {};
for (const id of Object.keys(graph.rooms)) {
  const route = findRoute(graph, 'v-78--floor-2--9yb', id);
  if (route.ok) reached[id] = route.nodes.at(-1).sourceNodeIds || [];
}
const nodes = new Map(graph.nodes.map(n=>[n.id,n]));
const doors = [];
for (const edge of graph.edges) {
  if (edge.kind !== 'door' || !edge.eligible || !edge.bidirectional) continue;
  for (const id of [nodes.get(edge.from).areaId,nodes.get(edge.to).areaId]) {
    if (!reached[id]) continue;
    const route = findRoute(graph,'v-78--floor-2--9yb',{kind:'plan-landmark-door',roomId:id,doorEdgeId:edge.id});
    if (route.ok && route.nodes.at(-1).sourceNodeIds?.every(n=>n===edge.from || n===edge.to)) doors.push([id,edge.id]);
  }
}
console.log(JSON.stringify({reached, doors}));
"""
probe = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))
nodes = {n["id"]: n for n in graph["nodes"]}
reached = probe["reached"]
edges = {edge["id"]: edge for edge in graph["edges"]}

parts = defaultdict(list)
footprints = {}
for fid, floor in floors.items():
    footprints[fid] = [shape(p) for p in floor["footprints"]]
    for p in floor["polygons"]:
        if p.get("roomId"):
            parts[p["roomId"]].append(shape(p))
outlines = {k: unary_union(v) for k, v in parts.items()}




doors = []
for room_id, edge_id in probe["doors"]:
    room = rooms[room_id]
    # A named public facility can identify its own entrance even when its
    # building is unassigned, as on the detached plans of the sports halls.
    if not room["building"] and not (
        room["kind"] in {"cafeteria", "cloakroom", "entrance", "hall"}
        or room["label"] in {"Спортивный зал", "Физкультурный зал"}
    ):
        continue
    edge = edges[edge_id]
    inside, outside = (nodes[edge[k]] for k in ("from", "to"))
    point = LineString([inside["position"], outside["position"]]).interpolate(0.5, normalized=True)
    floor = floors[room["floorId"]]
    # Independently check the midpoint lies on the source opening and on the
    # room boundary. Do not use a centre, stair marker, or node near a wall.
    matches = [d for d in floor["doors"] if LineString([d["a"], d["b"]]).distance(point) <= 0.03]
    if len(matches) != 1 or outlines[room_id].boundary.distance(point) > 0.035:
        continue
    doors.append((room_id, point, edge["id"], matches[0]["id"]))

landmarks = {}
for room_id, room in rooms.items():
    if room_id in reached or room_id == "v-78--floor-2--9yb":
        continue
    geom = outlines[room_id]
    fid = room["floorId"]
    building, basis = plan_building(room_id, rooms, outlines, footprints)
    level = floors[fid]["buildingLevels"].get(building)
    footprint = next((area for area in footprints[fid] if area.covers(geom.representative_point())), None)
    def rank(candidate):
        via_id, point, *_ = candidate
        via = rooms[via_id]
        if building and via["building"] == building:
            tier = 0 if fid == via["floorId"] else 1
        elif fid == via["floorId"] and footprint is not None and footprint.covers(point):
            tier = 2
        elif fid == via["floorId"]:
            tier = 3
        else:
            tier = 4
        return (tier, round(geom.distance(point), 3), fid != via["floorId"], via_id)

    via_id, point, edge_id, opening = min(doors, key=rank)
    via = rooms[via_id]
    scope = "plan-landmark"
    if building and via["building"] == building:
        scope = "same-floor" if fid == via["floorId"] else "building-approach"
    landmarks[room_id] = {
        "via": via_id, "edge": edge_id, "opening": opening,
        "scope": scope, "meters": float(f"{geom.distance(point):.1f}"), "building": building,
        "physicalLevel": level, "buildingEvidence": basis
    }

for data in landmarks.values():
    if data["meters"].is_integer():
        data["meters"] = int(data["meters"])
result = {"sourceSha256": graph["source"]["sha256"], "rooms": landmarks}
out = ROOT / "src/data/route-landmarks.json"
out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(f"{len(doors)} eligible doors, {len(landmarks)} landmark assignments")
