import { GATE_DEPTH, GATE_LEAF, GATE_SPACING, GATE_WIDTH, GATE_WING, GATE_Y, gateWingY } from '../game/map'
import { type Brush, box, face, fill, line, oval, plane, rng } from './paint'

const width = GATE_WIDTH * 16, depth = GATE_DEPTH * 16
const span = (GATE_SPACING - GATE_WIDTH) * 16
const iron = '#1b2228', steel = '#475053'
const stone = ['#f9eedf', '#e6d7c7', '#998784'] as const
const trim = ['#fff9e9', '#fff0d9', '#bca69d'] as const
const seam = ['#cab4a0', '#988075', '#67575a'] as const
const plinth = ['#ebd9c4', '#c9b29e', '#776b6b'] as const

// Horizontal courses share the same ground centre, including their overhangs.
function course(c: Brush, w: number, d: number, z: number, h: number, colors: readonly [string,string,string]) {
  box(c, Math.round((d-w)/2), Math.round(-(w+d)/4)-z, w, d, h, ...colors)
}

function weather(c: Brush, w: number, h: number) {
  const roll = rng(w*73+h)
  for (let i=0; i<w*h/25; i++) {
    fill(c, roll()<.6?'#75584c1a':'#fffce744', roll()*(w-3)+1, -h+roll()*(h-1), 1+roll()*2, 1)
  }
  for (let x=2; x<w; x+=3) fill(c,'#67493d12',x,-h,1,roll()*h*.24)
}

// A thin ledge shades the stone immediately below it.
function shade(c: Brush, x: number, y: number, w: number) {
  fill(c,'#4532345c',x,y,w,1)
  fill(c,'#70524735',x,y+1,w,2)
  fill(c,'#866b601c',x,y+3,w,2)
}

/** A little bronze shield, open book and two laurel sprays. */
function crest(c: Brush) {
  for (const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    line(c,iron,1,6,9,3,2)
    line(c,iron,8,4,11,-3,2)
    for (let i=0;i<3;i++) {
      const x=7+i*2, y=4-i*3
      line(c,iron,x,y,x-1,y-4,2)
      line(c,iron,x,y,x+3,y-2,2)
      fill(c,'#a79164',x+1,y-1,1,1)
    }
    line(c,iron,0,7,10,7,2)
    line(c,iron,0,-5,5,-6,2)
    fill(c,iron,0,-4,6,6)
    line(c,iron,5,1,1,5,2)
    line(c,'#c4a467',1,-1,4,-2)
    line(c,'#c4a467',1,1,4,0)
    c.restore()
  }
  fill(c,iron,-3,0,6,5)
  fill(c,'#ead197',-1,-2,2,4)
  fill(c,iron,-1,-8,2,3)
}

// Wrought-iron sliding leaves sit just inside the jambs. Each one rises to a
// spear point at its free edge, leaving the lane between them clear.
export function gateLeaf(c: Brush, side: number) {
  const w=GATE_LEAF*16
  face(c,-w/2,-w/4,1,()=>{
    if (side===1) { c.translate(w,0); c.scale(-1,1) }
    for (const y of [-6,-11,-27,-30]) {
      fill(c,iron,0,y,w,2)
      fill(c,'#7f8372',0,y,w,1)
    }
    for (let x=0;x<w;x++) {
      const top=-36-Math.round(8*Math.sin(x/w*Math.PI/2))
      fill(c,iron,x,top,1,2)
      fill(c,steel,x,top+3,1,1)
      if (x%4===0) {
        fill(c,iron,x,top-2,1,-top+1)
        fill(c,iron,x-1,top-3,3,2)
        fill(c,'#bc9656',x,top-4,1,2)
        for (const s of [-1,1]) line(c,steel,x,-19+s*7,x+2,-19)
      }
    }
    fill(c,iron,w-2,-46,3,46)
    fill(c,steel,w-2,-44,1,42)
    fill(c,'#d2ab68',w-2,-48,2,3)
    oval(c,iron,w-7,-35,6,6)
    line(c,'#af8d53',w-10,-36,w-7,-33)
    line(c,'#c8a567',w-7,-33,w-4,-36)
    fill(c,'#c8a567',w-7,-38,1,5)
  })
}

function jamb(c: Brush, w: number, d: number, h: number) {
  course(c,w+2,d+2,0,3,seam)
  course(c,w,d,3,8,plinth)
  course(c,w+2,d+2,11,2,trim)
  course(c,w,d,13,h-17,stone)
  for (const sign of [1,-1] as const) {
    const length=sign===1?w:d
    face(c,sign===1?-(w+d)/2:(w-d)/2,sign===1?(d-w)/4:(w+d)/4,sign,()=>{
      shade(c,0,4-h,length)
      fill(c,'#55433d36',length-2,-h,2,h)
      fill(c,'#fff9db69',0,-h,1,h)
      for (let y=13;y<h-5;y+=17) {
        fill(c,'#4435362b',0,-y,length,1)
        fill(c,'#fff8e348',0,1-y,length,1)
      }
      weather(c,length,h)
    })
  }
  course(c,w+2,d+2,h-4,2,seam)
  course(c,w+4,d+4,h-2,3,trim)
}

