"""Känslighetsanalys, ett antagande i taget.

För varje utfall och varje numeriskt antagande: sätt antagandet på low respektive high
och alla andra på base, och räkna om analytiskt. Monte Carlo används inte här, eftersom
slumpbrus skulle synas som falsk känslighet.

Begränsning: samspel mellan antaganden syns inte. Det ska stå i webben bredvid diagrammet.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from engine.flows import grain_balance
from engine.models import AssumptionsFile, Profile, TornadoBar, TornadoOutput
from engine.uncertainty import interval
from engine.params import Values, resolve
from engine.reaping import p_cumulative
from engine.rules import ReapingRules


@dataclass(frozen=True)
class Output:
    id: str
    description: str
    unit: str
    fn: Callable[[Values], float]  # fungerar även med vektorer av slumpade antaganden


def default_outputs(rules: ReapingRules, profiles: dict[str, Profile]) -> list[Output]:
    katniss = profiles["katniss_lik"]
    return [
        Output(
            id="reaping.p_cumulative.katniss_lik",
            description="Sannolikhet att någon gång dras 12–18 år, för en Katniss-lik profil",
            unit="sannolikhet",
            fn=lambda v: p_cumulative(rules, v, katniss),
        ),
        Output(
            id="flows.d12_tessera_coverage",
            description="Andel av D12:s spannmålsbehov som täcks av tesserae",
            unit="andel",
            fn=lambda v: grain_balance(rules, v)["d12_tessera_coverage"],
        ),
        Output(
            id="flows.capitol_grain",
            description="Spannmål till Kapitolium",
            unit="kg/år",
            fn=lambda v: grain_balance(rules, v)["capitol"],
        ),
    ]


def run(assumptions: AssumptionsFile, outputs: list[Output], draws_all: Values) -> list[TornadoOutput]:
    """draws_all: alla antaganden slumpade (uncertainty.draw), för det samlade intervallet."""
    base_vals = resolve(assumptions)
    result = []
    for out in outputs:
        base = float(out.fn(base_vals))
        bars, no_effect = [], []
        for a in assumptions.assumptions:
            lo = float(out.fn(resolve(assumptions, overrides={a.id: a.low})))
            hi = float(out.fn(resolve(assumptions, overrides={a.id: a.high})))
            if math.isclose(lo, base, rel_tol=1e-12, abs_tol=1e-15) and math.isclose(
                hi, base, rel_tol=1e-12, abs_tol=1e-15
            ):
                no_effect.append(a.id)
            else:
                bars.append(TornadoBar(assumption_id=a.id, output_at_low=lo, output_at_high=hi))
        bars.sort(key=lambda b: (-abs(b.output_at_high - b.output_at_low), b.assumption_id))
        result.append(
            TornadoOutput(
                output_id=out.id, description=out.description, unit=out.unit,
                base_value=base, interval_all=interval(out.fn(draws_all)), bars=bars, no_effect=sorted(no_effect),
            )
        )
    return result
