#!/usr/bin/env python3
"""Locate fallback destinations at identifiable, reachable public-facing doors."""
import argparse
import json
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points, unary_union
from lib.plan_entrances import plan_building

from lib.map_output import write_map_text

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads((ROOT / path).read_bytes())


def shape(record):
    return Polygon(record["points"], record.get("holes", [])).buffer(0)


# Use the production graph including confirmed corridors, stair restrictions
# and endpoint-only approaches. A merely nearby graph node is never a door.
js = """
import fs from 'node:fs';
import {findRoute, withCampusAccess} from './src/data/routing.js';
const [campus, main] = process.argv.slice(1);
const graph = JSON.parse(fs.readFileSync('public/data/routing/'+campus+'.json'));
// Doors registered from a separate diagram can be disabled when the loaded
// floor does not match it. Retain the nearest native doorway in that case.
// The client tries the direct route first, including its validated overlays.
const view = withCampusAccess(graph);
// Include fitted suites (such as Г-322) with the same door provenance.
// A legacy sheet without the fit still needs the old source-door fallback.
const conditional = new Set([
  ...(view.observedDoorAccess || []),
  ...view.edges.filter(e=>e.kind==='door' && e.sourceId?.startsWith('observed-door:'))
    .map(e=>e.sourceId.slice('observed-door:'.length)),
  ...Object.keys(view.innerApproaches?.links || {}),
]);
const reached = {};
for (const id of Object.keys(graph.rooms)) {
  if (conditional.has(id)) continue;
  const route = findRoute(graph, main, id);
  if (route.ok) reached[id] = route.nodes.at(-1).sourceNodeIds || [];
}
const nodes = new Map(graph.nodes.map(n=>[n.id,n]));
const doors = [];
for (const edge of graph.edges) {
  if (edge.kind !== 'door' || !edge.eligible || !edge.bidirectional) continue;
  for (const id of [nodes.get(edge.from).areaId,nodes.get(edge.to).areaId]) {
    if (!reached[id]) continue;
    const route = findRoute(graph,main,{kind:'plan-landmark-door',roomId:id,doorEdgeId:edge.id});
    if (route.ok && route.nodes.at(-1).sourceNodeIds?.every(n=>n===edge.from || n===edge.to)) doors.push([id,edge.id]);
  }
}
// Compare distances in the active plan after checking the archived
// threshold. Keep both source IDs, including for old saved endpoints.
const adjusted = {};
if (campus === 'v-86' && view.rGallery) {
  const { r105, r116 } = await import('./src/data/r-gallery.js');
  const indices = new Map(view.nodes.map(n => [n.id,n]));
  for (const {edge,id,ends} of [r105,r116]) {
    const [a,b] = ends.map(([key])=>indices.get(key).position);
    adjusted[edge] = [id,a.map((v,i)=>(v+b[i])/2)];
  }
}
console.log(JSON.stringify({reached, doors, adjusted}));
"""


def public_doors(campus):
    graph = read(f"public/data/routing/{campus}.json")
    rooms = graph["rooms"]
    floors = {fid: read(f"public/data/campuses/{campus}/{fid}.json") for fid in graph["floors"]}
    main = "v-78--floor-2--9yb" if campus == "v-78" else next(k for k, v in rooms.items() if v["kind"] == "entrance")
    probe = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js, campus, main], cwd=ROOT))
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
        if campus == "v-78":
            if not room["building"] and not (
                room["kind"] in {"cafeteria", "cloakroom", "entrance", "hall"}
                or room["label"] in {"Спортивный зал", "Физкультурный зал"}
            ):
                continue
        elif room["kind"] not in {"room", "medical"} or not re.search(r"\d", room["label"]):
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
        fitted = probe["adjusted"].get(edge["id"])
        if fitted and fitted[0] == matches[0]["id"]:
            point = Point(fitted[1])
            assert outlines[room_id].boundary.distance(point) < 0.001
        doors.append((room_id, point, edge["id"], matches[0]["id"]))

    return graph, rooms, floors, reached, outlines, footprints, doors


def suite_doors(graph, campus):
    # Behind a verified vestibule, a closed inner door leaves the actual
    # entrance of the suite as an orientation mark. A Euclidean nearest
    # neighbour may belong to a different suite behind a partition.
    preferred = {}
    for group in read("src/data/inner-approaches.json"):
        if (group["campus"] != campus or group["geometry"] !=
                graph["source"]["geometrySha256"].get(group["floor"])):
            continue
        entry = group["links"][0]
        for room_id in group["labels"]:
            if room_id != entry["inner"]:
                preferred[room_id] = entry["inner"], entry["edge"]
    # A separate polygon of С-506 has no door. The entrance to С-506
    # itself is visible from the corridor, next to the turn to С-505.
    if campus == "v-86":
        a, b = "v-86--floor-7--6hl", "v-86--floor-7--6hj"
        if graph["rooms"].get(a, {}).get("label") == graph["rooms"].get(b, {}).get("label") == "С-506":
            preferred[a] = b, "v-86:edge:5399"
    return preferred


