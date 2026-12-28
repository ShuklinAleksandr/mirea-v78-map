"""Assemble the offline reading copy of the audit. No source image is included."""

from __future__ import annotations

import argparse
import csv
import json
import re
from collections import Counter

from source import REPORT, read

TOURS = {
    "mirea": "Вернадского, 78",
    "itht": "Вернадского, 86",
    "strominka": "Стромынка",
    "college": "Колледж",
    "military": "Военный учебный центр",
    "altair": "Альтаир",
    "museum": "Музей РТУ МИРЭА",
    "museum-itht": "Музей ИТХТ",
}
FEATURED = [
    "iit-3d",
    "k-hall",
    "s20-main",
    "mp-lecture-all",
    "air-overview",
    "sport-both",
    "mp-museum-up",
    "g322-areas",
]
PAIR = re.compile(
    r"!\[([^\]]*)\]\(screens/([^/]+?)-before.png\)\s*\|\s*"
    r"!\[([^\]]*)\]\(screens/\2-after.png\)"
)
LINK = re.compile(r"(?<!!)\[[^\]]*\]\(([^)]+)\)")


def load_lines(key):
    return [json.loads(v) for v in (REPORT / key).read_text().splitlines()]


def read_tsv(key):
    with (REPORT / key).open(newline="") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def gallery_campus(title, key):
    # The four mixed door-frame comparisons include three on V78 and one on V86.
    if "Стром" in title or key.startswith("s20-"):
        return "s-20"
    if "Пироговск" in title or key.startswith("mp-"):
        return "mp-1"
    if "86" in title or "Альтаир" in title or key == "k-frames":
        return "v-86"
    return "v-78"


def comparisons(by_url):
    result = {}
    text = (REPORT / "visual.md").read_text()
    for part in re.split(r"^#{2,3} ", text, flags=re.M)[1:]:
        title = part.splitlines()[0]
        links = LINK.findall(part)
        notes = list(dict.fromkeys(l for l in links if re.fullmatch(r"[\w-]+\.md", l)))
        refs = list(dict.fromkeys(by_url[l] for l in links if l in by_url))
        for before, key, after in PAIR.findall(part):
            assert all(
                (REPORT / f"screens/{key}-{suffix}.png").exists()
                for suffix in ("before", "after")
            )
            if key in result:
                # The annex plan appears twice, in context of the shell and the entrance.
                continue
            assert re.fullmatch(r"[\w.-]+", key), key
            sources = refs
            if key == "k-hall":
                sources = ["itht-001", "itht-002"]
            if key == "air-overview":
                sources = ["altair-002"]
            if key == "mp-lecture-all":
                sources = [refs[0]]
            for file in notes:
                assert (REPORT / file).is_file()
            result[key] = dict(
                key=key,
                campus=gallery_campus(title, key),
                title=title,
                before=before,
                after=after,
                notes=notes,
                refs=sources,
            )
    assert set(result) == {
        p.name.removesuffix("-before.png")
        for p in (REPORT / "screens").glob("*-before.png")
    }
    return [result.pop(k) for k in FEATURED] + list(result.values())


def package():
    data = read(REPORT / "tours.json")["tours"]
    assert list(TOURS) == [t["key"] for t in data]
    scenes = []
    by_url = {}
    for tour in data:
        key = tour["key"]
        observations = {v["ref"]: v for v in load_lines(f"observations/{key}.jsonl")}
        linked = load_lines(f"scenes/{key}.jsonl")
        assert len(linked) == len(observations) == tour["count"]
        for s in linked:
            assert s["tour"] == key and s["status"] == "reviewed"
            assert s["link"].startswith(
                "https://virtual-excursions.mirea.ru/" + key + "/"
            )
            assert s["link"].endswith("#" + s["stateId"])
            r = {
                k: s[k]
                for k in (
                    "ref",
                    "tour",
                    "link",
                    "access",
                    "campus",
                    "building",
                    "floor",
                    "number",
                    "confidence",
                    "name",
                    "title",
                    "mapIds",
                    "sameViewAs",
                    "place",
                )
            }
            obs = observations[r["ref"]]
            assert obs["stateId"] == s["stateId"]
            r["detail"] = obs["observation"]
            scenes.append(r)
            by_url[r["link"]] = r["ref"]
    assert len(by_url) == len(scenes) == 881
    gallery = comparisons(by_url)
    all_refs = set(by_url.values())
    assert all(v in all_refs for row in gallery for v in row["refs"])
    entries = []
    for r in read_tsv("entrances.tsv"):
        entries.append(
            {
                k: r[k]
                for k in (
                    "campus",
                    "id",
                    "label",
                    "building",
                    "localFloor",
                    "sheet",
                    "before",
                    "after",
                    "endLabel",
                    "goNote",
                    "upDownTo",
                    "upDownBack",
                )
            }
        )
    gaps = []
    for r in read_tsv("unconfirmed.tsv"):
        if r["campus"] == "?":
            continue
        row = {
            k: r[k]
            for k in (
                "campus",
                "building",
                "floor",
                "label",
                "confidence",
                "name",
                "visible",
                "uncertainty",
                "nextCheck",
            )
        }
        row["refs"] = r["scenes"].split(",")
        assert all(v in all_refs for v in row["refs"])
        gaps.append(row)
    assert len(entries) == 2732 and len(gallery) == 426 and len(gaps) == 134
    print(
        len(scenes), "states", len(entries), "entrances", len(gaps), "places to check"
    )
    print("Pairs", Counter(v["campus"] for v in gallery))
    return dict(tours=TOURS, gallery=gallery, scenes=scenes, entries=entries, gaps=gaps)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    output = REPORT / "review-data.js"
    obj = package()
    # Readable diffs per entry. A local file URL can load a classic script without fetch().
    chunks = ["// Generated by scripts/vr-audit/reader.py", "window.vrReview = {"]
    for key, rows in obj.items():

        def encode(v):
            return json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace(
                "<", "\\u003c"
            )

        if isinstance(rows, list):
            chunks.append(f"{key}:[")
            chunks.extend(encode(r) + "," for r in rows)
            chunks.append("],")
        else:
            chunks.append(key + ":" + encode(rows) + ",")
    chunks.append("};")
    content = "\n".join(chunks) + "\n"
    if args.check:
        assert output.read_text() == content, output
    else:
        output.write_text(content)
