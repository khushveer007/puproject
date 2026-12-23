import { Room, type Client } from '@colyseus/core'
import { ArraySchema, MapSchema } from '@colyseus/schema'
import { DOORS, EXIT, EXIT_RADIUS, SPAWN, SUPPLIES, ZOMBIES, type Point } from '../src/game/map'
import { canStand, canWalk, pathTo } from '../src/game/sim'
import { MatchState, PlayerState, SupplyState, ZombieState } from '../src/net/state'
import { requestBrain } from './brain'
import { ExperimentLog } from './experiment'

type Input = { x: number; y: number; sprint: boolean }
type Player = PlayerState & { input: Input; lastAction: number }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const safeName = (value: unknown, fallback: string) => String(value ?? fallback).replace(/[^a-z0-9 _-]/gi, '').trim().slice(0, 18) || fallback

export class AfterfallRoom extends Room<{ state: MatchState }> {
  maxClients = 4
  patchRate = 50
  private readonly roomInputs = new Map<string, Input>()
  private readonly brainMemory = new Map<string, number>()
  private readonly zombiePaths = new Map<string, Point[]>()
  private log!: ExperimentLog
  private elapsed = 0
  private matchSeed = 1

  override onCreate(options: { seed?: number } = {}) {
    this.log = new ExperimentLog(this.roomId)
    this.matchSeed = Number.isFinite(options.seed) ? Math.max(0, Math.floor(options.seed!)) : 1
    this.setState(new MatchState({
      phase: 'playing', time: 0, seed: this.matchSeed, winner: '', lastBrainSource: 'none', brainLatencyMs: 0,
      players: new MapSchema<PlayerState>(),
      zombies: new ArraySchema<ZombieState>(),
      supplies: new ArraySchema<SupplyState>(),
      doors: new MapSchema<boolean>(),
    }))
    ZOMBIES.forEach((point, index) => this.state.zombies.push(new ZombieState({ id: `z${index}`, x: point.x, y: point.y, state: 'roam', hp: 100 })))
    SUPPLIES.forEach((point, index) => this.state.supplies.push(new SupplyState({ id: `s${index}`, x: point.x, y: point.y, taken: false })))
    DOORS.forEach(door => this.state.doors.set(door.id, false))
    this.setSimulationInterval((delta) => this.tick(delta / 1000), 50)
    this.onMessage('input', (client, value: Partial<Input>) => {
      const input = this.roomInputs.get(client.sessionId)
      if (!input) return
      input.x = clamp(Number(value.x) || 0, -1, 1)
      input.y = clamp(Number(value.y) || 0, -1, 1)
      input.sprint = Boolean(value.sprint)
    })
    this.onMessage('action', (client, value: { type?: string; target?: Point; targetId?: string }) => {
      void this.action(client, value)
    })
  }

  override onJoin(client: Client, options: { name?: string } = {}) {
    const slot = this.state.players.size
    const point = { x: SPAWN.x + (slot % 2 ? 2 : -2), y: SPAWN.y + Math.floor(slot / 2) * 2 }
    const player = new PlayerState({ id: client.sessionId, name: safeName(options.name, `Survivor ${slot + 1}`), x: point.x, y: point.y, hp: 100, stamina: 100, downed: false, lures: 3, flashes: 2, medkits: 1 }) as Player
    player.input = { x: 0, y: 0, sprint: false }
    player.lastAction = 0
    this.state.players.set(client.sessionId, player)
    this.roomInputs.set(client.sessionId, player.input)
    this.record('join', { id: client.sessionId, name: player.name })
  }

  override onLeave(client: Client) {
    this.roomInputs.delete(client.sessionId)
    this.state.players.delete(client.sessionId)
    this.record('leave', { id: client.sessionId })
  }

  override async onDispose() {
    await this.log.flush()
  }

  private record(type: string, payload: Record<string, unknown>) {
    this.log.record({ roomId: this.roomId, at: Date.now(), seed: this.matchSeed, type, payload })
  }

