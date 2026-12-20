"""Write checksummed map assets independently of the host text defaults."""
from pathlib import Path, PureWindowsPath


# Git preserves the original bytes under public/data. Two unmodified Pulse
# exports use Windows source references and CRLF. New exports use POSIX/LF.
_WINDOWS_GRAPHS = {"v-86", "s-20"}


def graph_source(campus: str, relative: Path) -> str:
    if campus in _WINDOWS_GRAPHS:
        return str(PureWindowsPath(relative))
    return relative.as_posix()


def write_map_text(path: Path, text: str) -> None:
    # All four graphs include a checksum of the same original stair registry.
    legacy_graph = path.parent.name == "routing" and path.stem in _WINDOWS_GRAPHS
    if path.name == "stair-layouts.json" or legacy_graph:
        text = text.replace("\r\n", "\n").replace("\n", "\r\n")
    path.write_bytes(text.encode("utf-8"))
