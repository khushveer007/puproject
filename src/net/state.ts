import { schema, t, type SchemaType } from '@colyseus/schema'

const body={x:t.number(),y:t.number(),dx:t.number(),dy:t.number()}
export const PlayerState=schema({
  ...body,id:t.string(),name:t.string(),slot:t.uint8(),connected:t.boolean(),
  hp:t.number(),stamina:t.number(),downed:t.boolean(),lures:t.uint8(),flashes:t.uint8(),medkits:t.uint8(),
},'AfterfallPlayer')
export type PlayerState=SchemaType<typeof PlayerState>
export const ZombieState=schema({
  ...body,id:t.string(),state:t.string(),stun:t.number(),
},'AfterfallZombie')
export const SupplyState=schema({x:t.number(),y:t.number(),taken:t.boolean()},'AfterfallSupply')
export const LureState=schema({x:t.number(),y:t.number(),life:t.number(),priority:t.number()},'AfterfallLure')
export const MatchState=schema({
  phase:t.string(),mode:t.string(),time:t.number(),seed:t.uint32(),winner:t.string(),host:t.string(),
  stage:t.uint8(),armed:t.boolean(),held:t.number(),round:t.uint16(),adaptive:t.boolean(),
  lastBrainSource:t.string(),brainLatencyMs:t.number(),
  players:t.map(PlayerState),zombies:t.array(ZombieState),supplies:t.array(SupplyState),
  lures:t.array(LureState),doors:t.map('boolean'),
},'AfterfallMatch')
export type MatchState=SchemaType<typeof MatchState>
