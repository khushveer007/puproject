"""Select active neurons in independent pilot runs and retain their connections.

Keep generated connectivity in an external folder. The room service needs only
aggregated response counts, never raw FlyWire records or a running Brian2 job.
"""
from __future__ import annotations

import argparse
import gc
import json
import sys
from pathlib import Path

from validate_published_model import SUGAR_IDS, BITTER_IDS, MN9_ID


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model-dir', type=Path, required=True)
    parser.add_argument('--subset-dir', type=Path, required=True)
    args = parser.parse_args()
    model, subset = args.model_dir.resolve(), args.subset_dir.resolve()
    if model == subset or Path.cwd().resolve() in subset.parents:
        parser.error('Choose a separate output folder outside the game checkout')
    subset.mkdir(parents=True, exist_ok=True)
    sys.path.insert(0, str(model))
    from brian2 import prefs, Hz, ms, seed, start_scope
    import numpy as np
    import pandas as pd
    from model import default_params, run_trial

    prefs.codegen.target = 'numpy'
    comp = model / '2023_03_23_completeness_630_final.csv'
    con = model / '2023_03_23_connectivity_630_final.parquet'
    neurons = pd.read_csv(comp, index_col=0)
    ids = {int(k): i for i, k in enumerate(neurons.index)}
    sugar = [ids[k] for k in SUGAR_IDS]
    bitter = [ids[k] for k in BITTER_IDS]
    active = set(sugar + bitter + [ids[MN9_ID]])
    pilots = [(701, 0), (702, 80), (703, 160)]
    for pilot_seed, hz in pilots:
        start_scope()
        seed(pilot_seed)
        params = dict(default_params, r_poi=160*Hz, r_poi2=hz*Hz, t_run=1000*ms)
        spikes = run_trial(sugar, bitter, [], str(comp), str(con), params)
        active.update(int(k) for k in spikes)
        print('Pilot', pilot_seed, hz, 'Hz, retained so far', len(active), flush=True)
        del spikes
        gc.collect()

    selected = np.array(sorted(active), dtype=np.int64)
    index = np.full(len(neurons), -1, dtype=np.int64)
    index[selected] = np.arange(len(selected))
    pre, post = 'Presynaptic_Index', 'Postsynaptic_Index'
    connections = pd.read_parquet(con, columns=[pre, post, 'Excitatory x Connectivity'])
    mapped_pre = index[connections[pre].to_numpy()]
    mapped_post = index[connections[post].to_numpy()]
    mask = (mapped_pre >= 0) & (mapped_post >= 0)
    retained = connections.loc[mask].copy()
    retained[pre], retained[post] = mapped_pre[mask], mapped_post[mask]
    neurons.iloc[selected].to_csv(subset / comp.name)
    retained.to_parquet(subset / con.name, index=False)
    info = dict(materialization=630, pilots=pilots, neurons=len(selected), connections=len(retained))
    (subset / 'selection.json').write_text(json.dumps(info, indent=2))
    print(info)


if __name__ == '__main__':
    main()
