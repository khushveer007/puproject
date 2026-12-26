import { address } from './campus'
import { DOORS, EXIT, EXIT_RADIUS, GATE_LEAF_Y, GATE_X, SPAWN, SUPPLIES, ZOMBIES, campusSupplies, type Door, type Point } from './map'
import { canStand, canWalk, distance, free, insideGate, pathTo, type Doors } from './navigation'
import { BEACON_RADIUS, extraction, stages, type Mode } from './mission'
import { Memory, policy, type Decision, type Lure, type Signal } from './learning'
export { canStand, canWalk, pathTo } from './navigation'
export type { LearningMemory } from './learning'
export type Input = Point & { sprint: boolean }
export type Item = 'lure' | 'flash' | 'medkit'
export type Action = Item | 'revive' | 'loot' | 'door' | 'activate' | 'visit'
type Body = Point & { dx: number; dy: number }
export type Zombie = Body & {
  state: 'roam' | 'investigate' | 'chase'
  stun: number; home: Point; target: Point; path: Point[]; patience: number; speed: number
}
const STEP = 1/60
export const LURE_RANGE=12, LURE_DURATION=8, FLASH_RANGE=5, FLASH_DURATION=3, MEDKIT_HEAL=55
export const idle=():Input=>({x:0,y:0,sprint:false})
export function survivor(id:string,name:string,slot:number,p:Point=SPAWN) {
  return {id,name,slot,x:p.x,y:p.y,dx:0,dy:0,hp:100,stamina:100,downed:false,connected:true,
    stock:{lure:3,flash:2,medkit:1}, input:idle(), facing:{x:0,y:-1}, sprinting:false,
    exhausted:false, regenDelay:0, invulnerable:0}
}
export type Survivor=ReturnType<typeof survivor>
function move(body:Body,dx:number,dy:number,doors:Doors){
  const {x,y}=body
  if(free(x+dx*STEP,y,doors))body.x+=dx*STEP
  if(free(body.x,y+dy*STEP,doors))body.y+=dy*STEP
  body.dx=(body.x-x)/STEP;body.dy=(body.y-y)/STEP
}
export class Simulation {
  player=survivor('self','Survivor',0)
  players=new Map([[this.player.id,this.player]])
  get stock(){return this.player.stock}
  get teammates(){return [...this.players.values()].filter(p=>p!==this.player)}
  zombies: Zombie[]
  lures:Lure[]=[]
  supplies:{x:number;y:number;taken:boolean}[]
  doors:Doors=Object.fromEntries(DOORS.map(d=>[d.id,false]))
  readonly learning:Memory
  time=0
  result:'playing'|'won'|'lost'='playing'
  winner=''
  stage=0
  armed=false
  held=0
  private accumulated=0
  private nextPatrol=0
  private nextRecovery=0
  private nextPulse=0
  private randomState:number
  private patrol?:Point
  private patrolUntil=0
  private patrolKind:Signal['event']='route'
  private patrolSerial=0
  onDecision?:(signal:Signal,apply:(d:Decision)=>void)=>void
  onEvent?:(name:string,detail:Record<string,unknown>)=>void

