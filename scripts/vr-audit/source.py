"""Public MIREA tours. Only the research commands use the network or this cache."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import time
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".native-build" / "vr-audit"
REPORT = ROOT / "docs" / "vr-audit"
LIST = "https://www.mirea.ru/mediapage/a-virtual-tour-of-the-university/"
SITE = "https://virtual-excursions.mirea.ru/"


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(path.suffix + ".tmp")
    part.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    part.replace(path)


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def local(url):
    if url == LIST:
        return CACHE / "list.html"
    parts = urlsplit(url)
    if (parts.scheme, parts.netloc) != ("https", "virtual-excursions.mirea.ru"):
        raise ValueError(url)
    name = parts.path.lstrip("/")
    if not name or ".." in name.split("/") or "\\" in name:
        raise ValueError(url)
    return CACHE / name


class Client:
    """One synchronous request at a time, cache hits do not count."""

    def __init__(self):
        self.http = requests.Session()
        self.next = 0

    def get(self, url, *, refresh=False, image=False):
        path = local(url)
        if path.is_file() and not refresh:
            return path
        for attempt in range(4):
            time.sleep(max(0, self.next - time.monotonic()))
            try:
                res = self.http.get(url, timeout=(10, 55), allow_redirects=False)
                self.next = time.monotonic() + 0.8
                if res.status_code == 429 or res.status_code >= 500:
                    self.next += max(30, int(res.headers.get("Retry-After", "0") or 0))
                res.raise_for_status()
                if res.status_code != 200:
                    raise ValueError((url, res.status_code))
                data = res.content
                if path.suffix == ".json":
                    json.loads(data)
                if image:
                    from PIL import Image
                    from io import BytesIO

                    with Image.open(BytesIO(data)) as im:
                        im.verify()
                path.parent.mkdir(parents=True, exist_ok=True)
                part = path.with_suffix(path.suffix + ".part")
                part.write_bytes(data)
                part.replace(path)
                return path
            except (requests.RequestException, OSError, ValueError) as err:
                if attempt == 3 or getattr(
                    getattr(err, "response", None), "status_code", None
                ) in (
                    403,
                    404,
                ):
                    raise
                self.next = max(self.next, time.monotonic() + 5 * (2**attempt))


def player_scripts(client, player):
    """Public scripts needed to check the URL fragments with a cached player."""
    page = BeautifulSoup(local(player).read_bytes(), "html.parser")
    for tag in page.find_all("script", src=True):
        url = urljoin(player, tag["src"])
        if url.startswith(player.rsplit("/", 1)[0] + "/") and url.endswith(".js"):
            client.get(url)


def catalog(client, refresh, with_players=False, *, known_only=False):
    entries = {}
    if known_only:
        # The public directory and the actual players run on separate hosts.
        # A check of registered URLs cannot establish that no new tours exist.
        snapshot = read(REPORT / "tours.json")["tours"]
        entries = {item["key"]: item["url"] for item in snapshot}
        if len(entries) != len(snapshot):
            raise ValueError("Duplicate registered tour")
        print("Using registered links only. Directory discovery was skipped.")
    else:
        page = BeautifulSoup(
            client.get(LIST, refresh=refresh).read_bytes(), "html.parser"
        )
        for link in page.find_all("a", href=True):
            url = urljoin(LIST, link["href"]).split("#")[0]
            if url.startswith(SITE) and url.endswith("/index.html"):
                entries[url.split("/")[3]] = url
    if not entries:
        raise ValueError("No tour URLs available")
    tours = []
    errors = []
    for key, url in entries.items():
        try:
            html = client.get(url, refresh=refresh).read_text(encoding="utf-8-sig")
            redirect = re.search(
                r"""location\.(?:assign|replace)\(['"]([^'"]+)['"]""", html
            )
            player = urljoin(url, redirect[1]) if redirect else url
            if player != url:
                client.get(player, refresh=refresh)
            config = read(client.get(urljoin(player, "config.json"), refresh=refresh))
            tour_url = urljoin(player, config.get("sceneUrl") or "tour.json")
            file = client.get(tour_url, refresh=refresh)
            raw = read(file)
            info = dict(
                key=key,
                url=url,
                player=player,
                source=tour_url,
                sha256=sha(file),
                count=len(raw["states"]),
                **{
                    k: raw.get(k)
                    for k in (
                        "id",
                        "title",
                        "buildTime",
                        "versionNum",
                        "tourProtocolVersion",
                        "firstStateId",
                    )
                },
            )
            tours.append(info)
            print(key, player, info["count"], info["tourProtocolVersion"], flush=True)
            if with_players:
                player_scripts(client, player)
        except Exception as exc:
            errors.append((key, str(exc)))
            print(errors[-1], flush=True)
    if errors:
        save(CACHE / "discovery-partial.json", dict(tours=tours, errors=errors))
        raise SystemExit(1)
    if known_only:
        expected = {v["key"]: v for v in snapshot}
        for item in tours:
            for field in (
                "player",
                "source",
                "sha256",
                "count",
                "firstStateId",
                "tourProtocolVersion",
            ):
                if expected[item["key"]][field] != item[field]:
                    errors.append((item["key"], field))
        if errors:
            save(CACHE / "discovery-changed.json", dict(tours=tours, errors=errors))
            raise SystemExit("Reviewed snapshot differs. See discovery-changed.json")
        print(
            "Matched",
            len(tours),
            "registered tours,",
            sum(v["count"] for v in tours),
            "states",
        )
    save(CACHE / "discovery.json", dict(tours=tours, errors=errors))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="recheck catalog, redirects, config and tour",
    )
    parser.add_argument(
        "--players",
        action="store_true",
        help="cache the eight public player scripts for local testing",
    )
    parser.add_argument(
        "--known-only",
        action="store_true",
        help="use registered URLs when the directory is offline and verify tour checksums",
    )
    args = parser.parse_args()
    catalog(Client(), args.refresh, args.players, known_only=args.known_only)
