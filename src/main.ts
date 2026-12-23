import Phaser from 'phaser'
import './style.css'
import { type Point, EXIT } from './game/map'
import { Simulation, pathTo, type Item } from './game/sim'
import { WorldView } from './art/world'
import { drawPortrait } from './art/actors'
import { drawItem } from './art/items'
import { radar } from './game/radar'
import { GameAudio } from './game/audio'
import { MultiplayerSession } from './net/client'

const get = <E extends HTMLElement = HTMLElement>(selector:string)=>document.querySelector<E>(selector)!
const brush = (selector:string)=>get<HTMLCanvasElement>(selector).getContext('2d')!
const modal=get<HTMLDialogElement>('#modal')
const items:Item[]=['lure','flash','medkit']
const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('.item'))
const audio = new GameAudio()
const time = (seconds:number) => [Math.floor(seconds/60), Math.floor(seconds%60)].map(n=>n.toString().padStart(2,'0')).join(':')
const keymap:Record<string,string>={ Digit1:'lure', Digit2:'flash', Digit3:'medkit', KeyE:'loot', KeyM:'map', KeyV:'sound', Escape:'pause', KeyP:'pause', KeyH:'help' }
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']

function area({x,y}:Point) {
  if(y>74) return 'Entry Gate'
  if(y>55) return 'Park Junction'
  if(y>25) return x<23?'West Walk':x>49?'East Walk':'Watcher’s Park'
  return 'Food Court'
}
function text(el:Element,value:string) { if(el.textContent!==value) el.textContent=value }
function visible(el:HTMLElement,value:boolean) { if(el.hidden===value)el.hidden=!value }

class Campus extends Phaser.Scene {
  private sim=new Simulation()
  private world!:WorldView
  private board!:Phaser.Textures.CanvasTexture
  private path:Point[]=[]
  private keys=new Set<string>()
  private aim?:Point
  private started=false
  private sprinting=false
  private muted=false
  private noticeTime=0
  private lastHud=-1
  private chased=false
  private network?: MultiplayerSession

  create() {
    this.world=new WorldView()
    const {width,height}=this.scale
    this.board=this.textures.createCanvas('field',width,height)!
    const field=this.add.image(0,0,'field').setOrigin(0,0)
    this.scale.on('resize',({width,height}:Phaser.Structs.Size)=>{
      this.board.setSize(width,height)
      field.setSizeToFrame()
      this.world.draw(this.board.context,this.sim,0)
    })
    drawPortrait(brush('#portrait'))
    items.forEach((item,i)=>drawItem(buttons[i].querySelector('canvas')!.getContext('2d')!,item))
    this.bindInput()
    this.world.draw(this.board.context,this.sim,0)
    this.hud()
    get('#loading').hidden=true
    if (new URLSearchParams(location.search).get('multiplayer') === '1') void this.startMultiplayer()
  }

  private async startMultiplayer() {
    this.network = new MultiplayerSession((status, message) => {
      if (status === 'connecting') this.notice('Connecting to co-op room…')
      if (status === 'connected') this.notice('Co-op room connected')
      if (status === 'offline' && message) this.notice('Offline mode · ' + message)
    })
    await this.network.connect(state => {
      this.network?.applyState(this.sim, state)
      this.hud()
    })
  }

