import { BLOCKS, EXIT, EXIT_RADIUS, SPAWN, SUPPLIES, WORLD, ZOMBIES, type Point, type Rect } from './map'

export type Input = Point & { sprint: boolean }
export type Item = 'lure' | 'flash' | 'medkit'
type Body = Point & { dx: number; dy: number }
type Lure = Point & { life: number }
type Zombie = Body & {
  state: 'roam' | 'investigate' | 'chase'
  stun: number
  home: Point
  target: Point
  path: Point[]
  patience: number
  speed: number
}

const STEP = 1 / 60
const RADIUS = 0.32
export const LURE_RANGE = 12
export const LURE_DURATION = 8
export const FLASH_RANGE = 5
export const FLASH_DURATION = 3
export const MEDKIT_HEAL = 55
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Inset the map and expand obstacles by the same footprint for actors and paths.
const walls = BLOCKS.map(({ x, y, w, h }) => ({
  x: x - RADIUS, y: y - RADIUS, w: w + 2 * RADIUS, h: h + 2 * RADIUS,
}))

function insideMap(x: number, y: number) {
  return x >= RADIUS && x <= WORLD.w - RADIUS && y >= RADIUS && y <= WORLD.h - RADIUS
}

function free(x: number, y: number) {
  if (!insideMap(x, y)) return false
  for (const r of walls) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return false
  }
  return true
}

export function canStand(p: Point) {
  return free(p.x, p.y)
}

function clear(a: Point, b: Point, obstacles: Rect[]) {
  const left = Math.min(a.x, b.x), top = Math.min(a.y, b.y)
  const right = Math.max(a.x, b.x), bottom = Math.max(a.y, b.y)
  const dx = b.x - a.x, dy = b.y - a.y
  for (const r of obstacles) {
    if (r.x > right || r.x + r.w < left || r.y > bottom || r.y + r.h < top) continue
    // After x/y bounds, the remaining separating axis is the segment's normal.
    const projection = dx * (2 * (r.y - a.y) + r.h) - dy * (2 * (r.x - a.x) + r.w)
    if (Math.abs(projection) <= Math.abs(dx) * r.h + Math.abs(dy) * r.w) return false
  }
  return true
}

export function canWalk(a: Point, b: Point) {
  return insideMap(a.x, a.y) && insideMap(b.x, b.y) && clear(a, b, walls)
}

// Most pursuit is direct. When blocked, route via exposed wall corners.
// Add enough clearance for a diagonal turn at the maximum zombie speed.
const corners: Point[] = []
for (const r of walls) {
  for (const x of [r.x - 0.06, r.x + r.w + 0.06]) {
    for (const y of [r.y - 0.06, r.y + r.h + 0.06]) {
      if (free(x, y)) corners.push({ x, y })
    }
  }
}

/** A* on the visibility graph. Returns waypoints after the starting position. */
export function pathTo(from: Point, to: Point): Point[] {
  if (!canStand(from) || !canStand(to)) return []
  if (canWalk(from, to)) return [to]
  const nodes = [from, ...corners, to]
  const goal = nodes.length - 1
  const prev = new Int32Array(nodes.length)
  const cost = new Float64Array(nodes.length).fill(Infinity)
  const remaining = nodes.map(p => distance(p, to))
  const visited = new Uint8Array(nodes.length)
  cost[0] = 0
  for (;;) {
    let best = Infinity, current = -1
    for (let i = 0; i < nodes.length; i++) {
      if (!visited[i] && cost[i] + remaining[i] < best) {
        current = i
        best = cost[i] + remaining[i]
      }
    }
    if (current === -1) return []
    if (current === goal) {
      const path = []
      for (let i = current; i > 0; i = prev[i]) path.push(nodes[i])
      return path.reverse()
    }
    visited[current] = 1
    for (let i = 1; i < nodes.length; i++) {
      if (visited[i]) continue
      const next = cost[current] + distance(nodes[current], nodes[i])
      if (next >= cost[i] || next + remaining[i] >= cost[goal]) continue
      if (!canWalk(nodes[current], nodes[i])) continue
      prev[i] = current
      cost[i] = next
    }
  }
}

