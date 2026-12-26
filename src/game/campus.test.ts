import { strict as assert } from 'node:assert'
import test from 'node:test'
import { RouteFollower } from '../controls'
import { address, buildings, directory, grounds, WORLD } from './campus'
import { campusSupplies, DOORS, EXIT, roads, SPAWN, type Point, type Rect } from './map'
import { canStand, canWalk, distance, pathTo } from './navigation'
import { idle, Simulation, survivor } from './sim'
import { stages } from './mission'
import { Memory, policy } from './learning'
import { rescue } from '../../experiments/rescue'

const overlaps=(a:Rect,b:Rect)=>a.x<b.x+b.w&&a.y<b.y+b.h&&b.x<a.x+a.w&&b.y<a.y+a.h

test('Every campus code has a unique outdoor destination and distinct, unwalkable buildings',()=>{
  const all=new Set(directory.map(a=>a.code))
  assert.equal(all.size,directory.length)
  for(const [prefix,count] of Object.entries({A:29,H:36,C:5,E:6,G:11,P:8,F:8,Q:6})){
    for(let i=1;i<=count;i++)assert.ok(all.has(prefix+i),prefix+i)
  }
  for(const b of buildings){
    assert.ok(!canStand({x:b.x+b.w/2,y:b.y+b.h/2}),b.code)
    for(const other of [...buildings,...grounds,...roads])if(b!==other){
      assert.ok(!overlaps(b,other),b.code+' intersects '+JSON.stringify(other))
    }
  }
  assert.ok(directory.every(a=>a.x>=WORLD.x&&a.y>=WORLD.y&&a.x<WORLD.x+WORLD.w&&a.y<WORLD.y+WORLD.h))
})

test('Every address, supply and mission route is reachable with a closed service gate',()=>{
  const check=(from:Point,to:Point)=>{
    let p=from
    const route=pathTo(p,to,{})
    assert.ok(route.length,JSON.stringify(to))
    for(const next of route){assert.ok(canWalk(p,next,{}));p=next}
    assert.equal(p,to)
  }
  for(const goal of [...directory,...campusSupplies])check(SPAWN,goal)
  for(const [i,to] of [...stages,EXIT].entries())check(stages[i-1]??SPAWN,to)
})

test('The route follower steers through a gate and around the closed park at 30 and 60 fps',()=>{
  for(const rate of [30,60]){
    const s=new Simulation(12,true,'tour'),nav=new RouteFollower()
    for(const code of ['G3','A25','A12','H25','T','MP','A19','E2']){
      const goal=address(code)
      assert.ok(nav.plan(s,goal))
      for(let i=0;nav.path.length&&i<rate*200;i++)s.update(1/rate,nav.steer(s,{...idle(),sprint:true},1/rate))
      assert.ok(distance(s.player,goal)<.25,'stuck en route to '+code+' at '+rate+' fps')
    }
  }
})

test('Only the peaceful tour can visit an address directly and crossing F7 keeps it open',()=>{
  for(const mode of ['escape','campus','tour'] as const){
    const s=new Simulation(1,true,mode)
    assert.equal(s.act(s.player,'visit',undefined,'H31'),mode==='tour')
    assert.equal(s.act(s.player,'visit',undefined,'unknown'),false)
    Object.assign(s.player,EXIT);s.update(.2,idle())
    assert.equal(s.result,mode==='escape'?'won':'playing')
    if(mode==='tour'){assert.equal(s.zombies.length,0);assert.equal(s.use('flash'),false)}
  }
})

test('Rescue progress pauses when the team leaves and a teammate can complete a hold',()=>{
  const s=new Simulation(1,true,'campus');s.zombies.length=0
  const ally=survivor('2','Second',1);s.players.set(ally.id,ally)
  assert.equal(s.act(s.player,'activate'),false)
  Object.assign(s.player,{x:s.objective.x,y:s.objective.y})
  assert.ok(s.act(s.player,'activate'));assert.equal(s.act(s.player,'activate'),false)
  s.update(3,idle());const held=s.held
  Object.assign(s.player,SPAWN);s.update(15,idle());assert.equal(s.held,held)
  Object.assign(ally,{x:s.objective.x,y:s.objective.y});s.update(s.objective.seconds-3,idle())
  assert.equal(s.stage,1);assert.equal(s.armed,false);assert.equal(s.held,0)
})

test('Teammates share crates and doors, including obstruction and line-of-sight rules',()=>{
  const s=new Simulation(1,true,'campus');s.zombies.length=0
  const p=survivor('ally','Teammate',1);s.players.set(p.id,p)
  Object.assign(p,s.supplies[0]);Object.assign(s.player,s.supplies[0])
  assert.equal(s.act(p,'loot'),true);assert.equal(s.player.stock.lure,3);assert.equal(p.stock.lure,4)
  assert.equal(s.act(s.player,'loot'),false)
  const door=DOORS[0];Object.assign(p,{x:36,y:55.7});Object.assign(s.player,{x:36,y:53.6})
  assert.equal(s.walk(p,s.player),false)
  assert.equal(s.act(p,'door',undefined,door.id),true)
  assert.equal(s.walk(p,s.player),true)
  s.player.y=54.5;assert.equal(s.interact(p),false)
  s.player.y=53.6;assert.equal(s.interact(p),true)
  assert.equal(s.learning.obstacles[door.id],2)
})

test('Downed players cannot act, self-revive or move. A living teammate can revive nearby.',()=>{
  const s=new Simulation();const ally=survivor('ally','Teammate',1)
  s.players.set(ally.id,ally);s.zombies.length=0
  const p=s.player;p.hp=0;p.downed=true;ally.x+=5
  assert.equal(s.act(p,'medkit'),false);assert.equal(s.act(p,'revive',undefined,p.id),false)
  assert.equal(s.act(ally,'revive',undefined,p.id),false)
  s.update(1,{x:1,y:0,sprint:true});assert.equal(p.x,SPAWN.x);assert.equal(s.result,'playing')
  ally.x=p.x+1;assert.equal(s.context(ally)?.action,'revive')
  assert.ok(s.act(ally,'revive',undefined,p.id));assert.equal(p.hp,45);assert.equal(p.downed,false)
  ally.downed=p.downed=true;s.update(.1,idle());assert.equal(s.result,'lost')
})

test('Adaptive patrols follow repeated routes and switch as the squad changes lanes',()=>{
  const m=new Memory(true)
  assert.equal(m.crossing('west'),undefined);assert.equal(m.crossing('west'),'west')
  m.crossing('east');assert.equal(m.crossing('east'),'east')
  for(let i=0;i<4;i++)m.finishLure(false)
  assert.equal(policy({event:'lure',repeated:m.misses,seed:1,intensity:1}).investigate,false)
  m.finishLure(true);assert.equal(m.misses,2)
  const fixed=new Memory(false);fixed.finishLure(false);fixed.crossing('east')
  assert.equal(fixed.crossing('east'),undefined);assert.equal(fixed.misses,0)
  assert.equal(new Memory(true).misses,0)
})

test('Seeded rescue uses the real movement, supplies, combat and all fourteen beacons',()=>{
  const trial=rescue(1,true)
  assert.equal(trial.result,'won');assert.equal(trial.objectives,stages.length)
  assert.ok(trial.seconds>=600&&trial.seconds<900)
  assert.ok(trial.loot>0&&trial.heals>0&&trial.flash>0&&trial.lure>0)
})
