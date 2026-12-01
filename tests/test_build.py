"""build.py från början till slut: filerna validerar, är deterministiska och spärren håller."""

import json
import shutil

import pytest

from engine.build import build
from engine.data import DATA_DIR
from engine.hashing import data_hash
from engine.models import FlowResultFile, ReapingResultFile, SourcesFile, TornadoResultFile

FILES = {
    "sources.json": SourcesFile,
    "reaping.json": ReapingResultFile,
    "flows.json": FlowResultFile,
    "tornado.json": TornadoResultFile,
}


@pytest.fixture(scope="module")
def built(tmp_path_factory):
    out = tmp_path_factory.mktemp("results")
    assert build(out, seed=11, draws=2_000, write_schema=False) == 0
    return out


def test_all_files_validate(built):
    for name, model in FILES.items():
        model.model_validate_json((built / name).read_text(encoding="utf-8"))


def test_meta_has_provenance(built):
    meta = json.loads((built / "reaping.json").read_text())["meta"]
    assert meta["seed"] == 11
    assert meta["data_hash"] == data_hash(DATA_DIR)
    assert len(meta["git_commit"]) == 40


def test_build_is_deterministic(built, tmp_path):
    assert build(tmp_path, seed=11, draws=2_000, write_schema=False) == 0
    for name in FILES:
        assert (tmp_path / name).read_bytes() == (built / name).read_bytes(), name


def test_release_refuses_preliminary_canon(tmp_path, capsys):
    assert build(tmp_path, seed=11, draws=10, release=True) == 1
    assert "preliminära" in capsys.readouterr().err
    assert not (tmp_path / "reaping.json").exists()


def test_data_hash_changes_with_data(tmp_path):
    d = tmp_path / "data"
    shutil.copytree(DATA_DIR, d)
    before = data_hash(d)
    (d / "assumptions.yaml").write_text((d / "assumptions.yaml").read_text() + "\n# ändrad\n")
    assert data_hash(d) != before
