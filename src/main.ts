import Phaser from 'phaser'
import './style.css'
import { type Point } from './game/map'
import { Simulation, idle, type Item } from './game/sim'
import { distance } from './game/navigation'
import { currentArea, modes, stages, type Mode } from './game/mission'
import { type Address } from './game/campus'
import { Atlas } from './game/atlas'
import { WorldView, allyColors } from './art/world'
import { drawPortrait } from './art/actors'
import { drawItem } from './art/items'
import { radar } from './game/radar'
import { GameAudio } from './game/audio'
import { MultiplayerSession, type SessionOptions } from './net/client'
import { Controls, RouteFollower } from './controls'

const get=<E extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<E>(selector)!
const brush=(selector:string)=>get<HTMLCanvasElement>(selector).getContext('2d')!
const modal=get<HTMLDialogElement>('#modal')
const items:Item[]=['lure','flash','medkit']
const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('.item'))
const audio=new GameAudio()
const time=(seconds:number)=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>n.toString().padStart(2,'0')).join(':')
const query=new URLSearchParams(location.search)
const requested=query.get('mode')
const initialMode:Mode=requested==='escape'||requested==='tour'?requested:'campus'
const adaptive=get<HTMLInputElement>('#adaptive')
adaptive.checked=query.get('adaptive')!=='0'
const nameInput=get<HTMLInputElement>('#player-name')
nameInput.value=(query.get('name')??'').slice(0,18)
function text(el:Element,value:string){if(el.textContent!==value)el.textContent=value}
function show(el:HTMLElement,value:boolean){if(el.hidden===value)el.hidden=!value}
const titles={pause:'Paused',help:'Controls',map:'Campus map',won:'Extracted',lost:'Overrun',modes:'Play modes',team:'Co-op room'}
type View=keyof typeof titles

class Campus extends Phaser.Scene {
  private sim=new Simulation(1,adaptive.checked,initialMode)
  private world!:WorldView
  private board!:Phaser.Textures.CanvasTexture
  private atlas!:Atlas
  private controls!:Controls
  private navigation=new RouteFollower()
  private started=false
  private muted=false
  private noticeTime=0
  private lastHud=-1
  private lastStage=0
  private lastHealth=100
  private chased=false
  private network?:MultiplayerSession
  private partyKey=''
  private lastDirection?:Point

