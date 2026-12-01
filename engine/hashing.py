"""Härkomst för resultatfiler: hash av datafilerna och git-läge."""

from __future__ import annotations

import hashlib
import subprocess
from pathlib import Path


def data_hash(data_dir: Path) -> str:
    """sha256 över data/*.yaml i sorterad ordning. Filnamnet ingår, så att ett namnbyte också syns."""
    h = hashlib.sha256()
    for path in sorted(data_dir.glob("*.yaml")):
        h.update(path.name.encode() + b"\0")
        h.update(path.read_bytes() + b"\0")
    return h.hexdigest()


def git_state(root: Path) -> tuple[str, bool]:
    """(commit, dirty). Dirty om arbetskatalogen har ändringar i spårade eller nya, ej ignorerade filer."""
    commit = subprocess.run(
        ["git", "rev-parse", "HEAD"], cwd=root, capture_output=True, text=True, check=True
    ).stdout.strip()
    status = subprocess.run(
        ["git", "status", "--porcelain"], cwd=root, capture_output=True, text=True, check=True
    ).stdout
    return commit, bool(status.strip())
