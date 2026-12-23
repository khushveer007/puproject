import { type Point, roads, BLOCKS, buildings, EXIT, EXIT_RADIUS, gateOpenings, LANDMARKS, PARK, ROUTES, SPAWN } from './map'
import type { Simulation } from './sim'
import type { Brush } from '../art/paint'

/** Local radar uses the same bearing as the isometric world. The full map fits both routes. */
export function radar(c:Brush, run:Simulation, large=false) {
  const {width:w,height:h}=c.canvas
  const p=run.player, center=large?{x:36,y:49}:p
  const axis=large?5.8:7.5
  const dx=(x:number,y:number)=>w/2+(x-y-center.x+center.y)*axis
  const dy=(x:number,y:number)=>h/2+(x+y-center.x-center.y)*axis*(large?.76:.65)
  c.save()
  c.fillStyle='#1c2824';c.fillRect(0,0,w,h)
  c.save()
  const k=large?.76:.65
  c.setTransform(axis,axis*k,-axis,axis*k,dx(0,0),dy(0,0))
  c.fillStyle='#414e3a'; c.fillRect(0,0,72,100)
  c.fillStyle='#627052'; c.fillRect(PARK.x,PARK.y,PARK.w,PARK.h)
  for(const r of roads) {
    c.fillStyle='#656553'; c.fillRect(r.x-1,r.y-1,r.w+2,r.h+2)
  }
  for(const r of roads) {
    c.fillStyle='#525555';c.fillRect(r.x,r.y,r.w,r.h)
  }
  for(const r of BLOCKS) {
    c.fillStyle='#222c2c';c.fillRect(r.x,r.y,r.w,r.h)
    c.strokeStyle='#7e8271';c.lineWidth=.15;c.strokeRect(r.x,r.y,r.w,r.h)
  }
  c.fillStyle='#827b64'
  for(const r of buildings) c.fillRect(r.x,r.y,r.w,r.h)
  c.fillStyle='#f7d88bba'
  for(const opening of gateOpenings) c.fillRect(opening.x,opening.y,opening.w,opening.h)
  c.restore()
  c.strokeStyle='#eef3a811'; c.lineWidth=1
  for(let i=0;i<w;i+=32){ c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke() }
  for(let i=0;i<h;i+=32){ c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke() }
  if(large) {
    c.lineWidth=3;c.setLineDash([7,5]);c.strokeStyle='#feeabbbf'
    for(const route of ROUTES) {
      c.beginPath()
      for(const {x,y} of route)c.lineTo(dx(x,y),dy(x,y))
      c.stroke()
    }
    c.setLineDash([])
    const tones: Record<string,string> = { admin:'#e8d9a4', green:'#a9ee9d', sports:'#c9a3ff', hostel:'#8edaf2', food:'#ffc86a', hospital:'#6bd49a' }
    for (const landmark of LANDMARKS) {
      const x=dx(landmark.x,landmark.y), y=dy(landmark.x,landmark.y)
      c.fillStyle='#101a17e8'
      const textW=Math.min(w*.36, c.measureText(landmark.label).width+14)
      c.fillRect(x-textW/2,y-12,textW,20)
      c.fillStyle=tones[landmark.tone]
      c.font='700 10px "Barlow Condensed"'
      c.textAlign='center'
      c.fillText(landmark.label,x,y+2,textW-6)
    }
  }
  function dot({x,y}:Point,color:string,r:number,square=false) {
    c.save()
    c.translate(Math.round(dx(x,y)),Math.round(dy(x,y)))
    c.fillStyle=color;c.strokeStyle='#161c1c';c.lineWidth=2
    c.beginPath()
    if(square) {c.rotate(Math.PI/4); c.rect(-r,-r,r*2,r*2)}
    else c.arc(0,0,r,0,Math.PI*2)
    c.fill(); c.stroke();c.restore()
  }
  dot(EXIT,'#affea065',EXIT_RADIUS*axis)
  dot(EXIT,'#affea0',large?9:6,true)
  for(const s of run.supplies) if(!s.taken) dot(s,'#fffbe3',large?5:4,true)
  for(const z of run.zombies)dot(z,z.stun?'#90c9c8':'#ff735b',large?6:5)
  for(const l of run.lures)dot(l,'#65daf8',5)
  if(!large) {
    // Point to extraction when the exit lies outside the local radar.
    const x=dx(EXIT.x,EXIT.y)-w/2,y=dy(EXIT.x,EXIT.y)-h/2
    const scale=Math.min((w/2-18)/Math.abs(x),(h/2-19)/Math.abs(y))
    if(scale<1) {
      c.save();c.translate(w/2+x*scale,h/2+y*scale);c.rotate(Math.atan2(y,x))
      c.beginPath();c.moveTo(10,0);c.lineTo(-5,-10);c.lineTo(-5,10);c.closePath()
      c.fillStyle='#b4ff9a';c.fill();c.strokeStyle='#151d1a';c.lineWidth=2;c.stroke();c.restore()
    }
  }
  c.strokeStyle='#ffdc63a1';c.lineWidth=2;c.beginPath();c.arc(dx(p.x,p.y),dy(p.x,p.y),15,0,Math.PI*2);c.stroke()
  dot(p,'#ffd04e',9)
  if(large) {
    const label=(s:string,x:number,y:number)=>{
      c.font='700 26px "Barlow Condensed"';c.textAlign='center'
      const left=dx(x,y),top=dy(x,y),textW=c.measureText(s).width+22
      c.fillStyle='#111b18eb';c.fillRect(left-textW/2,top-24,textW,34)
      c.fillStyle='#f4e8c8';c.fillText(s,left,top+1)
    }
    label('ENTRY GATE',SPAWN.x,96);label('F7 FOOD COURT',36,.3);label('WATCHER’S PARK',45,39)
    label('ROUTE A',10,44);label('ROUTE B',62,39)
  }
  c.restore()
}