  private async action(client: Client, value: { type?: string; target?: Point; targetId?: string }) {
    const player = this.state.players.get(client.sessionId) as Player | undefined
    if (!player || this.state.phase !== 'playing' || Date.now() - player.lastAction < 140) return
    player.lastAction = Date.now()
    const type = value.type
    if (type === 'loot') {
      const supply = this.state.supplies.find(item => !item.taken && distance(item, player) <= 2.2)
      if (supply) {
        supply.taken = true; player.lures++; player.flashes++; player.medkits++
        this.record('loot', { playerId: client.sessionId, supplyId: supply.id })
      }
      return
    }
    if (type === 'revive' && value.targetId) {
      const target = this.state.players.get(value.targetId)
      if (target && target.downed && distance(player, target) <= 2.2) {
        target.hp = 35; target.downed = false
        this.record('revive', { playerId: client.sessionId, targetId: value.targetId })
      }
      return
    }
    if (type === 'door' && value.targetId && this.state.doors.has(value.targetId)) {
      const door = DOORS.find(item => item.id === value.targetId)
      if (door && distance(player, { x: door.x + door.w / 2, y: door.y + door.h / 2 }) <= 2.4) {
        this.state.doors.set(value.targetId, !this.state.doors.get(value.targetId))
        this.record('door', { playerId: client.sessionId, doorId: value.targetId, open: this.state.doors.get(value.targetId) })
      }
      return
    }
    if (type !== 'lure' && type !== 'flash' && type !== 'medkit') return
    const stockKey = type === 'lure' ? 'lures' : type === 'flash' ? 'flashes' : 'medkits'
    if (player[stockKey] <= 0 || (type === 'medkit' && player.hp >= 100)) return
    player[stockKey]--
    this.record(type, { playerId: client.sessionId, target: value.target ?? null })
    if (type === 'medkit') player.hp = Math.min(100, player.hp + 55)
    if (type === 'flash') for (const zombie of this.state.zombies) if (distance(zombie, player) <= 5) zombie.state = 'stunned'
    if (type === 'lure') {
      const target = value.target && canStand(value.target) ? value.target : { x: player.x + 6, y: player.y }
      const key = `${Math.round(target.x)}:${Math.round(target.y)}`
      const repeated = (this.brainMemory.get(key) ?? 0) + 1
      this.brainMemory.set(key, repeated)
      const decision = await requestBrain({ roomId: this.roomId, event: 'lure', intensity: 1, repeated, seed: this.matchSeed })
      this.state.lastBrainSource = decision.source
      this.state.brainLatencyMs = decision.latencyMs
      if (decision.investigate) {
        for (const zombie of this.state.zombies) {
          zombie.state = 'investigate'
          this.zombiePaths.set(zombie.id, pathTo(zombie, target))
        }
      }
      this.record('brain', { source: decision.source, latencyMs: decision.latencyMs, investigate: decision.investigate, priority: decision.priority })
    }
  }

  private tick(dt: number) {
    if (this.state.phase !== 'playing') return
    this.elapsed += Math.min(.2, Math.max(0, dt))
    this.state.time = this.elapsed
    const players = [...this.state.players.values()] as Player[]
    for (const player of players) this.movePlayer(player, dt)
    for (const zombie of this.state.zombies) this.moveZombie(zombie, players, dt)
    const alive = players.filter(player => !player.downed)
    const winner = alive.find(player => distance(player, EXIT) <= EXIT_RADIUS)
    if (winner) { this.state.phase = 'won'; this.state.winner = winner.id; this.record('won', { playerId: winner.id }); return }
    if (players.length > 0 && alive.length === 0) { this.state.phase = 'lost'; this.record('lost', {}) }
  }

  private movePlayer(player: Player, dt: number) {
    if (player.downed) return
    const input = player.input
    const length = Math.hypot(input.x, input.y)
    if (!length) return
    const speed = (input.sprint ? 5.4 : 3.2) / Math.max(1, length)
    const next = { x: player.x + input.x * speed * dt, y: player.y + input.y * speed * dt }
    if (canWalk(player, { x: next.x, y: player.y })) player.x = next.x
    if (canWalk(player, { x: player.x, y: next.y })) player.y = next.y
    player.stamina = input.sprint ? Math.max(0, player.stamina - 22 * dt) : Math.min(100, player.stamina + 16 * dt)
  }

  private moveZombie(zombie: ZombieState, players: Player[], dt: number) {
    if (zombie.state === 'stunned') { zombie.state = 'roam'; return }
    const targets = players.filter(player => !player.downed)
    const target = targets.sort((a, b) => distance(zombie, a) - distance(zombie, b))[0]
    if (!target) return
    const path = this.zombiePaths.get(zombie.id) ?? []
    if (distance(zombie, target) <= 10) { zombie.state = 'chase'; this.zombiePaths.set(zombie.id, pathTo(zombie, target)) }
    else if (!path.length || zombie.state === 'roam') this.zombiePaths.set(zombie.id, pathTo(zombie, { x: zombie.x + .5, y: zombie.y + .5 }))
    const currentPath = this.zombiePaths.get(zombie.id) ?? []
    const next = currentPath[0] ?? target
    if (distance(zombie, next) < .35) currentPath.shift()
    const dx = next.x - zombie.x, dy = next.y - zombie.y, length = Math.hypot(dx, dy)
    if (length) {
      const speed = zombie.state === 'chase' ? 2.35 : .8
      const step = Math.min(length, speed * dt)
      const candidate = { x: zombie.x + dx / length * step, y: zombie.y + dy / length * step }
      if (canWalk(zombie, { x: candidate.x, y: zombie.y })) zombie.x = candidate.x
      if (canWalk(zombie, { x: zombie.x, y: candidate.y })) zombie.y = candidate.y
    }
    if (distance(zombie, target) < .85 && target.hp > 0) {
      target.hp = Math.max(0, target.hp - 20 * dt)
      if (target.hp <= 0) target.downed = true
    }
  }
}
