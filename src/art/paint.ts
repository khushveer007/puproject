import type { Point } from '../game/map'

export type Brush = CanvasRenderingContext2D
export const project = ({x,y}: Point): Point => ({ x: Math.round((x-y)*16), y: Math.round((x+y)*8) })
export const unproject = (x:number,y:number): Point => ({ x: y/16+x/32, y:y/16-x/32 })
export const rng = (seed:number) => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
export function canvas(w:number,h:number) {
  const el = document.createElement('canvas')
  el.width = Math.ceil(w)
  el.height = Math.ceil(h)
  const c = el.getContext('2d')!
  c.imageSmoothingEnabled = false
  return c
}
export function fill(c:Brush, color:string, x:number,y:number,w:number,h:number) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
export function line(c:Brush, color:string, x:number,y:number,u:number,v:number, thickness=1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))))
  c.fillStyle = color
  for (let i=0; i<=n; i++) c.fillRect(Math.round(x+(u-x)*i/n), Math.round(y+(v-y)*i/n), thickness, thickness)
}
export function oval(c:Brush,color:string,x:number,y:number,rx:number,ry:number) {
  c.fillStyle=color
  for (let i=-Math.floor(ry); i<=ry; i++) {
    const dx=Math.round(rx*Math.sqrt(1-(i*i)/(ry*ry)))
    c.fillRect(Math.round(x)-dx,Math.round(y)+i,2*dx+1,1)
  }
}
/** Native pixel projection of an axis-aligned plane. Width and depth are screen pixels. */
export function plane(c:Brush,color:string,x:number,y:number,w:number,d:number) {
  c.fillStyle=color
  for (let i=-d; i<w; i++) {
    const top=Math.floor(Math.abs(i)/2), bottom=Math.ceil(Math.min(i+2*d,2*w-i)/2)
    c.fillRect(Math.round(x+i),Math.round(y)+top,1,Math.max(1,bottom-top))
  }
}
export function box(c:Brush,x:number,y:number,w:number,d:number,h:number,top:string,front:string,side:string) {
  c.fillStyle=front
  for(let i=0;i<w;i++) c.fillRect(x-d+i,y-h+Math.floor((d+i)/2),1,h+1)
  c.fillStyle=side
  for(let i=0;i<d;i++) c.fillRect(x+w-1-i,y-h+Math.floor((w+i)/2),1,h+1)
  plane(c,top,x,y-h,w,d)
}
/** Draw in the local plane of an isometric vertical wall. */
export function face(c:Brush,x:number,y:number,slope:1|-1,paint:()=>void) {
  c.save()
  c.transform(1,0.5*slope,0,1,x,y)
  paint()
  c.restore()
}
export function lettering(c:Brush, text:string, x:number,y:number,width:number,size:number,color:string) {
  c.save()
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='800 '+size+'px "Barlow Condensed"'
  c.fillStyle='#211b1b'
  c.fillText(text,x+1,y+1,width)
  c.fillStyle=color
  c.fillText(text,x,y,width)
  c.restore()
}