def vernadsky_78():
    graph, rooms, floors, reached, outlines, footprints, doors = public_doors("v-78")
    preferred = suite_doors(graph, "v-78")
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
            via_id, point, edge_id, _ = candidate
            if (via_id, edge_id) == preferred.get(room_id):
                return (-1, 0, False, via_id)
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
    return {"sourceSha256": graph["source"]["sha256"], "rooms": landmarks}


def adjacent_doors(campus):
    """A same-floor orientation aid, never a new edge or opening.

    Use a numbered public-facing door on the same connected footprint, within
    the target wing. Compare to the nearest point of the *outline*. Reject
    alignments across a third room or a courtyard, even if they are very short.
    """
    graph, rooms, floors, reached, outlines, footprints, doors = public_doors(campus)
    preferred = suite_doors(graph, campus)
    counts = Counter((r["floorId"], r["label"]) for r in rooms.values())
    doors_by_floor = defaultdict(list)
    obstacles = defaultdict(dict)
    for via, point, edge, opening in doors:
        doors_by_floor[rooms[via]["floorId"]].append((via, point, edge, opening))
    for key, shape_ in outlines.items():
        obstacles[rooms[key]["floorId"]][key] = shape_.buffer(-0.02)

    def candidates(key, room):
        fid = room["floorId"]
        target = outlines[key]
        parts = [p.buffer(.01) for p in footprints[fid] if p.covers(target.representative_point())]
        for via, point, edge, opening in doors_by_floor[fid]:
            if key in preferred and preferred[key] != (via, edge):
                continue
            other = rooms[via]
            if room["building"] and room["building"] != other["building"]:
                continue
            # Stromynka's medical office spans two polygons. Its own door
            # takes precedence over a closer classroom with a similar number.
            # A clinic door is never a fallback for an unrelated room.
            same_clinic = other["kind"] == room["kind"] == "medical" and other["label"] == room["label"]
            if other["kind"] == "medical" and not same_clinic:
                continue
            distance = target.distance(point)
            if distance > (10 if room["building"] else 4):
                continue
            nearest = nearest_points(point, target)[1]
            axis = LineString([point, nearest]) if distance > 1e-6 else point
            if not any(part.covers(axis) for part in parts):
                continue
            if any(axis.intersects(blocker) for k, blocker in obstacles[fid].items()
                   if k != key and k != via):
                continue
            ambiguity = 2 if counts[(fid, other["label"])] > 1 else 0
            # The gallery is a solid wall behind the portraits. Its Р-105
            # polygon belongs to the same group as the double door in 80.
            # Do not refer a visitor to the unrelated office Р-106 instead.
            same_office = (key == "v-86--floor-3--2um" and via == "v-86--floor-3--2v0"
                           and room["label"] == other["label"] == "Р-105"
                           and opening == "v-86-floor1-door-198")
            yield (not (same_clinic or same_office), round(distance + ambiguity, 3), via, edge, opening, distance)

    landmarks = {}
    for key, room in rooms.items():
        if key in reached or room["kind"] == "entrance":
            continue
        # At Stromynka the continuous wall in scene 001 contradicts the
        # old 99 opening. All three source fragments now share a safe
        # stop on the corridor side, independent of that door.
        if campus == "s-20" and key in {"s-20--floor-0--10m", "s-20--floor-0--11c", "s-20--floor-0--14a"}:
            continue
        # The two rear portions of 6 are in the same open classroom
        # as the entrance (Stromynka 075). Their old IDs use that door.
        if campus == "s-20" and key in {"s-20--floor-1--1yl", "s-20--floor-1--209"}:
            continue
        # Door 183 is near the far corner of the outline of 185. The
        # only confirmed entrance (Stromynka 082) is ~30 m away by the
        # two steps. The vestibule does not lead to the campus graph.
        if campus == "s-20" and key == "s-20--floor-0--12a":
            continue
        best = min(candidates(key, room), default=None)
        if not best:
            continue
        _, _, via, edge, opening, distance = best
        meters = round(distance, 1)
        landmarks[key] = {
            "via": via, "edge": edge, "opening": opening,
            "meters": int(meters) if meters.is_integer() else meters,
        }
    return {
        "sourceSha256": graph["source"]["sha256"],
        "geometrySha256": graph["source"]["geometrySha256"],
        "rooms": landmarks,
    }


def emit(name, data, check):
    path = ROOT / "src/data" / name
    body = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if check:
        if not path.exists() or path.read_text() != body:
            raise SystemExit(f"Out of date: {path.name}")
    else:
        write_map_text(path, body)
    print(path.name, sum(len(plan["rooms"]) for plan in data.values())
          if "rooms" not in data else len(data["rooms"]), "landmarks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    emit("route-landmarks.json", vernadsky_78(), args.check)
    emit("campus-route-landmarks.json",
         {campus: adjacent_doors(campus) for campus in ("v-86", "s-20")}, args.check)