  constructor(readonly seed=1, readonly adaptive=false, readonly mode:Mode='escape'){
    this.randomState=seed
    this.learning=new Memory(adaptive)
    this.supplies=(mode==='escape'?SUPPLIES:mode==='tour'?[]:campusSupplies).map(p=>({...p,taken:false}))
    this.zombies=mode==='tour'?[]:ZOMBIES.map(p=>this.zombie(p))
  }
  private zombie(home:Point):Zombie {
    return {...home,dx:0,dy:0,state:'roam',stun:0,home,target:home,path:[],patience:0,speed:2.15+this.random()*.65}
  }
  private random(){
    this.randomState=(Math.imul(this.randomState,1664525)+1013904223)>>>0
    return this.randomState/4294967296
  }
  get objective(){return this.mode==='campus'?(stages[this.stage]??extraction):extraction}
  get hasBeacon(){return this.mode==='campus' && this.stage<stages.length}
  learningSnapshot(){return this.learning.snapshot()}
  route(from:Point,to:Point){return pathTo(from,to,this.doors)}
  walk(a:Point,b:Point){return canWalk(a,b,this.doors)}
  private decide(event:Signal['event'],repeated:number,apply:(d:Decision)=>void){
    const input={event,repeated,intensity:1,seed:this.seed}
    if(this.onDecision)this.onDecision(input,apply)
    else apply(policy(input))
  }
  private respond(event:'route'|'obstacle',repeated:number,target:Point){
    const serial=++this.patrolSerial
    this.decide(event,repeated,d=>{
      if(serial!==this.patrolSerial||!this.adaptive||!d.investigate||!repeated)return
      this.patrol=target;this.patrolUntil=this.time+6+8*d.priority;this.patrolKind=event
      for(const z of this.zombies)if(z.state==='roam'&&distance(z,target)<22)z.patience=0
    })
  }
  nearbyDoor(p=this.player):Door|undefined{
    return DOORS.find(d=>distance(p,{x:d.x+d.w/2,y:d.y+d.h/2})<=2.4)
  }
  interact(p=this.player){
    const d=this.nearbyDoor(p)
    if(!d||!this.canAct(p))return false
    if(this.doors[d.id]&&[...this.players.values(),...this.zombies].some(body=>insideGate(body,d.id)))return false
    this.doors[d.id]=!this.doors[d.id]
    const count=this.learning.door(d.id)
    this.respond('obstacle',count,{x:d.x+d.w/2,y:d.y+(p.y>d.y?1.5:-1.5)})
    return true
  }
  private canAct(p:Survivor){return this.result==='playing'&&p.connected&&!p.downed}
  nearbySupply(p=this.player){
    if(!this.canAct(p))return -1
    return this.supplies.findIndex(s=>!s.taken&&distance(p,s)<=2.2&&this.walk(p,s))
  }
  scavenge(p=this.player){
    const index=this.nearbySupply(p)
    if(index<0)return false
    this.supplies[index].taken=true
    p.stock.lure++;p.stock.flash++;p.stock.medkit++
    return true
  }
  nearbyAlly(p=this.player){
    if(!this.canAct(p))return
    for(const ally of this.players.values()){
      if(ally!==p&&ally.downed&&ally.connected&&distance(p,ally)<=2.4&&this.walk(p,ally))return ally
    }
  }
  atBeacon(p=this.player){return this.hasBeacon&&this.canAct(p)&&distance(p,this.objective)<=BEACON_RADIUS&&this.walk(p,this.objective)}
  context(p=this.player):{action:Action;label:string;targetId?:string}|undefined{
    if(!this.canAct(p))return
    const ally=this.nearbyAlly(p)
    if(ally)return {action:'revive',label:'Revive '+ally.name,targetId:ally.id}
    if(this.atBeacon(p)&&!this.armed)return {action:'activate',label:this.objective.action}
    const door=this.nearbyDoor(p)
    if(door)return {action:'door',label:(this.doors[door.id]?'Close':'Open')+' park gate',targetId:door.id}
    if(this.nearbySupply(p)>=0)return {action:'loot',label:'Scavenge'}
  }
  act(p:Survivor,type:Action,target?:Point,targetId?:string){
    if(!this.canAct(p))return false
    switch(type){
      case 'revive':{
        const ally=this.nearbyAlly(p)
        if(!ally||ally.id!==targetId)return false
        ally.downed=false;ally.hp=45;ally.invulnerable=3
        return true
      }
      case 'visit':{
        if(this.mode!=='tour'||!targetId)return false
        const a=address(targetId)
        if(!a||!canStand(a,this.doors))return false
        p.x=a.x;p.y=a.y;p.dx=p.dy=0;p.input=idle();return true
      }
      case 'activate':
        if(!this.atBeacon(p)||this.armed)return false
        this.armed=true;this.nextPulse=this.time+6
        this.deployPatrol(this.objective,3,8)
        return true
      case 'loot':return this.scavenge(p)
      case 'door':return this.nearbyDoor(p)?.id===targetId&&this.interact(p)
      case 'lure':case 'flash':case 'medkit':return this.use(type,target,p)
      default:return false
    }
  }
  use(item:Item,target?:Point,p=this.player){
    if(!this.canAct(p)||!p.stock[item]||this.mode==='tour')return false
    switch(item){
      case 'lure':{
        const dx=target?target.x-p.x:p.facing.x,dy=target?target.y-p.y:p.facing.y
        const len=Math.hypot(dx,dy)
        if(!Number.isFinite(len))return false
        let dest:Point=p
        for(let d=target?Math.min(LURE_RANGE,len):LURE_RANGE;d>0&&len>0;d-=.25){
          const point={x:p.x+dx*d/len,y:p.y+dy*d/len}
          if(this.walk(p,point)){dest=point;break}
        }
        const sound={x:dest.x,y:dest.y,life:LURE_DURATION,priority:0,heard:false,found:false}
        this.lures.push(sound)
        this.decide('lure',this.learning.misses,d=>{sound.priority=d.investigate?d.priority:0})
        break
      }
      case 'flash':
        for(const z of this.zombies)if(distance(z,p)<=FLASH_RANGE&&this.walk(z,p)){
          z.stun=FLASH_DURATION;z.dx=z.dy=0
        }
        break
      case 'medkit':
        if(p.hp>=100)return false
        p.hp=Math.min(100,p.hp+MEDKIT_HEAL)
        break
    }
    p.stock[item]--
    return true
  }
  update(dt:number,input?:Input){
    if(dt<=0||!Number.isFinite(dt)||this.result!=='playing')return
    if(input)this.player.input=input
    this.accumulated+=dt
    while(this.accumulated+1e-10>=STEP&&this.result==='playing'){
      this.accumulated-=STEP;this.tick()
    }
  }
  private movePlayer(p:Survivor){
    p.invulnerable-=STEP
    if(!p.connected||p.downed){p.dx=p.dy=0;return}
    const {input}=p, length=Math.hypot(input.x,input.y), previousY=p.y
    p.sprinting=input.sprint&&length>0&&!p.exhausted
    const speed=(p.sprinting?5.4:3.2)/Math.max(1,length)
    move(p,input.x*speed,input.y*speed,this.doors)
    if(previousY>GATE_LEAF_Y&&p.y<=GATE_LEAF_Y&&Math.abs(p.x-GATE_X)<9){
      const lane=p.x<GATE_X?'west':'east'
      const preference=this.learning.crossing(lane)
      this.onEvent?.('crossing',{id:p.id,lane,preference})
      this.respond('route',preference?this.learning.routeCounts[preference]-1:0,{x:preference==='west'?31.5:40.5,y:75.8})
    }
    if(length)p.facing={x:input.x,y:input.y}
    if(p.sprinting&&(p.dx||p.dy)&&this.mode!=='tour'){
      p.stamina=Math.max(0,p.stamina-22*STEP);p.regenDelay=.8
      if(p.stamina<=0)p.exhausted=true
    }else{
      p.regenDelay-=STEP
      if(p.regenDelay<=0)p.stamina=Math.min(100,p.stamina+16*STEP)
      if(p.stamina>=25)p.exhausted=false
    }
  }
  private tick(){
    this.time+=STEP
    let hold=false,active=false,connected=false
    for(const p of this.players.values()){
      this.movePlayer(p)
      if(!p.connected)continue
      connected=true
      if(p.downed)continue
      active=true
      if(this.mode!=='tour'&&!this.hasBeacon&&distance(p,EXIT)<=EXIT_RADIUS){
        this.result='won';this.winner=p.id;return
      }
      if(this.armed&&this.atBeacon(p))hold=true
    }
    if(!connected||this.mode==='tour')return
    if(!active){this.result='lost';return}
    if(this.learning.misses&&this.time>=this.nextRecovery){this.learning.misses--;this.nextRecovery=this.time+45}
    if(hold){
      this.held+=STEP
      // A powered transmitter sends a short pulse halfway through a long
      // defence. Moving away pauses the hold, so a teammate can take over.
      if(this.time>=this.nextPulse&&this.held>=this.objective.seconds/2){
        this.nextPulse=Infinity
        for(const z of this.zombies)if(distance(z,this.objective)<8&&this.walk(z,this.objective))z.stun=3
      }
      if(this.held+1e-8>=this.objective.seconds){
        this.onEvent?.('objective',{stage:this.stage,code:this.objective.code,time:this.time})
        this.armed=false;this.held=0;this.stage++
        for(const p of this.players.values())if(!p.downed){
          p.hp=Math.min(100,p.hp+40)
          p.stock.lure=Math.min(5,p.stock.lure+1);p.stock.flash=Math.min(4,p.stock.flash+2)
          p.stock.medkit=Math.min(3,p.stock.medkit+1)
        }
        this.deployPatrol(this.objective,4,10)
      }
    }
    if(this.mode==='campus'&&this.time>=this.nextPatrol){
      this.nextPatrol=this.time+6
      for(const p of this.players.values()){
        if(!p.connected||p.downed)continue
        if(!this.zombies.some(z=>distance(p,z)<25)){
          const len=Math.max(.01,Math.hypot(p.facing.x,p.facing.y))
          this.deployPatrol({x:p.x+22*p.facing.x/len,y:p.y+22*p.facing.y/len},2,5)
        }
      }
    }
    for(let i=this.lures.length-1;i>=0;i--){
      const lure=this.lures[i]
      lure.life-=STEP
      if(lure.life<=1e-10){
        if(lure.heard){this.learning.finishLure(lure.found);this.nextRecovery=this.time+45}
        this.onEvent?.('lure-result',{heard:lure.heard,found:lure.found,priority:lure.priority})
        this.lures.splice(i,1)
      }
    }
    for(const z of this.zombies)this.advanceZombie(z)
    for(const p of this.players.values())if(p.connected&&!p.downed)return
    this.result='lost'
  }
  /** Recycle distant idle enemies only. Never move an enemy out of view of a
   * teammate or create a second horde when the squad spreads across campus. */
  private deployPatrol(point:Point,count:number,radius:number){
    const people=[...this.players.values()]
    const away=(p:Point,r:number)=>people.every(a=>distance(p,a)>r)
    for(let i=0;i<this.zombies.length&&count>0;i++){
      const z=this.zombies[i]
      if(!away(z,44)||z.state!=='roam'||z.stun)continue
      for(let k=0;k<16;k++){
        const a=this.random()*Math.PI*2,r=radius+this.random()*4
        const pos={x:point.x+Math.cos(a)*r,y:point.y+Math.sin(a)*r}
        if(!away(pos,8)||!canStand(pos,this.doors)||this.zombies.some(other=>distance(other,pos)<2))continue
        const fresh=this.zombie(pos)
        if(this.armed){
          fresh.target=point;fresh.path=this.route(pos,point);fresh.patience=12;fresh.state='chase'
        }
        this.zombies[i]=fresh;count--;break
      }
    }
  }
  private roam(z:Zombie){
    z.state='roam';z.patience=3+this.random()*4;z.path=[]
    if(this.patrol&&this.time<this.patrolUntil&&distance(z,this.patrol)<22){
      z.target=this.patrol;z.path=this.route(z,z.target);z.patience=6
      if(z.path.length){
        if(this.patrolKind==='route')this.learning.interceptions++
        else this.learning.obstacleChecks++
        return
      }
    }
    if(distance(z,z.home)>18)z.home={x:z.x,y:z.y}
    for(let i=0;i<8;i++){
      const goal={x:z.home.x+this.random()*10-5,y:z.home.y+this.random()*10-5}
      if(!canStand(goal,this.doors)||distance(z,goal)<1)continue
      z.target=goal;z.path=this.route(z,goal)
      if(z.path.length)return
    }
  }
  private advanceZombie(z:Zombie){
    if(z.stun>0){z.stun=z.stun<=STEP+1e-10?0:z.stun-STEP;return}
    let seen:Survivor|undefined,nearest=Infinity
    for(const p of this.players.values()){
      if(p.downed||!p.connected)continue
      const sight=z.state==='chase'?12:p.sprinting?9.5:6.5
      const d=distance(z,p)
      if(d<=sight&&d<nearest&&this.walk(z,p)){seen=p;nearest=d}
    }
    let sound:Lure|undefined
    for(let i=this.lures.length-1;i>=0;i--){
      const l=this.lures[i]
      if(l.priority>0&&distance(z,l)<=16*(.5+.5*l.priority)&&(!sound||sound.priority<l.priority))sound=l
      if(l.heard&&seen&&distance(seen,l)<3&&distance(z,l)<3)l.found=true
    }
    z.patience-=STEP
    if(sound&&nearest>=1.4){
      if(z.state!=='investigate'||z.target!==sound){
        this.learning.lureInvestigations++;sound.heard=true
        z.state='investigate';z.target=sound;z.path=this.route(z,sound)
      }
    }else if(seen){
      z.target={x:seen.x,y:seen.y};z.path=[z.target];z.state='chase';z.patience=2.5
    }else if(z.state==='investigate'||z.patience<=0)this.roam(z)
    const speed=z.state==='roam'?.8:z.state==='investigate'?2.35:z.speed
    let dx=0,dy=0
    const stop=z.state==='investigate'?.6:.4
    if(z.path.length&&distance(z,z.target)>stop){
      while(z.path.length>1&&this.walk(z,z.path[1]))z.path.shift()
      if(!this.walk(z,z.path[0]))z.path=this.route(z,z.target)
      const next=z.path[0]
      if(next){
        const scale=Math.min(1/STEP,speed/Math.max(.0001,distance(z,next)))
        dx=(next.x-z.x)*scale;dy=(next.y-z.y)*scale
      }
    }
    for(const other of this.zombies){
      if(other===z||Math.abs(z.x-other.x)>=.85||Math.abs(z.y-other.y)>=.85)continue
      const d=distance(z,other)
      if(d<=0||d>=.85)continue
      const push=(.85-d)*6/d
      dx+=(z.x-other.x)*push;dy+=(z.y-other.y)*push
    }
    const scale=speed/Math.max(speed,Math.hypot(dx,dy))
    move(z,dx*scale,dy*scale,this.doors)
    if(seen&&seen.invulnerable<=0&&distance(z,seen)<.85&&this.walk(z,seen)){
      seen.hp=Math.max(0,seen.hp-20);seen.invulnerable=1.3
      if(seen.hp<=0){seen.downed=true;seen.input=idle();this.onEvent?.('downed',{id:seen.id})}
    }
  }
}
