"""Write an evidence index, never derive a visual observation from metadata."""

from __future__ import annotations

import argparse
import csv
import json
import sys
from collections import Counter

from panoramas import image_url, outgoing, tours, walk
from source import LIST, REPORT, local, read, save, sha

PLACES = REPORT / "places.tsv"
FIELDS = [
    "place",
    "campus",
    "building",
    "floor",
    "number",
    "confidence",
    "mapIds",
    "type",
    "name",
    "discrepancy",
]
EXAM = REPORT / "observations"
TYPES = {"room", "hall", "stairs", "entry", "outside", "corridor", "zone", "unknown"}
CAMPUS = {
    "v-78",
    "v-86",
    "v-86-2",
    "s-20",
    "mp-1",
    "sg-22",
    "sh-23",
    "u-7",
    "?",
    "stavropol",
    "fryazino",
}


def lines(path):
    if not path.is_file():
        return []
    return [json.loads(row) for row in path.read_text(encoding="utf-8").splitlines() if row.strip()]


def write_lines(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".tmp")
    with part.open("w", encoding="utf-8") as file:
        for record in data:
            print(json.dumps(record, ensure_ascii=False, separators=(",", ":")), file=file)
    part.replace(path)


def key(tour, n):
    return f"{tour}-{n:03}"


def places():
    if not PLACES.exists():
        return {}
    with PLACES.open(encoding="utf-8") as file:
        rows = list(csv.DictReader(file, delimiter="\t"))
    data = {row["place"]: row for row in rows}
    if len(data) != len(rows):
        raise ValueError("Duplicate place")
    return data


def write_places(data):
    PLACES.parent.mkdir(parents=True, exist_ok=True)
    with PLACES.with_suffix(".tmp").open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(
            file, [*FIELDS[:-2], "discrepancy", "name"], delimiter="\t", lineterminator="\n"
        )
        writer.writeheader()
        writer.writerows(data.values())
    PLACES.with_suffix(".tmp").replace(PLACES)


def note(name, rows):
    """Batch format in README. Every observation must bind to actual image bytes and a state."""
    info, raw = next(x for x in tours() if x[0]["key"] == name)
    states = list(walk(raw).values())
    path = EXAM / (name + ".jsonl")
    prev = lines(path)
    seen = {x["stateId"] for x in prev}
    data = places()
    start = len(prev) + 1
    for row in rows:
        if not row.strip():
            continue
        head, *notes = [x.strip() for x in row.split("|")]
        no, spec = head.split(" ", 1)
        n = len(prev) + 1
        if n != int(no) or not notes:
            raise ValueError((n, no, row))
        if spec.startswith("="):
            group = spec[1:]
            if group.isdecimal():
                group = key(name, int(group))
            if group not in data:
                raise ValueError(group)
        else:
            group = key(name, n)
            label, _, issue = spec.partition("!")
            values = [group, *label.strip().split(maxsplit=7), issue.strip()]
            if len(values) != len(FIELDS):
                raise ValueError(values)
            record = dict(zip(FIELDS, values))
            if (
                record["type"] not in TYPES
                or record["confidence"] not in set("ABCD")
                or record["campus"] not in CAMPUS
            ):
                raise ValueError(record)
            data[group] = record
        for obs in notes:
            n = len(prev) + 1
            state = states[n - 1]
            path_image = local(image_url(info, state)[0])
            if not obs or len(obs) < 10 or state["id"] in seen:
                raise ValueError((n, obs))
            prev.append(
                dict(
                    ref=key(name, n),
                    stateId=state["id"],
                    imageSHA256=sha(path_image),
                    place=group,
                    observation=obs,
                )
            )
            seen.add(state["id"])
    write_places(data)
    write_lines(path, prev)
    print(f"{name} {start}–{len(prev)} / {len(states)}")
    progress()


def progress():
    rows = []
    for info, raw in tours():
        name = info["key"]
        checked = lines(EXAM / f"{name}.jsonl")
        rows.append(
            dict(
                tour=name,
                states=len(raw["states"]),
                visual=len(checked),
                nextNumber=len(checked) + 1 if len(checked) < info["count"] else None,
            )
        )
    total = sum(r["states"] for r in rows)
    visual = sum(r["visual"] for r in rows)
    save(REPORT / "progress.json", dict(visual=visual, total=total, tours=rows))
    print("Visual", visual, "/", total)


