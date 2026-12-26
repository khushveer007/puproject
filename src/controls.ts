import { type Point } from './game/map'
import { type Simulation, type Input } from './game/sim'
import { distance } from './game/navigation'

export class RouteFollower {
  path:Point[]=[]
  target?:Point
  private gate=''
  private last?:Point
  private stalled=0
  clear(){this.target=undefined;this.path=[];this.stalled=0;this.last=undefined}
  plan(sim:Simulation,p:Point){
    this.clear();this.path=sim.route(sim.player,p)
    if(!this.path.length)return false
    this.target=p;this.gate=Object.values(sim.doors).join(',');return true
  }
  steer(sim:Simulation,input:Input,dt:number,online=false){
    if(input.x||input.y||sim.player.downed){this.clear();return input}
    if(!this.target)return input
    const p=sim.player
    if(this.last&&distance(p,this.last)<.003)this.stalled+=dt
    else this.stalled=0
    this.last={x:p.x,y:p.y}
    if(this.stalled>.4||this.gate!==Object.values(sim.doors).join(','))this.plan(sim,this.target)
    while(this.path.length>1&&sim.walk(p,this.path[1]))this.path.shift()
    const next=this.path[0]
    if(!next)return input
    const len=distance(p,next)
    if(this.path.length===1&&len<(online?.4:.16)){this.clear();return input}
    if(this.path.length>1&&len<.11){this.path.shift();return input}
    const speed=Math.max(input.sprint?5.4:3.2,1)
    // Do not overshoot a tight corner when one frame spans several physics steps.
    const scale=Math.max(len,speed*(online?.105:dt),.001)
    return {x:(next.x-p.x)/scale,y:(next.y-p.y)/scale,sprint:input.sprint}
  }
}
export const keymap:Record<string,string>={Digit1:'lure',Digit2:'flash',Digit3:'medkit',KeyE:'loot',KeyM:'map',KeyV:'sound',Escape:'pause',KeyP:'pause',KeyH:'help',KeyC:'team',KeyZ:'zoom'}
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']
export class Controls {
  private keys=new Set<string>()
  aim?:Point
  sprinting=false
  clear(){this.keys.clear()}
  read():Input{
    const down=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    const across=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const along=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    return {x:along+across,y:along-across,sprint:!!down('ShiftLeft','ShiftRight')||this.sprinting}
  }
  constructor(canvas:HTMLCanvasElement,modal:HTMLDialogElement,unlock:()=>void,command:(action:string,keyboard?:boolean)=>void,move:(point:Point)=>void,blur:()=>void){
    document.addEventListener('keydown',e=>{
      if(e.metaKey||e.altKey||e.ctrlKey||e.target instanceof HTMLInputElement)return
      const action=keymap[e.code]
      if(!action&&!movement.includes(e.code))return
      e.preventDefault()
      if(e.repeat)return
      unlock()
      if(action)command(action,true)
      else if(!modal.open)this.keys.add(e.code)
    })
    document.addEventListener('keyup',e=>this.keys.delete(e.code))
    document.addEventListener('click',e=>{
      const button=(e.target as Element).closest<HTMLButtonElement>('[data-command]')
      if(button){unlock();command(button.dataset.command!);button.blur()}
    })
    modal.addEventListener('cancel',e=>{e.preventDefault();command('close')})
    window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
    const local=(e:PointerEvent)=>{
      const r=canvas.getBoundingClientRect()
      return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}
    }
    canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')this.aim=local(e)})
    canvas.addEventListener('pointerleave',()=>{this.aim=undefined})
    canvas.addEventListener('pointerdown',e=>{if(!e.button&&!modal.open){unlock();move(local(e))}})
  }
}
