"""Scenarier: vilka kombinationer av reglagelägen som räknas fram, och vilka värden de ger."""

from __future__ import annotations

from collections.abc import Mapping
from itertools import product
from typing import Any

from engine.models import AssumptionsFile, Level, Module, Scenario

Values = dict[str, Any]  # tal i basberäkningen, numpy-vektorer i osäkerhetsberäkningen


def scenario_id(module: Module, levels: Mapping[str, Level]) -> str:
    """Deterministisk nyckel som webben slår upp på: 'modul:id=nivå|id=nivå', sorterad efter id."""
    body = "|".join(f"{k}={v}" for k, v in sorted(levels.items()))
    return f"{module}:{body or 'base'}"


def scenarios(assumptions: AssumptionsFile, module: Module) -> list[Scenario]:
    sliders = sorted(assumptions.sliders(module), key=lambda a: a.id)
    out = []
    for combo in product(*(a.slider.levels for a in sliders)):  # type: ignore[union-attr]
        levels = dict(zip((a.id for a in sliders), combo, strict=True))
        out.append(Scenario(id=scenario_id(module, levels), levels=levels))
    return out


def resolve(
    assumptions: AssumptionsFile,
    levels: Mapping[str, Level] | None = None,
    overrides: Mapping[str, float] | None = None,
) -> Values:
    """Värde för varje antagande. Det som inte nämns i levels eller overrides står på base."""
    levels = levels or {}
    vals = {a.id: a.value_at(levels.get(a.id, "base")) for a in assumptions.assumptions}
    for k, v in (overrides or {}).items():
        if k not in vals:
            raise KeyError(k)
        vals[k] = v
    return vals
