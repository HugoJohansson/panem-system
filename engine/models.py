"""Pydantic-modeller: den enda källan för datakontraktet.

Indata (data/*.yaml) och utdata (results/*.json) beskrivs här. schema/schema.json
genereras ur dessa modeller (python -m engine.export_schema), och TS-typerna i web/
genereras i sin tur ur schema.json. Redigera aldrig schema.json eller TS-typerna för hand.

Namnkonvention: fältnamn på engelska (kod), enum-värden på svenska utan diakritiska
tecken (data), beskrivande text på svenska.
"""

from __future__ import annotations

from datetime import date
from math import prod
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

SCHEMA_VERSION = 1

# Taket gäller per modul. 27 = tre reglage med tre lägen var. Ligger i koden och inte
# i YAML, så att ingen höjer taket i förbigående genom att redigera data.
MAX_SLIDERS_PER_MODULE = 3
MAX_SCENARIOS_PER_MODULE = 27

Label = Literal["kanon", "bimaterial", "harlett", "antagande"]
Status = Literal["preliminar", "verifierad"]
Sex = Literal["flicka", "pojke"]
Module = Literal["reaping", "flows"]
Level = Literal["low", "base", "high"]

Id = Annotated[str, Field(pattern=r"^[a-z0-9_]+(\.[a-z0-9_]+)*$")]
# Regler skrivs med egna ord och ska vara korta. Längdtaket är ett enkelt mekaniskt
# skydd mot att boktext klistras in.
RuleText = Annotated[str, Field(min_length=1, max_length=300)]


class Strict(BaseModel):
    """Bas för alla modeller.

    Okända fält avvisas, så att stavfel i YAML inte tyst ignoreras. Fält med
    standardvärde markeras ändå som obligatoriska i schemat, eftersom de alltid finns
    i serialiserad JSON. TS-typerna blir då icke-valfria.
    """

    model_config = ConfigDict(extra="forbid", frozen=True, json_schema_serialization_defaults_required=True)


# --------------------------------------------------------------------------- #
# Källor
# --------------------------------------------------------------------------- #


class WebSource(Strict):
    url: HttpUrl
    title: str
    accessed: date | None = Field(
        default=None, description="Datum då länken kontrollerades. null = ej kontrollerad."
    )


class BookRef(Strict):
    book: int | None = Field(default=None, ge=1, le=5, description="1–3 = trilogin, 4–5 = prequels")
    chapter: int | None = Field(default=None, ge=1)
    page: int | None = Field(default=None, ge=1)
    edition: str | None = Field(
        default=None, description="Frivillig. Utgåva, t.ex. förlag, år, format och ISBN. Sidnummer saknar mening utan utgåva."
    )

    def is_complete(self) -> bool:
        """Bok och kapitel räcker. Kapitlen är desamma i alla utgåvor, sidorna är det inte."""
        return None not in (self.book, self.chapter)

    def is_empty(self) -> bool:
        return all(v is None for v in (self.book, self.chapter, self.page, self.edition))


class Sourced(Strict):
    """Gemensamma fält för allt i canon.yaml."""

    id: Id
    label: Literal["kanon", "bimaterial"]
    status: Status
    rule: RuleText = Field(description="Regeln eller uppgiften med egna ord. Ingen boktext.")
    web_source: WebSource
    book_ref: BookRef = BookRef()
    note: str | None = None

    @model_validator(mode="after")
    def _check_provenance(self) -> Sourced:
        if self.label == "kanon" and self.status == "verifierad" and not self.book_ref.is_complete():
            raise ValueError(
                f"{self.id}: kanon kan inte vara verifierad utan komplett book_ref "
                "(book och chapter)"
            )
        if self.label == "bimaterial" and not self.book_ref.is_empty():
            raise ValueError(f"{self.id}: bimaterial ska inte ha book_ref, då är det kanon")
        if self.label == "bimaterial" and self.status == "verifierad" and self.web_source.accessed is None:
            raise ValueError(f"{self.id}: verifierat bimaterial kräver web_source.accessed")
        return self


