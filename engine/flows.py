"""Spannmålsbalans för Panem (beslut B1). Enhet: kg/år.

    D        = befolkning_D12 / D12_andel                  distriktens totala befolkning
    Q        = D · produktion_per_capita                   produktion i D9 och D11
    svinn    = l · Q
    skeppat  = Q − svinn
    Kap      = c · skeppat                                 till Kapitolium
    distr    = (1 − c) · skeppat                           tillbaka till distrikten
    D12_del  = distr · D12_andel                           efter befolkning (pro rata)
    T        = valbara_i_D12 · u · k̄                       tesserae per år i D12 (från skörden)
    tess     = T · kg_per_tessera
    D12_övr  = max(0, D12_del − tess)
    övriga   = distr − tess − D12_övr

Varje nod ska balansera: inflöde + produktion − utflöde − förbrukning = 0.
balance_residual räknas ut i stället för att antas, så att ett räknefel syns i testerna.
"""

from __future__ import annotations

import numpy as np

from engine.models import FlowLink, FlowNode, FlowScenarioResult, Indicator, Interval, Quantity, Scenario
from engine.params import Values
from engine.rules import ReapingRules

D12_TESSERAE_SOURCES = [
    "reaping.population_d12",
    "reaping.cohort_share",
    "reaping.tesserae_uptake_share",
    "reaping.tesserae_per_taker",
    "tessera.ration",
    "tessera.per_family_member",
]


def d12_tesserae_per_year(rules: ReapingRules, vals: Values) -> float:
    """Förväntat antal tesserae som tas i D12 per år (båda könen, alla valbara åldrar)."""
    eligible = len(rules.ages) * vals["reaping.population_d12"] * vals["reaping.cohort_share"]
    return eligible * vals["reaping.tesserae_uptake_share"] * vals["reaping.tesserae_per_taker"]


def grain_balance(rules: ReapingRules, vals: Values) -> dict[str, float | np.ndarray]:
    """Alla storheter i balansen. Tal in ger tal ut, vektorer (slumpade antaganden) in ger vektorer ut."""
    p12 = vals["reaping.population_d12"]
    share12 = vals["flows.d12_population_share"]
    c = vals["flows.capitol_share"]
    loss_share = vals["flows.transport_loss_share"]
    need = vals["flows.grain_need_kg_per_person"]

    D = p12 / share12
    Q = D * vals["flows.grain_output_per_capita"]
    loss = loss_share * Q
    shipped = Q - loss
    capitol = c * shipped
    districts = shipped - capitol
    d12_alloc = districts * share12
    T = d12_tesserae_per_year(rules, vals)
    tess = T * vals["flows.tessera_grain_kg"]
    d12_other = np.maximum(0.0, d12_alloc - tess)
    others = districts - tess - d12_other
    d12_need = p12 * need
    return {
        "districts_population": D,
        "production": Q,
        "loss": loss,
        "capitol": capitol,
        "districts": districts,
        "d12_alloc": d12_alloc,
        "d12_tesserae_count": T,
        "d12_tesserae": tess,
        "d12_other": d12_other,
        "others": others,
        "d12_need": d12_need,
        "d12_tessera_coverage": tess / d12_need,
        "d12_grain_coverage": (tess + d12_other) / d12_need,
        "district_grain_per_capita": districts / D,
        "tesserae_exceed_allocation": np.where(tess > d12_alloc, 1.0, 0.0),
    }


INDICATOR_KEYS = {
    "d12.tessera_coverage": "d12_tessera_coverage",
    "d12.grain_coverage": "d12_grain_coverage",
    "d12.tesserae_count": "d12_tesserae_count",
    "districts.grain_per_capita": "district_grain_per_capita",
}


