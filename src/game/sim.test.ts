import assert from 'node:assert/strict'
import test from 'node:test'
import {
  EXIT, EXIT_RADIUS, GATE_LEAF_Y, GATE_X, GATE_Y, gateOpenings, gateWingY,
  ROUTES, SPAWN, SUPPLIES, WORLD, ZOMBIES, type Point,
} from './map'
import {
  FLASH_DURATION, LURE_DURATION, LURE_RANGE, MEDKIT_HEAL, Simulation,
  canStand, canWalk, pathTo,
} from './sim'

const dt = 1 / 60
const idle = { x: 0, y: 0, sprint: false }
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-7, actual + ' != ' + expected)

function singleZombie(player: Point, enemy: Point) {
  const sim = new Simulation()
  sim.zombies.length = 1
  Object.assign(sim.player, player)
  Object.assign(sim.zombies[0], enemy)
  return sim
}

test('all spawn points and supply caches can reach extraction without crossing obstacles', () => {
  assert.equal(ZOMBIES.length, 12)
  for (const start of [SPAWN, ...ZOMBIES, ...SUPPLIES]) {
    assert.ok(canStand(start), JSON.stringify(start))
    const path = pathTo(start, EXIT)
    assert.deepEqual(path.at(-1), EXIT)
    let prev = start
    for (const p of path) {
      assert.ok(canWalk(prev, p))
      prev = p
    }
  }
  assert.ok(!canWalk(SPAWN, EXIT), 'the main gate and park fence block a straight run')
  assert.deepEqual(pathTo(SPAWN, { x: -1, y: -1 }), [])
})

test('the three towers, sliding leaves, planter, wings and fences block shortcuts', () => {
  for (const x of [27, 36, 45]) assert.equal(canStand({ x, y: GATE_Y }), false)
  assert.equal(canStand({ x: GATE_X, y: 81 }), false)
  for (const x of [29.3, 33.7, 38.3, 42.7]) assert.equal(canStand({ x, y: GATE_LEAF_Y }), false)
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 36; i++) {
      const t = i / 36
      assert.equal(canStand({ x: GATE_X + side * (10.75 + t * 9), y: gateWingY(t) }), false)
    }
    assert.equal(canStand({ x: GATE_X + side * 30, y: 81 }), false)
  }
  const sim = new Simulation()
  sim.zombies.length = 0
  sim.update(2, { x: 0, y: -1, sprint: true })
  assert.ok(sim.player.y > 81.25 && sim.player.y < 82, 'a straight sprint stops at the planter')
  assert.ok(canStand(sim.player))
})

for (const [index, route] of ROUTES.entries()) {
  test('a survivor can follow route ' + (index + 1) + ' through all twelve zombies to extraction', () => {
    const sim = new Simulation()
    assert.equal(sim.zombies.length, 12)
    const lane = gateOpenings[index]
    assert.equal(lane.w, 3.25)
    assert.equal(lane.x + lane.w / 2, index === 0 ? 31.5 : 40.5)
    for (let i = 1; i < route.length; i++) assert.ok(canWalk(route[i - 1], route[i]))
    let waypoint = 1
    let crossed = false
    let lastDefense = -Infinity
    while (sim.result === 'playing' && sim.time < 60) {
      const p = sim.player, goal = route[waypoint]
      const dx = goal.x - p.x, dy = goal.y - p.y, distance = Math.hypot(dx, dy)
      if (distance < 0.1) { waypoint++; continue }
      if (sim.time - lastDefense > 3.4 && sim.zombies.some(z => z.state === 'chase' && !z.stun && dist(z, p) < 4)) {
        if (!sim.use('flash')) sim.use('lure', { x: p.x - dx * 6, y: p.y - dy * 6 })
        lastDefense = sim.time
      }
      if (p.hp < 50) sim.use('medkit')
      const prevY = p.y
      sim.update(dt, { x: dx / distance, y: dy / distance, sprint: true })
      if (prevY > GATE_LEAF_Y && p.y <= GATE_LEAF_Y) {
        assert.ok(p.x > lane.x && p.x < lane.x + lane.w)
        crossed = true
      }
      assert.ok(canStand(p) && sim.zombies.every(z=>canStand(z)))
    }
    assert.ok(crossed)
    assert.equal(sim.result, 'won')
    assert.ok(dist(sim.player, EXIT) <= EXIT_RADIUS)
    const finish = sim.time
    sim.update(1, { x: 1, y: 0, sprint: false })
    assert.equal(sim.time, finish)
  })
}