function grille(c: Brush, opening: number, h: number, central: boolean) {
  // The centre screen is glazed. The two side portals have iron pedestrian gates.
  face(c,-opening/2-9,4.5-opening/4,1,()=>{
    if (central) {
      fill(c,'#29363a',0,-h,opening,h)
      for (let y=0;y<h-6;y+=12) {
        fill(c,'#53645e',2,-h+y+2,opening-4,9)
        fill(c,'#7a9283',3,-h+y+2,6,8)
        fill(c,'#acc0a3',4,-h+y+2,3,2)
        line(c,'#91a88f',opening-9,-h+y+9,opening-4,-h+y+4)
        fill(c,iron,0,-h+y,opening,2)
      }
      for (let x=opening/4;x<opening;x+=opening/2) fill(c,iron,x,-h,1,h)
      shade(c,0,-h,opening)
    }
    const height=central?h:39
    for (let x=0;x<=opening;x+=central?opening/2:4) {
      fill(c,iron,x-1,-height,central?3:2,height)
      fill(c,steel,x-1,-height+1,1,height-3)
    }
    for (const y of [height, height-5, 10, 4]) fill(c,iron,0,-y,opening,2)
    if (!central) for (let x=0;x<opening;x+=8) {
      for (const s of [-1,1]) {
        line(c,iron,x+4,-22+8*s,x,-22)
        line(c,iron,x+4,-22+8*s,x+8,-22)
      }
    }
  })
}

export function gateTower(c: Brush, kind:'center'|'side'|'end') {
  const main=kind==='center', end=kind==='end'
  const w=end?32:width, d=end?32:depth
  const gap=end?12:24, post=(w-gap)/2
  const h=main?66:end?65:68, cap=main?106:end?87:92
  for (const side of [-1,1]) {
    const x=side*(w+gap)/4
    c.save(); c.translate(x,Math.round(x/2)); jamb(c,post,d,h); c.restore()
    if (side===-1) grille(c,gap,h,main||end)
  }
  course(c,w,d,h,cap-h,stone)
  face(c,-(w+d)/2,(d-w)/4-h,1,()=>{
    weather(c,w,cap-h)
    shade(c,0,h-cap,w)
    fill(c,'#b19985',0,-4,w,1)
    fill(c,'#fff2da',0,-3,w,2)
    if (!end) for (const x of [0,w-post]) {
      fill(c,'#94796e',x-1,-22,post+2,22)
      fill(c,stone[1],x-1,-21,post+1,20)
      fill(c,trim[1],x-2,-23,post+4,3)
      fill(c,'#b79b8a',x-1,-20,post+2,1)
      fill(c,trim[1],x-2,-4,post+4,3)
      fill(c,'#fff9e2',x-1,-19,1,15)
      shade(c,x,-19,post)
    }
    if (main) {
      fill(c,'#b49b87',post,-27,gap,23)
      fill(c,'#f7e9d0',post+1,-26,gap-2,21)
      c.translate(w/2,-16); c.scale(.74,.9); crest(c)
    }
  })
  face(c,(w-d)/2,(w+d)/4-h,-1,()=>{
    weather(c,d,cap-h)
    shade(c,0,h-cap,d)
    fill(c,seam[2],0,-4,d,1)
    fill(c,trim[2],0,-3,d,2)
  })
  course(c,w+2,d+2,cap,2,seam)
  course(c,w+4,d+4,cap+2,3,trim)
  course(c,w+6,d+6,cap+5,3,stone)
  course(c,w+8,d+8,cap+8,2,trim)
  // Recessed flat stone roof behind the stepped coping.
  const rise=main?8:end?1:4
  course(c,w-4,d-4,cap+10,rise,plinth)
  course(c,w-2,d-2,cap+10+rise,2,trim)
  plane(c,'#9d8c83',(d-w)/2,-(d+w)/4-cap-7-rise,w-12,d-12)
  plane(c,'#c9bbae',(d-w)/2,-(d+w)/4-cap-5-rise,w-16,d-16)
}

export function gateSign(c: Brush, word: 'PARUL'|'UNIVERSITY') {
  course(c,span,16,61,3,plinth)
  course(c,span,16,64,25,stone)
  course(c,span,18,89,2,seam)
  course(c,span,20,91,3,trim)
  face(c,-span/2-8,4-span/4-64,1,()=>{
    weather(c,span,25)
    shade(c,0,-25,span)
    for (let x=0;x<11;x++) fill(c,'#78594920',x,-25,1,26-x*2)
    fill(c,'#ae9784',0,-6,span,1)
    fill(c,'#fff5df',0,-5,span,1)
    c.textAlign='center'
    c.font='bold 16px Georgia, "Times New Roman", serif'
    c.fillStyle='#fff9e1'
    c.fillText(word,span/2-3,-8,span-14)
    c.fillStyle='#2e2727'
    c.strokeStyle=c.fillStyle
    c.lineWidth=.45
    c.strokeText(word,span/2-3,-9,span-14)
    c.fillText(word,span/2-3,-9,span-14)
  })
}

