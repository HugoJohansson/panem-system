"""Skörden, analytiskt.

Skålen för ett kön i D12:
    m      = befolkning · andel_per_årskull · andel_av_könet       (barn per årskull, kan vara decimaltal)
    E[n_a] = grundlotter(a) + lotter_per_tessera · u · k̄ · tesserae-år(a)
             (förväntade lotter för ett barn i åldern a; tagare börjar vid min_age)
Personen själv byts mot ett genomsnittligt barn i samma årskull:
    N_t = n_t + Σ_a m · E[n_a] − E[n_{t}]
    p_t = n_t / N_t
    P_t = 1 − Π_{s<=t} (1 − p_s)

N_t är ett förväntat värde. Monte Carlo (montecarlo.py) slumpar hushållen och kontrollerar
att felet av att räkna med E[N] i stället för N (Jensens olikhet) är försumbart.
"""

from __future__ import annotations

from dataclasses import dataclass

from engine.models import AgeRow, Profile, Quantity, Sex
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
    """Parametrar för en könsskål i D12."""

    cohort_size: float  # m: barn av detta kön per årskull
    uptake: float  # u: andel som tar tesserae
    per_taker: float  # k̄: tesserae per tagare och år

    @classmethod
    def from_values(cls, vals: Values, sex: Sex) -> Bowl:
        sex_share = vals["reaping.girl_share"] if sex == "flicka" else 1.0 - vals["reaping.girl_share"]
        bowl = cls(
            cohort_size=vals["reaping.population_d12"] * vals["reaping.cohort_share"] * sex_share,
            uptake=vals["reaping.tesserae_uptake_share"],
            per_taker=vals["reaping.tesserae_per_taker"],
        )
        if bowl.cohort_size < 1:
            raise ValueError(f"årskullen har färre än ett barn ({bowl.cohort_size:.2f}): kontrollera antagandena")
        if bowl.per_taker < 1:
            raise ValueError("tesserae_per_taker < 1: den som tar tesserae tar minst en")
        return bowl


def expected_child_entries(rules: ReapingRules, bowl: Bowl, age: int) -> float:
    return rules.base_entries(age) + rules.entries_per_tessera * bowl.uptake * bowl.per_taker * rules.tessera_years(
        age, rules.min_age
    )


def expected_others(rules: ReapingRules, bowl: Bowl, own_age: int) -> float:
    """E[lotter från alla andra i skålen] det år personen är own_age."""
    everyone = sum(bowl.cohort_size * expected_child_entries(rules, bowl, a) for a in rules.ages)
    return everyone - expected_child_entries(rules, bowl, own_age)


def profile_entries(rules: ReapingRules, profile: Profile) -> list[int]:
    return [rules.entries(a, profile.tesserae_per_year, profile.first_tessera_age) for a in rules.ages]


@dataclass(frozen=True)
class AnalyticRow:
    age: int
    n: int
    N: float
    p: float
    P: float


def analytic(rules: ReapingRules, bowl: Bowl, profile: Profile) -> list[AnalyticRow]:
    rows: list[AnalyticRow] = []
    survive = 1.0
    for age, n in zip(rules.ages, profile_entries(rules, profile), strict=True):
        N = n + expected_others(rules, bowl, age)
        p = n / N
        survive *= 1.0 - p
        rows.append(AnalyticRow(age=age, n=n, N=N, p=p, P=1.0 - survive))
    return rows


def p_cumulative(rules: ReapingRules, vals: Values, profile: Profile) -> float:
    """Den kumulativa sannolikheten vid sista valbara åldern. Används av tornadon."""
    return analytic(rules, Bowl.from_values(vals, profile.sex), profile)[-1].P


def to_age_rows(rows: list[AnalyticRow], profile: Profile) -> list[AgeRow]:
    person_sources = list(profile.based_on)
    return [
        AgeRow(
            age=r.age,
            entries=r.n,
            bowl_total=Quantity(value=r.N, label="harlett", sources=BOWL_SOURCES),
            p_year=Quantity(value=r.p, label="harlett", sources=BOWL_SOURCES + person_sources),
            p_cumulative=Quantity(value=r.P, label="harlett", sources=BOWL_SOURCES + person_sources),
        )
        for r in rows
    ]
