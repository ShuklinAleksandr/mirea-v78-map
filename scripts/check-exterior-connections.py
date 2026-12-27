#!/usr/bin/env python3
"""Check bridge cutouts against independent native floor footprints."""
import hashlib
import json
from pathlib import Path
from shapely import set_precision
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'public/data'

def union(polygons):
    return set_precision(unary_union([Polygon(p['points'],p.get('holes',[])) for p in polygons]),.0001)

# The two door centres must lie on both the bridge and the opposite
# vestibules. A stair cell (previously A–В's area 79) can pass every check
# of the exterior footprint while opening onto only one side of the hall.
BRIDGES = {
    'a-g-source-bridge': (27, (26, 56), (420, 221)),
    'a-v-source-bridge': (41, (52, 24), (418, 151)),
    'a-b-photo-bridge': (63, (47, 29), (421, 103)),
    'a-d-photo-bridge': (35, (69, 29), (419, 294)),
}


def check_ends(connection, floor, native):
    key = connection['id']
    area, first, last = BRIDGES[key]
    assert floor['id'] == 'v-78-floor2'
    prefix = floor['id'] + '-area-'
    assert connection['sourcePolygonId'] == prefix + str(area), key
    doors = {d['id']: d for d in floor['doors']}
    cells = {p['id']: p for p in floor['polygons']}
    points = []
    for door, hall in (first, last):
        d = doors[f"{floor['id']}-door-{door}"]
        point = LineString([d['a'], d['b']]).centroid
        assert native.boundary.distance(point) < .001, (key, door)
        neighbour = union([cells[prefix + str(hall)]])
        assert neighbour.boundary.distance(point) < .001, (key, hall)
        points.append(point)
    axis = LineString(points)
    assert axis.length > 8 and native.buffer(.001).covers(axis), key
    return {'doorIdSuffixes': [first[0], last[0]], 'doorDistance': round(axis.length, 4)}


def main():
    source=json.loads((DATA/'exterior-shells.json').read_text())
    report={'scope':'exterior-only bridge cuts and source floor protection','campuses':{}}
    for campus_id,campus in source['campuses'].items():
        connections=campus.get('elevatedConnections',[])
        if campus_id == 'v-78':
            assert {c['id'] for c in connections} == set(BRIDGES)
            assert len(connections) == len(BRIDGES)
        if not connections:continue
        floor_paths=sorted((DATA/'campuses'/campus_id).glob('*.json'))
        floors={p.stem:json.loads(p.read_text()) for p in floor_paths}
        baseline=union(campus['shells'])
        displayed=union(campus['displayShells'])
        ground=union([s for s in campus['displayShells'] if s['base']==0])
        assert baseline.symmetric_difference(displayed).area<.01,'Source footprint changed'
        cutouts=[]
        results=[]
        for connection in connections:
            if connection['sourcePolygonId'].split('-')[-1] in ['27','41','35']:
                assert connection['displayStorey']==2
                assert connection['base']==3.6 and connection['top']==7.2
                assert connection['placementEvidence']['type']=='user-correction'
            elif connection['sourcePolygonId']=='v-78-floor2-area-63':
                assert connection['base']==7.2 and connection['top']==10.8,'A–B was not part of the correction'
            floor=floors[connection['floorId']]
            polygon=next(p for p in floor['polygons'] if p['id']==connection['sourcePolygonId'])
            native=union([polygon])
            linked = check_ends(connection, floor, native) if campus_id == "v-78" else {}
            other_floors=union([p for f in floors.values() if f['id']!=floor['id'] for p in f['exteriorFootprints']])
            expected=native.difference(other_floors)
            actual=union(connection['polygons'])
            assert expected.symmetric_difference(actual).area<.001,connection['id']
            overlap=actual.intersection(other_floors).area
            assert overlap<.001,'Cut overlaps occupied source floor'
            occupied=native.intersection(other_floors)
            assert occupied.difference(ground).area<.001,'Lower source volume removed'
            roofs=union([s for s in campus['displayShells'] if abs(s['base']+s['height']-connection['top'])<.00001])
            assert actual.difference(roofs).area<.001,'Bridge roof silhouette regularized'
            # No horizontal translation or arbitrary connector rectangle: both
            # ends retain direct contact with existing source building volumes.
            contact=actual.boundary.intersection(baseline.difference(actual).boundary).length
            assert contact>1,'Connection no longer touches the native building volume'
            if connection['clearanceConfirmed']:
                cutouts.extend(connection['polygons'])
                raised=union([s for s in campus['displayShells'] if s.get('exteriorConnectionId')==connection['id']])
                assert actual.symmetric_difference(raised).area<.001
                assert actual.intersection(ground).area<.001
            else:
                assert actual.difference(ground).area<.001,'Unverified gap invented'
            results.append({'id':connection['id'],**linked,'sourceArea':round(native.area,4),
                'exclusiveArea':round(actual.area,4),'retainedOtherFloorArea':round(occupied.area,4),
                'occupiedOverlapRemoved':round(overlap,6),
                'retainedBuildingContactLength':round(contact,4),
                'base':connection['base'],'top':connection['top'],
                'clearanceRendered':connection['clearanceConfirmed']})
        assert baseline.difference(union(cutouts)).symmetric_difference(ground).area<.01
        report['campuses'][campus_id]={'checks':results,'floorSha256':{
            p.stem:hashlib.sha256(p.read_bytes()).hexdigest() for p in floor_paths},
            'exteriorFootprintDifference':round(baseline.symmetric_difference(displayed).area,6)}
    destination = ROOT / 'analysis/exterior-connections-qa.json'
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('Exterior connections: exact source footprints retained; occupied other-floor geometry protected; only confirmed isolated cutouts opened.')

if __name__=='__main__':main()