test('movement is normalized, sprint exhausts and resting restores stamina', () => {
  const sim = new Simulation()
  sim.zombies.length = 0
  sim.update(0.1, { x: 1, y: -1, sprint: false })
  near(dist(SPAWN, sim.player), 0.32)
  const clearRoad = { x: 14, y: 61.1 }
  Object.assign(sim.player, clearRoad)
  sim.update(1, { x: 1, y: 0, sprint: true })
  near(dist(clearRoad, sim.player), 5.4)
  near(sim.player.stamina, 78)
  sim.update(3.6, { x: 1, y: 0, sprint: true })
  assert.equal(sim.player.stamina, 0)
  near(sim.player.dx, 3.2)
  sim.update(8, idle)
  assert.equal(sim.player.stamina, 100)
})

test('the park fence and map edge block movement, including over a long frame', () => {
  const sim = new Simulation()
  sim.zombies.length = 0
  Object.assign(sim.player, { x: 34.9, y: 75 }) // Pass to the left of the parked taxi.
  sim.update(14, { x: 0, y: -1, sprint: true })
  assert.ok(sim.player.y > 55 && sim.player.y < 56)
  assert.ok(canStand(sim.player))
  const edge = WORLD.y + WORLD.h
  Object.assign(sim.player, { x: 36, y: edge - 5 })
  sim.update(8, { x: 0, y: 1, sprint: true })
  assert.ok(sim.player.y > edge - 1 && sim.player.y < edge)
})

test('the food court service door can be opened and closed without changing the route graph', () => {
  const sim = new Simulation()
  sim.zombies.length = 0
  Object.assign(sim.player, { x: 34.8, y: 55.7 })
  const door = sim.nearbyDoor()
  assert.ok(door)
  assert.equal(sim.doors[door.id], false)
  sim.update(1, { x: 0, y: -1, sprint: true })
  assert.ok(sim.player.y > 55.0)
  assert.ok(sim.interact())
  assert.equal(sim.doors[door.id], true)
  sim.update(.5, { x: 0, y: -1, sprint: false })
  assert.ok(sim.player.y < 55.0)
})

test('adaptive room memory records the gate route used by a survivor', () => {
  const sim = new Simulation(7, true)
  sim.zombies.length = 0
  Object.assign(sim.player, { x: 31.5, y: 80 })
  sim.update(.5, { x: 0, y: -1, sprint: false })
  assert.deepEqual(sim.learningSnapshot().routeCounts, { west: 1, east: 0 })
  assert.equal(sim.learningSnapshot().lureInvestigations, 0)
})

test('seeded movement and decisions are independent of render frame rate', () => {
  function run(fps: number, seed: number) {
    const sim = new Simulation(seed)
    sim.use('lure')
    for (let frame = 0; frame < fps * 7; frame++) sim.update(1 / fps, { x: 0, y: -1, sprint: false })
    return [sim.player, sim.zombies, sim.lures, sim.time]
  }
  assert.deepEqual(run(120, 45), run(30, 45))
  assert.notDeepEqual(run(60, 45), run(60, 99))
})

test('a noise lure draws a zombie around the gate pillar even when sight is obstructed', () => {
  const sim = singleZombie({ x: 27, y: 84.5 }, { x: 25.5, y: 76.8 })
  const z = sim.zombies[0]
  const target = { x: 25.5, y: 79.5 }
  assert.equal(canWalk(z, target), false)
  assert.ok(sim.use('lure', target))
  let traversedGate = false
  for (let i = 0; i < 6 * 60; i++) {
    sim.update(dt, idle)
    assert.ok(canStand(z))
    assert.equal(z.state, 'investigate')
    if (z.x > 30 && Math.abs(z.y - 78) < 0.5) traversedGate = true
  }
  assert.ok(traversedGate)
  assert.ok(dist(z, target) < 0.7)
  sim.update(LURE_DURATION - 6, idle)
  assert.equal(sim.lures.length, 0)
  assert.equal(z.state, 'chase')
})