# --------------------------------------------------------------------------- #
# canon.yaml
# --------------------------------------------------------------------------- #


class CanonValue(Sourced):
    value: bool | int | float | str
    unit: str | None = None


class District(Sourced):
    number: int = Field(ge=1, le=12)
    industry: str


class DerivedHistory(Strict):
    """Tesseraehistorik som inte står i källan utan räknas fram ur totalen och familjens storlek."""

    label: Literal["harlett"] = "harlett"
    tesserae_per_year: int = Field(ge=0)
    first_tessera_age: int | None = Field(default=None, ge=12, le=18)
    reasoning: str


class EntryTestCase(Sourced):
    person: str
    sex: Sex
    age: int = Field(ge=12, le=18)
    expected_entries: int = Field(ge=1)
    derived_history: DerivedHistory


class CanonFile(Strict):
    schema_version: Literal[1]
    values: list[CanonValue]
    districts: list[District]
    test_cases: list[EntryTestCase]

    @model_validator(mode="after")
    def _check_file(self) -> CanonFile:
        ids = [e.id for e in self.all_entries()]
        dupes = sorted({i for i in ids if ids.count(i) > 1})
        if dupes:
            raise ValueError(f"dubbla id i canon: {dupes}")
        numbers = sorted(d.number for d in self.districts)
        if numbers != list(range(1, 13)):
            raise ValueError(f"districts ska täcka 1–12 exakt en gång, fick {numbers}")
        return self

    def all_entries(self) -> list[Sourced]:
        return [*self.values, *self.districts, *self.test_cases]

    def ids(self) -> set[str]:
        return {e.id for e in self.all_entries()}

    def release_blockers(self) -> list[str]:
        """Id för kanonvärden som fortfarande är preliminära. build.py --release ska vägra om listan inte är tom."""
        return [e.id for e in self.all_entries() if e.label == "kanon" and e.status == "preliminar"]


# --------------------------------------------------------------------------- #
# assumptions.yaml
# --------------------------------------------------------------------------- #


class Slider(Strict):
    levels: list[Level] = Field(min_length=2, max_length=3)
    ui_label: str

    @model_validator(mode="after")
    def _ordered_unique(self) -> Slider:
        order = ["low", "base", "high"]
        if len(set(self.levels)) != len(self.levels) or self.levels != sorted(self.levels, key=order.index):
            raise ValueError(f"slider.levels ska vara unika och i ordningen low, base, high: {self.levels}")
        return self


class Assumption(Strict):
    id: Id
    label: Literal["antagande"] = "antagande"
    module: Module
    description: str
    unit: str
    low: float
    base: float
    high: float
    rationale: str = Field(description="Varför just dessa tre värden.")
    anchored_to: list[Id] = Field(default_factory=list, description="Kanon-/bimaterial-id som avgränsar intervallet.")
    slider: Slider | None = None

    @model_validator(mode="after")
    def _ordered(self) -> Assumption:
        if not (self.low <= self.base <= self.high):
            raise ValueError(f"{self.id}: kräver low <= base <= high")
        if self.low == self.high:
            raise ValueError(f"{self.id}: low == high ger ingen känslighet. Gör det till en konstant i stället.")
        return self

    def value_at(self, level: Level) -> float:
        return {"low": self.low, "base": self.base, "high": self.high}[level]


class StructuralAssumption(Strict):
    """Antaganden om modellens form. De har inga siffror och ingår därför inte i tornadon."""

    id: Id
    label: Literal["antagande"] = "antagande"
    module: Module
    description: str
    consequence: str = Field(description="Vad som händer med resultatet om antagandet inte håller.")


