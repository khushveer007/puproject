import { ROUTES, type Point } from '../src/game/map'
import { Simulation } from '../src/game/sim'

type Trial = {
  mode: 'fixed' | 'adaptive'
  route: 0 | 1
  seed: number
  result: string
  time: number
  health: number
  routeCounts: { west: number; east: number }
  lureInvestigations: number
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

function runTrial(mode: 'fixed' | 'adaptive', routeIndex: 0 | 1, seed: number): Trial {
  const sim = new Simulation(seed, mode === 'adaptive')
  const route = ROUTES[routeIndex]
  let waypoint = 1
  let lastDefense = -Infinity
  while (sim.result === 'playing' && sim.time < 60) {
    const goal = route[Math.min(waypoint, route.length - 1)]
    const dx = goal.x - sim.player.x, dy = goal.y - sim.player.y, length = Math.hypot(dx, dy)
    if (length < .1) { waypoint++; continue }
    if (sim.time - lastDefense > 3.4 && sim.zombies.some(z => z.state === 'chase' && distance(z, sim.player) < 4)) {
      if (!sim.use('flash')) sim.use('lure', { x: sim.player.x - dx * 6, y: sim.player.y - dy * 6 })
      lastDefense = sim.time
    }
    if (sim.player.hp < 50) sim.use('medkit')
    sim.update(1 / 60, { x: dx / length, y: dy / length, sprint: true })
  }
  const memory = sim.learningSnapshot()
  return { mode, route: routeIndex, seed, result: sim.result, time: Number(sim.time.toFixed(3)), health: Math.ceil(sim.player.hp), ...memory }
}

const count = Number(process.argv[2] ?? 10)
const trials: Trial[] = []
for (let seed = 1; seed <= count; seed++) for (const route of [0, 1] as const) for (const mode of ['fixed', 'adaptive'] as const) trials.push(runTrial(mode, route, seed))
const summary = { generatedAt: new Date().toISOString(), trials, metrics: {
  total: trials.length,
  wins: trials.filter(trial => trial.result === 'won').length,
  meanTime: Number((trials.reduce((sum, trial) => sum + trial.time, 0) / trials.length).toFixed(3)),
  fixed: trials.filter(trial => trial.mode === 'fixed').length,
  adaptive: trials.filter(trial => trial.mode === 'adaptive').length,
} }
console.log(JSON.stringify(summary, null, 2))
