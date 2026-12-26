"""Measure an offline response curve using the published materialization 630.

Only counts, seeds and elapsed times leave the external model directory. Each
point uses a new network with the two input populations from figures.ipynb (3a).
"""
from __future__ import annotations

import argparse
import gc
import json
import statistics
import sys
import time
from importlib.metadata import version
from pathlib import Path

from validate_published_model import BITTER_IDS, MN9_ID, SUGAR_IDS

RATES = (0, 40, 80, 120, 160)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model-dir', required=True, type=Path)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--trials', type=int, default=30)
    parser.add_argument('--subset-dir', type=Path, help='Optional reduced graph produced by reduce.py')
    args = parser.parse_args()
    if args.trials < 2:
        parser.error('Run at least two independent seeds per condition')
    folder = args.model_dir.resolve()
    graph = args.subset_dir.resolve() if args.subset_dir else folder
    comp = graph / '2023_03_23_completeness_630_final.csv'
    con = graph / '2023_03_23_connectivity_630_final.parquet'
    sys.path.insert(0, str(folder))
    import pandas as pd
    from brian2 import Hz, ms, prefs, seed, start_scope
    from model import default_params, run_trial
    from pyarrow import parquet

    prefs.codegen.target = 'numpy'
    ids = {int(k): i for i, k in enumerate(pd.read_csv(comp, index_col=0).index)}
    sugar = [ids[k] for k in SUGAR_IDS]
    bitter = [ids[k] for k in BITTER_IDS]
    mn9 = ids[MN9_ID]
    spec = dict(materialization=630, duration_ms=1000, sugar_hz=160, bitter_hz=list(RATES),
                neurons=len(ids), connections=parquet.ParquetFile(con).metadata.num_rows,
                brian2=version('brian2'), numpy=version('numpy'), target='numpy')
    if args.subset_dir:
        spec['selection'] = json.loads((graph / 'selection.json').read_text())
    rows = []
    if args.output.exists():
        previous = json.loads(args.output.read_text())
        if previous['spec'] != spec:
            parser.error('Use a different output file when changing the experiment')
        rows = previous['runs']
    args.output.parent.mkdir(exist_ok=True, parents=True)
    for trial in range(args.trials):
        for hz in RATES:
            trial_seed = 1001 + trial
            if any(r['seed'] == trial_seed and r['bitter_hz'] == hz for r in rows):
                continue
            start_scope()
            seed(trial_seed)
            params = dict(default_params, t_run=1000*ms, r_poi=160*Hz, r_poi2=hz*Hz)
            started = time.perf_counter()
            spikes = run_trial(sugar, bitter, [], str(comp), str(con), params)
            elapsed = round((time.perf_counter() - started) * 1000)
            row = dict(seed=trial_seed, bitter_hz=hz, mn9_spikes=len(spikes.get(mn9, [])),
                       total_spikes=sum(map(len, spikes.values())), elapsed_ms=elapsed)
            rows.append(row)
            print(len(rows), row, flush=True)
            del spikes
            gc.collect()
            means = [statistics.mean(v) if v else None for h in RATES
                     for v in [[r['mn9_spikes'] for r in rows if r['bitter_hz'] == h]]]
            temp = args.output.with_suffix('.tmp')
            temp.write_text(json.dumps(dict(spec=spec, mean_mn9=means, runs=rows), indent=2) + '\n')
            temp.replace(args.output)


if __name__ == '__main__':
    main()
