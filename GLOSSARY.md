# Afterfall glossary

These terms cover the playable single-player prototype and the planned cooperative game. The [roadmap](docs/roadmap.md) tracks when each feature becomes available.

## Language

**Campus map**

The playable representation of Parul University’s campus. The first version covers one recognizable zone, with layout and distances adapted for play.

**Hive mind**

The intelligence shared by zombies in a **game room**. It adapts to encounters with players and obstacles on the **campus map**.

**Connectome**

A map of the neurons and synaptic connections used to describe a nervous system.

**Fruit-fly brain model**

A computational simulation of neural activity based on the adult *Drosophila melanogaster* central-brain connectome. It is a software model, not a biological brain.

**Game room**

A multiplayer session in which players share one instance of the **hive mind**.

**Learning memory**

Information about recurring player behavior and obstacles that can influence the **hive mind**’s later responses within the same **game room**.

**Lure**

A player-created or environmental signal that attracts zombies and can be evaluated by the **lure-response circuit**.

**Lure-response circuit**

The reduced **fruit-fly brain model** circuit used to produce a zombie investigation response to lure-related inputs.

**Match**

A time-bounded **game room** session in which players attempt to reach an objective while the **hive mind** adapts.

**Adaptive swarm**

A group of zombies whose decisions are influenced by the **hive mind** and its **learning memory**.

**Zombie state**

One of the zombie’s current behavior modes: roaming, investigating a **lure**, or chasing a player.

**Experiment run**

One seeded **match** used to compare zombie behavior under defined player, obstacle, and **lure** scenarios.

**Route experiment**

An **experiment run** in which players repeatedly use one route and then switch to another to measure whether the **adaptive swarm** changes its interception behavior.

**Lure experiment**

An **experiment run** that compares zombie responses to a **lure** that succeeds once and fails repeatedly.

**Experiment log**

The record of an **experiment run**’s seed, events, brain responses, zombie decisions, and measured outcomes.

**Extraction zone**

The destination that players must reach to win a **match**.

**Downed state**

A temporary state in which a player cannot continue normally and can be revived by a teammate.

**Defensive item**

A limited-use item that briefly stuns or distracts zombies, giving players an opportunity to reposition.
