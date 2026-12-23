# Fixed versus adaptive baseline

Generated on December 23, 2026 with

```sh
npx tsx experiments/run.ts 10 > /tmp/afterfall-experiment.json
```

This is an automated seeded baseline, not a human playtest. It exercises both escape routes with the same seeds in fixed and adaptive simulation modes.

| Mode | Trials | Wins | Mean completion time | Mean health at extraction | Mean lure investigations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed | 20 | 20 | 27.809 s | 75.75 | 6.75 |
| Adaptive | 20 | 20 | 27.809 s | 73.75 | 10.20 |

The adaptive run records route use and lure investigations in room-local memory. The completion time is unchanged in this first baseline because the route planner remains deterministic and the adaptive policy only changes roam priorities. The next evaluation should add longer matches, more obstacles, human playtests and the validated published brain response before drawing a research conclusion.