function move(body: Body, dx: number, dy: number) {
  const { x, y } = body
  // Each 60 Hz axis step is shorter than the expanded width of any blocker.
  if (free(x + dx * STEP, y)) body.x += dx * STEP
  if (free(body.x, y + dy * STEP)) body.y += dy * STEP
  body.dx = (body.x - x) / STEP
  body.dy = (body.y - y) / STEP
}

export class Simulation {
  player = { ...SPAWN, dx: 0, dy: 0, hp: 100, stamina: 100 }
  zombies: Zombie[]
  lures: Lure[] = []
  supplies = SUPPLIES.map(p => ({ ...p, taken: false }))
  stock = { lure: 3, flash: 2, medkit: 1 }
  time = 0
  result: 'playing' | 'won' | 'lost' = 'playing'
  private accumulated = 0
  private exhausted = false
  private regenDelay = 0
  private invulnerable = 0
  private facing = { x: EXIT.x - SPAWN.x, y: EXIT.y - SPAWN.y }

  constructor(private seed = 1) {
    this.zombies = ZOMBIES.map(home => ({
      ...home, dx: 0, dy: 0, state: 'roam', stun: 0, home, target: home,
      path: [], patience: 0, speed: 2.15 + this.random() * 0.65,
    }))
  }

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  nearbySupply() {
    if (this.result !== 'playing') return -1
    return this.supplies.findIndex(p => !p.taken && distance(p, this.player) <= 2.2 && clear(this.player, p, BLOCKS))
  }

  scavenge() {
    const index = this.nearbySupply()
    if (index < 0) return false
    this.supplies[index].taken = true
    this.stock.lure++
    this.stock.flash++
    this.stock.medkit++
    return true
  }

  use(item: Item, target?: Point) {
    if (this.result !== 'playing' || !this.stock[item]) return false
    const p = this.player
    switch (item) {
      case 'lure': {
        const dx = target ? target.x - p.x : this.facing.x
        const dy = target ? target.y - p.y : this.facing.y
        const len = Math.hypot(dx, dy)
        if (!Number.isFinite(len)) return false
        // Stop short of walls, even if the cursor is outside the playable map.
        let dest: Point = p
        const range = target ? Math.min(LURE_RANGE, len) : LURE_RANGE
        for (let d = range; d > 0 && len > 0; d -= 0.25) {
          const point = { x: p.x + dx * d / len, y: p.y + dy * d / len }
          if (canWalk(p, point)) { dest = point; break }
        }
        this.lures.push({ x: dest.x, y: dest.y, life: LURE_DURATION })
        break
      }
      case 'flash':
        for (const z of this.zombies) {
          if (distance(z, p) <= FLASH_RANGE && clear(z, p, BLOCKS)) {
            z.stun = FLASH_DURATION
            z.dx = z.dy = 0
          }
        }
        break
      case 'medkit':
        if (p.hp >= 100) return false
        p.hp = Math.min(100, p.hp + MEDKIT_HEAL)
        break
    }
    this.stock[item]--
    return true
  }

  update(dt: number, input: Input) {
    if (dt <= 0 || !Number.isFinite(dt) || this.result !== 'playing') return
    this.accumulated += dt
    while (this.accumulated + 1e-10 >= STEP && this.result === 'playing') {
      this.accumulated -= STEP
      this.tick(input)
    }
  }

