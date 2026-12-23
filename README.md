# Afterfall

An isometric zombie survival game set on a playable slice of Parul University. Start at the main gate, scavenge supplies and take either route around Watcher’s Park to reach the fictional food court.

**Current build · Single-player prototype.** Twelve zombies use rule-based navigation and pursuit. Four-player co-op and a shared fruit-fly model are planned. See the [roadmap](docs/roadmap.md) for progress, open tasks and verification steps.

![Afterfall gameplay at the Parul University main gate, showing both entrances and the starting inventory](docs/images/main-gate.webp)

## Run locally

The game was tested with Node.js 22.22.1 and npm 10.9.4. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The simulation starts when you move or use an item. The current game runs entirely in the browser.

## Play

| Action | Controls |
| --- | --- |
| Move | WASD, arrow keys, click or tap the ground |
| Sprint | Hold Shift or use the touch sprint button |
| Search a nearby crate | E or the Scavenge button |
| Throw a noise lure | 1 or the radio icon |
| Stun nearby zombies | 2 or the flashbang icon |
| Heal | 3 or the medkit icon |
| Open the campus map | M or the minimap |
| Pause, view controls or mute | Esc, H or V respectively |

The central planter blocks a straight run. Pick an opening on either side and follow the dashed routes on the campus map. Reach the green extraction zone to win. If your health reaches zero, restart from the results screen.

## Verify the build

- `npm test` runs the simulation tests, including both extraction routes and swarm movement through the gate.
- `npm run build` type-checks the project and builds the browser game in `dist/`.
- `npm run preview` serves the production build locally after a successful build.

## Project documents

- [Roadmap and current progress](docs/roadmap.md)
- [Project scope and academic demonstration](docs/project-scope.md)
- [Architecture decisions](docs/adr/)
- [Glossary](GLOSSARY.md)
- [MIT license](LICENSE)
