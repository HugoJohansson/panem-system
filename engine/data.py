"""Läser data/*.yaml in i modellerna. Här finns ingen beräkning."""

from __future__ import annotations

from pathlib import Path

import yaml

from engine.models import AssumptionsFile, CanonFile, ProfilesFile

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"


def _read_yaml(path: Path) -> object:
    """Läser YAML och tar bort toppnycklar som börjar med '_'. De används bara för YAML-ankare."""
    with path.open(encoding="utf-8") as f:
        raw = yaml.safe_load(f)
    if isinstance(raw, dict):
        raw = {k: v for k, v in raw.items() if not str(k).startswith("_")}
    return raw


def load_canon(path: Path = DATA_DIR / "canon.yaml") -> CanonFile:
    return CanonFile.model_validate(_read_yaml(path))


def load_assumptions(path: Path = DATA_DIR / "assumptions.yaml") -> AssumptionsFile:
    return AssumptionsFile.model_validate(_read_yaml(path))


def load_profiles(path: Path = DATA_DIR / "profiles.yaml") -> ProfilesFile:
    return ProfilesFile.model_validate(_read_yaml(path))
