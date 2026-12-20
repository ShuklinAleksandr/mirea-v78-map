"""Small, offline, versioned indoor reference for Малая Пироговская, 1.

Only the original OSM nodes/ways used for plan comparison are retained.
No users, edits, nearby organisations or unrelated map features are exported.
"""
import argparse
import gzip
from pathlib import Path
from xml.etree import ElementTree as ET

from shapely import Polygon

ROOT = Path(__file__).resolve().parents[2]
SNAPSHOT = ROOT / "source/maps/campus-sites/mp-1-indoor.osm.gz"
ENTRANCES = (6528495894, 12200283741, 12228252135, 12228252136, 12228252137, 12228560182)
DRIVES = (1320156946, 1320156947)


def tags(element):
    return {t.get("k"): t.get("v") for t in element.findall("tag")}


def extract(source):
    """Filter the public OSM API bbox listed in docs/PIROGOVSKAYA.md."""
    doc = ET.parse(source)
    parts = doc.findall("way") + doc.findall("relation")
    indoor = [e for e in parts if tags(e).get("indoor") in ("corridor", "room")]
    way_ids = {m.get("ref") for e in indoor for m in e.findall("member") if m.get("type") == "way"}
    way_ids.update(map(str, DRIVES))
    keep = [e for e in parts if e in indoor or (e.tag == "way" and e.get("id") in way_ids)]
    node_ids = {p.get("ref") for e in keep for p in e.findall("nd")} | set(map(str, ENTRANCES))
    nodes = [e for e in doc.findall("node") if e.get("id") in node_ids]
    if len(nodes) != len(node_ids) or len(indoor) != 478:
        raise ValueError("Unexpected extract; review the new plans before replacing the reference")
    out = ET.Element("osm", version="0.6", attribution="© OpenStreetMap contributors",
                     license="https://opendatacommons.org/licenses/odbl/1-0/")
    out.append(doc.find("bounds"))
    for e in nodes + keep:
        copy = ET.SubElement(out, e.tag, {k: e.get(k) for k in ("id", "version", "lat", "lon") if e.get(k)})
        for child in e:
            if child.tag in ("nd", "member") or (child.tag == "tag" and child.get("k") in {
                "indoor", "level", "level:ref", "ref", "type", "stairs", "amenity", "highway", "entrance"
            }):
                ET.SubElement(copy, child.tag, child.attrib)
    SNAPSHOT.write_bytes(gzip.compress(ET.tostring(out, encoding="utf-8"), mtime=0))


class Reference:
    """Map the three source tie points to local plan units (never metres)."""

    def __init__(self, floors):
        first = floors[0]
        if not all(all(f[k] == first[k] for k in ("width", "height", "anchors")) for f in floors):
            raise ValueError("Review MP-1 anchor changes before applying the common transform")
        origin, right, bottom = first["anchors"]
        lat, lon = origin["latitude"], origin["longitude"]
        ax, ay = right["longitude"] - lon, right["latitude"] - lat
        bx, by = bottom["longitude"] - lon, bottom["latitude"] - lat
        det = ax * by - bx * ay

        def project(p):
            x, y = float(p.get("lon")) - lon, float(p.get("lat")) - lat
            u, v = (x * by - y * bx) / det, (y * ax - x * ay) / det
            return round((u - .5) * first["width"] * .1, 4), round((v - .5) * first["height"] * .1, 4)

        doc = ET.fromstring(gzip.decompress(SNAPSHOT.read_bytes()))
        self.nodes = {int(n.get("id")): project(n) for n in doc.findall("node")}
        self.tags = {int(e.get("id")): tags(e) for e in doc if e.get("id")}
        self.paths = {int(e.get("id")): [self.nodes[int(n.get("ref"))] for n in e.findall("nd")]
                      for e in doc.findall("way")}
        self.areas = {key: Polygon(points) for key, points in self.paths.items()
                      if self.tags[key].get("indoor")}
        for e in doc.findall("relation"):
            shells = [self.paths[int(m.get("ref"))] for m in e.findall("member") if m.get("role") == "outer"]
            holes = [self.paths[int(m.get("ref"))] for m in e.findall("member") if m.get("role") == "inner"]
            if len(shells) != 1 or not holes:
                raise ValueError("Review MP-1 corridor multipolygon")
            self.areas[int(e.get("id"))] = Polygon(shells[0], holes)
        if not all(p.is_valid for p in self.areas.values()):
            raise ValueError("Invalid MP-1 reference area")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("osm", type=Path)
    extract(parser.parse_args().osm)
