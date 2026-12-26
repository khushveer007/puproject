import { Simulation, idle } from '../src/game/sim'
import { RouteFollower } from '../src/controls'
import { distance, canStand } from '../src/game/navigation'
import { stages } from '../src/game/mission'

/** Use the same map path and contextual interactions as the player. Each
 * action has a delay to avoid throwing every item in one frame. */
export function rescue(seed:number,adaptive:boolean,sprint=true,defend=true,debug=false){
  const s=new Simulation(seed,adaptive,'campus'),nav=new RouteFollower()
  let lastStage=-1,flash=0,lure=0,heals=0,nextUse=0,nextCheck=0
  const checkpoints:number[]=[]
  const injured:number[]=[]
  let lastHP=s.player.hp,lastProgress=0
  const dt=1/30
  while(s.result==='playing'&&s.time<1200){
    const p=s.player
    if(lastStage!==s.stage){
      if(debug)console.log('stage',s.stage,s.objective.code,Math.round(s.time),p.hp,p.stock)
      if(lastStage>=0)checkpoints.push(Math.round(s.time))
      lastStage=s.stage;lastProgress=s.time
      if(!nav.plan(s,s.objective))throw Error('No route to '+s.objective.code)
    }
    if(s.time-lastProgress>150)throw Error('Stalled at '+s.objective.code+' '+JSON.stringify([p.x,p.y,nav.path[0],s.held]))
    if(p.hp<lastHP)injured.push(s.stage)
    lastHP=p.hp
    const input=nav.steer(s,{...idle(),sprint},dt)
    if(s.atBeacon()&&!s.armed)s.act(p,'activate')
    else if(defend&&s.time>=nextUse){
      const danger=s.zombies.filter(z=>z.stun<=0&&z.state==='chase'&&s.walk(p,z)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
      if(p.hp<=55&&s.use('medkit')){heals++;nextUse=s.time+.25}
      else if(danger&&distance(p,danger)<2.6&&s.use('flash')){flash++;nextUse=s.time+.3}
      else if(danger&&s.armed&&distance(p,danger)<5&&distance(p,danger)>1.55&&!s.lures.length&&s.use('lure',{x:p.x+(danger.x-p.x)*5,y:p.y+(danger.y-p.y)*5})){lure++;nextUse=s.time+.3}
      else if(s.nearbySupply()>=0&&s.scavenge())nextUse=s.time+.25
    }
    s.update(dt,input)
    if(s.time>nextCheck){
      if(!canStand(p,s.doors)||!s.zombies.every(z=>canStand(z,s.doors)))throw Error('Collision at '+s.time)
      nextCheck=s.time+.2
    }
  }
  return {seed,adaptive,sprint,defend,result:s.result,seconds:Math.round(s.time*10)/10,objectives:s.stage,total:stages.length,health:s.player.hp,flash,lure,heals,loot:s.supplies.filter(a=>a.taken).length,checkpoints,injured,learning:s.learningSnapshot()}
}
