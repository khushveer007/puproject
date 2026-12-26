import { Room, type Client } from '@colyseus/core'
import { ArraySchema, MapSchema } from '@colyseus/schema'
import { SPAWN, type Point } from '../src/game/map'
import { Simulation, survivor, idle, type Action, type Survivor } from '../src/game/sim'
import { type Mode } from '../src/game/mission'
import { MatchState, PlayerState, SupplyState, ZombieState, LureState } from '../src/net/state'
import { requestBrain } from './brain'
import { ExperimentLog } from './experiment'

type Options={name?:string;seed?:number;mode?:Mode;privateRoom?:boolean;adaptive?:boolean}
const spawn=(slot:number)=>({x:SPAWN.x+(slot%2?1:-1),y:SPAWN.y+Math.floor(slot/2)*1.6})
function finite(n:unknown){return typeof n==='number'&&Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0}
function nickname(value:unknown,slot:number){
  const name=typeof value==='string'?value.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,18):''
  return name||'Player '+(slot+1)
}
const body=(p:{x:number;y:number;dx:number;dy:number})=>({x:p.x,y:p.y,dx:p.dx,dy:p.dy})

/** The room owns the same simulation as solo. Clients send intent only. */
export class AfterfallRoom extends Room<{state:MatchState}> {
  maxClients=4
  patchRate=50
  private sim!:Simulation
  private started=false
  private log!:ExperimentLog
  private inputAt=new Map<string,number>()
  private actedAt=new Map<string,number>()
  private readonly pending=new Set<Promise<void>>()

