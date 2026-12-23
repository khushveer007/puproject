# Project scope

This document describes the target game and research plan. See the [roadmap](roadmap.md) for implemented features, verification results and remaining work.

## Agreed prototype

- Build a cooperative browser survival game for a four-person college project. One implementer owns the client, multiplayer server, brain service, map, testing, and deployment.
- Render the campus in isometric 2D or 2.5D with a fixed camera. Base the first map on one recognizable outdoor zone at Parul University.
- Target four simultaneous players in private rooms for the first stable prototype. Treat support for up to eight as a later performance-tested improvement.
- Start with twelve active zombies, configurable for later performance tests.
- Include scavenging and an extraction objective. Treat full campus coverage and detailed interiors as later work.
- Plan for local development on one CPU machine. The first milestone can run offline.

## First milestone

Build the map and zombie movement. For the first offline check, follow both paths from the Entry Gate through Watcher’s Park to the fictional food court. Verify that the twelve zombies can move through the choke point and around the obstacle without crossing blocked terrain. Multiplayer and the brain service come later.

## Academic demonstration

Give gameplay and the adaptive zombie experiment equal weight. Compare a fixed-behavior swarm with a learning swarm in repeated escape-route, obstacle, and noise-distraction scenarios. Keep learning within each room so the trials can start under the same conditions.

The research contribution is the integration of the published fruit-fly brain model with a game-specific learning layer. See [ADR 0001](adr/0001-shared-fruit-fly-brain-model.md) for the model choice and its unresolved runtime cost.

## First AI milestone

Run a single reduced circuit per game room using neurons, synaptic connections, and simulation rules from Shiu et al.’s model. Start with its [feeding response](https://www.nature.com/articles/s41586-024-07763-9#Fig3) as the first **lure-response circuit** for how zombies react to a **lure**. A separate room memory would track whether investigating lures led to players.

Compare the reduced circuit with the full simulation under the same inputs across repeated trials. Check that sugar activates the feeding output and that adding bitter input still suppresses it. Measure decision latency under multiplayer load before committing to live use. Responses computed ahead of time from the full model remain a fallback to evaluate.

## First match

Make the first match a 10–15 minute session. Players start near the Entry Gate, explore and scavenge, deploy noise lures, and try to reach an **extraction zone** at a fictional food court through one of two routes.

The minimum map contains the Entry Gate, Watcher’s Park, a fictional food court and extraction zone, two routes between the landmarks, one narrow choke point, and one obstacle that blocks or redirects movement.

Give players walking, sprinting, scavenging, door interaction, noise lures, and one **defensive item** that briefly stuns or distracts zombies. A caught player enters a **downed state** and can be revived by a teammate. The match ends when all players are down. Use three zombie states: roam, investigate, and chase. The lure-response circuit influences investigation and lure priority. Ordinary game logic handles navigation and collision.

Evaluate an adaptive swarm against a fixed-behavior swarm in identical seeded scenarios. In the route experiment, players repeatedly use Route A, then switch to Route B, and the experiment measures whether the adaptive swarm changes its interception behavior. In the lure experiment, players use one lure that succeeds once and fails several times, then compare whether the adaptive swarm responds differently. Track lure investigation rate, objective completion time, repeated-route interception, decision latency, and player survival time.

## Reliability and evidence

The game server remains playable when the brain service is slow or unavailable. After a short timeout, it uses the zombie’s last valid response or a deterministic default. The server records an experiment log containing the random seed, player and obstacle events, brain-service inputs and outputs, zombie decisions, and evaluation metrics. Learning memory resets when the match ends.

## Agreed architecture

The [browser and server](adr/0002-browser-multiplayer-and-python-service-stack.md) use TypeScript. Phaser renders the game and Colyseus on Node.js owns the authoritative match state. The server sends compact JSON over HTTP to the Python/Brian2 service when lure, route, or obstacle events occur. The service returns investigation decisions and priorities. The server controls zombie movement and collisions. [ADR 0003](adr/0003-deterministic-fallback-and-reproducible-experiments.md) covers timeouts and experiment logs.

## Build milestones

The [eight milestones](roadmap.md#milestones) track progress from offline navigation to the multiplayer demonstration and evaluation.

## Campus references

Parul University’s [Campus Guide Map](https://www.paruluniversity.ac.in/wp-content/uploads/2026/05/A3-PU-Campus-Map-2026.pdf) identifies Watcher’s Park, Fountain Garden, food courts, and the Central Library. The first playable zone runs from the Entry Gate to Watcher’s Park and a fictional food court, with Fountain Garden as an optional landmark. Use the guide as reference material and draw original game assets and gameplay distances.

## Decisions for later milestones

| When | What remains open |
| --- | --- |
| Circuit validation | Compare the reduced circuit with the full model and measure latency before choosing live or precomputed responses. |
| Service integration | Finalize the JSON fields and response deadline using the circuit measurements. |
| Scheduling | The submission date is unknown. Reserve the final two weeks for integration, testing, and rehearsal once the date is available. |
| Deployment | Hosting resources are unconfirmed. Review attribution and usage terms for the exact model and data artifacts before any distribution. |
