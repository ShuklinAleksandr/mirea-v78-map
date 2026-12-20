"""Preserve the footprint of the stair *icons* in the six MP-1 SVG drawings."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from xml.etree import ElementTree

from lib.map_output import write_map_text

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/data/pirogovskaya-symbols.json'


def extract(layer):
    raw = layer['svg']
    source = ElementTree.fromstring(raw)
    scale = re.fullmatch(r'scale\(([0-9.]+)\)', source[0].get('transform', ''))
    assert scale, 'Unknown MP-1 SVG scale'
    unit = float(scale[1]) * 0.1
    floor = json.loads((ROOT / ('public/data/campuses/mp-1/' + layer['id'] + '.json')).read_text())
    digest = hashlib.sha256(raw.encode()).hexdigest()
    assert digest == floor['source']['svgSha256'], 'Rebuild source plans first'
    markers = {m['id']: m['position'] for m in floor['markers'] if m['kind'] == 'stairs'}
    icons, unlinked = {}, []
    for group in source.iter():
        if group.get('class') != 'Ladder':
            continue
        rect = group[0]
        assert rect.tag.endswith('}rect') and not group.get('transform')
        x, y, w, h = [float(rect.get(attr)) for attr in ('x', 'y', 'width', 'height')]
        if rect.get('transform'):
            # Quarter-turn about the top left anchor in block B.
            rotation = re.fullmatch(r'rotate\(-90 ([0-9.]+) ([0-9.]+)\)', rect.get('transform'))
            assert rotation and (x, y) == (float(rotation[1]), float(rotation[2]))
            y, w, h = y-w, h, w
        cx = (x+w/2)*unit - layer['width']*0.05
        cz = (y+h/2)*unit - layer['height']*0.05
        bounds = [round(v, 4) for v in (cx, cz, w*unit, h*unit)]
        key = group.get('data-object')
        if not key:
            # The fourth floor has two symbols with no associated place.
            unlinked.append(bounds)
            continue
        assert key not in icons and math.dist(markers[key], bounds[:2]) < 0.002, key
        icons[key] = bounds
    assert markers.keys() == icons.keys(), layer['id']
    return dict(svgSha256=digest, icons=icons, unlinked=unlinked)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    data = json.loads((ROOT/'source/maps/original/pulse/campus_mp-1.json').read_text())
    layers = {layer['id']: extract(layer) for layer in data['floors']}
    if parser.parse_args().check:
        if json.loads(OUT.read_text()) != layers:
            raise SystemExit('Regenerate MP-1 stair icons from the current plans')
    else:
        write_map_text(OUT, json.dumps(layers, ensure_ascii=False, indent=2)+'\n')
    print('MP-1: %d indexed symbols and %d without a place ID' % (
        sum(len(f['icons']) for f in layers.values()), sum(len(f['unlinked']) for f in layers.values())))
