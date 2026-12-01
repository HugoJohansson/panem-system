"""Motorn: regler, analytisk skörd, Monte Carlo, flöden och tornado."""

import math

import pytest

from engine.data import load_assumptions, load_canon, load_profiles
from engine.flows import flow_result, grain_balance
from engine.models import Profile
from engine.montecarlo import simulate, stream
from engine.params import resolve, scenario_id, scenarios
from engine.reaping import Bowl, analytic, expected_others
from engine.rules import ReapingRules
from engine import tornado


@pytest.fixture(scope="module")
def ctx():
    canon, assumptions, profiles = load_canon(), load_assumptions(), load_profiles()
    return {
        "canon": canon,
        "assumptions": assumptions,
        "profiles": {p.id: p for p in profiles.profiles},
        "rules": ReapingRules.from_canon(canon),
        "base": resolve(assumptions),
    }


# --- regler -------------------------------------------------------------------


def test_canon_test_cases_through_engine(ctx):
    """Katniss 20, Gale 42 och Madge 5 med den härledda historiken och reglerna ur canon.yaml."""
    rules = ctx["rules"]
    for t in ctx["canon"].test_cases:
        h = t.derived_history
        assert rules.entries(t.age, h.tesserae_per_year, h.first_tessera_age) == t.expected_entries, t.id


def test_profiles_reproduce_test_cases(ctx):
    rules, p = ctx["rules"], ctx["profiles"]
    assert rules.entries(16, p["katniss_lik"].tesserae_per_year, p["katniss_lik"].first_tessera_age) == 20
    assert rules.entries(18, p["gale_lik"].tesserae_per_year, p["gale_lik"].first_tessera_age) == 42
    assert rules.entries(16, 0, None) == 5


def test_rules_reject_unsupported_canon(ctx):
    canon = ctx["canon"]
    values = [v.model_copy(update={"value": False}) if v.id == "tessera.entries_carry_over" else v for v in canon.values]
    with pytest.raises(ValueError, match="entries_carry_over"):
        ReapingRules.from_canon(canon.model_copy(update={"values": values}))


# --- analytiskt ---------------------------------------------------------------


def test_bowl_total_by_hand(ctx):
    """Bas: m = 8000·0,016·0,5 = 64, E[n_a] = (a−11)(1 + 0,4·3) = 2,2(a−11), Σ = 64·28·2,2 = 3942,4."""
    rules, base = ctx["rules"], ctx["base"]
    bowl = Bowl.from_values(base, "flicka")
    assert bowl.cohort_size == pytest.approx(64)
    # Personen 12 år ersätter ett genomsnittligt barn på 12 (2,2 lotter).
    assert expected_others(rules, bowl, 12) == pytest.approx(3942.4 - 2.2)
    rows = analytic(rules, bowl, ctx["profiles"]["utan_tesserae"])
    assert rows[0].N == pytest.approx(1 + 3942.4 - 2.2)
    assert rows[0].p == pytest.approx(1 / (1 + 3942.4 - 2.2))


def test_cumulative_is_product_formula(ctx):
    rows = analytic(ctx["rules"], Bowl.from_values(ctx["base"], "flicka"), ctx["profiles"]["katniss_lik"])
    assert [r.age for r in rows] == list(range(12, 19))
    expected = 1 - math.prod(1 - r.p for r in rows)
    assert rows[-1].P == pytest.approx(expected)
    assert all(a.P < b.P for a, b in zip(rows, rows[1:]))


def test_more_tesserae_means_higher_risk(ctx):
    bowl = Bowl.from_values(ctx["base"], "flicka")
    P = {pid: analytic(ctx["rules"], bowl, p)[-1].P for pid, p in ctx["profiles"].items() if p.sex == "flicka"}
    assert P["utan_tesserae"] < P["katniss_lik"]


# --- Monte Carlo --------------------------------------------------------------


@pytest.mark.parametrize("pid", ["utan_tesserae", "katniss_lik", "gale_lik"])
def test_monte_carlo_agrees_with_analytic(ctx, pid):
    p = ctx["profiles"][pid]
    bowl = Bowl.from_values(ctx["base"], p.sex)
    P = analytic(ctx["rules"], bowl, p)[-1].P
    mc = simulate(ctx["rules"], bowl, p, 100_000, stream(1, "test", pid), analytic_P=P)
    assert abs(mc.analytic_gap) < 4 * mc.std_error, mc
    assert mc.spread_p05 < P < mc.spread_p95


