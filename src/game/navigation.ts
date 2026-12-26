import { BLOCKS, DOORS, WORLD, type Point, type Rect } from './map'

export const RADIUS = .32
export type Doors = Record<string, boolean>
export const distance = (a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const expand = ({x,y,w,h}:Rect) => ({x:x-RADIUS,y:y-RADIUS,w:w+2*RADIUS,h:h+2*RADIUS})
const walls=BLOCKS.map(expand)
const gates=DOORS.map(d=>({...expand(d),id:d.id}))
const contains=(x:number,y:number,r:Rect)=>x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h
const inside=(x:number,y:number)=>x>=WORLD.x+RADIUS && x<=WORLD.x+WORLD.w-RADIUS && y>=WORLD.y+RADIUS && y<=WORLD.y+WORLD.h-RADIUS
const cell=(x:number,y:number)=>Math.floor(x/8)+Math.floor(y/8)*128
const buckets = new Map<number,Rect[]>()
for(const wall of walls) for(let x=Math.floor(wall.x/8);x<=Math.floor((wall.x+wall.w)/8);x++) {
  for(let y=Math.floor(wall.y/8);y<=Math.floor((wall.y+wall.h)/8);y++) {
    const id=x+y*128, group=buckets.get(id)??[]
    group.push(wall); buckets.set(id,group)
  }
}
const empty: Rect[]=[]
export function free(x:number,y:number,doors?:Doors) {
  if(!inside(x,y))return false
  for(const r of buckets.get(cell(x,y))??empty)if(contains(x,y,r))return false
  if(doors)for(const g of gates)if(!doors[g.id] && contains(x,y,g))return false
  return true
}
export function canStand(p:Point,doors?:Doors){return free(p.x,p.y,doors)}
export function insideGate(p:Point,id:string){return gates.some(g=>g.id===id && contains(p.x,p.y,g))}
function hit(a:Point,b:Point,r:Rect){
  if((r.x>a.x && r.x>b.x)||(r.x+r.w<a.x && r.x+r.w<b.x)||
     (r.y>a.y && r.y>b.y)||(r.y+r.h<a.y && r.y+r.h<b.y))return false
  const dx=b.x-a.x,dy=b.y-a.y
  const normal=dx*(2*(r.y-a.y)+r.h)-dy*(2*(r.x-a.x)+r.w)
  return Math.abs(normal)<=Math.abs(dx)*r.h+Math.abs(dy)*r.w
}
export function canWalk(a:Point,b:Point,doors?:Doors){
  if(!inside(a.x,a.y)||!inside(b.x,b.y))return false
  if(doors)for(const g of gates)if(!doors[g.id]&&hit(a,b,g))return false
  const first=cell(a.x,a.y),last=cell(b.x,b.y)
  const nearby=first===last?(buckets.get(first)??empty):walls
  for(const wall of nearby)if(hit(a,b,wall))return false
  return true
}

// A one-metre navigation lattice, with continuous exact collision tests at
// both ends and along every edge. Only the local links are calculated on a
// first visit. Dynamic gates are checked at query time, never cached as open.
const stride=WORLD.w, size=stride*WORLD.h
const point=(n:number):Point=>({x:WORLD.x+n%stride+.5,y:WORLD.y+Math.floor(n/stride)+.5})
const index=(x:number,y:number)=>Math.floor(x-WORLD.x)+Math.floor(y-WORLD.y)*stride
const links=new Int16Array(size).fill(-1)
const steps=[1,-1,stride,-stride,stride+1,stride-1,-stride+1,-stride-1]
function edges(id:number,from:Point){
  if(links[id]>=0)return links[id]
  let mask=0
  for(let i=0;i<8;i++){
    const next=id+steps[i]
    if(next<0||next>=size)continue
    const p=point(next)
    if(Math.abs(p.x-from.x)<2&&canWalk(from,p))mask|=1<<i
  }
  return links[id]=mask
}
// Search workspaces are reused synchronously. The generation separates one
// route from the next without clearing the entire campus for a short detour.
const seen=new Uint32Array(size),closed=new Uint32Array(size),cost=new Float64Array(size),prev=new Int32Array(size)
let generation=0
class OpenSet {
  nodes:number[]=[]
  scores:number[]=[]
  push(id:number,f:number){
    let n=this.nodes.length
    while(n>0){
      const parent=(n-1)>>1
      if(this.scores[parent]<=f)break
      this.nodes[n]=this.nodes[parent];this.scores[n]=this.scores[parent];n=parent
    }
    this.nodes[n]=id;this.scores[n]=f
  }
  pop(){
    const head=this.nodes[0],last=this.nodes.pop()!,f=this.scores.pop()!
    if(this.nodes.length){
      let n=0
      for(;;){
        let child=2*n+1
        if(child>=this.nodes.length)break
        if(this.scores[child+1]<this.scores[child])child++
        if(this.scores[child]>=f)break
        this.nodes[n]=this.nodes[child];this.scores[n]=this.scores[child];n=child
      }
      this.nodes[n]=last;this.scores[n]=f
    }
    return head
  }
}

export function pathTo(from:Point,to:Point,doors?:Doors):Point[]{
  if(!canStand(from,doors)||!canStand(to,doors))return []
  if(canWalk(from,to,doors))return [to]
  if(++generation>=0xffffffff){seen.fill(0);closed.fill(0);generation=1}
  const open=new OpenSet()
  const offer=(id:number,p:Point,g:number,parent:number)=>{
    if(seen[id]===generation&&cost[id]<=g)return
    seen[id]=generation;prev[id]=parent;cost[id]=g
    const x=Math.abs(p.x-to.x),y=Math.abs(p.y-to.y)
    open.push(id,g+Math.max(x,y)+.41421356*Math.min(x,y))
  }
  for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
    if(!inside(from.x+x,from.y+y))continue
    const id=index(from.x+x,from.y+y),p=point(id)
    if(canWalk(from,p,doors))offer(id,p,distance(from,p),-1)
  }
  while(open.nodes.length){
    const id=open.pop()
    if(closed[id]===generation)continue
    closed[id]=generation
    const p=point(id)
    if(Math.abs(p.x-to.x)<3&&Math.abs(p.y-to.y)<3&&canWalk(p,to,doors)){
      const raw=[to]
      for(let j=id;j>=0;j=prev[j])raw.push(point(j))
      raw.reverse()
      const route:Point[]=[]
      let anchor=from
      for(let i=1;i<raw.length;i++){
        if(!canWalk(anchor,raw[i],doors)){anchor=raw[i-1];route.push(anchor)}
      }
      route.push(to)
      return route
    }
    const mask=edges(id,p)
    for(let i=0;i<8;i++){
      if(!(mask&(1<<i)))continue
      const next=id+steps[i]
      if(closed[next]===generation)continue
      const q=point(next)
      if(doors&&gates.some(g=>!doors[g.id]&&hit(p,q,g)))continue
      offer(next,q,cost[id]+(i<4?1:Math.SQRT2),id)
    }
  }
  return []
}
