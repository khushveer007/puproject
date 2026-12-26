import { directory, type Address } from './campus'
import { addressAt, mapPoint, radar } from './radar'
import { distance } from './navigation'
import { type Simulation } from './sim'
import type { Point } from './map'

const element=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const normal=(str:string)=>str.toLowerCase().replace(/[^a-z0-9]/g,'')
const aliases:Record<string,string>={FG:'fountain park',F7:'greenzee extraction',C1:'administration admin a block harmony hall',C2:'admission cell',MP:'watcher park watchers park',
  A19:'pit',A22:'pid',A25:'cv raman l block',A24:'n block',A3:'ds block',A12:'medical pimsrc',A11:'medical central library',E2:'hospital sevashram',MAIN:'entry gate parul university',G3:'soccer',E1:'ayurveda'}
export function matches(place:Address,query:string){
  return normal([place.code,place.name,place.group,aliases[place.code]].join(' ')).includes(normal(query))
}
export class Atlas {
  pin?:Address
  private canvas=element<HTMLCanvasElement>('atlas')
  private field=element<HTMLInputElement>('search-campus')
  private list=element('places')
  private selected?:Address
  private sim!:Simulation
  private route:Point[]=[]
  constructor(private go:(address:Address|undefined,jump:boolean)=>void){
    this.field.addEventListener('input',()=>this.results())
    this.field.addEventListener('keydown',e=>{
      if(e.key==='Enter'){
        e.preventDefault();this.list.querySelector('button')?.click();this.field.blur()
      }
    })
    this.canvas.addEventListener('click',e=>{
      const rect=this.canvas.getBoundingClientRect()
      const q=mapPoint(this.canvas,(e.clientX-rect.left)*this.canvas.width/rect.width,(e.clientY-rect.top)*this.canvas.height/rect.height)
      const selected=addressAt(q)
      if(selected){this.field.value='';this.choose(selected);this.results(true)}
    })
    this.list.addEventListener('click',e=>{
      const row=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-code]')
      if(row)this.choose(directory.find(a=>a.code===row.dataset.code))
    })
    element('clear-pin').addEventListener('click',()=>{
      this.pin=undefined;this.field.value='';this.choose(undefined);this.results()
    })
    element('route').addEventListener('click',()=>{
      this.pin=this.selected
      this.go(this.selected,false)
    })
    element('jump').addEventListener('click',()=>{
      if(this.sim.mode==='tour'&&this.selected)this.go(this.selected,true)
    })
  }
  open(sim:Simulation){
    this.sim=sim;this.field.value=''
    this.choose(this.pin);this.results(true)
  }
  refresh(){
    radar(this.canvas.getContext('2d')!,this.sim,true,this.selected,this.route)
  }
  private choose(a?:Address){
    this.selected=a
    const s=this.sim,touring=s.mode==='tour',goal=a??(touring?undefined:s.objective)
    this.route=goal?s.route(s.player,goal):[]
    const metres=Math.round(this.route.reduce((sum,p,i)=>sum+distance(p,this.route[i-1]??s.player),0))
    element('map-tag').textContent=a?a.group+'  /  '+a.code:touring?'Free exploration':'Mission objective'
    element('map-name').textContent=goal?.name??'Explore Parul University'
    element('map-detail').textContent=goal?(metres+' m · '+(a?'Outdoor arrival':s.hasBeacon?s.objective.action:'Reach extraction')):'Select a place on the map or search '+directory.length+' locations.'
    const jump=element<HTMLButtonElement>('jump'),route=element<HTMLButtonElement>('route')
    route.disabled=!goal||!this.route.length||s.player.downed
    route.textContent=goal?'Walk there':'Select a place'
    route.hidden=!goal
    jump.hidden=!touring||!a
    element('clear-pin').hidden=!a&&!this.pin
    for(const row of this.list.querySelectorAll('button'))row.setAttribute('aria-pressed',String(row.dataset.code===a?.code))
    this.refresh()
  }
  private results(reveal=false){
    const query=this.field.value,fragment=document.createDocumentFragment()
    const results=directory.filter(a=>matches(a,query))
    results.sort((a,b)=>Number(normal(b.code)===normal(query))-Number(normal(a.code)===normal(query)))
    for(const a of results){
      const row=document.createElement('button'),code=document.createElement('b'),label=document.createElement('span')
      row.type='button';row.dataset.code=a.code;row.dataset.group=a.group
      row.setAttribute('aria-pressed',String(a===this.selected));code.textContent=a.code;label.textContent=a.name
      row.append(code,label);fragment.append(row)
    }
    if(!results.length){const text=document.createElement('p');text.textContent='No matches. Try a building code or “sports”.';fragment.append(text)}
    this.list.replaceChildren(fragment);this.list.scrollTop=0
    const selected=this.list.querySelector<HTMLElement>('[aria-pressed="true"]')
    if(selected&&reveal)this.list.scrollTop=selected.offsetTop-this.list.offsetTop-32
  }
}
