# Afterfall roadmap

**December 23, 2026 · Milestone 2 of 8 is playable.** The offline campus and zombie movement checks are complete. The next work is interactive doors and a playtest of match length. Four-player rooms follow in milestone 3.

The current game runs in one browser. Zombies can find paths around obstacles, remember the last place they saw a player and investigate a noise lure. Those responses follow fixed rules. The shared fly circuit and learning from repeated encounters are future work.

## Milestones

| # | Milestone | Status | Evidence or completion check |
| --- | --- | --- | --- |
| 1 | Offline map and zombie movement | Complete | Both routes pass the main gate and reach extraction. Tests send all 12 zombies through each opening without crossing blocked terrain. |
| 2 | Single-player match loop | In progress | Players can scavenge, distract zombies, escape, lose and restart. See the [remaining solo tasks](#remaining-solo-tasks). |
| 3 | Multiplayer room synchronization | Planned | Four browsers join a private Colyseus room. The server controls movement, zombies, pickups and the match outcome. Players can revive downed teammates. The team loses when everyone is down. |
| 4 | Reduced lure-response circuit | Planned | Compare responses from the reduced Python/Brian2 circuit and the published model under the same inputs. Record CPU latency and decide whether to use live or precomputed responses. |
| 5 | Brain-service integration | Planned | The room requests investigation decisions over HTTP, records inputs and responses, and keeps running when the service is slow or unavailable. |
| 6 | Adaptive learning memory | Planned | Repeated route choices, obstacles and lure outcomes influence later decisions in the same room. Verify that a new match starts with cleared memory. |
| 7 | Fixed versus adaptive evaluation | Planned | Repeat the same seeded route, obstacle and lure scenarios in both modes. Report interception and investigation rates, completion time, survival time and decision latency. |
| 8 | Deployment and presentation | Planned | Confirm hosting, review attribution, run a four-player demo on the target setup and rehearse the experiment with a fallback for service failure. |

## What works today

- [Campus and routes](../src/game/map.ts) include the [three-tower entrance](../src/art/entrance.ts), two passable gates, five supply crates and paths around opposite sides of Watcher’s Park.
- [Simulation](../src/game/sim.ts) covers movement, stamina, collisions, pursuit, distraction, damage and healing. The twelve zombies roam, investigate or chase.
- [Browser controls and match flow](../src/main.ts) cover keyboard, click and touch navigation, the [campus map](../src/game/radar.ts), inventory, pause, win, loss and restart. Solo defeat happens at zero health.

## Remaining solo tasks

- [ ] Add an interactive door. Opening and closing it should update movement, sight lines and pathfinding for players and zombies. The main gate currently stays partly open.
- [ ] Play both routes and record run times, supply use and causes of defeat. Tune the encounters and route objectives toward the 10–15 minute match goal. The automated runs check reachability within 60 simulated seconds, so they cannot establish typical player session length.
- [ ] Repeat both escape routes after those changes and check the controls on desktop and mobile.

## How to verify progress

1. Follow the [local setup](../README.md#run-locally). Run `npm test` and `npm run build`. The current [14 tests](../src/game/sim.test.ts) cover the local simulation. Multiplayer and neural behavior still need their own tests.
2. Open the campus map with **M**. Take the left entrance under **PARUL** on one run and the right entrance under **UNIVERSITY** on another. Check that the player stays visible behind the towers and can reach the food court via either route.
3. In a fresh run, loot a crate, distract zombies with a lure, use a flashbang, heal after taking damage and confirm restarting resets the match.

When a milestone changes, update its status and date here and link the test, measurement or demo that supports the change. The [project scope](project-scope.md) defines the intended experience. The architecture records cover the [shared circuit](adr/0001-shared-fruit-fly-brain-model.md), [multiplayer stack](adr/0002-browser-multiplayer-and-python-service-stack.md) and [fallback and experiment logging](adr/0003-deterministic-fallback-and-reproducible-experiments.md).
