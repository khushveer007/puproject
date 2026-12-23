import { schema, t, type SchemaType } from '@colyseus/schema'

export const PlayerState = schema({
  id: t.string(),
  name: t.string(),
  x: t.number(),
  y: t.number(),
  hp: t.number(),
  stamina: t.number(),
  downed: t.boolean(),
  lures: t.uint8(),
  flashes: t.uint8(),
  medkits: t.uint8(),
}, 'AfterfallPlayer')
export type PlayerState = SchemaType<typeof PlayerState>

export const ZombieState = schema({
  id: t.string(),
  x: t.number(),
  y: t.number(),
  state: t.string(),
  hp: t.number(),
}, 'AfterfallZombie')
export type ZombieState = SchemaType<typeof ZombieState>

export const SupplyState = schema({
  id: t.string(),
  x: t.number(),
  y: t.number(),
  taken: t.boolean(),
}, 'AfterfallSupply')
export type SupplyState = SchemaType<typeof SupplyState>

export const MatchState = schema({
  phase: t.string(),
  time: t.number(),
  seed: t.uint32(),
  winner: t.string(),
  lastBrainSource: t.string(),
  brainLatencyMs: t.number(),
  players: t.map(PlayerState),
  zombies: t.array(ZombieState),
  supplies: t.array(SupplyState),
  doors: t.map('boolean'),
}, 'AfterfallMatch')
export type MatchState = SchemaType<typeof MatchState>
