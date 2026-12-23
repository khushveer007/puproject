#!/usr/bin/env python3
"""Run a small published-model smoke test without copying its data into Afterfall.

The Shiu repository is supplied with --model-dir. The default run exercises one
indexed neuron for a short interval, then repeats it with that neuron silenced.
This validates that the full connectivity model can be loaded in the local
environment. It does not choose biological sugar/bitter neurons. Those IDs must
be selected from the published experiment before making a biological claim.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--model-dir', type=Path, required=True)
    parser.add_argument('--duration-ms', type=float, default=10)
    parser.add_argument('--neuron-index', type=int, default=0)
    args = parser.parse_args()
    sys.path.insert(0, str(args.model_dir))

    from brian2 import Hz, ms, prefs  # type: ignore
    import pandas as pd  # type: ignore
    from model import default_params, run_trial  # type: ignore

    prefs.codegen.target = 'numpy'
    comp = args.model_dir / 'Completeness_783.csv'
    con = args.model_dir / 'Connectivity_783.parquet'
    if not comp.exists() or not con.exists():
        raise SystemExit(f'Missing expected public model files in {args.model_dir}')
    params = dict(default_params)
    params['t_run'] = args.duration_ms * ms
    params['r_poi'] = 150 * Hz
    started = time.perf_counter()
    active = run_trial([args.neuron_index], [], [], str(comp), str(con), params)
    active_ms = (time.perf_counter() - started) * 1000
    started = time.perf_counter()
    silenced = run_trial([args.neuron_index], [], [args.neuron_index], str(comp), str(con), params)
    silenced_ms = (time.perf_counter() - started) * 1000
    neurons = len(pd.read_csv(comp, index_col=0))
    synapses = len(pd.read_parquet(con, columns=['Presynaptic_Index']))
    print(json.dumps({
        'model': 'Shiu Drosophila brain model',
        'version': '783 connectivity materialization',
        'duration_ms': args.duration_ms,
        'neuron_index': args.neuron_index,
        'neurons': neurons,
        'synapses': synapses,
        'active_spikes': sum(len(value) for value in active.values()),
        'silenced_spikes': sum(len(value) for value in silenced.values()),
        'active_elapsed_ms': round(active_ms, 3),
        'silenced_elapsed_ms': round(silenced_ms, 3),
        'note': 'Smoke test only. Select and document biological sensory neuron IDs before comparing sugar or bitter responses.',
    }, indent=2))


if __name__ == '__main__':
    main()
