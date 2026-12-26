import { type Point, roads, BLOCKS, buildings, gateOpenings, WORLD } from './map'
import { directory, grounds, type Address } from './campus'
import { type Simulation } from './sim'
import { type Brush } from '../art/paint'
import { allyColors } from '../art/world'

const colors:Record<string,string>={Academic:'#c79c77',Medical:'#83c4aa',Dining:'#ebaa57',Residences:'#7fa7bb',Sports:'#aca3ce',Gardens:'#95bf72',Services:'#c9ba9a'}
const points=['MAIN','A19','A16','G3','C1','MP','E2','A23','G11','A25','H25','A22','A12','G5','G7','F8','A9','H17','E3','H31','G1','A21','FG','E5','G2','A29','BOTA','H33']
const short:Record<string,string>={A19:'PIT',G3:'Football',A25:'C. V. Raman',C1:'Library',A12:'Medical',A22:'Design',E2:'Sevashram',A23:'Bose Bhawan',G11:'Indoor sports',H25:'Atal',H33:'Azad',G7:'Main field',G5:'Cricket',A16:'Architecture',A9:'Polytechnic',A21:'Sciences',G1:'Courts',E3:'Ayurved',F8:'Capitol',H17:'Dhyan',A29:'Arts',BOTA:'Botanical',FG:'Fountain',G2:'Training',E5:'Hospital',H31:'Sardar'}
// The directory preserves the university guide's orientation. The small
// radar rotates to match the player's on-screen WASD directions.
function atlasScale(width:number,height:number){return Math.min((width-52)/WORLD.h,(height-48)/WORLD.w)}
export function mapPoint(c:HTMLCanvasElement,x:number,y:number):Point{
  const s=atlasScale(c.width,c.height)
  return {x:WORLD.x+WORLD.w/2+(y-c.height/2)/s,y:WORLD.y+WORLD.h/2-(x-c.width/2)/s}
}
export function addressAt(p:Point):Address|undefined{
  let best=Infinity,hit:Address|undefined
  for(const item of directory){
    const r=item.area
    const d=Math.hypot(Math.max(r.x-p.x,p.x-r.x-r.w,0),Math.max(r.y-p.y,p.y-r.y-r.h,0))
    if(d<best&&d<8){best=d;hit=item}
  }
  return hit
}
export function radar(c:Brush,run:Simulation,large=false,pin?:Point,route:Point[]=[]){
  const {width:w,height:h}=c.canvas,p=run.player
  const s=large?atlasScale(w,h):6.7
  const cx=WORLD.x+WORLD.w/2,cy=WORLD.y+WORLD.h/2
  const dx=(q:Point)=>w/2+(large?cy-q.y:q.x-p.x-q.y+p.y)*s
  const dy=(q:Point)=>h/2+(large?q.x-cx:(q.x+q.y-p.x-p.y)*.65)*s
  c.save();c.fillStyle='#15211e';c.fillRect(0,0,w,h);c.save()
  const origin={x:0,y:0}
  if(large)c.setTransform(0,s,-s,0,dx(origin),dy(origin))
  else c.setTransform(s,s*.65,-s,s*.65,dx(origin),dy(origin))
  c.fillStyle=large?'#3e513c':'#465339';c.fillRect(WORLD.x,WORLD.y,WORLD.w,WORLD.h)
  for(const g of grounds){
    c.fillStyle=({parking:'#717163',garden:'#608b4f',pool:'#427e92',water:'#407471',basketball:'#965846',tennis:'#548892',volleyball:'#965846'} as Record<string,string>)[g.surface]??'#587749'
    c.fillRect(g.x,g.y,g.w,g.h)
    if(large){c.strokeStyle='#c5d39a83';c.lineWidth=.6;c.strokeRect(g.x+.65,g.y+.65,g.w-1.3,g.h-1.3)}
  }
  c.fillStyle=large?'#94927d':'#605e53'
  for(const r of roads)c.fillRect(r.x-.5,r.y-.5,r.w+1,r.h+1)
  c.fillStyle=large?'#757362':'#525555'
  for(const r of roads)c.fillRect(r.x,r.y,r.w,r.h)
  for(const r of BLOCKS){
    c.fillStyle=r.w>70&&r.h>2?'#1c2c28':'#222c2c';c.fillRect(r.x,r.y,r.w,r.h)
    if(!large){c.strokeStyle='#7e8271';c.lineWidth=.15;c.strokeRect(r.x,r.y,r.w,r.h)}
  }
  if(large){
    for(const a of directory){
      if(!('facade' in a.area))continue
      const r=a.area;c.fillStyle=colors[a.group];c.fillRect(r.x+.45,r.y+.45,r.w-.9,r.h-.9)
      c.fillStyle='#17222133';c.fillRect(r.x+.5,r.y+.5,1.7,r.h-.8)
    }
  }else{
    c.fillStyle='#827b64';for(const b of buildings)c.fillRect(b.x,b.y,b.w,b.h)
  }
  c.fillStyle='#f7d88bba';for(const r of gateOpenings)c.fillRect(r.x,r.y,r.w,r.h)
  c.restore();c.strokeStyle='#eef3a811';c.lineWidth=1
  const step=large?66:32
  for(let i=0;i<w;i+=step){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}
  for(let i=0;i<h;i+=step){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
  const objective=run.mode==='tour'?undefined:run.objective
  const goal=pin??objective,ink=pin?'#8de7ff':run.hasBeacon?'#ffdc71':'#affea0'
  if(route.length){
    c.beginPath();c.moveTo(dx(p),dy(p))
    for(const a of route)c.lineTo(dx(a),dy(a))
    c.strokeStyle='#15211cca';c.lineWidth=large?9:6;c.stroke();c.setLineDash([9,5]);c.strokeStyle=ink;c.lineWidth=large?5:3;c.stroke();c.setLineDash([])
  }
  function dot(q:Point,color:string,r:number,square=false){
    const x=dx(q),y=dy(q)
    if(x<-r||x>w+r||y<-r||y>h+r)return
    c.save();c.translate(Math.round(x),Math.round(y));c.fillStyle=color;c.strokeStyle='#111c1a';c.lineWidth=2;c.beginPath()
    if(square){c.rotate(Math.PI/4);c.rect(-r,-r,r*2,r*2)}else c.arc(0,0,r,0,Math.PI*2)
    c.fill();c.stroke();c.restore()
  }
  for(const a of run.supplies)if(!a.taken)dot(a,'#fffbe3',large?5:4,true)
  for(const z of run.zombies)dot(z,z.stun?'#90c9c8':'#ff735b',large?6:5)
  for(const l of run.lures)dot(l,'#65daf8',5)
  if(large){
    const used:{x:number;y:number;width:number}[]=[]
    const tag=(q:Point,title:string,pigment:string,priority=false)=>{
      c.font='700 23px "Barlow Condensed"';c.textAlign='center';c.textBaseline='middle'
      const width=c.measureText(title).width+18
      const x=Math.min(w-width/2-5,Math.max(width/2+5,dx(q))),y=Math.max(19,Math.min(h-20,dy(q)-(priority?28:14)))
      if(used.some(r=>Math.abs(x-r.x)<(width+r.width)/2+5&&Math.abs(y-r.y)<35))return
      c.fillStyle=priority?'#101b1a':'#15201fe8';c.fillRect(x-width/2,y-15,width,30)
      c.fillStyle=pigment;c.fillText(title,x,y);used.push({x,y,width})
    }
    if(goal&&'code' in goal){
      const a=directory.find(a=>a.code===goal.code)
      if(a)tag(goal,a.code+' · '+(short[a.code]??a.name),ink,true)
    }
    for(const code of points){
      const a=directory.find(a=>a.code===code)!
      if(a.code!==(goal as Address)?.code)tag(a,short[code]??a.name,'#f6efda')
    }
  }
  if(objective)dot(objective,run.hasBeacon?'#ffda65':'#b4ff9a',large?11:8,true)
  if(pin)dot(pin,ink,large?11:9,true)
  if(!large&&goal){
    const x=dx(goal)-w/2,y=dy(goal)-h/2,scale=Math.min((w/2-17)/Math.abs(x),(h/2-17)/Math.abs(y))
    if(scale<1){c.save();c.translate(w/2+x*scale,h/2+y*scale);c.rotate(Math.atan2(y,x))
      c.beginPath();c.moveTo(11,0);c.lineTo(-6,-11);c.lineTo(-6,11);c.closePath();c.fillStyle=ink;c.fill();c.strokeStyle='#172021';c.lineWidth=2;c.stroke();c.restore()}
  }
  for(const a of run.teammates)dot(a,a.downed?'#ff8978':allyColors[a.slot%4],8)
  c.strokeStyle='#ffdc63da';c.lineWidth=2;c.beginPath();c.arc(dx(p),dy(p),15,0,Math.PI*2);c.stroke()
  dot(p,'#ffd04e',9);c.restore()
}
