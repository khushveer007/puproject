import { Client, type Room } from '@colyseus/sdk'
import { Simulation } from '../game/sim'
import { MatchState } from './state'

type Status = 'connecting' | 'connected' | 'offline' | 'ended'

export class MultiplayerSession {
  private readonly client: Client
  private room?: Room<any, MatchState>
  private selfId = ''
  private status: Status = 'offline'
  private readonly onStatusChange: (status: Status, message?: string) => void

  constructor(onStatusChange: (status: Status, message?: string) => void) {
    const endpoint = new URLSearchParams(location.search).get('server') ?? `${location.protocol === 'https:' ? 'https' : 'http'}://${location.hostname || 'localhost'}:2567`
    this.client = new Client(endpoint)
    this.onStatusChange = onStatusChange
  }

  get connected() { return this.status === 'connected' && Boolean(this.room) }

  async connect(onState: (state: MatchState) => void) {
    this.status = 'connecting'
    this.onStatusChange('connecting')
    try {
      this.room = await this.client.joinOrCreate('afterfall', { name: new URLSearchParams(location.search).get('name') ?? 'Survivor' }, MatchState) as Room<any, MatchState>
      this.selfId = this.room.sessionId
      this.room.onStateChange((state) => onState(state))
      this.room.onError((code, message) => this.onStatusChange('offline', `Room error ${code}${message ? ` · ${message}` : ''}`))
      this.room.onLeave(() => { this.status = 'ended'; this.onStatusChange('ended') })
      this.status = 'connected'
      this.onStatusChange('connected')
    } catch (error) {
      this.status = 'offline'
      this.onStatusChange('offline', error instanceof Error ? error.message : 'Multiplayer server unavailable')
    }
  }

  sendInput(input: { x: number; y: number; sprint: boolean }) {
    if (this.connected) this.room!.send('input', input)
  }

  sendAction(type: string, target?: { x: number; y: number }, targetId?: string) {
    if (this.connected) this.room!.send('action', { type, target, targetId })
  }

  applyState(sim: Simulation, state: MatchState) {
    const self = state.players.get(this.selfId) ?? [...state.players.values()][0]
    if (self) {
      Object.assign(sim.player, { x: self.x, y: self.y, hp: self.hp, stamina: self.stamina, downed: self.downed })
      sim.stock = { lure: self.lures, flash: self.flashes, medkit: self.medkits }
    }
    sim.zombies = [...state.zombies].map(z => ({
      x: z.x, y: z.y, dx: 0, dy: 0, state: z.state === 'stunned' ? 'roam' : z.state, stun: z.state === 'stunned' ? 0.4 : 0,
      home: { x: z.x, y: z.y }, target: { x: z.x, y: z.y }, path: [], patience: 1, speed: 2.3,
    })) as Simulation['zombies']
    sim.supplies = [...state.supplies].map(s => ({ x: s.x, y: s.y, taken: s.taken }))
    for (const [id, open] of state.doors) sim.doors[id] = open
    sim.time = state.time
    sim.result = state.phase === 'won' ? 'won' : state.phase === 'lost' ? 'lost' : 'playing'
  }

  close() {
    void this.room?.leave()
  }
}