  private tick(input: Input) {
    this.time += STEP
    const p = this.player
    const length = Math.hypot(input.x, input.y)
    const sprint = input.sprint && length > 0 && !this.exhausted
    const speed = (sprint ? 5.4 : 3.2) / Math.max(1, length)
    move(p, input.x * speed, input.y * speed)
    if (length) this.facing = { x: input.x, y: input.y }
    if (sprint && (p.dx || p.dy)) {
      p.stamina = Math.max(0, p.stamina - 22 * STEP)
      this.regenDelay = 0.8
      if (p.stamina <= 0) this.exhausted = true
    } else {
      this.regenDelay -= STEP
      if (this.regenDelay <= 0) p.stamina = Math.min(100, p.stamina + 16 * STEP)
      if (p.stamina >= 25) this.exhausted = false
    }
    if (distance(p, EXIT) <= EXIT_RADIUS) {
      this.result = 'won'
      return
    }
    for (let i = this.lures.length - 1; i >= 0; i--) {
      this.lures[i].life -= STEP
      if (this.lures[i].life <= 1e-10) this.lures.splice(i, 1)
    }
    this.invulnerable -= STEP
    for (const z of this.zombies) this.advanceZombie(z, sprint)
    if (p.hp <= 0) this.result = 'lost'
  }

  private roam(z: Zombie) {
    z.state = 'roam'
    z.patience = 3 + this.random() * 4
    z.path = []
    for (let i = 0; i < 8; i++) {
      const goal = { x: z.home.x + this.random() * 10 - 5, y: z.home.y + this.random() * 10 - 5 }
      if (!canStand(goal) || distance(z, goal) < 1) continue
      z.target = goal
      z.path = pathTo(z, goal)
      if (z.path.length) return
    }
  }

  private advanceZombie(z: Zombie, sprint: boolean) {
    if (z.stun > 0) {
      z.stun = z.stun <= STEP + 1e-10 ? 0 : z.stun - STEP
      return
    }
    const p = this.player
    const dist = distance(z, p)
    const sight = z.state === 'chase' ? 12 : sprint ? 9.5 : 6.5
    const sees = dist <= sight && clear(z, p, BLOCKS)
    let sound: Lure | undefined
    for (let i = this.lures.length - 1; i >= 0; i--) {
      if (distance(z, this.lures[i]) <= 16) { sound = this.lures[i]; break }
    }
    z.patience -= STEP
    if (sound && !(sees && dist < 1.4)) {
      if (z.state !== 'investigate' || z.target !== sound) {
        z.state = 'investigate'
        z.target = sound
        z.path = pathTo(z, sound)
      }
    } else if (sees) {
      // Remember the last visible position rather than tracking through walls.
      const lastSeen = { x: p.x, y: p.y }
      if (canWalk(z, p)) z.path = [lastSeen]
      else if (z.state !== 'chase' || !z.path.length || distance(z.path[z.path.length - 1], p) > 0.5) {
        z.path = pathTo(z, lastSeen)
      }
      z.state = 'chase'
      z.target = lastSeen
      z.patience = 2.5
    } else if (z.state === 'investigate' || z.patience <= 0) {
      this.roam(z)
    }

    const speed = z.state === 'roam' ? 0.8 : z.state === 'investigate' ? 2.35 : z.speed
    let dx = 0, dy = 0
    const stop = z.state === 'investigate' ? 0.6 : 0.4
    if (z.path.length && distance(z, z.target) > stop) {
      while (z.path.length > 1 && canWalk(z, z.path[1])) z.path.shift()
      if (!canWalk(z, z.path[0])) z.path = pathTo(z, z.target)
      const next = z.path[0]
      if (next) {
        const scale = Math.min(1 / STEP, speed / Math.max(0.0001, distance(z, next)))
        dx = (next.x - z.x) * scale
        dy = (next.y - z.y) * scale
      }
    }
    // A short-range separation force keeps investigating zombies from stacking.
    for (const other of this.zombies) {
      if (other === z) continue
      const d = distance(z, other)
      if (d <= 0 || d >= 0.85) continue
      const push = (0.85 - d) * 6 / d
      dx += (z.x - other.x) * push
      dy += (z.y - other.y) * push
    }
    const scale = speed / Math.max(speed, Math.hypot(dx, dy))
    move(z, dx * scale, dy * scale)
    if (this.invulnerable <= 0 && distance(z, p) < 0.85 && clear(z, p, BLOCKS)) {
      p.hp = Math.max(0, p.hp - 20)
      this.invulnerable = 1.3
    }
  }
}
