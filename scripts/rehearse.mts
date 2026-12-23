import { Client } from '@colyseus/sdk'
import { MatchState } from '../src/net/state.js'

const endpoint = process.env.AFTERFALL_SERVER ?? 'http://localhost:2567'
const client = new Client(endpoint)
const rooms = await Promise.all([1, 2, 3, 4].map(index => client.joinOrCreate('afterfall', { name: `Demo ${index}` }, MatchState)))
await new Promise(resolve => setTimeout(resolve, 250))
const state = rooms[0].state
if (state.players.size !== 4 || state.zombies.length !== 12 || state.supplies.length !== 5) throw new Error('room state did not initialize the expected demo entities')
rooms[0].send('input', { x: 0, y: -1, sprint: true })
rooms[0].send('action', { type: 'lure', target: { x: 36, y: 80 } })
await new Promise(resolve => setTimeout(resolve, 300))
const report = {
  endpoint,
  players: state.players.size,
  zombies: state.zombies.length,
  supplies: state.supplies.length,
  brainSource: state.lastBrainSource,
  brainLatencyMs: state.brainLatencyMs,
  simulatedTime: state.time,
}
await Promise.all(rooms.map(room => room.leave()))
console.log(JSON.stringify(report, null, 2))
