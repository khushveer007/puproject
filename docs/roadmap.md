# Afterfall roadmap

**December 23, 2026 · Milestone 2 of 8 is playable.** The offline campus and zombie movement checks are complete. The next work is interactive doors and a playtest of match length. Four-player rooms follow in milestone 3.

The current game runs in one browser. Zombies can find paths around obstacles, remember the last place they saw a player and investigate a noise lure. Those responses follow fixed rules. The shared fly circuit and learning from repeated encounters are future work.

## Milestones

| # | Milestone | Status | Evidence or completion check |
| --- | --- | --- | --- |
| 1 | Offline map and zombie movement | Complete | Both routes pass the main gate and reach extraction. Tests send all 12 zombies through each opening without crossing blocked terrain. |
| 2 | Single-player match loop | In progress | Players can scavenge, distract zombies, escape, lose and restart. See the [remaining solo tasks](#remaining-solo-tasks). |
| 3 | Multiplayer room synchronization | In progress | Four browser clients join a private Colyseus room. The server controls movement, zombies, supplies, inventory, doors, revive, brain events and match outcome. More multiplayer UI polish and disconnect/reconnect testing remain. |
| 4 | Reduced lure-response circuit | In progress | The reduced Python circuit is live behind `POST /decide`. The published 630 model has now been calibrated in a short sugar-versus-bitter run where MN9 produced 7 sugar-only spikes and 0 mixed spikes. Repeated trials, exact duration and latency budgeting remain. |
| 5 | Brain-service integration | Planned | The room requests investigation decisions over HTTP, records inputs and responses, and keeps running when the service is slow or unavailable. |
| 6 | Adaptive learning memory | In progress | A room-local `Simulation` memory records west/east gate use and lure investigations. The Colyseus room also resets memory per room. More player-behavior signals remain. |
| 7 | Fixed versus adaptive evaluation | In progress | `npm run experiment` repeats the same seeded routes in fixed and adaptive modes and emits JSON metrics. The evaluation still needs a larger playtest and a report. |
| 8 | Deployment and presentation | In progress | Local four-player and service-backed demos run, and `npm run rehearse` checks four clients, 12 zombies, five supplies and brain latency. Hosting, attribution review, public deployment and presentation rehearsal remain. |

## What works today

- [Campus and routes](../src/game/map.ts) include the [three-tower entrance](../src/art/entrance.ts), two passable gates, five supply crates, a closable Watcher’s Park service gate and labels adapted from the [campus guide](campus-reference.md).
- [Simulation](../src/game/sim.ts) covers movement, stamina, collisions, pursuit, distraction, damage and healing. The twelve zombies roam, investigate or chase.
- [Brain service](brain-integration.md) exposes the reduced lure circuit with a deterministic fallback. The Colyseus room records brain source and latency in `data/experiments/` when enabled.
- [Browser controls and match flow](../src/main.ts) cover keyboard, click and touch navigation, the [campus map](../src/game/radar.ts), inventory, pause, win, loss and restart. Solo defeat happens at zero health.

## Remaining solo tasks

- [x] Add an interactive door. The Watcher’s Park service gate opens and closes with **E**, and its collision, sight lines and pathfinding update for players and zombies. The main gate remains partly open.
- [ ] Play both routes and record run times, supply use and causes of defeat. Tune the encounters and route objectives toward the 10–15 minute match goal. The automated runs check reachability within 60 simulated seconds, so they cannot establish typical player session length.
- [ ] Repeat both escape routes after those changes and check the controls on desktop and mobile.
- [x] Connect a four-player room. Run `npm run server`, then open `/?multiplayer=1&server=http://localhost:2567` in four browser tabs.
- [x] Add the reduced brain-service boundary and a deterministic fallback. Full published-model validation is still a gate before claiming biological-model integration.
- [ ] Run and archive a larger fixed-versus-adaptive evaluation after tuning the match.
- [x] Generate a seeded baseline. See [experiment-baseline.md](experiment-baseline.md). This is not a human playtest or a full brain-model comparison.

## How to verify progress

1. Follow the [local setup](../README.md#run-locally). Run `npm test` and `npm run build`. The current [14 tests](../src/game/sim.test.ts) cover the local simulation. Multiplayer and neural behavior still need their own tests.
2. Open the campus map with **M**. Take the left entrance under **PARUL** on one run and the right entrance under **UNIVERSITY** on another. Check that the player stays visible behind the towers and can reach the food court via either route.
3. In a fresh run, loot a crate, distract zombies with a lure, use a flashbang, heal after taking damage and confirm restarting resets the match.

When a milestone changes, update its status and date here and link the test, measurement or demo that supports the change. The [project scope](project-scope.md) defines the intended experience. The architecture records cover the [shared circuit](adr/0001-shared-fruit-fly-brain-model.md), [multiplayer stack](adr/0002-browser-multiplayer-and-python-service-stack.md) and [fallback and experiment logging](adr/0003-deterministic-fallback-and-reproducible-experiments.md).
