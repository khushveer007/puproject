import { type Brush, box, face, fill, lettering, line, oval, plane, rng } from './paint'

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

export function building(c:Brush,w:number,d:number,floors:number,label:string) {
  const h=floors*47+12
  box(c,0,0,w,d,h,'#b7ad88','#d9a46a','#855844')
  const random=rng(w+d*2)
  for(const sign of [1,-1] as const) {
    const len=sign===1?w:d
    face(c,sign===1?-d:w-d,sign===1?d/2:(w+d)/2,sign,()=>{
      fill(c,'#392d275e',0,-h,len,5)
      fill(c,'#614234',0,-5,len,6)
      for (let j=0;j<floors;j++) {
        const y=-j*47-39
        fill(c,sign===1?'#ffde98':'#a97859',0,y-7,len,3)
        for(let i=7;i<len-21;i+=28) {
          fill(c,'#482d23',i-1,y-1,21,29)
          fill(c,sign===1?'#344642':'#19252b',i,y,19,27)
          fill(c,sign===1?'#54706a':'#394542',i+1,y+3,17,12)
          for(let j=0;j<2;j++) fill(c,random()>.85?'#f1bb70':'#213132',i+2+8*j,y+13,7,11)
          fill(c,'#1e272c',i+9,y,2,26)
          fill(c,sign===1?'#ecbe80':'#946445',i-2,y+27,24,3)
          fill(c,'#4c3d2e',i-2,y+30,24,1)
        }
      }
      const x=Math.floor(len/2)
      fill(c,'#573626',x-22,-39,44,40)
      fill(c,'#242e2d',x-19,-35,38,36)
      fill(c,'#46575a',x-17,-34,34,23)
      fill(c,'#1c2827',x-1,-36,2,37)
      fill(c,'#ddd3a1',x-4,-20,1,7)
      fill(c,'#ddd3a1',x+3,-20,1,7)
      const plaque=Math.min(len-10,Math.max(90,label.length*9))
      fill(c,'#372e25',x-plaque/2-1,-55,plaque+2,20)
      fill(c,label==='FOOD COURT'?'#853a2e':'#2c5046',x-plaque/2,-54,plaque,17)
      lettering(c,label,x,-46,plaque-7,14,'#ffefbd')
    })
  }
  box(c,0,-h,w,d,5,'#eacc96','#fac47b','#bd8556')
  plane(c,'#77533c',0,-h+2,w-14,d-14)
  plane(c,'#aa9475',0,-h+6,w-18,d-18)
  for(let i=0;i<Math.min(w,d)-34;i+=40) {
    box(c,i-10,-h+28+i/2,26,16,13,'#dbcc99','#bba271','#725744')
    oval(c,'#454538',i-6,-h+24+i/2,9,5)
    oval(c,'#797665',i-6,-h+24+i/2,6,3)
  }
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

export function serviceDoor(c:Brush, open:boolean) {
  if (open) {
    fill(c,'#17262b',-23,-52,46,51)
    fill(c,'#667d76',-19,-48,38,42)
    fill(c,'#192a2f',-2,-49,3,43)
    for (const x of [-15, 13]) fill(c,'#d6c4a8',x,-47,2,37)
    return
  }
  fill(c,'#573e3b',-24,-53,48,52)
  fill(c,'#23353a',-20,-49,40,44)
  for (let x=-17;x<=17;x+=8) {
    fill(c,'#617872',x,-47,3,39)
    fill(c,'#a3ad91',x+1,-45,1,35)
  }
  fill(c,'#1a292d',-23,-52,46,3)
  fill(c,'#d4bb8d',-3,-31,6,7)
}
