"""Skörden, analytiskt.

Skålen för ett kön i D12:
    m      = befolkning · andel_per_årskull · andel_av_könet       (barn per årskull, kan vara decimaltal)
    E[n_a] = grundlotter(a) + lotter_per_tessera · u · k̄ · tesserae-år(a)
             (förväntade lotter för ett barn i åldern a; tagare börjar vid min_age)
Personen själv byts mot ett genomsnittligt barn i samma årskull:
    N_t = n_t + Σ_a m · E[n_a] − E[n_{t}]
    p_t = n_t / N_t
    P_t = 1 − Π_{s<=t} (1 − p_s)

Formeln finns på ett enda ställe, `analytic_arrays`, och fungerar både för enstaka tal och för
numpy-vektorer med slumpade antaganden (osäkerhetsintervallen). Det finns alltså inte två
versioner som kan glida isär.

N_t är ett förväntat värde. Monte Carlo (montecarlo.py) slumpar hushållen och kontrollerar
att felet av att räkna med E[N] i stället för N (Jensens olikhet) är försumbart.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from engine.models import AgeRow, Interval, Profile, Quantity, Sex
from engine.params import Values
from engine.rules import RULE_IDS, ReapingRules

BOWL_SOURCES = [
    "reaping.population_d12",
    "reaping.cohort_share",
    "reaping.girl_share",
    "reaping.tesserae_uptake_share",
    "reaping.tesserae_per_taker",
    *RULE_IDS,
]


@dataclass(frozen=True)
class Bowl:
    """Parametrar för en könsskål i D12. Fälten kan vara tal eller numpy-vektorer (en per dragning)."""

    cohort_size: float | np.ndarray  # m: barn av detta kön per årskull
    uptake: float | np.ndarray  # u: andel som tar tesserae
    per_taker: float | np.ndarray  # k̄: tesserae per tagare och år

    @classmethod
    def from_values(cls, vals: Values, sex: Sex) -> Bowl:
        girls = vals["reaping.girl_share"]
        sex_share = girls if sex == "flicka" else 1.0 - girls
        bowl = cls(
            cohort_size=vals["reaping.population_d12"] * vals["reaping.cohort_share"] * sex_share,
            uptake=vals["reaping.tesserae_uptake_share"],
            per_taker=vals["reaping.tesserae_per_taker"],
        )
        if np.any(np.asarray(bowl.cohort_size) < 1):
            raise ValueError("årskullen har färre än ett barn: kontrollera antagandena")
        if np.any(np.asarray(bowl.per_taker) < 1):
            raise ValueError("tesserae_per_taker < 1: den som tar tesserae tar minst en")
        return bowl


def profile_entries(rules: ReapingRules, profile: Profile) -> list[int]:
    return [rules.entries(a, profile.tesserae_per_year, profile.first_tessera_age) for a in rules.ages]


def analytic_arrays(rules: ReapingRules, bowl: Bowl, profile: Profile) -> dict[str, np.ndarray]:
    """n, N, p och P per ålder. Med vektorer i bowl blir formen (dragningar, åldrar), annars (åldrar,)."""
    ages = list(rules.ages)
    base = np.array([rules.base_entries(a) for a in ages], dtype=float)
    tyears = np.array([rules.tessera_years(a, rules.min_age) for a in ages], dtype=float)
    n = np.array(profile_entries(rules, profile), dtype=float)

    m = np.asarray(bowl.cohort_size, dtype=float)[..., None]
    u = np.asarray(bowl.uptake, dtype=float)[..., None]
    k = np.asarray(bowl.per_taker, dtype=float)[..., None]

    child = base + rules.entries_per_tessera * u * k * tyears  # E[n_a] för ett barn i varje ålder
    everyone = m * child.sum(axis=-1, keepdims=True)  # alla barn i skålen
    N = n + everyone - child  # personen ersätter ett genomsnittligt barn i sin årskull
    p = n / N
    P = 1.0 - np.cumprod(1.0 - p, axis=-1)
    return {"age": np.array(ages), "n": n, "N": N, "p": p, "P": P}


@dataclass(frozen=True)
class AnalyticRow:
    age: int
    n: int
    N: float
    p: float
    P: float


def analytic(rules: ReapingRules, bowl: Bowl, profile: Profile) -> list[AnalyticRow]:
    """Basberäkningen med enstaka tal, en rad per ålder."""
    r = analytic_arrays(rules, bowl, profile)
    return [
        AnalyticRow(age=int(a), n=int(n), N=float(N), p=float(p), P=float(P))
        for a, n, N, p, P in zip(r["age"], r["n"], r["N"], r["p"], r["P"], strict=True)
    ]


def p_cumulative(rules: ReapingRules, vals: Values, profile: Profile) -> float | np.ndarray:
    """Kumulativ sannolikhet vid sista valbara ålder. Tal in ger tal ut, vektorer in ger vektor ut."""
    return analytic_arrays(rules, Bowl.from_values(vals, profile.sex), profile)["P"][..., -1]


def to_age_rows(rows: list[AnalyticRow], profile: Profile, intervals: list[Interval] | None = None) -> list[AgeRow]:
    person_sources = list(profile.based_on)
    intervals = intervals or [None] * len(rows)  # type: ignore[list-item]
    return [
        AgeRow(
            age=r.age,
            entries=r.n,
            bowl_total=Quantity(value=r.N, label="harlett", sources=BOWL_SOURCES),
            p_year=Quantity(value=r.p, label="harlett", sources=BOWL_SOURCES + person_sources),
            p_cumulative=Quantity(value=r.P, label="harlett", sources=BOWL_SOURCES + person_sources, interval=iv),
        )
        for r, iv in zip(rows, intervals, strict=True)
    ]
