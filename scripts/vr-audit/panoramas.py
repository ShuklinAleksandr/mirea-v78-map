"""Enumerate every state, including disconnected sets. Fetch only the sphere preview by default."""

from __future__ import annotations

import argparse
import re
from urllib.parse import urljoin

from PIL import Image

from source import CACHE, Client, local, read, save, sha


def tours():
    catalog = read(CACHE / "discovery.json")
    if catalog["errors"]:
        raise ValueError(catalog["errors"])
    for info in catalog["tours"]:
        file = local(info["source"])
        if sha(file) != info["sha256"]:
            raise ValueError(f"{file} changed, refresh source first")
        yield info, read(file)


def outgoing(state, grouped):
    yield from (link["id"] for link in state.get("links", []))
    if grouped:
        for group in state.get("groupLinks", []):
            yield from group["stateIds"]


def walk(tour, grouped=True, all_states=True):
    """Stable depth-first order so neighbouring views tend to be on the same review sheet."""
    data = {s["id"]: s for s in tour["states"]}
    if len(data) != len(tour["states"]):
        raise ValueError("Duplicate state IDs")
    visited = {}
    seeds = [tour["firstStateId"]]
    if all_states:
        seeds.extend(data)
    for seed in seeds:
        stack = [seed]
        while stack:
            key = stack.pop()
            if key in data and key not in visited:
                visited[key] = data[key]
                stack.extend(reversed(list(outgoing(data[key], grouped))))
    return visited


def image_url(info, state, client=None):
    if state.get("croppedImageUrl"):
        meta_url = urljoin(info["source"], state["croppedImageUrl"].rstrip("/") + "/meta.json")
        file = client.get(meta_url) if client else local(meta_url)
        meta = read(file)
        return urljoin(meta_url, meta["lowQualityImage"]["route"]), meta_url
    return urljoin(info["source"], state["url"]), None


def fetch(only=None):
    client = Client()
    errors = {}
    for info, tour in tours():
        name = info["key"]
        if only and name not in only:
            continue
        states = walk(tour)
        print(
            name,
            len(states),
            "arrows",
            len(walk(tour, False, False)),
            "groups",
            len(walk(tour, True, False)),
            flush=True,
        )
        for i, state in enumerate(states.values(), 1):
            try:
                url, _ = image_url(info, state, client)
                file = client.get(url, image=True)
                with Image.open(file) as im:
                    if i % 10 == 0 or i in (1, len(states)):
                        print(name, i, im.size, flush=True)
            except Exception as exc:
                errors[f"{name}/{state['id']}"] = str(exc)
                print(name, i, str(exc), flush=True)
                save(CACHE / "unavailable.json", errors)
    if not only:
        save(CACHE / "unavailable.json", errors)
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tour", nargs="*")
    fetch(parser.parse_args().tour)
