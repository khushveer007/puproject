import { type Brush, box, face, fill, line, oval, plane } from './paint'

export function fence(c:Brush,span:number,flip:boolean,end:boolean) {
  c.save()
  if (flip) c.scale(-1,1)
  box(c,0,-3,span,6,7,'#e2be89','#996645','#754631')
  box(c,0,-10,span,6,2,'#f7dba5','#d69a60','#a16b45')
  face(c,-3,0,1,()=>{
    fill(c,'#17212a',0,-15,span+1,2)
    fill(c,'#20262b',0,-29,span+1,2)
    fill(c,'#677165',0,-29,span+1,1)
    for (let i=2;i<span;i+=4) {
      fill(c,'#171e22',i,-32,2,21)
      fill(c,'#565c50',i,-32,1,19)
      fill(c,'#232724',i-1,-32,3,2)
    }
  })
  for(const x of end?[0,span]:[0]) {
    box(c,x,x/2-4,8,8,34,'#e7b986','#d89354','#895738')
    box(c,x,x/2-39,10,10,3,'#fff3bb','#ffcb82','#ac7550')
  }
  c.restore()
}

export function lamp(c:Brush,flip:boolean) {
  c.save()
  if(flip) c.scale(-1,1)
  oval(c,'#252a25',0,-1,5,3)
  fill(c,'#1b2427',-2,-70,4,70)
  fill(c,'#90977a',-2,-67,1,61)
  fill(c,'#273332',-3,-12,6,10)
  fill(c,'#746b4b',-2,-12,2,9)
  line(c,'#1c2729',-2,-71,8,-74,3)
  line(c,'#354344',2,-60,10,-72,1)
  line(c,'#172528',8,-74,24,-66,3)
  line(c,'#aea98a',8,-74,23,-67)
  oval(c,'#111b20',23,-64,8,4)
  oval(c,'#899587',22,-66,7,2)
  oval(c,'#f5c276',23,-62,6,2)
  line(c,'#fffae1',19,-62,26,-62)
  c.restore()
}

export function supply(c:Brush,taken:boolean) {
  box(c,0,-13,14,14,10,'#545a3f','#7f7549','#464534')
  box(c,0,-22,14,14,2,'#b2a572','#4b453a','#33352d')
  if (taken) {
    plane(c,'#302c27',0,-22,12,12)
    return
  }
  box(c,0,-25,15,15,3,'#bca363','#998145','#6d5939')
  for(const x of [2,11]) {
    line(c,'#363931',x,-28+x/2,x-15,-20+x/2,2)
    fill(c,'#3a3831',x-15,-20+x/2,2,14)
  }
  fill(c,'#ffe3a1',-2,-23,4,5)
  fill(c,'#ffe3a1',-5,-21,10,2)
  fill(c,'#dfb94e',-9,-13,5,4)
}

export function serviceDoor(c:Brush,open:boolean){
  for(const side of [-1,1]){
    c.save()
    c.translate(28*side,14*side)
    c.transform(open?0.25:-side,open?-0.6:-side*.5,0,1,0,0)
    for(const v of [-30,-8])fill(c,'#2a3537',0,v,29,3)
    for(let i=1;i<28;i+=4){fill(c,'#1b2226',i,-32,2,26);fill(c,'#687976',i,-32,1,25)}
    if(!open)fill(c,'#f3bd50',24,-20,4,6)
    c.restore()
  }
}
