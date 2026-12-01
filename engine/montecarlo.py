"""Skörden med Monte Carlo (beslut B2): hushållen slumpas och en lott dras ur skålen.

Varje replikat är ett simulerat liv från min_age till max_age i ett simulerat distrikt:
  1. 2·Y − 1 årskullar (Y = antal valbara år), placerade relativt personen, så att
     samma barn åldras genom åren. Barn som tar tesserae fortsätter med det.
  2. Storlek på årskullen: floor(m) + Bernoulli(m − floor(m)), så att väntevärdet blir m.
  3. Vilka som tar tesserae: T ~ Binomial(storlek, u). Antal tesserae per tagare är
     1 + Poisson(k̄ − 1). Summan över T tagare blir T + Poisson(T · (k̄ − 1)).
  4. Varje år dras en lott likformigt ur 0..N−1. Personen äger lotterna 0..n−1.

Resultat: andelen liv där personen drogs (med standardfel), skillnaden mot den
analytiska lösningen och spridningen i den kumulativa sannolikheten mellan distrikt.
"""

from __future__ import annotations

import hashlib

import numpy as np

from engine.models import MonteCarloCheck, Profile
from engine.reaping import Bowl, profile_entries
from engine.rules import ReapingRules


def stream(seed: int, *keys: str) -> np.random.Generator:
    """En egen slumpström per (seed, scenario, profil). Resultatet beror inte på i vilken ordning de körs."""
    words = [int(hashlib.sha256(k.encode()).hexdigest()[:8], 16) for k in keys]
    return np.random.default_rng([seed, *words])


def simulate(
    rules: ReapingRules, bowl: Bowl, profile: Profile, draws: int, rng: np.random.Generator, analytic_P: float
) -> MonteCarloCheck:
    ages = np.array(list(rules.ages))
    Y = len(ages)
    offsets = np.arange(-(Y - 1), Y)  # årskull j är j år äldre än personen
    own = Y - 1  # index för personens egen årskull (j = 0)

    m = bowl.cohort_size
    sizes = np.floor(m).astype(np.int64) + (rng.random((draws, offsets.size)) < (m - np.floor(m)))
    sizes[:, own] -= 1  # personen själv räknas separat
    if (sizes < 0).any():
        raise ValueError("årskull med negativ storlek: m är för litet")

    takers = rng.binomial(sizes, bowl.uptake)
    tesserae = takers + rng.poisson(takers * (bowl.per_taker - 1.0))  # summa tesserae per år och årskull

    n_person = profile_entries(rules, profile)
    drawn = np.zeros(draws, dtype=bool)
    survive = np.ones(draws)
    for t, age in enumerate(ages):
        cohort_ages = age + offsets
        ok = (cohort_ages >= rules.min_age) & (cohort_ages <= rules.max_age)
        base = np.array([rules.base_entries(int(a)) for a in cohort_ages[ok]], dtype=np.int64)
        tyears = np.array([rules.tessera_years(int(a), rules.min_age) for a in cohort_ages[ok]], dtype=np.int64)
        others = sizes[:, ok] @ base + rules.entries_per_tessera * (tesserae[:, ok] @ tyears)
        n = n_person[t]
        total = n + others
        drawn |= rng.integers(0, total) < n  # dra en lott; personen äger lotterna 0..n−1
        survive *= 1.0 - n / total

    p_hat = float(drawn.mean())
    conditional = 1.0 - survive
    return MonteCarloCheck(
        draws=draws,
        p_cumulative=p_hat,
        std_error=float(np.sqrt(p_hat * (1.0 - p_hat) / draws)),
        analytic_gap=p_hat - analytic_P,
        spread_p05=float(np.quantile(conditional, 0.05)),
        spread_p95=float(np.quantile(conditional, 0.95)),
    )