class AssumptionsFile(Strict):
    schema_version: Literal[1]
    assumptions: list[Assumption]
    structural: list[StructuralAssumption]

    @model_validator(mode="after")
    def _check_file(self) -> AssumptionsFile:
        ids = [a.id for a in self.assumptions] + [s.id for s in self.structural]
        dupes = sorted({i for i in ids if ids.count(i) > 1})
        if dupes:
            raise ValueError(f"dubbla id i assumptions: {dupes}")
        for module in ("reaping", "flows"):
            sliders = self.sliders(module)
            if len(sliders) > MAX_SLIDERS_PER_MODULE:
                raise ValueError(f"{module}: {len(sliders)} reglage, max {MAX_SLIDERS_PER_MODULE}")
            if (n := self.scenario_count(module)) > MAX_SCENARIOS_PER_MODULE:
                raise ValueError(f"{module}: {n} scenarier, max {MAX_SCENARIOS_PER_MODULE}")
        return self

    def sliders(self, module: Module) -> list[Assumption]:
        return [a for a in self.assumptions if a.module == module and a.slider is not None]

    def scenario_count(self, module: Module) -> int:
        return prod(len(a.slider.levels) for a in self.sliders(module))  # type: ignore[union-attr]


# --------------------------------------------------------------------------- #
# profiles.yaml: vem modellen räknar på. Det är frågor, inte antaganden, så de saknar low/high.
# --------------------------------------------------------------------------- #


class Profile(Strict):
    id: Id
    label: Literal["harlett", "antagande"]
    description: str
    sex: Sex
    tesserae_per_year: int = Field(ge=0)
    first_tessera_age: int | None = Field(default=None, ge=0)
    based_on: list[Id] = Field(default_factory=list)

    @model_validator(mode="after")
    def _consistent(self) -> Profile:
        if (self.tesserae_per_year > 0) != (self.first_tessera_age is not None):
            raise ValueError(f"{self.id}: first_tessera_age ska anges om och endast om tesserae_per_year > 0")
        return self


class ProfilesFile(Strict):
    schema_version: Literal[1]
    profiles: list[Profile] = Field(min_length=1)

    @model_validator(mode="after")
    def _unique(self) -> ProfilesFile:
        ids = [p.id for p in self.profiles]
        if len(ids) != len(set(ids)):
            raise ValueError("dubbla id i profiles")
        return self


def check_cross_refs(canon: CanonFile, assumptions: AssumptionsFile, profiles: ProfilesFile | None = None) -> list[str]:
    """Returnerar fel för referenser (anchored_to, based_on) som inte finns i canon."""
    known = canon.ids()
    errors = [
        f"{a.id}: anchored_to '{ref}' finns inte i canon.yaml"
        for a in assumptions.assumptions
        for ref in a.anchored_to
        if ref not in known
    ]
    if profiles is not None:
        errors += [
            f"{p.id}: based_on '{ref}' finns inte i canon.yaml"
            for p in profiles.profiles
            for ref in p.based_on
            if ref not in known
        ]
    return errors


# --------------------------------------------------------------------------- #
# results/*.json
# --------------------------------------------------------------------------- #


class RunMeta(Strict):
    schema_version: Literal[1]
    engine_version: str
    seed: int = Field(ge=0)
    data_hash: str = Field(pattern=r"^[0-9a-f]{64}$", description="sha256 över data/*.yaml i sorterad ordning")
    git_commit: str = Field(pattern=r"^[0-9a-f]{40}$")
    git_dirty: bool = Field(description="true om arbetskatalogen hade oincheckade ändringar")


class Interval(Strict):
    """Osäkerhetsintervall: 5:e, 50:e och 95:e percentilen när antagandena slumpas."""

    p05: float
    p50: float
    p95: float


class UncertaintyMethod(Strict):
    """Hur intervallen i en resultatfil togs fram.

    Varje antagande slumpas oberoende ur en triangelfördelning (low, base, high) med toppen
    vid base. Antaganden i held_at_slider_level står på reglagets läge, och de i sampled slumpas.
    """

    distribution: Literal["triangel"]
    samples: int = Field(ge=1)
    lower_quantile: float
    upper_quantile: float
    sampled: list[Id]
    held_at_slider_level: list[Id]


class Quantity(Strict):
    """Ett tal i ett resultat, alltid märkt med etikett och de id det bygger på.

    value är basscenariots värde. interval finns när osäkerheten har räknats för talet.
    """

    value: float
    label: Label
    sources: list[Id] = Field(default_factory=list)
    interval: Interval | None = None


