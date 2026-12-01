"""Validerar data/*.yaml mot modellerna och att schema.json är i fas med modellerna."""

from engine.data import load_assumptions, load_canon, load_profiles
from engine.export_schema import SCHEMA_PATH, render
from engine.models import MAX_SCENARIOS_PER_MODULE, check_cross_refs


def test_canon_validates():
    canon = load_canon()
    assert len(canon.districts) == 12
    assert {t.person for t in canon.test_cases} == {"Katniss", "Gale", "Madge"}


def test_assumptions_validate():
    load_assumptions()


def test_cross_references_resolve():
    assert check_cross_refs(load_canon(), load_assumptions(), load_profiles()) == []


def test_scenario_budget():
    a = load_assumptions()
    assert a.scenario_count("reaping") == 18
    assert a.scenario_count("flows") == 27
    assert max(a.scenario_count("reaping"), a.scenario_count("flows")) <= MAX_SCENARIOS_PER_MODULE


def test_current_data_is_not_releasable():
    """Påminner om att kanon ännu inte är verifierad. Ändra testet när verifieringen är klar."""
    assert load_canon().release_blockers(), "alla kanonvärden verifierade: uppdatera detta test"


def test_schema_json_up_to_date():
    assert SCHEMA_PATH.exists(), "kör: python -m engine.export_schema"
    assert SCHEMA_PATH.read_text(encoding="utf-8") == render(), "kör: python -m engine.export_schema"
