import {
  GATE_X, GATE_Y, GATE_WIDTH, GATE_SPACING, GATE_WING, GATE_LEAF, GATE_LEAF_Y,
  WORLD, FOUNTAIN, buses, SPAWN, DOORS, buildings, cars, fences, gateWingY, gateOpenings, barriers, roads, type Point,
} from '../game/map'
import type { Simulation } from '../game/sim'
import { drawSurvivor, drawZombie } from './actors'
import { fence, lamp, serviceDoor, supply } from './architecture'
import { gateTower, gateSign, gateLeaf, gateWing, gateGarden } from './entrance'
import { drawCar, drawCone, drawBarrier } from './vehicles'
import { drawBush, drawTree } from './trees'
import { type Brush, canvas, box, fill, oval, plane, project, rng, unproject } from './paint'
import { Terrain } from './terrain'
import { exterior, storey } from './facades'
import { fieldProp } from './grounds'
import { borders, grounds, type Building } from '../game/campus'
import { BEACON_RADIUS } from '../game/mission'
import { canStand } from '../game/navigation'

interface Sprite {
  image: HTMLCanvasElement
  left: number
  top: number
}
type Prop = Point & { sprite: Sprite; fade: boolean; order: number; height:number; base?:Building }
export const allyColors=['#82d8e8','#c6abff','#a6ed8b','#ffa876']
type Layer = { order: number; draw: () => void }
function paint(w:number,h:number,origin:number,draw:(c:Brush)=>void):Sprite {
  const c=canvas(w,h)
  c.translate(w/2,origin)
  draw(c)
  return {image:c.canvas,left:w/2,top:origin}
}
function ring(c:Brush,x:number,y:number,r:number,color:string,width=1) {
  c.beginPath()
  c.ellipse(x,y,r,r/2,0,0,2*Math.PI)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
function shadow(c:Brush,x:number,y:number,w:number,h:number,opacity=.34) {
  c.save()
  c.globalAlpha=opacity
  oval(c,'#121c26',x,y,w,h)
  c.restore()
}
function direction(dx:number,dy:number,previous:number) {
  return dx||dy ? (Math.round(Math.atan2(dx+dy,dx-dy)*4/Math.PI)+8)%8 : previous
}
function marker(c:Brush,x:number,y:number,color:string) {
  for(let i=-5;i<=5;i++) {
    const r=5-Math.abs(i)
    fill(c,'#181c1a',x+i,y-r-1,1,2*r+3)
    if (r) fill(c,color,x+i,y-r,1,2*r+1)
  }
  fill(c,'#1a251c',x-1,y-1,3,3)
}
function fountain(c:Brush) {
  box(c,0,-76,160,144,9,'#e1d09e','#a69679','#716c5a')
  plane(c,'#487062',0,-78,146,130)
  const random=rng(56)
  for(let i=0;i<400;i++) {
    const a=random()*138,b=random()*127
    fill(c,i%2?'#78a089':'#3f665d',a-b,-77+(a+b)*.5,random()*5+1,1)
  }
  for(let i=0;i<3;i++) {
    box(c,8,-23-i*17,27,27,8,'#f6e9bb','#c4aa82','#796655')
    box(c,8,-21-i*17,12,12,12,'#b8aa84','#b69f69','#8b7652')
  }
  for(let i=0;i<14;i++) {
    const a=i*2*Math.PI/14
    for(let j=0;j<60;j++) {
      const x=Math.cos(a)*j*.8,y=Math.sin(a)*j*.4+(j-15)**2/24
      fill(c,j%3?'#bdddd3ae':'#e5eee7d6',8+x,-69+y,1,1)
    }
  }
}

/** Cache the static campus. Only the visible slice and its depth-sorted actors are painted per frame. */
export class WorldView {
  private terrain=new Terrain((ctx,x,y,size)=>this.shadows(ctx,x,y,size))
  private towers=new Map<string,Sprite>()
  private silhouettes=new WeakMap<Sprite,HTMLCanvasElement>()
  private allies=new Map<string,number>()
  overview=false
  guidance:Point[]=[]
  pin?:Point
  private props:Prop[]=[]
  private sprites=new Map<string,Sprite>()
  private facing=1
  private headings:number[]=[]
  private camera:Point={x:0,y:0}
  private elapsed=0
  private strides:number[]=[]
  flashTime=0
  hurtTime=0
  target?:Point

  private facade(b:Building){
    let s=this.towers.get(b.code)
    if(!s){
      const rise=storey(b)*b.floors+105,w=b.w*16,d=b.h*16
      const c=canvas(w+d+85,(w+d)/2+rise+28)
      c.translate(d+53,rise);exterior(c,b)
      s={image:c.canvas,left:d+53,top:rise}
    }else this.towers.delete(b.code)
    this.towers.set(b.code,s)
    while(this.towers.size>28){
      const first=this.towers.keys().next().value!
      this.towers.delete(first)
    }
    return s
  }
  private shadows(c:Brush,left:number,top:number,size:number){
    for(const obj of this.props){
      const {x,y,height:h,base:b}=obj
      if(!h)continue
      if(b){
        if(x+b.w*16+260<left||x-b.h*16>left+size||y+(b.w+b.h)*8+105<top||y>top+size)continue
        const w=b.w*16,d=b.h*16,rise=storey(b)*b.floors
        c.save();c.translate(x,y);c.fillStyle='#1320305b';c.beginPath()
        c.moveTo(-d,d/2);c.lineTo(0,0);c.lineTo(w,w/2);c.lineTo(w+.8*rise,w/2+.29*rise)
        c.lineTo(w-d+.8*rise,(w+d)/2+.29*rise);c.lineTo(w-d,(w+d)/2);c.fill();c.restore();continue
      }
      const s=obj.sprite
      if(x+s.image.width-s.left+160<left||x-s.left-16>left+size||y+105<top||y-45>top+size)continue
      const foliage=s.image.height===156
      if(foliage){
        const g=c.createRadialGradient(x,y,0,x,y,54)
        g.addColorStop(0,'#131c2452');g.addColorStop(1,'#0d192600');c.fillStyle=g;c.fillRect(x-54,y-54,108,108)
      }
      if(s.image.height===90)shadow(c,x+4,y+3,47,18,.42)
      let mask=this.silhouettes.get(s)
      if(!mask){
        const layer=canvas(s.image.width,s.image.height)
        layer.drawImage(s.image,0,0);layer.globalCompositeOperation='source-in'
        fill(layer,'#0d1928',0,0,s.image.width,s.image.height);mask=layer.canvas;this.silhouettes.set(s,mask)
      }
      c.save();c.translate(x,y);c.globalAlpha=.31;c.transform(1,0,-.76*h,-.28*h,0,0)
      c.drawImage(mask,-s.left,-s.top);c.restore()
    }
  }
  constructor(){
    const add=(x:number,y:number,sprite:Sprite,fade=true,order=0,height=1,base?:Building)=>{
      const point=project({x,y})
      this.props.push({...point,sprite,fade,order:point.y+order,height,base})
    }
    const place=(x:number,y:number,key:string,create:()=>Sprite,height=1,fade=true)=>{
      let s=this.sprites.get(key)
      if(!s){s=create();this.sprites.set(key,s)}
      add(x,y,s,fade,0,height)
    }
    const dummy=paint(1,1,0,()=>{})
    for(const b of buildings)add(b.x,b.y,dummy,true,(b.w+b.h)*8,1,b)
    for (const f of fences) {
      const s=f.w<f.h ? -1:1, len=Math.max(f.w,f.h)
      const start=f.x+(s===-1?.2:0),top=f.y+(s===1?.2:0)
      const count=Math.ceil(len/3.5)
      for(let i=0;i<count;i++) {
        const x=start+(s===1?i*len/count:0), y=top+(s===-1?i*len/count:0)
        const span=Math.ceil(16*len/count/2)*2
        const id='wall'+span+':'+s+':'+(i===count-1)
        const wall=this.sprites.get(id)??paint(160,84,46,c=>fence(c,span,s===-1,i===count-1))
        this.sprites.set(id,wall);add(x,y,wall,true,span/4,.88)
      }
    }
    // Separate pieces let the survivor pass behind just one tower or gate leaf.
    place(GATE_X,GATE_Y,'centralTower',()=>paint(104,174,148,c=>gateTower(c,'center')))
    place(GATE_X,GATE_Y+2,'garden',()=>paint(96,88,56,gateGarden),.5)
    for (const side of [-1,1]) {
      const tower=GATE_X+side*GATE_SPACING, wing=tower+side*GATE_WIDTH/2
      place(tower,GATE_Y,'sideTower',()=>paint(104,164,136,c=>gateTower(c,'side')))
      place(wing+side*GATE_WING,gateWingY(1),'endTower',()=>paint(80,144,122,c=>gateTower(c,'end')))
      const colonnade=paint(432,268,152,c=>gateWing(c,side))
      add(wing,GATE_Y,colonnade,true,side<0?-24:48)
    }
    for (const {x,w} of gateOpenings) {
      const mid=x+w/2, word=mid<GATE_X?'PARUL':'UNIVERSITY'
      place(mid,GATE_Y,word,()=>paint(120,136,128,c=>gateSign(c,word)))
      for (const side of [-1,1]) {
        place(mid+side*(w+GATE_LEAF)/2,GATE_LEAF_Y,'gateLeaf'+side,()=>paint(28,68,56,c=>gateLeaf(c,side)))
      }
    }
    for(const [x,y,kind,flip] of cars) {
      place(x,y,kind+flip,()=>paint(112,90,60,c=>drawCar(c,kind,!!flip)),.54)
    }
    for(const [x,y,flip] of barriers) place(x,y,'roadblock'+flip,()=>paint(56,48,30,c=>drawBarrier(c,flip)),.7)
    for(const [x,y] of [[31.35,83.8],[28.4,85.4],[40.3,85.6],[42,81.1],[40,90],[31,74.6],[35.5,58],[54.4,45],[17,36.6]])
      place(x,y,'cone',()=>paint(16,20,14,drawCone),.6,false)
    for(const [x,y] of [[28.5,90],[44,91],[28,70],[44,70],[10,59],[62,58],[10,31],[61,29],[29,14],[43,14]])
      place(x,y,'lamp'+(x>36),()=>paint(72,88,80,c=>lamp(c,x>36)),1)
    place(FOUNTAIN.x+5,FOUNTAIN.y+4.5,'fountain',()=>paint(336,200,112,fountain),0)
    place(71,-41.5,'fountain',()=>paint(336,200,112,fountain),0)
    const feature=(x:number,y:number,kind:string,mirror=false)=>place(x,y,kind+mirror,()=>paint(208,185,120,c=>{
      if(mirror)c.scale(-1,1)
      fieldProp(c,kind)
    }),.9)
    feature(26.5,48,'pu');feature(-84,79.5,'exit')
    for(const bus of buses)feature(bus.x,bus.y,'bus',true)
    for(const g of grounds){
      const cx=g.x+g.w/2
      if(g.surface==='basketball'||g.surface==='football'){
        for(const y of [g.y+1,g.y+g.h-1])feature(cx,y,g.surface==='football'?'goal':'hoop')
      }
      if(g.surface==='garden'){
        for(const i of [-1,1])feature(cx+i*g.w*.32,g.y+g.h*.5+1.75,'bench')
      }
      if(g.code==='P2'||g.code==='P3'){
        for(let i=0;i<Math.max(g.w,g.h)-1.6;i+=1.35)if(Math.floor(i)%5!==2)feature(g.x+(g.w>g.h?i+1:2),g.y+(g.w>g.h?2:i+1),'bike',g.w>g.h)
      }
    }
    const tree=(x:number,y:number,kind:'broadleaf'|'cypress'|'palm'|'bush',seed:number)=>{
      place(x,y,kind+seed,()=>paint(120,156,152,c=>kind==='bush'?drawBush(c,seed):drawTree(c,kind,seed)),1)
    }
    const rand=rng(58)
    for(const [x,y,type] of [
      [21.6,76.5,'palm'],[26.2,75,'broadleaf'],[23,74,'palm'],[23,86.5,'broadleaf'],[25,92,'broadleaf'],
      [49.6,76.5,'palm'],[50.5,86.1,'broadleaf'],[46.5,74.4,'broadleaf'],[50,75.6,'cypress'],
      [26,95,'palm'],[44,95,'palm'],[43.8,85.3,'bush'],[45.6,87,'bush'],
      [30,74,'bush'],[43,73,'bush'],[26,76,'bush'],[27.2,76.2,'bush'],
      [26,70,'cypress'],[46,68,'palm'],[24,28,'palm'],[45,53,'broadleaf'],
    ] as const) tree(x,y,type,Math.floor(rand()*20))
    tree(27.4,73,'palm',3)
    tree(44,72.6,'palm',12)
    tree(45.8,70.1,'broadleaf',11)
    tree(22.6,76.2,'cypress',4)
    for (let i=0;i<200;i++) {
      const x=1+rand()*70,y=1+rand()*98
      if(y>76 && y<86 && x>14 && x<58) continue
      if(buildings.some(b=>x>b.x-1&&x<b.x+b.w+1&&y>b.y-1&&y<b.y+b.h+1))continue
      if(x<10||x>62|| (y>66&&y<92&&(x<22||x>51)) || (y<13&&(x<26||x>46)) ||
        (x>25&&x<47&&y>28&&y<53&&(y<34||y>47))) {
        tree(x,y,['broadleaf','cypress','palm','bush'][i%4] as 'palm'|'cypress'|'bush'|'broadleaf',i%12)
      }
    }
    for(const b of borders){
      for(let x=b.x+1;x<b.x+b.w;x+=3)for(let y=b.y+1;y<b.y+b.h;y+=3){
        if(x>b.x+4&&x<b.x+b.w-4&&y>b.y+4&&y<b.y+b.h-4)continue
        tree(x+rand(),y+rand(),'broadleaf',Math.floor(rand()*12))
      }
    }
    for(let x=-71;x<=75;x+=2.6)tree(x,WORLD.y+WORLD.h+1,'broadleaf',Math.floor(rand()*12))
    const allowed=(x:number,y:number)=>canStand({x,y})&&!(x>-2&&x<68&&y>-2&&y<100)&&
      ![...grounds,...roads,...buildings].some(b=>x>b.x-1&&x<b.x+b.w+1&&y>b.y-1&&y<b.y+b.h+2.9)
    for(const r of roads.slice(6)){
      const across=r.w>r.h
      for(let i=4;i<Math.max(r.w,r.h);i+=7.5){
        for(const side of [false,true]){
          const x=r.x+(across?i:side?r.w+1.45:-1.45),y=r.y+(across?side?r.h+1.45:-1.45:i)
          if(!allowed(x,y))continue
          if(side&&i%30===4)place(x,y,'lamptrue',()=>paint(72,88,80,c=>lamp(c,true)))
          else tree(x,y,i%3===1?'palm':'broadleaf',Math.floor(rand()*14))
        }
      }
    }
    for(const b of buildings){
      if(b.facade==='food'||b.facade==='library'||b.facade==='hospital'){
        for(const u of [.08,.92])tree(b.x+b.w*u,b.y+b.h+1.4,'palm',Math.floor(rand()*15))
      }
    }
    for(const g of grounds.filter(g=>g.surface==='garden'&&g.code!=='MP')){
      for(let u=1;u<g.w;u+=3.5)for(const v of [1,g.h-1]){
        if(Math.abs(u-g.w/2)>2)tree(g.x+u,g.y+v,u%2===1?'palm':'cypress',Math.floor(rand()*12))
      }
    }
    for(let i=0;i<4700;i++){
      const x=WORLD.x+rand()*WORLD.w,y=WORLD.y+rand()*WORLD.h
      if(!allowed(x,y))continue
      tree(x,y,(['broadleaf','bush','cypress','palm','bush'] as const)[i%5],i%12)
    }
    this.props.sort((a,b)=>a.order-b.order)
  }

  toWorld(x:number,y:number) { return unproject(x+this.camera.x,y+this.camera.y) }
  toScreen(p:Point) { const pos=project(p);return {x:pos.x-this.camera.x,y:pos.y-this.camera.y} }

  draw(c:Brush,sim:Simulation,delta:number) {
    const p=sim.player, center=project(p), w=c.canvas.width,h=c.canvas.height
    this.elapsed+=delta
    const t=this.elapsed
    // Frame the full entrance on approach, then release the offset as we leave it.
    const approach=this.overview?0:Math.max(0,1-Math.hypot(p.x-SPAWN.x,p.y-SPAWN.y)/12)
    const lookX=Math.min(w*.25,Math.max(64,160-w/8))*approach
    const lookY=Math.min(h*.13,Math.max(0,340-h*.57))*approach
    this.camera={x:center.x-Math.floor(w*(this.overview?.42:.48)-lookX),y:center.y-Math.floor(h*(this.overview?.66:.57)+lookY)}
    const cam=this.camera
    c.imageSmoothingEnabled=false
    this.terrain.draw(c,cam.x,cam.y)
    c.save()
    c.translate(-cam.x,-cam.y)
    const layers:Layer[]=[]
    const people=[p,...sim.teammates].map(project)
    for(const obj of this.props){
      if(obj.y>cam.y+h+330)continue
      const b=obj.base
      if(b&&(obj.x-b.h*16-53>cam.x+w||obj.x+b.w*16+32<cam.x||obj.order+18<cam.y||obj.y-storey(b)*b.floors-105>cam.y+h))continue
      const s=b?this.facade(b):obj.sprite,x=obj.x-s.left,y=obj.y-s.top
      if(x>cam.x+w||x+s.image.width<cam.x||y>cam.y+h||y+s.image.height<cam.y)continue
      // A long facade must sort behind feet on its front pavement even
      // when the far corner is nearer the camera than those feet.
      let order=obj.order
      if(b){
        if(p.x>=b.x+b.w||p.y>=b.y+b.h)order=Math.min(order,center.y-1)
        else if(p.x<b.x||p.y<b.y)order=Math.max(order,center.y+1)
      }
      layers.push({order,draw:()=>{
        if(obj.fade&&people.some(a=>{
          if(order<a.y||x>=a.x+7||x+s.image.width<=a.x-7||y>=a.y||y+s.image.height<=a.y-32)return false
          const brush=s.image.getContext('2d')!
          return [5,16,26].some(d=>brush.getImageData(a.x-x,a.y-y-d,1,1).data[3]>30)
        }))c.globalAlpha=b?.29:.24
        c.drawImage(s.image,x,y);c.globalAlpha=1
      }})
    }
    if(this.guidance.length){
      c.save();c.setLineDash([5,8]);c.lineDashOffset=-t*15;c.lineWidth=2;c.strokeStyle='#ffe494df'
      c.beginPath();c.moveTo(center.x,center.y)
      for(const q of this.guidance){const pt=project(q);c.lineTo(pt.x,pt.y)}
      c.stroke();c.restore()
    }
    if(sim.mode!=='tour'){
      const ex=project(sim.objective),color=sim.hasBeacon?'#ffdb68':'#b5fc7c'
      const radius=sim.hasBeacon?BEACON_RADIUS*22.62:72
      c.fillStyle=sim.hasBeacon?'#edb93826':'#7aec9435';c.beginPath()
      c.ellipse(ex.x,ex.y,radius,radius/2,0,0,2*Math.PI);c.fill()
      c.setLineDash([6,4]);ring(c,ex.x,ex.y,radius,color,1.25);c.setLineDash([])
      ring(c,ex.x,ex.y,17+Math.sin(t*3)*4,color)
      layers.push({order:ex.y,draw:()=>{
        if(sim.hasBeacon){c.save();c.translate(ex.x,ex.y);fieldProp(c,'radio');c.restore()}
        marker(c,ex.x,ex.y-(sim.hasBeacon?63:12)+Math.floor(Math.sin(t*2)*2),color)
      }})
    }
    if(this.pin){const a=project(this.pin);ring(c,a.x,a.y,19,'#81ebff',2);marker(c,a.x,a.y-16,'#81ebff')}
    for(const crate of sim.supplies) {
      const {x,y}=project(crate)
      shadow(c,x+5,y+3,15,7)
      layers.push({order:y,draw:()=>{
        c.save();c.translate(x,y);supply(c,crate.taken);c.restore()
        if(!crate.taken) marker(c,x,y-33+Math.floor(Math.sin(t*2)*2),'#ffe18e')
      }})
    }
    for(const l of sim.lures) {
      const {x,y}=project(l)
      for(let i=0;i<3;i++) ring(c,x,y,(t*43+i*20)%60,'#7ad4eaca')
      fill(c,'#0f343b',x-4,y-6,9,8);fill(c,'#6af0ff',x-2,y-5,5,4)
    }
    if(this.target) {
      const {x,y}=project(this.target)
      ring(c,x,y,8,'#fff5c7',1.5);fill(c,'#fff5c7',x-1,y-1,3,3)
    }
    for(const [i,z] of sim.zombies.entries()) {
      const {x,y}=project(z)
      if(x>cam.x+w+17||x<cam.x-17||y>cam.y+h+37||y<cam.y-3)continue
      const walking=!!(z.dx||z.dy)&&z.stun<=0
      const dir=this.headings[i]=direction(z.dx,z.dy,this.headings[i]??[1,3,7,3][i%4])
      const phase=this.strides[i]=((this.strides[i]??0)+delta*(z.state==='roam'?1:1.8))%1
      shadow(c,x+1,y,9,4,.58)
      layers.push({order:y,draw:()=>{
        c.save();c.translate(x,y)
        drawZombie(c,dir,phase,walking,i)
        if(z.stun>0) {
          for(let j=0;j<3;j++) fill(c,'#ffff9a',6*Math.cos(6*t+j*2),-34+2*Math.sin(6*t+j*2),2,2)
        }else if(z.state==='chase') {
          fill(c,'#421d1b',-2,-43,5,10);fill(c,'#ff6749',-1,-42,3,5);fill(c,'#ffc397',-1,-36,3,2)
        }else if(z.state==='investigate') marker(c,0,-38,'#84e9ef')
        c.restore()
      }})
    }
    for(const mate of sim.teammates){
      const {x,y}=project(mate),ink=mate.downed?'#ff7e67':allyColors[mate.slot%4]
      if(x<cam.x-80||x>cam.x+w+80||y<cam.y-30||y>cam.y+h+64)continue
      const facing=direction(mate.dx,mate.dy,this.allies.get(mate.id)??1)
      this.allies.set(mate.id,facing)
      shadow(c,x+2,y,11,4,.6)
      layers.push({order:y,draw:()=>{
        c.save();c.translate(x,y);ring(c,0,0,13,ink,1.6)
        if(!mate.connected)c.globalAlpha=.5
        c.save();if(mate.downed)c.scale(1,.5)
        drawSurvivor(c,facing,sim.time*2%1,!!(mate.dx||mate.dy),mate.slot);c.restore()
        const label=!mate.connected?'LINK LOST':mate.downed?'✚  '+mate.name:mate.name
        c.font='600 12px "Barlow Condensed"';c.textAlign='center'
        const width=Math.ceil(c.measureText(label).width/2)+5
        if(Math.abs(x-center.x)<width+12&&y>center.y+7&&y<center.y+63)c.translate(0,58)
        fill(c,'#132021e8',-width,-53,width*2,16);c.fillStyle=ink;c.fillText(label,0,-41)
        fill(c,ink,-width,-38,width*2*mate.hp/100,2);c.restore()
      }})
    }
    this.facing=direction(p.dx,p.dy,this.facing)
    for (const door of DOORS) {
      const d=project({x:door.x+door.w/2,y:door.y+door.h/2})
      const key=`door:${door.id}:${sim.doors[door.id]?'open':'closed'}`
      let sprite=this.sprites.get(key)
      if(!sprite) { sprite=paint(76,84,58,c=>serviceDoor(c,sim.doors[door.id])); this.sprites.set(key,sprite) }
      layers.push({order:d.y,draw:()=>c.drawImage(sprite!.image,d.x-sprite!.left,d.y-sprite!.top)})
    }
    shadow(c,center.x+2,center.y,11,4,.65)
    layers.push({order:center.y,draw:()=>{
      c.save();c.translate(center.x,center.y)
      ring(c,0,0,13,'#2d2a1b9c',2);ring(c,0,0,13,'#ffe27c')
      c.save();if(p.downed)c.scale(1,.5)
      drawSurvivor(c,this.facing,sim.time*(Math.hypot(p.dx,p.dy)>4?3.3:2)%1,!!(p.dx||p.dy));c.restore()
      const y=-38+Math.round(Math.sin(t*3)*1.5)
      for(let i=0;i<5;i++)fill(c,'#272018',i-5,y+i-1,11-i*2,3)
      for(let i=0;i<5;i++)fill(c,'#ffcf46',i-4,y+i,9-i*2,1)
      c.restore()
    }})
    layers.sort((a,b)=>a.order-b.order)
    for(const layer of layers) layer.draw()
    c.restore()
    const target=this.pin??(sim.mode==='tour'?undefined:sim.objective)
    if(target){
      const a=this.toScreen(target),dx=a.x-w/2,dy=a.y-h/2
      const size=Math.min(w*.38/Math.abs(dx),h*.31/Math.abs(dy))
      if(size<.94){
        c.save();c.translate(w/2+dx*size,h/2+dy*size);c.rotate(Math.atan2(dy,dx))
        c.fillStyle=this.pin?'#91e4ff':sim.hasBeacon?'#ffda66':'#bcf598';c.lineWidth=3;c.strokeStyle='#172222'
        c.beginPath();c.moveTo(9,0);c.lineTo(-6,-6);c.lineTo(-3,0);c.lineTo(-6,6);c.closePath();c.stroke();c.fill();c.restore()
      }
    }
    // Sunlit motes drifting across the checkpoint. All motion uses the same paused clock.
    for(let i=0;i<w*h/4600;i++) {
      const x=((i*110351+Math.floor(t*(4+i%6)))%w),y=Math.round((i*3361+4*Math.sin(t+i)+h)%h)
      fill(c,i%3===0?'#ffe9a08f':'#ffeeac64',x,y,i%4===0?2:1,1)
    }
    if (this.flashTime>0) {
      c.globalAlpha=this.flashTime*2
      fill(c,'#fff3c6',0,0,w,h);c.globalAlpha=1
      this.flashTime-=delta
    }
    if (this.hurtTime>0) {
      const g=c.createRadialGradient(w/2,h/2,h*.21,w/2,h/2,w*.55)
      g.addColorStop(0,'#a70e0300');g.addColorStop(1,'#e12918')
      c.globalAlpha=this.hurtTime*1.8;c.fillStyle=g;c.fillRect(0,0,w,h);c.globalAlpha=1
      this.hurtTime-=delta
    }
  }
}