for (const [index, lane] of gateOpenings.entries()) {
  test('all twelve zombies can round a tower and cross gate opening ' + (index + 1), () => {
    const side = index === 0 ? -1 : 1
    const sim = new Simulation()
    Object.assign(sim.player, { x: GATE_X + side * 10.6, y: 85 })
    sim.zombies.forEach((z, i) => {
      z.x = GATE_X + side * (13.5 - (i % 6))
      z.y = 75.8 - Math.floor(i / 6) * 1.2
    })
    const sound = { x: GATE_X + side * 11.5, y: 80 }
    assert.ok(sim.zombies.every(z => canStand(z) && !canWalk(z, sound)))
    assert.ok(sim.use('lure', sound))
    const crossed = new Set<Point>()
    for (let tick = 0; tick < 7 * 60; tick++) {
      sim.update(dt, idle)
      for (const z of sim.zombies) {
        assert.ok(canStand(z))
        if (z.y >= GATE_LEAF_Y && !crossed.has(z)) {
          assert.ok(z.x > lane.x && z.x < lane.x + lane.w)
          crossed.add(z)
        }
      }
    }
    assert.equal(crossed.size, 12)
    assert.ok(sim.zombies.every(z => z.y > 79 && dist(z, sound) < 4))
  })
}

test('lures respect range and stop at walls, and empty stock cannot be used', () => {
  const sim = new Simulation()
  assert.ok(sim.use('lure', { x: SPAWN.x, y: WORLD.h }))
  near(dist(sim.lures[0], sim.player), LURE_RANGE)
  const beyondCar = { x: 44, y: 83 }
  assert.ok(sim.use('lure', beyondCar))
  assert.ok(canWalk(sim.player, sim.lures[1]) && sim.lures[1].x < 41.18)
  assert.ok(sim.use('lure'))
  assert.equal(sim.use('lure'), false)
  assert.equal(sim.stock.lure, 0)
})

test('park fence obscures sight and flash, an exposed zombie can be stunned', () => {
  const sim = singleZombie({ x: 34, y: 56 }, { x: 34, y: 54 })
  const z = sim.zombies[0]
  sim.update(dt, idle)
  assert.equal(z.state, 'roam')
  sim.use('flash')
  assert.equal(z.stun, 0)
  Object.assign(z, { x: 34, y: 57.5 })
  sim.update(dt, idle)
  assert.equal(z.state, 'chase')
  const start = { x: z.x, y: z.y }
  assert.ok(sim.use('flash'))
  assert.equal(z.stun, FLASH_DURATION)
  sim.update(FLASH_DURATION, idle)
  assert.equal(z.stun, 0)
  assert.equal(dist(start, z), 0)
  assert.equal(sim.player.hp, 100)
  sim.update(0.5, idle)
  assert.equal(sim.player.hp, 80)
})

test('healing uses a medkit only when injured, and each crate is single-use', () => {
  const sim = new Simulation()
  assert.equal(sim.use('medkit'), false)
  assert.equal(sim.stock.medkit, 1)
  sim.player.hp = 30
  assert.ok(sim.use('medkit'))
  assert.equal(sim.player.hp, 30 + MEDKIT_HEAL)
  assert.equal(sim.scavenge(), false)
  Object.assign(sim.player, SUPPLIES[0])
  assert.equal(sim.nearbySupply(), 0)
  assert.ok(sim.scavenge())
  assert.equal(sim.scavenge(), false)
  assert.deepEqual(sim.stock, { lure: 4, flash: 3, medkit: 1 })
  assert.ok(sim.use('medkit'))
  assert.equal(sim.player.hp, 100)
  assert.equal(new Simulation().supplies[0].taken, false)
})

test('damage has a grace period, loss stops all gameplay and a fresh match resets the swarm', () => {
  const sim = singleZombie(SPAWN, { x: SPAWN.x + 0.6, y: SPAWN.y })
  sim.update(1, idle)
  assert.equal(sim.player.hp, 80)
  sim.update(6, idle)
  assert.equal(sim.result, 'lost')
  assert.equal(sim.player.hp, 0)
  const end = sim.time
  sim.update(1, idle)
  assert.equal(sim.time, end)
  assert.equal(sim.use('medkit'), false)
  assert.equal(sim.use('lure'), false)
  assert.equal(sim.scavenge(), false)
  const fresh = new Simulation()
  assert.equal(fresh.player.hp, 100)
  fresh.update(1, idle)
  assert.ok(fresh.zombies.every(z => z.state === 'roam'))
})