function shrub(c: Brush, x: number, y: number, seed: number) {
  const roll=rng(seed*9711)
  oval(c,'#272e27',x,y,9,4)
  oval(c,'#25422d',x,y-4,8,6)
  const leaves=['#355236','#496733','#6c8639','#94a847','#bec658']
  for (let i=0;i<76;i++) {
    const dx=roll()*14-7, dy=roll()*10-5
    if (dx*dx+dy*dy*1.5>50) continue
    const shade=Math.max(0,Math.min(4,Math.floor(2.5+roll()*1.6-dy*.45-dx*.25)-1))
    fill(c,leaves[shade],x+dx-1,y+dy-6,1+roll()*3,2)
  }
}

export function gateGarden(c: Brush) {
  course(c,48,40,0,4,plinth)
  course(c,48,40,4,2,trim)
  plane(c,'#524333',-4,-24,40,32)
  for (const s of [-1,1]) for (let i=-1;i<=1;i++) shrub(c,s*16-i*9,s*8+i*4-6,17+i+s)
  // Dark metal torch sculpture on the low island in front of the screen.
  for (const [z,r,color] of [[5,15,'#776760'],[8,15,'#decbb2'],[10,14,'#fff3d7'],[11,10,iron],[14,9,steel]] as const) {
    oval(c,color,-3,-z,r,Math.floor(r/2))
  }
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      const x=-3+side*(4+4*i), y=-41+4*i
      line(c,iron,-4,-16,x-1,y,3)
      line(c,iron,x-1,y,-3,-25-i*3,2)
      line(c,'#88765a',x,y+1,-3,-18)
    }
  }
  fill(c,iron,-4,-43,3,29)
  oval(c,'#d2ae6e',-3,-43,1,2)
  shrub(c,-18,3,9)
}

function column(c: Brush) {
  course(c,14,14,0,5,plinth)
  course(c,16,16,5,2,trim)
  const bands=['#968077','#d5beaa','#f8ead4','#ffefd6','#e1cfba','#cfb9a5','#b59d90','#9d877d','#87746e']
  for (let i=0;i<bands.length;i++) {
    const y=Math.round(Math.sqrt(16-(i-4)**2))
    fill(c,bands[i],i*2-9,-67,2,60+y)
  }
  course(c,14,14,60,3,plinth)
  course(c,16,16,63,3,stone)
}

/** Each wing follows the same quadratic arc as the perimeter and forecourt. */
export function gateWing(c: Brush, side: number) {
  const length=GATE_WING*16
  function at(u: number, offset=0) {
    const v=(gateWingY(u/length)-GATE_Y)*16+offset
    return {x:Math.round(side*u-v), y:Math.round((side*u+v)/2)}
  }
  // Sweep a stone moulding in small steps so the curve stays on the pixel grid.
  function band(z: number, h: number, halfDepth: number, top: string, front: string) {
    // Fill each projected column exactly once between the two roof edges.
    const strips=new Map<number,{lo:number; hi:number}>()
    for (let u=0;u<=length;u+=.5) {
      for (let v=-halfDepth;v<=halfDepth;v++) {
        const {x,y}=at(u,v), strip=strips.get(x)
        if (strip) {
          strip.lo=Math.min(strip.lo,y)
          strip.hi=Math.max(strip.hi,y)
        } else strips.set(x,{lo:y,hi:y})
      }
    }
    for (const [x,{lo,hi}] of strips) {
      fill(c,front,x,hi-z-h,1,h+1)
      fill(c,top,x,lo-z-h,1,hi-lo+1)
    }
  }
  for (let u=0;u<=length;u++) {
    const a=at(u,-4), b=at(u+1,-4)
    for (const z of [12,42,46]) line(c,iron,a.x,a.y-z,b.x,b.y-z,2)
    if (u%6===0) fill(c,steel,a.x,a.y-49,2,42)
  }
  band(0,8,9,stone[0],plinth[1])
  const columns=[.2,.43,.66,.86]
  if (side<0) columns.reverse()
  for (const t of columns) {
    const p=at(t*length)
    c.save(); c.translate(p.x,p.y); column(c); c.restore()
  }
  band(63,2,10,stone[0],seam[1])
  band(65,10,10,stone[0],stone[1])
  band(75,2,11,trim[0],seam[1])
  band(77,10,11,stone[0],plinth[0])
  band(87,2,11,stone[0],plinth[1])
  band(89,2,12,trim[0],plinth[1])
  band(91,3,13,trim[0],trim[1])
  band(94,0,9,plinth[1],plinth[1])
  band(94,0,7,'#dbcbb8','#dbcbb8')
  for (let i=0;i<16;i++) {
    const p=at(10+(side<0?15-i:i)*8,13)
    shrub(c,p.x,p.y-2,36+i)
  }
}