def test_monte_carlo_is_deterministic(ctx):
    p = ctx["profiles"]["katniss_lik"]
    bowl = Bowl.from_values(ctx["base"], p.sex)
    a = simulate(ctx["rules"], bowl, p, 5_000, stream(7, "x", p.id), analytic_P=0.0)
    b = simulate(ctx["rules"], bowl, p, 5_000, stream(7, "x", p.id), analytic_P=0.0)
    c = simulate(ctx["rules"], bowl, p, 5_000, stream(8, "x", p.id), analytic_P=0.0)
    assert a == b
    assert a != c


def test_monte_carlo_with_fractional_cohort(ctx):
    """En årskull som inte är ett heltal (61,44 flickor) ska ge rätt väntevärde."""
    vals = dict(ctx["base"]) | {"reaping.girl_share": 0.48}
    p = ctx["profiles"]["katniss_lik"]
    bowl = Bowl.from_values(vals, p.sex)
    assert bowl.cohort_size % 1 != 0
    P = analytic(ctx["rules"], bowl, p)[-1].P
    mc = simulate(ctx["rules"], bowl, p, 100_000, stream(3, "frac"), analytic_P=P)
    assert abs(mc.analytic_gap) < 4 * mc.std_error


# --- scenarier ----------------------------------------------------------------


def test_scenario_ids_unique_and_stable(ctx):
    ids = [s.id for s in scenarios(ctx["assumptions"], "reaping")]
    assert len(ids) == len(set(ids)) == 18
    assert scenario_id("flows", {"b": "low", "a": "high"}) == "flows:a=high|b=low"


# --- flöden -------------------------------------------------------------------


@pytest.mark.parametrize("module", ["flows"])
def test_mass_balance_closes_in_every_scenario(ctx, module):
    for sc in scenarios(ctx["assumptions"], module):
        res = flow_result(ctx["rules"], resolve(ctx["assumptions"], sc.levels), sc)
        for n in res.nodes:
            assert abs(n.balance_residual) < 1e-6, (sc.id, n.id)
        assert all(l.quantity.value >= 0 for l in res.links), sc.id
        produced = grain_balance(ctx["rules"], resolve(ctx["assumptions"], sc.levels))["production"]
        assert sum(l.quantity.value for l in res.links) == pytest.approx(produced)


def test_grain_balance_by_hand(ctx):
    """Bas: D = 8000/0,04 = 200 000; Q = 80 000 t; svinn 4 000 t; Kapitolium 0,8·76 000 = 60 800 t."""
    b = grain_balance(ctx["rules"], ctx["base"])
    assert b["production"] == pytest.approx(80_000_000)
    assert b["capitol"] == pytest.approx(60_800_000)
    # T = 7 · 8000 · 0,016 · 0,4 · 3 = 1075,2 tesserae; 110 kg vardera.
    assert b["d12_tesserae_count"] == pytest.approx(1075.2)
    assert b["d12_tesserae"] == pytest.approx(1075.2 * 110)


def test_infeasible_tesserae_are_flagged_and_still_balance(ctx):
    vals = dict(ctx["base"]) | {"flows.capitol_share": 0.99, "flows.tessera_grain_kg": 180}
    b = grain_balance(ctx["rules"], vals)
    assert b["tesserae_exceed_allocation"] == 1.0
    assert b["d12_other"] == 0.0
    assert b["loss"] + b["capitol"] + b["others"] + b["d12_tesserae"] + b["d12_other"] == pytest.approx(b["production"])


# --- tornado ------------------------------------------------------------------


def test_tornado_structure(ctx):
    outs = tornado.run(ctx["assumptions"], tornado.default_outputs(ctx["rules"], ctx["profiles"]))
    n_assumptions = len(ctx["assumptions"].assumptions)
    for o in outs:
        assert len(o.bars) + len(o.no_effect) == n_assumptions
        widths = [abs(b.output_at_high - b.output_at_low) for b in o.bars]
        assert widths == sorted(widths, reverse=True)


def test_tornado_population_cancels_in_coverage(ctx):
    """Både tesserae och behov är proportionella mot befolkningen, så befolkningen tar ut sig själv."""
    outs = {o.output_id: o for o in tornado.run(ctx["assumptions"], tornado.default_outputs(ctx["rules"], ctx["profiles"]))}
    assert "reaping.population_d12" in outs["flows.d12_tessera_coverage"].no_effect
    assert "flows.capitol_share" in outs["reaping.p_cumulative.katniss_lik"].no_effect


def test_profile_validator():
    with pytest.raises(ValueError):
        Profile(id="x", label="harlett", description="d", sex="flicka", tesserae_per_year=2, first_tessera_age=None)