def generate():
    data = places()
    matches = read(REPORT / "matches.json")
    for alias, original in matches["sameRoom"].items():
        if (
            alias == original
            or original in matches["sameRoom"]
            or data[alias]["type"] != "room"
            or data[original]["type"] != "room"
            or data[original]["campus"] != data[alias]["campus"]
        ):
            raise ValueError(f"Bad room reconciliation {alias}")
    catalog = []
    stats = Counter()
    seen_images = {}
    seen_places = set()
    indexed = {}
    for info, raw in tours():
        name = info["key"]
        states = walk(raw)
        numbers = {s: key(name, n) for n, s in enumerate(states, 1)}
        arrows, grouped = walk(raw, False, False), walk(raw, True, False)
        observations = lines(EXAM / f"{name}.jsonl")
        checked = {r["stateId"]: r for r in observations}
        if len(checked) != len(observations):
            raise ValueError("Duplicate observation for " + name)
        if any(s not in states for state in states.values() for s in outgoing(state, True)):
            raise ValueError("Broken player link for " + name)
        info.update(
            arrows=len(arrows),
            withGroups=len(grouped),
            outsideMenu=[numbers[k] for k in states if k not in grouped],
            visual=len(checked),
        )
        catalog.append(info)
        rows = []
        for sid, state in states.items():
            ref = numbers[sid]
            review = checked.get(sid)
            url = meta_url = None
            try:
                url, meta_url = image_url(info, state)
            except FileNotFoundError:
                pass
            image_hash = sha(local(url)) if url and local(url).is_file() else None
            first = seen_images.setdefault(image_hash, ref) if image_hash else None
            if review and (review["imageSHA256"] != image_hash or review["ref"] != ref):
                raise ValueError(f"{ref} source mismatch, repeat review before regenerating")
            place = data[review["place"]] if review else {}
            if place:
                seen_places.add(place["place"])
            status = "reviewed" if review else "pending"
            stats[status] += 1
            if first and first != ref:
                stats["repeatImages"] += 1
            original = matches["sameView"].get(ref)
            if original:
                stats["repeatedViews"] += 1
            if place.get("type") == "unknown":
                stats["technicalFrames"] += 1
            room = place.get("place") if place.get("type") == "room" else None
            rows.append(
                dict(
                    ref=ref,
                    tour=name,
                    stateId=sid,
                    title=state.get("title"),
                    link=info["player"] + "#" + sid,
                    version=info["player"].split("/")[-2],
                    imageUrl=url,
                    metaUrl=meta_url,
                    duplicateOf=first if first != ref else None,
                    sameViewAs=original,
                    roomKey=matches["sameRoom"].get(room, room),
                    access="arrows" if sid in arrows else "group" if sid in grouped else "detached",
                    links=state.get("links", []),
                    groupLinks=state.get("groupLinks", []),
                    related=[numbers.get(k, k) for k in outgoing(state, True)],
                    ifFirstStateRotationAngle=state.get("ifFirstStateRotationAngle"),
                    pictureRotation=state.get("pictureRotation"),
                    fieldItems=[
                        dict(
                            title=i.get("title"),
                            vertices=i.get("vertices", []),
                            images=i.get("images")
                            or ([i["imageUrl"]] if i.get("imageUrl") else []),
                        )
                        for i in state.get("fieldItems", [])
                    ],
                    contentItems=[i.get("title") for i in state.get("contentItems", [])],
                    status=status,
                    **place,
                )
            )
            indexed[ref] = rows[-1]
        if len(checked) != sum(r["status"] == "reviewed" for r in rows):
            raise ValueError("Orphaned observation")
        write_lines(REPORT / "scenes" / (name + ".jsonl"), rows)
    if set(data) != seen_places:
        raise ValueError("Orphaned places")
    for ref, original in matches["sameView"].items():
        if ref == original or indexed[ref].get("place") != indexed[original].get("place"):
            raise ValueError(f"Repeated view assigned different place {ref}")
    rooms = {r["roomKey"] for r in indexed.values() if r["roomKey"]}
    stats.update(
        places=len(data),
        roomInteriors=len(rooms),
        roomsAB=sum(data[k]["confidence"] in "AB" for k in rooms),
        uniqueNonTechnicalViews=sum(
            not row["sameViewAs"] and row.get("type") != "unknown"
            for row in indexed.values()
            if row["status"] == "reviewed"
        ),
    )
    save(
        REPORT / "tours.json",
        dict(
            directory=LIST,
            tours=catalog,
            stats=dict(stats),
            total=sum(x["count"] for x in catalog),
            arrows=sum(x["arrows"] for x in catalog),
            withGroups=sum(x["withGroups"] for x in catalog),
        ),
    )
    progress()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--note", metavar="TOUR", help="append manually reviewed batch from stdin")
    args = parser.parse_args()
    if args.note:
        note(args.note, sys.stdin)
    else:
        generate()
