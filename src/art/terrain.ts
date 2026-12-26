import {
  FOUNTAIN, GATE_LEAF_Y, GATE_SPACING, GATE_WIDTH, GATE_WING, GATE_X, GATE_Y,
  gateWingY, roads, type Rect,
} from '../game/map'
import { type Brush, canvas, fill, line, oval, project, rng } from './paint'

import { borders, buildings, grounds } from '../game/campus'
import { recreation } from './grounds'

function ground(c:Brush,color:string|CanvasPattern,x:number,y:number,w:number,h:number) {
  c.fillStyle=color
  c.beginPath()
  c.moveTo((x-y)*16,(x+y)*8)
  c.lineTo((x+w-y)*16,(x+w+y)*8)
  c.lineTo((x+w-y-h)*16,(x+w+y+h)*8)
  c.lineTo((x-y-h)*16,(x+y+h)*8)
  c.fill()
}

// Several scales of tiled value noise keep the surface mottled as the camera scrolls.
function material(c:Brush,base:number[],contrast:number,seed:number) {
  const n=384, random=rng(seed), tile=canvas(n,n), img=tile.createImageData(n,n)
  const values=new Float32Array(n*n)
  for(const [size,strength] of [[64,1],[16,.52],[6,.27],[2,.35],[1,.85]]) {
    const side=n/size
    const field=Float32Array.from({length:side*side},()=>random()-.5)
    for(let i=0;i<n*n;i++) {
      const x=(i%n)/size, y=Math.floor(i/n)/size
      const col=x|0, row=y|0, right=(col+1)%side, bottom=(row+1)%side
      const a=x-col, b=y-row
      const top=field[col+row*side]*(1-a)+field[right+row*side]*a
      const low=field[col+bottom*side]*(1-a)+field[right+bottom*side]*a
      values[i]+=(top*(1-b)+low*b)*strength
    }
  }
  for(let i=0;i<n*n;i++) {
    const value=Math.round(values[i]*contrast/4)*4
    for(let j=0;j<3;j++) img.data[i*4+j]=base[j]+value*(j===2?.66:1)
    img.data[i*4+3]=255
  }
  tile.putImageData(img,0,0)
  return c.createPattern(tile.canvas,'repeat')!
}

function roadSurface(c:Brush,road:Rect,paint:CanvasPattern) {
  const {x,y,w,h}=road
  ground(c,paint,x,y,w,h)
  if(Math.min(w,h)<4)return
  if(w>h) {
    for(let u=x+2;u<x+w-2;u+=4) ground(c,'#e5d7a2aa',u,y+h/2,2,.11)
  }else{
    for(let v=y+1;v<y+h-2;v+=4)if(x!==30||v<77||v>86)ground(c,'#efe4b79e',x+w/2,v,.12,2)
  }
}

