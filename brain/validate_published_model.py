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

SUGAR_IDS = [
    720575940624963786, 720575940630233916, 720575940637568838, 720575940638202345,
    720575940617000768, 720575940630797113, 720575940632889389, 720575940621754367,
    720575940621502051, 720575940640649691, 720575940639332736, 720575940616885538,
    720575940639198653, 720575940620900446, 720575940617937543, 720575940632425919,
    720575940633143833, 720575940612670570, 720575940628853239, 720575940629176663,
    720575940611875570,
]
BITTER_IDS = [
    720575940621778381, 720575940602353632, 720575940617094208, 720575940619197093,
    720575940626287336, 720575940618600651, 720575940627692048, 720575940630195909,
    720575940646212996, 720575940610483162, 720575940645743412, 720575940627578156,
    720575940622298631, 720575940621008895, 720575940629146711, 720575940610259370,
    720575940610481370, 720575940619028208, 720575940614281266, 720575940613061118,
    720575940604027168,
]
MN9_ID = 720575940660219265


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--model-dir', type=Path, required=True)
    parser.add_argument('--duration-ms', type=float, default=10)
    parser.add_argument('--neuron-index', type=int, default=0)
    parser.add_argument('--biological', action='store_true', help='Run the published sugar and bitter input groups from its example notebook')
    parser.add_argument('--version', choices=('630', '783'), default='783')
    args = parser.parse_args()
    sys.path.insert(0, str(args.model_dir))

    from brian2 import Hz, ms, prefs  # type: ignore
    import pandas as pd  # type: ignore
    from model import default_params, run_trial  # type: ignore

    prefs.codegen.target = 'numpy'
    if args.version == '630':
        comp = args.model_dir / '2023_03_23_completeness_630_final.csv'
        con = args.model_dir / '2023_03_23_connectivity_630_final.parquet'
    else:
        comp = args.model_dir / 'Completeness_783.csv'
        con = args.model_dir / 'Connectivity_783.parquet'
    if not comp.exists() or not con.exists():
        raise SystemExit(f'Missing expected public model files in {args.model_dir}')
    params = dict(default_params)
    params['t_run'] = args.duration_ms * ms
    params['r_poi'] = 150 * Hz
    params['r_poi2'] = 150 * Hz
    started = time.perf_counter()
    df_comp = pd.read_csv(comp, index_col=0)
    flyid2i = {int(identifier): index for index, identifier in enumerate(df_comp.index)}
    if args.biological:
        sugar = [flyid2i[identifier] for identifier in SUGAR_IDS if identifier in flyid2i]
        bitter = [flyid2i[identifier] for identifier in BITTER_IDS if identifier in flyid2i]
        if len(sugar) != len(SUGAR_IDS) or len(bitter) != len(BITTER_IDS): raise SystemExit('The public materialization is missing one of the example input IDs')
        active = run_trial(sugar, [], [], str(comp), str(con), params)
        mixed = run_trial(sugar, bitter, [], str(comp), str(con), params)
    else:
        active = run_trial([args.neuron_index], [], [], str(comp), str(con), params)
        mixed = None
    active_ms = (time.perf_counter() - started) * 1000
    started = time.perf_counter()
    silenced = run_trial([args.neuron_index], [], [args.neuron_index], str(comp), str(con), params) if not args.biological else None
    silenced_ms = (time.perf_counter() - started) * 1000
    neurons = len(df_comp)
    synapses = len(pd.read_parquet(con, columns=['Presynaptic_Index']))
    print(json.dumps({
        'model': 'Shiu Drosophila brain model',
        'version': f'{args.version} connectivity materialization',
        'duration_ms': args.duration_ms,
        'neuron_index': args.neuron_index,
        'biological_groups': {'sugar': len(SUGAR_IDS), 'bitter': len(BITTER_IDS)} if args.biological else None,
        'neurons': neurons,
        'synapses': synapses,
        'active_spikes': sum(len(value) for value in active.values()),
        'silenced_spikes': sum(len(value) for value in silenced.values()) if silenced else None,
        'mixed_sugar_bitter_spikes': sum(len(value) for value in mixed.values()) if mixed else None,
        'mn9_active_spikes': len(active.get(flyid2i.get(MN9_ID, -1), [])),
        'mn9_mixed_spikes': len(mixed.get(flyid2i.get(MN9_ID, -1), [])) if mixed else None,
        'active_elapsed_ms': round(active_ms, 3),
        'silenced_elapsed_ms': round(silenced_ms, 3),
        'note': 'Biological mode uses the sugar and bitter groups from the published example notebook. This short comparison is calibration evidence, not a complete replication of the paper.',
    }, indent=2))


if __name__ == '__main__':
    main()
