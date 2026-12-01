"""Bygger results/*.json och schema/schema.json.

    python build.py                  # vanligt bygge: varnar för preliminär kanon och oincheckade ändringar
    python build.py --release        # vägrar om någon kanon är preliminär, git är dirty eller schemat är inaktuellt
    python build.py --draws 20000    # färre Monte Carlo-dragningar (snabbare, större standardfel)
    python build.py --samples 2000   # färre dragningar för osäkerhetsintervallen
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from pydantic import BaseModel

from engine import ENGINE_VERSION, export_schema, tornado
from engine.data import DATA_DIR, ROOT, load_assumptions, load_canon, load_profiles
from engine import uncertainty as unc
from engine.flows import INDICATOR_KEYS, flow_result, grain_balance
from engine.hashing import data_hash, git_state
from engine.models import (
    FlowResultFile,
    ProfileResult,
    ReapingResultFile,
    ReapingScenarioResult,
    RunMeta,
    SourcesFile,
    TornadoResultFile,
    check_cross_refs,
)
from engine.montecarlo import simulate, stream
from engine.params import resolve, scenarios
from engine.reaping import Bowl, analytic, analytic_arrays, to_age_rows
from engine.rules import ReapingRules

DEFAULT_SEED = 20261130
DEFAULT_DRAWS = 200_000
RESULTS_DIR = ROOT / "results"


def _write(path: Path, model: BaseModel) -> None:
    path.write_text(model.model_dump_json(indent=2) + "\n", encoding="utf-8")


def build(
    out_dir: Path = RESULTS_DIR,
    *,
    seed: int = DEFAULT_SEED,
    draws: int = DEFAULT_DRAWS,
    samples: int = unc.DEFAULT_SAMPLES,
    release: bool = False,
    data_dir: Path = DATA_DIR,
    repo_root: Path = ROOT,
    write_schema: bool = True,
) -> int:
    canon = load_canon(data_dir / "canon.yaml")
    assumptions = load_assumptions(data_dir / "assumptions.yaml")
    profiles = load_profiles(data_dir / "profiles.yaml")
    if errors := check_cross_refs(canon, assumptions, profiles):
        print("FEL i korsreferenser:\n  " + "\n  ".join(errors), file=sys.stderr)
        return 1

    blockers = canon.release_blockers()
    commit, dirty = git_state(repo_root)

    if release:
        problems = []
        if blockers:
            problems.append(f"{len(blockers)} kanonvärden är preliminära: {', '.join(blockers)}")
        if dirty:
            problems.append("arbetskatalogen har oincheckade ändringar")
        if export_schema.main(["--check"]) != 0:
            problems.append("schema/schema.json är inaktuell")
        if problems:
            print("RELEASE STOPPAD:\n  " + "\n  ".join(problems), file=sys.stderr)
            return 1
    else:
        if blockers:
            print(f"VARNING: {len(blockers)} kanonvärden är preliminära (release blockeras).", file=sys.stderr)
        if dirty:
            print("VARNING: oincheckade ändringar, git_commit pekar inte på exakt den kod som körs.", file=sys.stderr)
        if write_schema:
            export_schema.main([])

    rules = ReapingRules.from_canon(canon)
    meta = RunMeta(
        schema_version=1, engine_version=ENGINE_VERSION, seed=seed,
        data_hash=data_hash(data_dir), git_commit=commit, git_dirty=dirty,
    )

    # Skörden. Intervall: reglagen hålls fasta, övriga antaganden slumpas (uncertainty.py).
    reaping_draws = unc.draw(assumptions, seed, "reaping", samples)
    reaping_held = [a.id for a in assumptions.sliders("reaping")]
    reaping_results = []
    for sc in scenarios(assumptions, "reaping"):
        vals = resolve(assumptions, sc.levels)
        sampled_vals = unc.with_fixed(reaping_draws, {k: vals[k] for k in reaping_held})
        profile_results = []
        for p in profiles.profiles:
            bowl = Bowl.from_values(vals, p.sex)
            rows = analytic(rules, bowl, p)
            P_samples = analytic_arrays(rules, Bowl.from_values(sampled_vals, p.sex), p)["P"]
            intervals = [unc.interval(P_samples[:, i]) for i in range(len(rows))]
            mc = simulate(rules, bowl, p, draws, stream(seed, sc.id, p.id), analytic_P=rows[-1].P)
            profile_results.append(
                ProfileResult(profile_id=p.id, sex=p.sex, rows=to_age_rows(rows, p, intervals), monte_carlo=mc)
            )
        reaping_results.append(ReapingScenarioResult(scenario=sc, profiles=profile_results))
    reaping_method = unc.method(
        samples,
        [a.id for a in assumptions.assumptions if a.module == "reaping" and a.id not in reaping_held],
        reaping_held,
    )

    # Flöden (skördens antaganden på base i punktvärdet, slumpade i intervallen)
    flow_draws = unc.draw(assumptions, seed, "flows", samples)
    flow_held = [a.id for a in assumptions.sliders("flows")]
    flow_results = []
    for sc in scenarios(assumptions, "flows"):
        vals = resolve(assumptions, sc.levels)
        b = grain_balance(rules, unc.with_fixed(flow_draws, {k: vals[k] for k in flow_held}))
        intervals = {ind: unc.interval(b[key]) for ind, key in INDICATOR_KEYS.items()}
        flow_results.append(flow_result(rules, vals, sc, intervals))
    flow_method = unc.method(samples, [a.id for a in assumptions.assumptions if a.id not in flow_held], flow_held)

    # Tornado, plus samlat intervall där allt slumpas
    outputs = tornado.default_outputs(rules, {p.id: p for p in profiles.profiles})
    all_draws = unc.draw(assumptions, seed, "global", samples)
    tornado_outputs = tornado.run(assumptions, outputs, all_draws)

    out_dir.mkdir(parents=True, exist_ok=True)
    _write(out_dir / "sources.json", SourcesFile(meta=meta, canon=canon, assumptions=assumptions,
                                                 profiles=profiles, release_blockers=blockers))
    _write(out_dir / "reaping.json", ReapingResultFile(meta=meta, module="reaping", uncertainty=reaping_method,
                                                       scenarios=reaping_results))
    _write(out_dir / "flows.json", FlowResultFile(meta=meta, module="flows", uncertainty=flow_method,
                                                   scenarios=flow_results))
    _write(out_dir / "tornado.json", TornadoResultFile(
        meta=meta, method="en_i_taget",
        uncertainty=unc.method(samples, [a.id for a in assumptions.assumptions], []),
        outputs=tornado_outputs,
    ))
    print(f"skrev {len(reaping_results)} skördescenarier, {len(flow_results)} flödesscenarier "
          f"och {len(outputs)} tornadoutfall till {out_dir}")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--release", action="store_true")
    ap.add_argument("--seed", type=int, default=DEFAULT_SEED)
    ap.add_argument("--draws", type=int, default=DEFAULT_DRAWS)
    ap.add_argument("--samples", type=int, default=unc.DEFAULT_SAMPLES)
    ap.add_argument("--out", type=Path, default=RESULTS_DIR)
    args = ap.parse_args(argv)
    return build(args.out, seed=args.seed, draws=args.draws, release=args.release, samples=args.samples)
