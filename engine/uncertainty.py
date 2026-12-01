"""Osäkerhetsintervall: alla antaganden slumpas samtidigt.

Metod (beslut B20, docs/fas-3.md):
- Varje numeriskt antagande slumpas oberoende ur en triangelfördelning (low, base, high) med
  toppen vid base. Det är standardvalet när man bara har ett lägsta, ett troligaste och ett
  högsta värde. Intervallets bredd beror på det valet.
- Antagandena antas vara oberoende av varandra.
- I ett scenario står reglagens antaganden på det valda läget, och resten slumpas. Intervallet
  betyder alltså "osäkerheten givet dina reglageval".
- Det samlade intervallet i tornadon slumpar allt.
- Alla antaganden dras alltid i samma ordning ur samma slumpström per modul. Scenarier skiljer
  sig därför bara genom reglagens värden, inte genom slumpbrus.
- Intervallet täcker bara antagandenas spridning. Strukturella antaganden ingår inte.
"""

from __future__ import annotations

from collections.abc import Mapping

import numpy as np

from engine.models import AssumptionsFile, Interval, UncertaintyMethod
from engine.montecarlo import stream

DEFAULT_SAMPLES = 10_000
LOWER, MEDIAN, UPPER = 0.05, 0.5, 0.95


def draw(assumptions: AssumptionsFile, seed: int, key: str, samples: int) -> dict[str, np.ndarray]:
    """En dragning per antagande och sampel, alltid i samma ordning."""
    rng = stream(seed, "uncertainty", key)
    return {a.id: rng.triangular(a.low, a.base, a.high, size=samples) for a in assumptions.assumptions}


def with_fixed(draws: Mapping[str, np.ndarray], fixed: Mapping[str, float]) -> dict[str, np.ndarray | float]:
    """Dragningarna, men reglagens antaganden ersatta med reglagets värde."""
    return {k: (fixed[k] if k in fixed else v) for k, v in draws.items()}


def interval(x: np.ndarray) -> Interval:
    lo, mid, hi = np.quantile(np.asarray(x, dtype=float), [LOWER, MEDIAN, UPPER])
    return Interval(p05=float(lo), p50=float(mid), p95=float(hi))


def method(samples: int, sampled: list[str], held: list[str]) -> UncertaintyMethod:
    return UncertaintyMethod(
        distribution="triangel", samples=samples, lower_quantile=LOWER, upper_quantile=UPPER,
        sampled=sorted(sampled), held_at_slider_level=sorted(held),
    )
