import assert from 'node:assert/strict'
import { Client, CloseCode, type Room } from '@colyseus/sdk'
import { setTimeout as wait } from 'node:timers/promises'
import { MatchState } from '../src/net/state.js'

const endpoint=process.env.AFTERFALL_SERVER??'http://127.0.0.1:2567'
const client=new Client(endpoint)
const rooms:Room<any,MatchState>[]=[]
async function until(condition:()=>boolean,note:string,ms=5500){
  const deadline=Date.now()+ms
  while(!condition()){
    if(Date.now()>deadline)throw Error('Timed out waiting for '+note)
    await wait(35)
  }
}
try{
  // Always create a fresh private room so this never joins a real game.
  const host=await client.create('afterfall',{name:'Demo 1',privateRoom:true,mode:'campus'},MatchState)
  rooms.push(host)
  for(let i=2;i<=4;i++)rooms.push(await client.joinById(host.roomId,{name:'Demo '+i},MatchState))
  await until(()=>rooms.every(r=>r.state.players?.size===4),'all four peers')
  const s=host.state
  assert.equal(s.zombies.length,12);assert.equal(s.supplies.length,30)
  assert.equal(s.mode,'campus');assert.equal(s.host,host.sessionId)
  const player=()=>s.players.get(host.sessionId)!
  const start=player().y
  host.send('input',{x:0,y:-1,sprint:true})
  host.send('action',{type:'lure',target:{x:36,y:80}})
  await until(()=>rooms.every(r=>r.state.lastBrainSource!=='none'&&r.state.players.get(host.sessionId)!.y<start&&r.state.lures.length===1),'shared movement and a lure')
  host.send('input',{x:0,y:0,sprint:false})
  const expected=process.env.EXPECT_BRAIN_SOURCE
  if(expected)assert.equal(s.lastBrainSource,expected)
  assert.equal(player().lures,2)
  const guest=rooms[3],id=guest.sessionId
  Object.assign(guest.reconnection,{minUptime:0,minDelay:400,maxDelay:900})
  let restored=false
  guest.onReconnect(()=>{restored=true})
  guest.connection.close(CloseCode.MAY_TRY_RECONNECT,'Rehearsal')
  await until(()=>s.players.get(id)?.connected===false,'temporary disconnect')
  await until(()=>restored&&s.players.get(id)?.connected===true&&guest.state.players.size===4,'seat recovery',12000)
  assert.equal(guest.sessionId,id)
  guest.send('action',{type:'flash'})
  await until(()=>rooms.every(r=>r.state.players.get(id)?.flashes===1),'post-reconnection action')
  const report={players:s.players.size,zombies:s.zombies.length,supplies:s.supplies.length,
    brainSource:s.lastBrainSource,brainLatencyMs:s.brainLatencyMs,round:s.round,reconnected:restored}
  await host.leave();rooms.shift()
  await until(()=>rooms.every(r=>r.state.host===rooms[0].sessionId&&r.state.players.size===3),'host transfer')
  console.log(JSON.stringify({...report,hostTransferred:true},null,2))
}finally{await Promise.allSettled(rooms.map(r=>r.leave()))}