  private bindInput() {
    document.addEventListener('keydown',e=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return
      const action=keymap[e.code]
      if(!action&&!movement.includes(e.code))return
      e.preventDefault()
      if(e.repeat)return
      audio.unlock()
      if(action)this.command(action,true)
      else if(!modal.open)this.keys.add(e.code)
    })
    document.addEventListener('keyup',e=>this.keys.delete(e.code))
    document.addEventListener('click',e=>{
      const button=(e.target as Element).closest<HTMLButtonElement>('[data-command]')
      if(button) {
        audio.unlock();this.command(button.dataset.command!);button.blur()
      }
    })
    modal.addEventListener('cancel',e=>{e.preventDefault();this.command('close')})
    const loseFocus=()=>{
      this.keys.clear()
      if(this.started&&!modal.open&&this.sim.result==='playing')this.open('pause')
    }
    window.addEventListener('blur',loseFocus)
    document.addEventListener('visibilitychange',()=>{if(document.hidden) loseFocus()})
    const local=(e:PointerEvent)=>{
      const r=this.game.canvas.getBoundingClientRect()
      return {x:(e.clientX-r.left)*this.scale.width/r.width,y:(e.clientY-r.top)*this.scale.height/r.height}
    }
    this.game.canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')this.aim=local(e)})
    this.game.canvas.addEventListener('pointerleave',()=>{this.aim=undefined})
    this.game.canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||modal.open)return
      audio.unlock()
      const {x,y}=local(e)
      const target=this.world.toWorld(x,y)
      const route=pathTo(this.sim.player,target)
      if(!route.length){this.notice('Path blocked');return}
      this.path=route
      this.world.target=target
      this.started=true
    })
  }

  private notice(message:string) {
    this.noticeTime=1.65
    text(get('#notice'),message)
    visible(get('#notice'),true)
  }
  private command(action:string,keyboard=false) {
    if(action==='sound') {
      this.muted=!this.muted
      audio.setMuted(this.muted)
      if(!this.muted){audio.unlock();audio.play('select')}
      const label=this.muted?'Unmute sound':'Mute sound'
      get('#volume').setAttribute('aria-label',label)
      get('#volume').title=label+' (V)'
      document.querySelector('#volume use')!.setAttribute('href',this.muted?'#silent':'#sound')
      return
    }
    if(action==='reset') {
      this.sim=new Simulation()
      this.started=false;this.chased=false;this.sprinting=false
      this.noticeTime=0;this.path=[];this.world.target=undefined
      this.world.flashTime=this.world.hurtTime=0
      get('#run').setAttribute('aria-pressed','false')
      this.close();this.hud();return
    }
    if(this.sim.result!=='playing')return
    if(action==='close'||(modal.open&&(action==='pause'||action===modal.dataset.view))) {this.close();return}
    if(action==='pause'||action==='help'||action==='map'){this.open(action);return}
    if(modal.open)return
    if(action==='run') {
      this.sprinting=!this.sprinting
      get('#run').setAttribute('aria-pressed',String(this.sprinting))
      return
    }
    if(action==='loot') {
      const door=this.sim.nearbyDoor()
      if (door) {
        if (this.sim.interact()) {
          this.network?.sendAction('door', undefined, door.id)
          this.notice((this.sim.doors[door.id]?'Opened ':'Closed ')+door.label)
        }
        return
      }
      if(this.sim.scavenge()) {
        this.network?.sendAction('loot')
        audio.play('loot');this.notice('Supplies collected  ·  +1 each')
      } else this.notice('Move closer to a supply crate')
    }
    const item=items.find(i=>i===action)
    if(item) {
      const target=this.aim&&keyboard?this.world.toWorld(this.aim.x,this.aim.y):undefined
      if(this.sim.use(item,target)) {
        this.network?.sendAction(item,target)
        this.started=true
        if(item==='flash')this.world.flashTime=.32
        audio.play(item)
        this.notice({lure:'Noise lure deployed',flash:'Flashbang used',medkit:'Health restored'}[item])
        const btn=buttons[items.indexOf(item)]
        btn.classList.add('used');window.setTimeout(()=>btn.classList.remove('used'),220)
      }else this.notice(this.sim.stock[item]?'Health already full':'Out of supplies')
    }
    this.hud()
  }
  private open(view:'map'|'help'|'pause'|'won'|'lost') {
    const ended=view==='won'||view==='lost'
    this.keys.clear()
    audio.setPaused(!ended)
    modal.dataset.view=view
    text(get('#title'),{pause:'Paused',help:'Controls',map:'Campus map',won:'Extracted',lost:'Overrun'}[view])
    text(get('#eyebrow'),ended?'Afterfall  /  Parul University':'Parul University')
    visible(get('#outcome'),ended)
    visible(get('.dialog-header button'),!ended)
    for(const key of ['pause','help','map'])visible(get('#'+key+'-view'),view===key)
    visible(get('#go'),!ended)
    visible(get('#show-map'),view==='pause');visible(get('#show-help'),view==='pause')
    visible(get('#reset'),view==='pause'||ended)
    if(view==='map') radar(brush('#atlas'),this.sim,true)
    if(ended) {
      text(get('#outcome p'),view==='won'?'You reached the food court and escaped the campus.':'The swarm caught you. Throw a lure to draw zombies away from your route.')
      const stats=[time(this.sim.time),String(this.sim.supplies.filter(s=>s.taken).length),String(this.sim.player.hp)]
      document.querySelectorAll('.results strong').forEach((el,i)=>text(el,stats[i]))
    }
    if(!modal.open)modal.showModal()
    get(ended?'#reset':'#go').focus({preventScroll:true})
  }
  private close() {
    modal.close();this.keys.clear();audio.setPaused(false);audio.play('select')
  }
  private hud() {
    const s=this.sim,p=s.player
    for(const key of ['hp','stamina'] as const) {
      text(get('#'+key),String(Math.ceil(p[key])))
      get('#'+key+'-bar').style.transform='scaleX('+p[key]/100+')'
    }
    text(get('#distance'),Math.round(Math.hypot(p.x-EXIT.x,p.y-EXIT.y))+' m')
    text(get('#area'),area(p))
    text(get('#clock time'),time((7*60+Math.floor(s.time/6))%1440))
    items.forEach((item,i)=>{
      text(buttons[i].querySelector('b')!,String(s.stock[item]))
      buttons[i].classList.toggle('empty',!s.stock[item])
    })
    visible(get('#loot'),s.nearbySupply()>=0)
    visible(get('#notice'),this.noticeTime>0)
    radar(brush('#minimap'),s)
    this.lastHud=s.time
  }
  override update(_now:number,ms:number) {
    if(modal.open)return
    const dt=Math.min(.1,ms/1000)
    if(this.noticeTime>0) {
      this.noticeTime-=dt
      if(this.noticeTime<=0)visible(get('#notice'),false)
    }
    const down=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    const across=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const along=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    const p=this.sim.player, hp=p.hp
    let x=along+across,y=along-across
    if(x||y) {
      this.started=true;this.path=[];this.world.target=undefined
    }else if(this.path.length) {
      const target=this.path[0],dx=target.x-p.x,dy=target.y-p.y,length=Math.hypot(dx,dy)
      if(length<.16){this.path.shift();if(!this.path.length)this.world.target=undefined}
      else {x=dx/length;y=dy/length}
    }
    if(this.started) {
      const sprint=!!down('ShiftLeft','ShiftRight')||this.sprinting
      if(this.network?.connected) this.network.sendInput({x,y,sprint})
      else this.sim.update(dt,{x,y,sprint})
      if(this.path.length && (x||y) && !p.dx && !p.dy && dt>=1/60) {
        this.path=pathTo(p,this.world.target!)
        if(!this.path.length)this.world.target=undefined
      }
      if(p.dx||p.dy)audio.play(Math.hypot(p.dx,p.dy)>4?'sprint':'step')
      if(p.hp<hp) {this.world.hurtTime=.48;audio.play('hurt')}
      const chased=this.sim.zombies.some(z=>z.state==='chase')
      if(chased&&!this.chased)audio.play('alert')
      this.chased=chased
      if(this.sim.time-this.lastHud>.08||p.hp!==hp||this.sim.result!=='playing')this.hud()
    }
    this.world.draw(this.board.context,this.sim,dt)
    if(this.sim.result!=='playing') {audio.play(this.sim.result);this.open(this.sim.result)}
  }
}

function size() {
  const w=window.innerWidth, h=window.innerHeight
  // Fit the colonnades on desktop and keep both gate signs in frame on phones.
  const compactZoom=Math.min(1.2,w/390)
  const zoom=Math.max(1,Math.min(3,h/462,Math.max(w/780,compactZoom)))
  return {width:Math.ceil(w/zoom),height:Math.ceil(h/zoom)}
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