class Scenario(Strict):
    id: str = Field(description="Deterministisk nyckel, t.ex. 'reaping.population_d12=base|...'.")
    levels: dict[Id, Level]


class AgeRow(Strict):
    """En rad per valbar ålder.

    entries = n_t, personens lotter. bowl_total = N_t, förväntat antal lotter i samma
    könsskål (inklusive personens egna). p_year = n_t / N_t.
    p_cumulative = 1 − Π_{s<=t} (1 − n_s/N_s).
    """

    age: int = Field(ge=0)
    entries: int = Field(ge=1)
    bowl_total: Quantity
    p_year: Quantity
    p_cumulative: Quantity


class MonteCarloCheck(Strict):
    """Kontroll av den analytiska lösningen med slumpade hushåll och dragna lotter.

    p_cumulative är andelen simulerade liv där personens lott drogs något år.
    analytic_gap = p_cumulative − den analytiska sannolikheten vid sista åldern.
    spread_p05 och spread_p95 visar hur mycket den kumulativa sannolikheten varierar
    mellan simulerade distrikt, eftersom vilka hushåll som tar tesserae slumpas.
    """

    draws: int = Field(ge=1)
    p_cumulative: float
    std_error: float
    analytic_gap: float
    spread_p05: float
    spread_p95: float


class ProfileResult(Strict):
    profile_id: Id
    sex: Sex
    rows: list[AgeRow] = Field(min_length=1)
    monte_carlo: MonteCarloCheck


class ReapingScenarioResult(Strict):
    scenario: Scenario
    profiles: list[ProfileResult]


class ReapingResultFile(Strict):
    meta: RunMeta
    module: Literal["reaping"]
    uncertainty: UncertaintyMethod
    scenarios: list[ReapingScenarioResult]


class FlowNode(Strict):
    id: Id
    name: str
    kind: Literal["district", "capitol", "local_use", "loss", "external"]
    balance_residual: float = Field(description="inflöde + produktion − utflöde − förbrukning. Ska vara ≈ 0.")


class FlowLink(Strict):
    source: Id
    target: Id
    quantity: Quantity


class Indicator(Strict):
    """Ett nyckeltal som räknats ut i Python, så att webben aldrig behöver räkna."""

    id: Id
    description: str
    unit: str
    quantity: Quantity


class FlowScenarioResult(Strict):
    scenario: Scenario
    commodity: str
    unit: str
    nodes: list[FlowNode]
    links: list[FlowLink]
    indicators: list[Indicator]


class FlowResultFile(Strict):
    meta: RunMeta
    module: Literal["flows"]
    uncertainty: UncertaintyMethod
    scenarios: list[FlowScenarioResult]


class TornadoBar(Strict):
    assumption_id: Id
    output_at_low: float
    output_at_high: float


class TornadoOutput(Strict):
    """Ett utfall i känslighetsanalysen.

    bars är sorterade efter |high − low|, störst först. no_effect är antaganden som
    inte påverkar utfallet alls. De listas, eftersom det också är ett resultat.
    """

    output_id: Id
    description: str
    unit: str
    base_value: float
    interval_all: Interval = Field(description="Alla antaganden slumpas samtidigt, inga reglage hålls fasta.")
    bars: list[TornadoBar]
    no_effect: list[Id]


class TornadoResultFile(Strict):
    meta: RunMeta
    method: Literal["en_i_taget"]
    uncertainty: UncertaintyMethod
    outputs: list[TornadoOutput]


class SourcesFile(Strict):
    """Alla indata som webben behöver för källnoter, reglage och etiketter, i en fil."""

    meta: RunMeta
    canon: CanonFile
    assumptions: AssumptionsFile
    profiles: ProfilesFile
    release_blockers: list[Id]


# Alla modeller som exporteras till schema.json och vidare till TS.
EXPORTED_MODELS: tuple[type[BaseModel], ...] = (
    CanonFile,
    AssumptionsFile,
    ProfilesFile,
    SourcesFile,
    ReapingResultFile,
    FlowResultFile,
    TornadoResultFile,
)
