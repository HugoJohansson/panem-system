"""Testar att valideringsreglerna i modellerna faktiskt fäller fel data."""

import pytest
from pydantic import ValidationError

from engine.models import Assumption, AssumptionsFile, CanonFile, CanonValue, Slider

WEB = {"url": "https://example.org/x", "title": "x"}
FULL_REF = {"book": 1, "chapter": 1, "page": 7, "edition": "Scholastic 2008, ISBN 0-439-02348-3"}


def canon_value(**kw):
    base = dict(id="x.y", label="kanon", status="preliminar", rule="r", web_source=WEB, value=1)
    return CanonValue.model_validate(base | kw)


def assumption(**kw):
    base = dict(id="a.b", module="reaping", description="d", unit="u", low=1, base=2, high=3, rationale="r")
    return Assumption.model_validate(base | kw)


# --- kanon/bimaterial ---------------------------------------------------------


def test_verified_canon_requires_complete_book_ref():
    with pytest.raises(ValidationError, match="komplett book_ref"):
        canon_value(status="verifierad", book_ref={"chapter": 1})
    assert canon_value(status="verifierad", book_ref={"book": 1}).status == "verifierad"
    assert canon_value(status="verifierad", book_ref={"book": 1, "chapter": 1}).status == "verifierad"
    assert canon_value(status="verifierad", book_ref=FULL_REF).status == "verifierad"


def test_bimaterial_cannot_have_book_ref():
    with pytest.raises(ValidationError, match="bimaterial ska inte ha book_ref"):
        canon_value(label="bimaterial", book_ref={"book": 1})


def test_verified_bimaterial_requires_checked_link():
    with pytest.raises(ValidationError, match="accessed"):
        canon_value(label="bimaterial", status="verifierad")
    canon_value(label="bimaterial", status="verifierad", web_source=WEB | {"accessed": "2026-11-30"})


def test_unknown_fields_rejected():
    with pytest.raises(ValidationError):
        canon_value(vaule=3)


def test_rule_length_cap():
    with pytest.raises(ValidationError):
        canon_value(rule="x" * 301)


def test_release_blockers_only_lists_preliminary_canon():
    district = lambda n, **kw: dict(  # noqa: E731
        id=f"district.{n}", number=n, industry="i", label="bimaterial", status="preliminar", rule="r", web_source=WEB
    ) | kw
    canon = CanonFile.model_validate(
        {
            "schema_version": 1,
            "values": [
                dict(id="a", label="kanon", status="preliminar", rule="r", web_source=WEB, value=1),
                dict(id="b", label="kanon", status="verifierad", rule="r", web_source=WEB, value=1, book_ref=FULL_REF),
                dict(id="c", label="bimaterial", status="preliminar", rule="r", web_source=WEB, value=1),
            ],
            "districts": [district(n) for n in range(1, 13)],
            "test_cases": [],
        }
    )
    assert canon.release_blockers() == ["a"]


def test_districts_must_cover_1_to_12():
    with pytest.raises(ValidationError, match="1–12"):
        CanonFile.model_validate({"schema_version": 1, "values": [], "districts": [], "test_cases": []})


# --- antaganden -----------------------------------------------------------------


def test_assumption_order():
    with pytest.raises(ValidationError, match="low <= base <= high"):
        assumption(low=3, base=2, high=1)


def test_assumption_needs_spread():
    with pytest.raises(ValidationError, match="ingen känslighet"):
        assumption(low=2, base=2, high=2)


def test_slider_levels_ordered_and_unique():
    with pytest.raises(ValidationError):
        Slider(levels=["high", "low"], ui_label="x")
    with pytest.raises(ValidationError):
        Slider(levels=["low", "low"], ui_label="x")


def test_scenario_cap_enforced():
    sliders = [
        dict(
            id=f"a.s{i}", module="reaping", description="d", unit="u", low=1, base=2, high=3, rationale="r",
            slider={"levels": ["low", "base", "high"], "ui_label": "x"},
        )
        for i in range(4)
    ]
    with pytest.raises(ValidationError, match="reglage"):
        AssumptionsFile.model_validate({"schema_version": 1, "assumptions": sliders, "structural": []})