def flow_result(
    rules: ReapingRules, vals: Values, scenario: Scenario, intervals: dict[str, Interval] | None = None
) -> FlowScenarioResult:
    """intervals: osäkerhetsintervall per nyckeltals-id (se INDICATOR_KEYS). Flaggan får inget intervall."""
    b = {k: float(v) for k, v in grain_balance(rules, vals).items()}
    intervals = intervals or {}
    prod_src = ["district.9", "district.11", "flows.grain_output_per_capita", "flows.d12_population_share",
                "reaping.population_d12"]
    split_src = prod_src + ["flows.capitol_share", "flows.transport_loss_share"]

    def q(value: float, extra: list[str], interval: Interval | None = None) -> Quantity:
        return Quantity(value=value, label="harlett", sources=sorted(set(extra)), interval=interval)

    # Ordningen styr Sankey-layouten: samma ordning som noderna, så att banden inte korsar varandra.
    links_raw = [
        ("grain.producers", "capitol", b["capitol"], split_src),
        ("grain.producers", "grain.loss", b["loss"], prod_src + ["flows.transport_loss_share"]),
        ("grain.producers", "districts.other", b["others"], split_src + D12_TESSERAE_SOURCES),
        ("grain.producers", "d12.tesserae", b["d12_tesserae"], D12_TESSERAE_SOURCES + ["flows.tessera_grain_kg"]),
        ("grain.producers", "d12.other", b["d12_other"], split_src + ["flows.tessera_grain_kg"]),
    ]
    links = [FlowLink(source=s, target=t, quantity=q(v, src)) for s, t, v, src in links_raw]

    inflow = {t: v for _, t, v, _ in links_raw}
    outflow_producers = sum(v for _, _, v, _ in links_raw)
    nodes = [
        FlowNode(id="grain.producers", name="Spannmålsdistrikten (D9, D11)", kind="district",
                 balance_residual=b["production"] - outflow_producers),
    ]
    sinks = [
        ("capitol", "Kapitolium", "capitol"),
        ("grain.loss", "Svinn", "loss"),
        ("districts.other", "Övriga distrikt", "local_use"),
        ("d12.tesserae", "D12: tesserae", "local_use"),
        ("d12.other", "D12: övrig tilldelning", "local_use"),
    ]
    # Sänkor: allt som kommer in förbrukas. Residualen blir 0 per definition men räknas ändå,
    # så att en nod utan inflöde eller med negativt flöde syns.
    for nid, name, kind in sinks:
        v = inflow[nid]
        nodes.append(FlowNode(id=nid, name=name, kind=kind, balance_residual=v - max(v, 0.0)))

    reaping_src = D12_TESSERAE_SOURCES + ["flows.tessera_grain_kg", "flows.grain_need_kg_per_person"]
    indicators = [
        Indicator(id="d12.tessera_coverage", unit="andel",
                  description="Andel av D12:s spannmålsbehov som täcks av tesserae",
                  quantity=q(b["d12_tessera_coverage"], reaping_src, intervals.get("d12.tessera_coverage"))),
        Indicator(id="d12.grain_coverage", unit="andel",
                  description="Andel av D12:s spannmålsbehov som täcks av tesserae och övrig tilldelning",
                  quantity=q(b["d12_grain_coverage"], reaping_src + split_src, intervals.get("d12.grain_coverage"))),
        Indicator(id="d12.tesserae_count", unit="tesserae/år",
                  description="Tesserae som tas i D12 per år",
                  quantity=q(b["d12_tesserae_count"], D12_TESSERAE_SOURCES, intervals.get("d12.tesserae_count"))),
        Indicator(id="districts.grain_per_capita", unit="kg/person/år",
                  description="Spannmål per distriktsinvånare efter Kapitoliums andel och svinn",
                  quantity=q(b["district_grain_per_capita"], split_src, intervals.get("districts.grain_per_capita"))),
        Indicator(id="d12.tesserae_exceed_allocation", unit="flagga",
                  description="Är tesserae till D12 större än D12:s del efter befolkning?",
                  quantity=q(b["tesserae_exceed_allocation"], reaping_src + split_src)),
    ]
    return FlowScenarioResult(scenario=scenario, commodity="spannmal", unit="kg/år",
                              nodes=nodes, links=links, indicators=indicators)
