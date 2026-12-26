import { Client, type Room } from '@colyseus/sdk'
import { Simulation, survivor, type Action, type Input, type Zombie } from '../game/sim'
import type { Mode } from '../game/mission'
import { MatchState } from './state'

type Status = 'connecting'|'connected'|'reconnecting'|'offline'|'ended'
export type SessionOptions={mode:Mode; name:string; code?:string; create?:boolean; adaptive:boolean}
export class MultiplayerSession {
  private readonly client:Client
  private room?:Room<any,MatchState>
  private closed=false
  private lastInput?:Input
  private lastSent=0
  status:Status='connecting'
  round=0
  constructor(private readonly onStatus:(status:Status,message?:string)=>void){
    const endpoint=new URLSearchParams(location.search).get('server')??
      (import.meta.env.DEV?location.protocol+'//'+location.hostname+':2567':location.origin)
    this.client=new Client(endpoint)
  }
  get connected(){return this.status==='connected'&&!!this.room}
  get code(){return this.room?.roomId??''}
  get host(){return !!this.room&&this.room.state.host===this.room.sessionId}
  private change(status:Status,message?:string){
    this.status=status
    if(!this.closed)this.onStatus(status,message)
  }
  async connect(options:SessionOptions,onState:(state:MatchState)=>void){
    this.change('connecting')
    try{
      const opts={mode:options.mode,name:options.name,privateRoom:!!options.create,adaptive:options.adaptive}
      const room=this.room=(options.code?await this.client.joinById(options.code,opts,MatchState):
        options.create?await this.client.create('afterfall',opts,MatchState):
        await this.client.joinOrCreate('afterfall',opts,MatchState)) as Room<any,MatchState>
      if(this.closed){void room.leave();return}
      Object.assign(room.reconnection,{enabled:true,minUptime:0,maxRetries:10,minDelay:250,maxDelay:2200})
      room.onStateChange(state=>{if(!this.closed&&state.players?.has(room.sessionId))onState(state)})
      room.onDrop(()=>this.change('reconnecting'))
      room.onReconnect(()=>{this.lastInput=undefined;this.change('connected')})
      room.onLeave(()=>this.change('ended','The room closed. Join again or return to solo.'))
      room.onError((_code,message)=>{if(!this.closed)this.onStatus(this.status,message)})
      this.change('connected')
      if(room.state.players?.has(room.sessionId))onState(room.state)
    }catch{
      this.change('offline',options.code?'Room unavailable. Check the code or ask the host if it’s full.':'Cannot reach the co-op server. Solo play is available.')
    }
  }
  sendInput(input:Input){
    if(!this.connected)return
    const now=performance.now(),last=this.lastInput
    if(last&&now-this.lastSent<180&&last.x===input.x&&last.y===input.y&&last.sprint===input.sprint)return
    if(now-this.lastSent<32&&(input.x||input.y))return
    this.room!.send('input',input);this.lastInput={...input};this.lastSent=now
  }
  sendAction(type:Action,target?:{x:number;y:number},targetId?:string){
    if(this.connected)this.room!.send('action',{type,target,targetId})
  }
  restart(){if(this.connected&&this.host)this.room!.send('restart',{})}
  applyState(sim:Simulation,s:MatchState){
    this.round=s.round
    sim.players.clear()
    for(const remote of s.players.values()){
      const p=survivor(remote.id,remote.name,remote.slot,remote)
      Object.assign(p,{dx:remote.dx,dy:remote.dy,hp:remote.hp,stamina:remote.stamina,downed:remote.downed,
        connected:remote.connected,stock:{lure:remote.lures,flash:remote.flashes,medkit:remote.medkits}})
      sim.players.set(p.id,p)
      if(p.id===this.room!.sessionId)sim.player=p
    }
    sim.zombies=[...s.zombies].map(z=>({x:z.x,y:z.y,dx:z.dx,dy:z.dy,state:z.state as Zombie['state'],
      stun:z.stun,home:{x:z.x,y:z.y},target:{x:z.x,y:z.y},path:[],patience:1,speed:2.3}))
    sim.supplies=[...s.supplies].map(p=>({x:p.x,y:p.y,taken:p.taken}))
    sim.lures=[...s.lures].map(l=>({x:l.x,y:l.y,life:l.life,priority:l.priority,heard:false,found:false}))
    for(const [id,open] of s.doors)sim.doors[id]=open
    sim.stage=s.stage;sim.held=s.held;sim.armed=s.armed;sim.winner=s.winner;sim.time=s.time
    sim.result=s.phase==='won'?'won':s.phase==='lost'?'lost':'playing'
  }
  close(){this.closed=true;void this.room?.leave()}
}