function forecourt(c:Brush,rock:CanvasPattern) {
  const random=rng(523), center=project({x:GATE_X,y:GATE_Y})
  const shoulder=GATE_SPACING+GATE_WIDTH/2, edge=shoulder+GATE_WING
  const end=gateWingY(1)-GATE_Y, street=4.5
  const original=c.getTransform()
  c.save()
  // Draw in metres from the central tower. The rear edge follows the curved wings.
  c.transform(16,8,-16,8,center.x,center.y)
  c.beginPath()
  c.moveTo(-edge,street)
  c.lineTo(-edge,end)
  c.quadraticCurveTo(-shoulder-GATE_WING/2,0,-shoulder,0)
  c.lineTo(-shoulder,-1)
  c.lineTo(shoulder,-1)
  c.lineTo(shoulder,0)
  c.quadraticCurveTo(shoulder+GATE_WING/2,0,edge,end)
  c.lineTo(edge,street)
  c.closePath()
  c.clip()
  c.fillStyle='#a39884';c.fill()
  c.lineWidth=.15;c.strokeStyle='#463e37';c.stroke()
  const stones=['#c6bba5','#c1b7a1','#cbbda7','#c7b9a6','#bdb29e']
  for(let row=0;row<22;row++) {
    for(let x=-edge-.25*(row%2);x<edge;x+=.5) {
      c.fillStyle=stones[Math.floor(random()*stones.length)]
      c.fillRect(x,row*.25-1,.48,.23)
    }
  }
  // Mirror the intersecting dark stone ribbons across the planted median.
  c.beginPath()
  for(const side of [-1,1]) {
    for(const y of [0,street]) {
      c.moveTo(0,street/2)
      c.quadraticCurveTo(side*6.5,street/2,side*6.5,y)
      c.moveTo(side*2,y)
      c.bezierCurveTo(side*2,street/2,side*11,street/2,side*11,street-y)
    }
    c.moveTo(side*7,0)
    c.quadraticCurveTo(side*15.5,0,side*15.5,street)
  }
  c.lineWidth=.32;c.strokeStyle='#e5d9bc';c.stroke()
  c.lineWidth=.21;c.strokeStyle='#736c60';c.stroke()
  // Recessed tracks run between the towers under the sliding iron gates.
  const track=GATE_LEAF_Y-GATE_Y
  c.fillStyle='#4c4b45';c.fillRect(-shoulder,track-.1,shoulder*2,.2)
  c.fillStyle='#ddd2b6';c.fillRect(-shoulder,track+.02,shoulder*2,.045)
  c.fillStyle='#665e52';c.fillRect(-edge,street-.27,edge*2,.27)
  for(let x=-edge;x<edge;x++) {
    c.fillStyle='#d3c6aa';c.fillRect(x,street-.22,.95,.14)
  }
  // Weather the new brickwork with the same grain as the neighbouring paths.
  c.setTransform(original)
  c.globalAlpha=.24
  ground(c,rock,GATE_X-edge,GATE_Y-1,edge*2,street+1)
  c.restore()
}