  override async onCreate(options:Options={}){
    if(options.privateRoom)await this.setPrivate(true)
    this.log=new ExperimentLog(this.roomId)
    const mode=options.mode==='campus'||options.mode==='tour'?options.mode:'escape'
    this.setState(new MatchState({
      seed:Number.isSafeInteger(options.seed)?options.seed!>>>0:1,mode,adaptive:options.adaptive!==false,
      phase:'playing',time:0,winner:'',stage:0,held:0,armed:false,lastBrainSource:'none',brainLatencyMs:0,
      host:'',round:0,players:new MapSchema(),zombies:new ArraySchema<InstanceType<typeof ZombieState>>(),supplies:new ArraySchema<InstanceType<typeof SupplyState>>(),
      lures:new ArraySchema<InstanceType<typeof LureState>>(),doors:new MapSchema<boolean>(),
    }))
    this.startRound()
    this.setSimulationInterval(delta=>this.tick(delta/1000),50)
    this.onMessage('input',(client,v)=>{
      const p=this.sim.players.get(client.sessionId)
      if(!p||!v||p.downed||!p.connected||this.sim.result!=='playing')return
      p.input={x:finite(v.x),y:finite(v.y),sprint:v.sprint===true}
      if(p.input.x||p.input.y)this.started=true
      this.inputAt.set(p.id,Date.now())
    })
    this.onMessage('action',(client,v)=>{
      const p=this.sim.players.get(client.sessionId)
      if(!p||!v||typeof v.type!=='string'||Date.now()-(this.actedAt.get(p.id)??0)<100)return
      const target:Point|undefined=v.target&&Number.isFinite(v.target.x)&&Number.isFinite(v.target.y)?{x:v.target.x,y:v.target.y}:undefined
      const targetId=typeof v.targetId==='string'?v.targetId:undefined
      if(!this.sim.act(p,v.type as Action,target,targetId))return
      this.started=true;this.actedAt.set(p.id,Date.now())
      this.record(v.type,{id:p.id,x:p.x,y:p.y,target,targetId})
      this.sync()
    })
    this.onMessage('restart',client=>{
      if(this.state.host!==client.sessionId||this.sim.result==='playing')return
      this.startRound()
    })
  }
  private startRound(){
    const s=this.state
    s.round++;s.lastBrainSource='none';s.brainLatencyMs=0
    const sim=this.sim=new Simulation(s.seed,s.adaptive,s.mode as Mode)
    sim.players.clear()
    for(const old of s.players.values()){
      const p=survivor(old.id,old.name,old.slot,spawn(old.slot))
      p.connected=old.connected;sim.players.set(p.id,p)
    }
    this.started=false;this.inputAt.clear();this.actedAt.clear()
    s.lures.clear();s.zombies.clear();s.supplies.clear()
    sim.zombies.forEach((z,i)=>s.zombies.push(new ZombieState({...body(z),id:'z'+i,state:z.state,stun:0})))
    sim.supplies.forEach(p=>s.supplies.push(new SupplyState({...p})))
    sim.onEvent=(type,info)=>this.record(type,info)
    sim.onDecision=(input,apply)=>{
      const task=requestBrain({roomId:this.roomId,...input}).then(response=>{
        if(this.sim!==sim||sim.result!=='playing')return
        apply(response)
        s.lastBrainSource=response.source;s.brainLatencyMs=response.latencyMs
        this.record('brain',{input,...response})
      })
      this.pending.add(task);void task.finally(()=>this.pending.delete(task))
    }
    this.record('start',{mode:s.mode,adaptive:s.adaptive});this.sync()
  }
  override onJoin(client:Client,options:Options={}){
    const id=client.sessionId,used=[...this.sim.players.values()].map(p=>p.slot)
    const slot=[0,1,2,3].find(n=>!used.includes(n))!
    const p=survivor(id,nickname(options.name,slot),slot,spawn(slot))
    if(!this.state.host)this.state.host=id
    this.sim.players.set(id,p)
    this.state.players.set(id,new PlayerState({id,name:p.name,slot,...body(p),connected:true,downed:false,hp:100,stamina:100,lures:3,flashes:2,medkits:1}))
    this.record('join',{id,slot});this.sync()
  }
  override onDrop(client:Client){
    const p=this.sim.players.get(client.sessionId)
    if(!p)return
    p.connected=false;p.input=idle();p.dx=p.dy=0
    this.record('drop',{id:p.id});this.sync()
    this.allowReconnection(client,20).catch(()=>{})
  }
  override onReconnect(client:Client){
    const p=this.sim.players.get(client.sessionId)
    if(!p)return
    p.connected=true;p.input=idle()
    this.record('reconnect',{id:p.id});this.sync()
  }
  override onLeave(client:Client){
    const id=client.sessionId
    this.sim.players.delete(id);this.state.players.delete(id);this.actedAt.delete(id);this.inputAt.delete(id)
    if(this.state.host===id)this.state.host=this.sim.players.keys().next().value??''
    this.record('leave',{id})
  }
  override async onDispose(){
    await Promise.allSettled(this.pending)
    this.record('end',{result:this.sim.result,elapsed:this.sim.time,memory:this.sim.learningSnapshot()})
    await this.log.flush()
  }
  private record(type:string,payload:Record<string,unknown>){
    this.log.record({roomId:this.roomId,at:Date.now(),seed:this.state.seed,type,payload:{...payload,round:this.state.round,t:this.sim.time}})
  }
  private tick(dt:number){
    if(!this.started||this.sim.result!=='playing'||!this.clients.length)return
    for(const p of this.sim.players.values())if(Date.now()-(this.inputAt.get(p.id)??0)>550)p.input=idle()
    this.sim.update(Math.max(0,Math.min(dt,.2)))
    this.sync()
    if(this.state.phase!=='playing'){
      this.record(this.state.phase,{winner:this.state.winner,memory:this.sim.learningSnapshot()})
    }
  }
  private syncPlayer(p:Survivor){
    const current=this.state.players.get(p.id)!
    Object.assign(current,body(p),{connected:p.connected,hp:p.hp,stamina:p.stamina,downed:p.downed,
      lures:p.stock.lure,flashes:p.stock.flash,medkits:p.stock.medkit})
  }
  private sync(){
    const {sim,state:s}=this
    s.phase=sim.result;s.winner=sim.winner;s.time=sim.time;s.stage=sim.stage;s.held=sim.held;s.armed=sim.armed
    for(const p of sim.players.values())this.syncPlayer(p)
    sim.zombies.forEach((z,i)=>Object.assign(s.zombies[i],body(z),{state:z.state,stun:z.stun}))
    sim.supplies.forEach((crate,i)=>{s.supplies[i].taken=crate.taken})
    for(const [id,open] of Object.entries(sim.doors))s.doors.set(id,open)
    while(s.lures.length>sim.lures.length)s.lures.pop()
    sim.lures.forEach(({x,y,life,priority},i)=>{
      if(!s.lures[i])s.lures.push(new LureState({x,y,life,priority}))
      else Object.assign(s.lures[i],{x,y,life,priority})
    })
  }
}