  create(){
    this.world=new WorldView()
    const {width,height}=this.scale
    this.board=this.textures.createCanvas('field',width,height)!
    const field=this.add.image(0,0,'field').setOrigin(0,0)
    this.scale.on('resize',({width,height}:Phaser.Structs.Size)=>{
      this.board.setSize(width,height);field.setSizeToFrame()
      this.world.draw(this.board.context,this.sim,0)
    })
    drawPortrait(brush('#portrait'))
    items.forEach((item,i)=>drawItem(buttons[i].querySelector('canvas')!.getContext('2d')!,item))
    this.controls=new Controls(this.game.canvas,modal,()=>audio.unlock(),(a,k)=>this.command(a,k),point=>{
      this.walkTo(this.world.toWorld(point.x,point.y))
    },()=>{
      this.controls.clear();this.network?.sendInput(idle())
      if(this.started&&!modal.open&&this.sim.result==='playing')this.open('pause')
    })
    this.atlas=new Atlas((a,jump)=>this.travel(a,jump))
    get('#join-form').addEventListener('submit',e=>{
      e.preventDefault()
      const code=get<HTMLInputElement>('#join-code').value.trim()
      if(code)this.connect({code})
    })
    for(const b of document.querySelectorAll<HTMLButtonElement>('[data-mode]')){
      b.addEventListener('click',()=>this.solo(b.dataset.mode as Mode))
    }
    this.hud();this.world.draw(this.board.context,this.sim,0);get('#loading').hidden=true
    if(query.get('multiplayer')==='1'||query.get('room'))this.connect({code:query.get('room')??undefined})
    else if(initialMode==='tour'&&query.get('place')){
      const entry=query.get('place')!.toUpperCase()
      this.sim.act(this.sim.player,'visit',undefined,entry);this.hud()
    }
  }
  private connect(options:Partial<SessionOptions>){
    if(this.network?.status==='connecting')return
    this.network?.close();this.navigation.clear();this.controls.clear()
    const net=this.network=new MultiplayerSession((status,message)=>{
      const line=message??({connecting:'Connecting…',connected:'Room connected',reconnecting:'Connection lost. Rejoining…',offline:'Room unavailable',ended:'Room closed'})[status]
      text(get('#connection'),line);this.notice(line)
      if(status==='offline'||status==='ended'){
        this.network=undefined;this.reset(new Simulation(1,adaptive.checked,this.sim.mode));this.open('team')
      }else if(status==='connected'){
        this.close();this.partyKey=''
      }
      get<HTMLButtonElement>('[data-command="create-room"]').disabled=status==='connecting'
      get<HTMLButtonElement>('#join-form [type="submit"]').disabled=status==='connecting'
    })
    void net.connect({mode:this.sim.mode,name:nameInput.value,adaptive:this.sim.adaptive,...options},s=>{
      if(net!==this.network)return
      if(s.round!==net.round){
        const first=net.round===0
        this.reset(new Simulation(s.seed,s.adaptive,s.mode as Mode));this.lastStage=s.stage
        if(!first)this.notice('New round started')
      }
      net.applyState(this.sim,s);this.started=s.time>0
      this.hud()
      if(modal.open&&modal.dataset.view==='map')this.atlas.refresh()
      if(this.sim.result!=='playing'&&modal.dataset.view!==this.sim.result)this.open(this.sim.result)
    })
  }
  private reset(sim:Simulation){
    this.sim=sim;this.started=this.chased=this.controls.sprinting=false
    this.navigation.clear();this.atlas.pin=this.world.pin=this.world.target=undefined
    this.world.flashTime=this.world.hurtTime=0;this.world.guidance=[];this.lastDirection=undefined
    this.noticeTime=0;this.lastHud=-1;this.lastHealth=100;this.lastStage=0;this.partyKey=''
    get('#run').setAttribute('aria-pressed','false')
    adaptive.checked=sim.adaptive;this.close();this.hud()
  }
  private solo(mode:Mode){
    this.network?.close();this.network=undefined
    const url=new URL(location.href)
    for(const key of ['multiplayer','room','place'])url.searchParams.delete(key)
    url.searchParams.set('mode',mode);url.searchParams.set('adaptive',adaptive.checked?'1':'0')
    history.replaceState(null,'',url);this.reset(new Simulation(1,adaptive.checked,mode))
  }
  private walkTo(point:Point){
    if(this.sim.player.downed)return
    if(!this.navigation.plan(this.sim,point)){this.notice('Path blocked');return}
    this.world.target=point;this.started=true
  }
  private travel(a:Address|undefined,jump:boolean){
    this.close();this.navigation.clear()
    if(jump&&a){
      this.atlas.pin=undefined
      if(this.network)this.network.sendAction('visit',undefined,a.code)
      else this.sim.act(this.sim.player,'visit',undefined,a.code)
      this.notice(a.code+' · '+a.name);this.hud();return
    }
    this.walkTo(a??this.sim.objective);this.hud()
  }
  private notice(message:string){
    this.noticeTime=2.8;text(get('#notice'),message);show(get('#notice'),true)
  }
  private async invite(){
    if(!this.network?.connected)return
    const url=new URL(location.href)
    for(const key of ['name','place','multiplayer'])url.searchParams.delete(key)
    url.searchParams.set('room',this.network.code);url.searchParams.set('mode',this.sim.mode)
    try{await navigator.clipboard.writeText(url.href);text(get('#connection'),'Invite link copied')}
    catch{text(get('#connection'),'Share the room code above.')}
  }
  private command(action:string,keyboard=false){
    if(action==='zoom'){
      if(!modal.open){
        this.world.overview=wideView=!wideView
        const next=size();this.scale.resize(next.width,next.height)
        get('#wide-view').setAttribute('aria-pressed',String(wideView))
        text(get('#wide-view span'),wideView?'Close view':'Wide view')
      }
      return
    }
    if(action==='sound'){
      this.muted=!this.muted;audio.setMuted(this.muted)
      if(!this.muted){audio.unlock();audio.play('select')}
      const label=this.muted?'Unmute sound':'Mute sound'
      get('#volume').setAttribute('aria-label',label);get('#volume').title=label+' (V)'
      get('#volume use').setAttribute('href',this.muted?'#silent':'#sound');return
    }
    if(action==='reset'){
      if(this.network)this.network.restart()
      else this.reset(new Simulation(this.sim.seed,this.sim.adaptive,this.sim.mode))
      return
    }
    if(action==='invite'){void this.invite();return}
    if(action==='leave'){this.solo(this.sim.mode);return}
    if(action==='create-room'){this.connect({create:true});return}
    if(action==='modes'){this.open('modes');return}
    if(action==='close'||(modal.open&&(action==='pause'||action===modal.dataset.view))){
      if(this.sim.result==='playing')this.close()
      else this.open(this.sim.result)
      return
    }
    if(this.sim.result!=='playing')return
    if(action==='pause'||action==='help'||action==='map'||action==='team'){this.open(action);return}
    if(modal.open||this.sim.player.downed)return
    if(action==='run'){
      this.controls.sprinting=!this.controls.sprinting
      get('#run').setAttribute('aria-pressed',String(this.controls.sprinting));return
    }
    if(action==='loot'){
      const context=this.sim.context()
      if(!context){this.notice('Move closer to a beacon, teammate, crate or gate');return}
      const {action:type,targetId}=context
      if(this.network)this.network.sendAction(type,undefined,targetId)
      else if(!this.sim.act(this.sim.player,type,undefined,targetId)){this.notice('Gate obstructed');return}
      this.started=true;audio.play('loot')
      this.notice(type==='loot'?'Supplies collected  ·  +1 each':type==='activate'?'Stay in the gold circle':context.label)
      if(type==='door')this.lastDirection=undefined
    }
    const item=items.find(i=>i===action)
    if(item&&this.sim.mode!=='tour'){
      const aim=this.controls.aim,target=aim&&keyboard?this.world.toWorld(aim.x,aim.y):undefined
      if(!this.sim.stock[item]||(item==='medkit'&&this.sim.player.hp>=100)){
        this.notice(this.sim.stock[item]?'Health already full':'Out of supplies');return
      }
      if(this.network)this.network.sendAction(item,target)
      else if(!this.sim.use(item,target))return
      this.started=true
      if(item==='flash')this.world.flashTime=.32
      audio.play(item);this.notice({lure:'Noise lure deployed',flash:'Flashbang used',medkit:'Health restored'}[item])
      const btn=buttons[items.indexOf(item)];btn.classList.add('used');window.setTimeout(()=>btn.classList.remove('used'),220)
    }
    this.hud()
  }
  private open(view:View){
    const s=this.sim,net=this.network,ended=view==='won'||view==='lost'
    this.controls.clear();net?.sendInput(idle());audio.setPaused(!ended);modal.dataset.view=view
    text(get('#title'),view==='pause'&&net?'Room menu':titles[view])
    text(get('#eyebrow'),ended?'Afterfall  /  Parul University':view==='map'?'Parul University  /  Outdoors':'Afterfall  /  '+modes[s.mode])
    show(get('#outcome'),ended);show(get('.dialog-header button'),!ended)
    for(const key of ['pause','help','map','modes','team'])show(get('#'+key+'-view'),view===key)
    show(get('#go'),!ended);show(get('#show-map'),view==='pause');show(get('#show-help'),view==='pause')
    show(get('#change-mode'),view==='pause'||ended)
    show(get('#reset'),net?ended&&net.host:view==='pause'||ended)
    text(get('#go'),view==='modes'||view==='team'?'Back':'Resume')
    if(view==='pause')text(get('#pause-view p'),net?'Co-op stays live. Close the menu to return to your team.':s.mode==='tour'?'Explore the grounds. Open the map to visit another place.':s.hasBeacon?'Follow the gold marker to '+s.objective.name+'. Interact there and stay in the marked circle.':'Reach the green extraction point at Greenzee Food Court.')
    if(view==='modes'){
      for(const b of document.querySelectorAll<HTMLButtonElement>('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===s.mode))
      text(get('#mode-note'),net?'Choosing a mode leaves this room and starts a solo run.':'Choosing a mode starts a new solo run.')
    }
    if(view==='team'){
      show(get('#join-form'),!net?.code);show(get('#joined'),!!net?.code)
      text(get('#team-intro'),modes[s.mode]+' · Up to four players. Creating or joining a room starts a separate run.')
      text(get('#room-code'),net?.code??'')
      if(net?.connected)text(get('#connection'),'Connected · '+s.players.size+' of 4 players')
      this.partyKey='';this.party()
    }
    if(ended){
      text(get('#outcome p'),(view==='won'?(s.mode==='campus'?'You secured all 14 sites and reached Greenzee.':'You reached the food court and escaped the campus.'):'The swarm caught you. Use a flashbang to break a chase.')+(net&&!net.host?' Waiting for the host to restart.':''))
      const stats=[time(s.time),String(s.supplies.filter(a=>a.taken).length),String(Math.ceil(s.player.hp))]
      document.querySelectorAll('.results strong').forEach((el,i)=>text(el,stats[i]))
    }
    if(!modal.open)modal.showModal()
    if(view==='map')this.atlas.open(s)
    get(ended?(net&&!net.host?'#change-mode':'#reset'):'#go').focus({preventScroll:true})
    modal.scrollTop=0
  }
  private close(){
    modal.close();delete modal.dataset.view;this.controls.clear();audio.setPaused(false)
    this.world.pin=this.atlas.pin;this.lastDirection=undefined;this.hud()
  }
  private party(){
    const net=this.network,group=get('#party')
    show(group,!!net?.code)
    if(!net?.code)return
    const mates=[...this.sim.players.values()].sort((a,b)=>a.slot-b.slot)
    const key=net.status+mates.map(a=>[a.id,a.hp,a.connected,a.downed].join('-')).join(',')
    if(this.partyKey===key)return
    this.partyKey=key;group.replaceChildren();get('#team-list').replaceChildren()
    const code=document.createElement('button');code.dataset.command='team';code.className='panel'
    code.textContent=net.connected?'Room '+net.code+' · '+mates.length+'/4':'Reconnecting…';group.append(code)
    for(const a of mates){
      const row=document.createElement('div'),label=document.createElement('span'),status=document.createElement('b')
      row.style.setProperty('--ally',a.downed?'#ff8b73':allyColors[a.slot]);label.textContent=a.name+(a===this.sim.player?' (you)':'')
      status.textContent=!a.connected?'Away':a.downed?'Down':a.hp+' HP';row.append(label,status)
      get('#team-list').append(row.cloneNode(true));if(a!==this.sim.player)group.append(row)
    }
    if(modal.dataset.view==='team'&&net.connected)text(get('#connection'),'Connected · '+mates.length+' of 4 players')
  }
  private hud(){
    const s=this.sim,p=s.player,goal=s.objective
    for(const key of ['hp','stamina'] as const){
      text(get('#'+key),String(Math.ceil(p[key])));get('#'+key+'-bar').style.transform='scaleX('+p[key]/100+')'
    }
    if(this.lastStage!==s.stage){
      this.lastStage=s.stage;this.atlas.pin=undefined;this.lastDirection=undefined
      if(s.stage){audio.play('loot');this.notice(stages[s.stage-1].message)}
    }
    if(this.lastHealth>p.hp){this.world.hurtTime=.48;audio.play('hurt')}
    this.lastHealth=p.hp
    if(this.atlas.pin&&distance(p,this.atlas.pin)<1){this.notice(this.atlas.pin.name);this.atlas.pin=undefined;this.lastDirection=undefined}
    const pin=this.world.pin=this.atlas.pin,target=pin??(s.mode==='tour'?undefined:goal)
    if(!target)this.world.guidance=[]
    else if(!this.lastDirection||distance(p,this.lastDirection)>1.6||this.world.guidance.at(-1)!==target){
      if(this.navigation.target===target)this.world.guidance=this.navigation.path
      else this.world.guidance=s.route(p,target)
      this.lastDirection={x:p.x,y:p.y}
    }
    const d=this.world.guidance.reduce((sum,a,i)=>sum+distance(a,this.world.guidance[i-1]??p),0)
    const touring=s.mode==='tour',holding=s.armed&&!pin
    text(get('#phase'),pin?'Route · '+pin.code:touring?'Campus tour':s.hasBeacon?'Rescue · '+String(s.stage+1).padStart(2,'0')+' / '+stages.length:'Extraction')
    text(get('#destination'),pin?.name??(touring?'Explore the campus':holding?(s.atBeacon()?'Hold this area':'Return to the beacon'):goal.name))
    text(get('#distance'),holding?Math.ceil(Math.max(0,goal.seconds-s.held))+' s':target?Math.round(d)+' m':'Map')
    show(get('#progress'),holding)
    if(holding)get('#progress i').style.transform='scaleX('+Math.min(1,s.held/goal.seconds)+')'
    text(get('#area'),currentArea(p));text(get('#clock time'),time(7*60+Math.floor(s.time/6)))
    show(get('#inventory'),!touring);show(get('#downed'),p.downed&&s.result==='playing')
    items.forEach((item,i)=>{text(buttons[i].querySelector('b')!,String(s.stock[item]));buttons[i].classList.toggle('empty',!s.stock[item])})
    const context=s.context();show(get('#loot'),Boolean(context))
    if(context)text(get('#loot span'),context.label)
    show(get('#notice'),this.noticeTime>0);this.party()
    radar(brush('#minimap'),s,false,pin,this.world.guidance);this.lastHud=s.time
  }
  override update(_now:number,ms:number){
    if(modal.open)return
    const dt=Math.min(.1,ms/1000),s=this.sim
    if(this.noticeTime>0){this.noticeTime-=dt;if(this.noticeTime<=0)show(get('#notice'),false)}
    const input=this.navigation.steer(s,this.controls.read(),dt,!!this.network)
    this.world.target=this.navigation.target
    if(input.x||input.y)this.started=true
    if(this.started){
      if(this.network)this.network.sendInput(input)
      else s.update(dt,input)
      if(s.player.dx||s.player.dy)audio.play(Math.hypot(s.player.dx,s.player.dy)>4?'sprint':'step')
      const chased=s.zombies.some(z=>z.state==='chase'&&distance(z,s.player)<12)
      if(chased&&!this.chased)audio.play('alert')
      this.chased=chased
      if(s.time-this.lastHud>.08||s.player.hp!==this.lastHealth||s.result!=='playing')this.hud()
    }
    this.world.draw(this.board.context,s,dt)
    if(s.result!=='playing'){audio.play(s.result);this.open(s.result)}
  }
}

let wideView=false
function size() {
  const w=window.innerWidth, h=window.innerHeight
  // Fit the colonnades on desktop and keep both gate signs in frame on phones.
  const compactZoom=Math.min(1.2,w/390)
  const zoom=Math.max(1,Math.min(3,h/462,Math.max(w/780,compactZoom)))
  const scale=wideView?Math.max(w/2140,h/1660,zoom*.51):zoom
  return {width:Math.ceil(w/scale),height:Math.ceil(h/scale)}
}
async function start() {
  await document.fonts.load('800 22px "Barlow Condensed"')
  const game=new Phaser.Game({type:Phaser.CANVAS,parent:'campus', ...size(), scene:Campus,
    pixelArt:true, banner:false, backgroundColor:'#40493a', audio:{noAudio:true},
    input:{keyboard:false,mouse:false,touch:false,gamepad:false}, scale:{mode:Phaser.Scale.NONE},
  })
  window.addEventListener('resize',()=>{const s=size();game.scale.resize(s.width,s.height)})
}
void start()