const tileSize=512
export type InTile = (r:Rect,pad?:number)=>boolean
export class Terrain {
  private tiles=new Map<string,HTMLCanvasElement>()
  private grass:CanvasPattern
  private rock:CanvasPattern
  private asphalt:CanvasPattern
  constructor(private shadows:(c:Brush,x:number,y:number,size:number)=>void){
    const c=canvas(1,1)
    this.grass=material(c,[116,129,67],36,19)
    this.rock=material(c,[160,148,123],16,7)
    this.asphalt=material(c,[96,98,92],19,3)
  }
  draw(c:Brush,left:number,top:number){
    const size=tileSize
    for(let y=Math.floor(top/size)*size;y<top+c.canvas.height;y+=size){
      for(let x=Math.floor(left/size)*size;x<left+c.canvas.width;x+=size){
        const id=x+','+y
        let tile=this.tiles.get(id)
        if(!tile){
          const ctx=canvas(size,size);tile=ctx.canvas
          ctx.translate(-x,-y)
          this.paint(ctx,x,y);this.shadows(ctx,x,y,size)
        }else this.tiles.delete(id)
        this.tiles.set(id,tile)
        c.drawImage(tile,x-left,y-top)
      }
    }
    while(this.tiles.size>Math.max(26,(1+Math.ceil(c.canvas.width/size))*(1+Math.ceil(c.canvas.height/size)))){
      const key=this.tiles.keys().next().value!
      this.tiles.get(key)!.width=0;this.tiles.delete(key)
    }
  }
  private paint(c:Brush,left:number,top:number){
  const {grass,rock,asphalt}=this
  const inTile:InTile=({x,y,w,h},pad=0)=>16*(x-y-h)-pad<left+tileSize&&16*(x-y+w)+pad>=left&&8*(x+y+w+h)+pad>=top&&8*(x+y)-pad<top+tileSize
  const local=roads.filter(r=>inTile(r,80))
  const random=rng(3284+left*151+top)
  c.fillStyle=grass;c.fillRect(left,top,tileSize,tileSize)
  for(let i=0;i<1650;i++){
    const x=left+Math.floor(random()*tileSize),y=top+Math.floor(random()*tileSize)
    const j=random()
    if(j<.14) oval(c,j<.07?'#e6c57630':'#4f643934',x,y,3+random()*16,2+random()*5)
    else {
      fill(c,'#363e2860',x,y,3,1)
      fill(c,j<.55?'#b6bf57':'#747d3b',x+1,y-1,1,2)
      fill(c,j>.92?'#f7ce64':'#989f42',x+3,y-2,1,2)
    }
  }
  for(const r of borders)if(inTile(r))ground(c,'#142f2890',r.x,r.y,r.w,r.h)
  for(const b of buildings)if(inTile(b,80)){
    ground(c,rock,b.x-.8,b.y-.8,b.w+1.6,b.h+3.6)
    ground(c,'#5742388a',b.x-.1,b.y-.1,b.w+.2,b.h+.3)
    for(let i=0;i<b.w;i++)ground(c,'#51422d61',b.x+i,b.y+b.h,.055,2.8)
  }
  // Walkways are continuous across every junction.
  for (const {x,y,w,h} of local) ground(c,rock,x-2,y-2,w+4,h+4)
  for(const {x,y,w,h} of local) {
    for(let i=0;i<=w+4;i++) {
      ground(c,'#65584e72',x-2+i,y-2,.06,h+4)
      ground(c,'#f4d89d66',x-1.94+i,y-2,.05,h+4)
    }
    for(let i=0;i<=h+4;i++) ground(c,'#6055496b',x-2,y-2+i,w+4,.07)
    ground(c,'#38372f',x-.26,y-.26,w+.52,h+.52)
    for(let i=0;i<w;i++) for(const v of [y-.32,y+h+.08])
      ground(c,i%2?'#393a30':'#d1ac5b',x+i,v,1,.23)
    for(let i=0;i<h;i++) for(const u of [x-.32,x+w+.08])
      ground(c,i%2?'#393a30':'#d9af53',u,y+i,.23,1)
  }
  for(const road of local) roadSurface(c,road,asphalt)
  for(const x of [30.5,41.45]) ground(c,'#d9d6b7ab',x,65,.1,35)
  for(const x of [13.5,21.45,50.5,58.45]) ground(c,'#c9c7aa96',x,25,.09,31)
  for(const y of [25.5,53]) for(const x of [13.6,50.6]) {
    for(let i=0;i<8;i++) ground(c,'#e1dbc09c',x+i,y,.55,2)
  }
  // The center lane divides at the gate.
  for(const x of [35.82,36.12]) ground(c,'#d1aa55',x,81.5,.1,18.5)
  if(inTile({x:14,y:76,w:44,h:8},24))forecourt(c,rock)
  for(const g of grounds)if(inTile(g,15))recreation(c,g)
  for(const r of local){
    const rand=rng(r.x*333+r.y*733+11)
    for(let i=0;i<r.w*r.h*1.45;i++) {
      const {x,y}=project({x:r.x+rand()*r.w,y:r.y+rand()*r.h})
      const value=rand()
      if(value<.06){
        oval(c,'#34373327',x,y,2+rand()*11,1+rand()*5)
        const u=x+Math.floor(rand()*14-7),v=y+Math.floor(rand()*11-5)
        line(c,'#b1ad9652',x,y+1,u,v+1);line(c,'#272e307d',x,y,u,v)
      }else if(value>.96){
        fill(c,'#26252190',x,y,5,3);fill(c,value>.98?'#cdcab0':'#927049',x+1,y-1,4,3)
      }else fill(c,value<.5?'#35343091':'#c49442ad',x,y,1+rand()*2,1)
    }
  }
  // Dry rust-red stains and scattered debris at the abandoned checkpoint.
  for(const [u,v] of [[32.9,85.6],[38.8,89.5],[35,76],[31.8,91],[41.6,85],[37,63],[23,62],[54,41],[17,35],[41,22],[35,13]]) {
    const {x,y}=project({x:u,y:v})
    if(x<left-50||x>left+tileSize+50||y<top-45||y>top+tileSize+45)continue
    const random=rng(u*10+v*151)
    for(let i=0;i<66;i++) {
      const dx=(random()-.5)*48,dy=(random()-.5)*24
      const r=random()*Math.max(1,7-Math.hypot(dx,dy*2)/2)
      oval(c,random()<.55?'#53211a98':'#7a241dc2',Math.floor(x+dx),Math.floor(y+dy),r,r/2+.1)
    }
  }
  for(const y of [40,41]) ground(c,rock,23,y,26,1)
  ground(c,rock,FOUNTAIN.x-1,FOUNTAIN.y-1,FOUNTAIN.w+2,FOUNTAIN.h+2)
  }
}
