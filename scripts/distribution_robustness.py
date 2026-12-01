"""Robusthetstest av fördelningsvalet i osäkerhetsanalysen (beslut B21, docs/fas-3.md).

Jämför det samlade intervallet (allt slumpat) för tornadons utfall under tre fördelningar
över (low, base, high): triangel (standard), likformig mellan low och high, och PERT
(beta med toppen vid base, lambda = 4). Körs för hand och skriver en tabell.

    .venv/bin/python scripts/distribution_robustness.py
"""

from __future__ import annotations

import numpy as np

from engine.data import load_assumptions, load_canon, load_profiles
from engine.montecarlo import stream
from engine.params import resolve
from engine.rules import ReapingRules
from engine import tornado
from engine.uncertainty import interval

SAMPLES = 20_000
SEED = 20261130


def pert(rng: np.random.Generator, lo: float, mode: float, hi: float, n: int, lam: float = 4.0) -> np.ndarray:
    a = 1 + lam * (mode - lo) / (hi - lo)
    b = 1 + lam * (hi - mode) / (hi - lo)
    return lo + rng.beta(a, b, size=n) * (hi - lo)


def draws(assumptions, kind: str) -> dict[str, np.ndarray]:
    rng = stream(SEED, "robustness", kind)
    out = {}
    for a in assumptions.assumptions:
        if kind == "triangel":
            out[a.id] = rng.triangular(a.low, a.base, a.high, size=SAMPLES)
        elif kind == "likformig":
            out[a.id] = rng.uniform(a.low, a.high, size=SAMPLES)
        else:
            out[a.id] = pert(rng, a.low, a.base, a.high, SAMPLES)
    return out


def main() -> None:
    canon, assumptions, profiles = load_canon(), load_assumptions(), load_profiles()
    rules = ReapingRules.from_canon(canon)
    outputs = tornado.default_outputs(rules, {p.id: p for p in profiles.profiles})
    base = resolve(assumptions)
    print(f"{'utfall':40s} {'bas':>10s}  " + "  ".join(f"{k:>24s}" for k in ("triangel", "likformig", "PERT")))
    for out in outputs:
        b = float(out.fn(base))
        cells = []
        for kind in ("triangel", "likformig", "pert"):
            iv = interval(out.fn(draws(assumptions, kind)))
            cells.append(f"{iv.p05:>10.4g} – {iv.p95:<10.4g}")
        print(f"{out.id:40s} {b:>10.4g}  " + "  ".join(f"{c:>24s}" for c in cells))


if __name__ == "__main__":
    main()
