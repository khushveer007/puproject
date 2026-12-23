/** Small pixel brushes. Rasterize the silhouettes in sprite space to keep hard
 * one-pixel diagonals on glass, chipped paint, and the black road stripes. */
function brushes(c: CanvasRenderingContext2D) {
  function box(color: string, x: number, y: number, w = 1, h = 1) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }

  function line(color: string, ...points: number[]) {
    c.fillStyle = color
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2], y = points[i - 1]
      const dx = points[i] - x, dy = points[i + 1] - y
      const length = Math.max(Math.abs(dx), Math.abs(dy), 1)
      for (let j = 0; j <= length; j++) {
        c.fillRect(x + Math.round(dx * j / length), y + Math.round(dy * j / length), 1, 1)
      }
    }
  }

  function fill(color: string, ...points: number[]) {
    c.fillStyle = color
    const ys = points.filter((_, i) => i % 2 !== 0)
    const bottom = Math.max(...ys)
    for (let y = Math.min(...ys); y < bottom; y++) {
      const cuts: number[] = []
      for (let i = 0; i < points.length; i += 2) {
        const n = (i + 2) % points.length
        const y1 = points[i + 1], y2 = points[n + 1]
        if ((y1 > y) !== (y2 > y)) {
          cuts.push(Math.ceil(points[i] + (points[n] - points[i]) * (y - y1) / (y2 - y1)))
        }
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i < cuts.length; i += 2) c.fillRect(cuts[i], y, cuts[i + 1] - cuts[i], 1)
    }
    line(color, ...points, points[0], points[1])
  }
  return { box, line, fill }
}

type Brushes = ReturnType<typeof brushes>
const ink = '#171d23'
const rubber = '#262932'
const darkSteel = '#404651'
const chrome = '#929d9b'
const ivory = '#f7edce'
const darkGlass = '#213039'
const rust = '#713f32'

// The nearer face sits in the shadow of the roof and the sill collects dust.
const paint = {
  sedan: { shine: '#fff2ca', top: '#dccfb1', edge: '#c2b69c', front: '#aa9e88', side: '#978f83', shade: '#6f6c68', seam: '#484c50' },
  taxi: { shine: '#ffe077', top: '#eab348', edge: '#d49132', front: '#bd7d2b', side: '#b3782b', shade: '#874f2d', seam: '#573a30' },
  jeep: { shine: '#94a8a1', top: '#607f79', edge: '#4a6a66', front: '#415956', side: '#3d5555', shade: '#30404a', seam: '#202c34' },
  police: { shine: '#fff5d8', top: '#dbd9c6', edge: '#bfbfac', front: '#adafa5', side: '#9ca2a0', shade: '#6b7176', seam: '#4c5057' },
}
type Kind = keyof typeof paint

function wheel({fill, line, box}: Brushes, x: number, y: number, offroad: boolean) {
  fill(ink, x-8,y+4, x-7,y-4, x-4,y-8, x+1,y-9, x+5,y-6, x+6,y-2, x+5,y+3, x+2,y+7, x-2,y+8, x-6,y+7)
  fill(rubber, x-5,y+2, x-4,y-3, x,y-6, x+3,y-6, x+5,y-3, x+4,y+2, x+1,y+6, x-2,y+6)
  line(darkSteel, x-5,y+2, x-4,y-2, x-1,y-5, x+2,y-6)
  fill(offroad ? darkSteel : '#6e7476', x-3,y+1, x-2,y-2, x,y-4, x+2,y-4, x+3,y, x+1,y+3, x-2,y+4)
  line(offroad ? '#717c78' : '#d2cbb6', x-3,y+1, x-2,y-2, x,y-4, x+2,y-4)
  line(darkSteel, x-2,y+4, x+1,y+3, x+3,y)
  box(ink,x-1,y-1,3,3)
  box(chrome,x,y-1,1,2)
  box(ink,x+1,y-3)
  box(rubber,x-2,y+2)
  if (offroad) {
    for (let i = 0; i < 3; i++) {
      line(darkSteel, x-8,y+1+i*2, x-6,y+2+i*2)
      box(ink,x+3+i,y+4-i*2,2)
    }
  }
}

function cabin(b: Brushes, kind: Kind) {
  const {fill,line,box} = b, p = paint[kind], jeep = kind === 'jeep'
  const a = jeep ? 30 : 35
  // Rear deck, windshield surround and glass. A few asymmetric sky streaks
  // keep the glass legible even at the native sprite resolution.
  fill(p.edge, 48,25, 72,13, 102,28, 94,33, 54,54)
  line(p.shine, 72,13, 100,27)
  fill(p.front, 22,38, 34,a-14, 61,a-1, 55,54)
  fill(ink, 23,38, 35,a-12, 60,a, 53,53)
  fill('#4d696e', 25,38, 35,a-10, 58,a+1, 52,50)
  fill('#324950', 25,38, 30,34, 49,42, 55,39, 52,50)
  fill('#699091', 35,a-10, 41,a-7, 30,39, 26,38)
  line('#88a5a0', 45,a-5, 36,41)
  fill('#618087', 53,a-1, 57,a+1, 49,47, 46,46)
  line(darkGlass, 26,38, 51,50, 54,45)
  line(ink, 27,38, 37,40, 39,41)
  line(ink, 40,45, 49,46, 51,47)
  box(darkGlass,43,a-5,4,2)
  box(darkGlass,45,a-6,1,2)
  // The point of impact is a dark chip, with hairline fractures radiating out.
  if (kind !== 'taxi') {
    const x = jeep ? 40 : 36, y = jeep ? 31 : 34
    for (const [dx,dy] of [[-5,-1], [-1,-5], [8,0], [4,5], [-2,3]]) {
      line('#b0c0ae', x,y, x+Math.round(dx/2),y+Math.round(dy/2)-1, x+dx,y+dy)
    }
    box(ink,x-1,y-1,3,3)
    box('#f4ebc9',x-1,y)
    box('#76918a',x+1,y+1)
  }
  // Passenger side, pillars, black seals and split side lights.
  const rear = jeep ? 98 : 95, peak = jeep ? 94 : 85
  fill(p.side, 53,54, 60,a-1, peak, jeep ? 12 : 22, rear,32)
  fill(ink, 55,52, 62,a+1, 74,a-5, 76,41)
  fill('#2e4850', 57,49, 63,a+2, 73,a-3, 74,40)
  fill('#44646a', 61,42, 64,a+1, 70,a-2, 60,46)
  line('#688185', 71,a-1, 64,45)
  line('#182730', 60,47, 74,40)
  if (jeep) {
    fill(ink, 77,41, 76,24, 92,16, 96,31)
    fill('#344b54', 79,38, 78,25, 91,19, 94,31)
    fill('#4d696d', 80,35, 79,25, 85,22)
    line(ink, 87,19, 89,34)
    line('#637d7c', 88,22, 91,21)
  } else {
    fill(ink, 78,40, 76,29, 84,25, 92,33)
    fill('#405a60', 79,38, 78,30, 84,27, 89,33)
    fill('#243740', 79,38, 86,30, 89,33)
    line('#6a8785', 79,31, 83,29)
  }
  line(p.edge, 55,53, 96,32)
  line(p.shine, 54,51, 60,a)
  line(p.front, 75,a-4, 77,40)
  // Roof and roof-specific equipment.
  const end = jeep ? 67 : 60, back = jeep ? -1 : 9
  fill(p.top, 34,a-14, end,back, end+26,back+13, 61,a-1)
  line(p.shine, 34,a-14, end,back, end+25,back+12)
  line(p.edge, 36,a-14, 61,a-2, end+26,back+13)
  line(p.shine, 38,a-14, 60,a-3)
  line(p.front, 62,a-3, end+23,back+13)
  line(p.edge, 48,a-13, 52,a-11)
  box(p.edge,57,a-10,3)
  box(p.edge,59,a-8)
  if (jeep) {
    for (let i = 0; i < 4; i++) {
      line(p.edge, 46+i*4,17+i*2, 67+i*4,7+i*2)
      line('#78938a', 46+i*4,16+i*2, 67+i*4,6+i*2)
    }
    for (const d of [0,18]) {
      for (const x of [43,66]) box(ink,x+d,15+Math.floor((43-x)/2)+d/2,2,3)
      line(ink, 42+d,15+d/2, 67+d,2+d/2)
      line(chrome, 43+d,13+d/2, 67+d,1+d/2)
    }
    for (const x of [43,66]) line(rubber,x,14+Math.floor((43-x)/2),x+18,23+Math.floor((43-x)/2))
  } else if (kind === 'police') {
    fill(ink, 44,18, 50,15, 70,25, 64,29)
    fill('#782b31', 44,14, 52,18, 52,21, 44,17)
    fill('#ce3537', 44,14, 49,12, 58,16, 52,18)
    line('#ff7c58',45,14,51,17)
    fill('#777f83',53,19,57,21,57,23,53,21)
    fill(ivory,53,18,58,16,62,18,57,21)
    fill('#294f86',58,21,66,25,70,23,70,26,65,28,58,24)
    fill('#428dca',58,21,63,19,70,22,66,25)
    line('#90cbd7',58,21,64,24)
  } else if (kind === 'taxi') {
    fill(p.shade, 52,21, 58,18, 71,24, 66,27)
    fill(ink, 52,20, 54,15, 58,13, 68,18, 69,23, 64,26)
    fill('#ffdd72', 53,20, 54,16, 64,21, 63,25)
    line(ivory, 55,15, 64,20, 67,18)
    for (let i = 0; i < 4; i++) box(ink,55+2*i,18+i,1,2)
  }
  // Side mirrors.
  fill(ink, 57,51, 58,47, 63,46, 63,49, 60,51)
  line(p.edge, 58,47, 62,46)
  line(darkSteel, 59,48, 62,47)
}

function flank(b: Brushes, kind: Kind) {
  const {fill,line,box} = b, p = paint[kind]
  // Wheel arch cutouts in the near sill.
  fill(p.side,31,65,55,52,103,28,105,31,105,39,98,42,96,38,94,36,89,36,85,39,82,44,81,49,53,63,51,59,48,57,43,58,39,62,36,67,36,72,31,75)
  fill(p.shade, 54,60,80,47,81,49,53,63)
  line(ink,52,64,81,50)
  line(p.edge,51,57,94,36)
  line(p.front,54,59,82,45)
  if (kind === 'police') {
    fill('#28394c', 48,56,94,33,96,36,52,58)
    line('#cc9d4b',51,55,93,34)
    fill('#ebba52',63,52,66,50,67,48,69,49,72,48,70,51,70,54,67,53,65,56,65,53)
    box('#985d37',67,51,2,2)
  } else if (kind === 'taxi') {
    for (let j = 0; j < 21; j++) {
      box(ink,51+2*j,56-j+(j%2===0 ? 0 : 2),2,2)
    }
  } else if (kind === 'jeep') {
    line(rubber,54,60,81,47)
    line(ink,54,61,81,48)
    line(p.edge,54,62,81,49)
    line(darkSteel,34,71,38,62,43,57,49,56,53,61)
    line(ink,35,71,39,62,44,57,49,57,53,62)
    line(ink,81,48,83,41,88,36,94,35,98,39)
    line(ink,54,64,81,51)
  }
  // Doors, belt trim, hinges and handles.
  line(p.seam,56,53,55,56,56,61)
  line(p.seam,77,42,77,52)
  line(p.seam,92,34,91,35)
  for (const x of [70,84]) {
    const y = 50-(x-70)/2
    line(p.seam,x,y,x+4,y-2)
    line(p.edge,x,y-1,x+3,y-2)
  }
  fill('#792930', 98,32,104,29,105,33,99,36)
  line('#e35441',99,32,104,30)
  line('#f7a858',99,34,102,33)
  line(ink,98,40,105,37)
  line(darkSteel,99,41,105,38)
  line(rust,37,64,40,61)
  line(p.shade,42,58,47,56)
  line(p.edge,35,64,45,58)
  box(p.seam,59,56,2)
  box(p.edge,59,57)
  box(rust,79,47,2)
  box(p.seam,85,38)
}

function bonnet(b: Brushes, kind: Kind) {
  const {fill,line,box} = b, p = paint[kind], jeep = kind === 'jeep'
  fill(p.front,0,52,4,50,33,64,32,73,29,76,2,62,0,59)
  fill(p.top,0,51,4,47,22,38,55,54,34,65,30,66)
  line(p.shine,1,51,4,48,22,39)
  line(p.edge,4,50,21,41,46,53,30,62,4,50)
  line(p.shine,5,51,29,63)
  line(p.front,24,40,50,53)
  line(p.shine,1,51,30,66,33,65,53,54)
  if (jeep) {
    fill(p.edge,8,50,20,44,38,53,26,59)
    line(p.shine,8,50,20,44,38,53)
    for (let j = 0; j < 3; j++) line(ink, 23+j*2,47+j,16+j*2,50+j)
  } else if (kind === 'sedan') {
    // Faded impact and a deep red smear trail, left of the grille.
    line(rust,3,53,8,51,10,51,13,49)
    line('#853a32',6,55,7,53,12,51)
    box('#592e2b',5,53,4,2)
    box(rust,14,50,2)
    box(rust,12,53)
    box(p.edge,23,53,2)
    box(p.edge,27,54,2)
    box(p.edge,35,55)
    line(p.front,34,58,39,55)
  } else if (kind === 'taxi') {
    // A caved-in front panel.
    fill(p.edge,19,57,20,51,25,52,26,49,30,56,26,55,25,61)
    line(p.shine,18,58,21,54,25,55,26,53)
    line(p.shade,21,56,23,55,25,56,23,59)
    box(rust,25,57,2)
    box(rust,27,54)
  } else {
    line(p.edge,13,48,16,47,19,49)
    line(p.shade,25,58,33,54)
    line(p.shine,27,58,32,56)
    box(rust,30,55,2)
    box(p.edge,35,52,2)
  }
  fill(ink,0,58,29,72,37,68,36,72,30,77,1,63)
  line(darkSteel,2,61,29,74,35,71)
  line(p.seam,1,58,29,72)
  fill(rubber,6,56,23,64,22,68,6,60)
  if (jeep) {
    for (let i=0; i<6; i++) line(p.edge,9+i*2,58+i,9+i*2,61+i)
  } else {
    line(chrome,7,57,22,64)
    line(darkSteel,8,60,20,66)
    box('#a7abaa',14,61,2,2)
  }
  // Front optics and the plate.
  for (const [x,y] of [[1,53],[23,64]]) {
    fill(ink,x,y,x+6,y+3,x+6,y+7,x,y+4)
    line(chrome,x+1,y+3,x+5,y+5)
    line(x === 1 && !jeep ? darkSteel : ivory,x+1,y+1,x+5,y+3)
    line(x === 1 && !jeep ? '#5b5652' : '#c1bca4',x+1,y+2,x+5,y+4)
  }
  box('#ed9e34',30,67,2,3)
  line('#ffa93e',33,66,36,65)
  fill(kind === 'taxi' ? '#ebbc51' : '#d5d0b4',11,64,18,67,18,70,11,67)
  line(p.seam,12,66,16,68)
  if (jeep || kind === 'police') {
    for (const x of [5,21]) {
      const y = x===5 ? 53 : 61
      box(ink,x,y,3,11)
      line(darkSteel,x,y+1,x,y+9)
    }
    line(ink,5,54,21,62)
    line(chrome,7,54,21,61)
  }
}

/** Coordinates are measured from the sprite corner. The optical origin is the
 * center of its ground footprint, 2.1 by 4.7 tiles on a 32 by 16 grid. */
export function drawCar(c: CanvasRenderingContext2D, kind: Kind, mirror: boolean): void {
  c.save()
  if (mirror) c.scale(-1, 1)
  c.translate(-53,-53)
  const b = brushes(c)
  b.fill(ink,2,61,70,24,105,39,104,41,33,77,28,77)
  wheel(b,44,67,kind === 'jeep')
  wheel(b,90,44,kind === 'jeep')
  flank(b,kind)
  bonnet(b,kind)
  cabin(b,kind)
  c.restore()
}

export function drawBarrier(c: CanvasRenderingContext2D, mirror: boolean): void {
  c.save()
  if (mirror) c.scale(-1,1)
  const {fill,line,box} = brushes(c)
  fill('#34353b',-25,7,15,-13,25,-8,25,-5,-15,15,-25,10)
  fill('#a69e86',-25,7,-22,1,-22,-7,-17,-5,-17,4,-15,12)
  fill('#d9cba5',-22,-7,18,-27,23,-25,-17,-5)
  line('#f8e6b8',-22,-7,18,-27)
  fill('#db9c37',-17,-5,23,-25,23,-15,-17,5)
  for (let x=-17; x<23; x++) {
    const y=-5-Math.floor((x+17)/2)
    for (let i=0; i<10; i++) {
      const dark = (x+17+Math.floor(i/2))%10<5
      if (dark) box(i===0 ? '#4a4741' : '#282931',x,y+i)
      else if (i===0) box('#ffcf66',x,y)
    }
  }
  fill('#827969',-17,5,23,-15,25,-8,-15,12)
  line('#c1b699',-17,5,23,-15)
  line('#505056',-15,11,25,-9)
  for (const x of [-9,15]) {
    const y=10-Math.floor((x+15)/2)
    line('#26272c',x,y+1,x+3,y-1)
    line('#26272c',x,y+2,x+3,y)
  }
  box('#847767',3,-7,2)
  box('#cbbb99',8,-15,1,2)
  line('#706455',-24,6,-21,2,-22,-1)
  c.restore()
}

export function drawCone(c: CanvasRenderingContext2D): void {
  c.save()
  const {fill,box,line} = brushes(c)
  fill(ink,-6,0,0,-3,6,0,6,1,0,4,-6,1)
  fill('#4e4140',-5,0,0,-2,5,0,0,2)
  fill('#9e482b',-3,0,-1,-11,1,-11,3,0,1,1,-2,1)
  fill('#f2762e',-3,-1,-1,-11,0,-11,0,0,-2,0)
  line('#fba143',-2,-3,-1,-9)
  box('#c1b8a2',-2,-6,5,2)
  box(ivory,-2,-6,3,2)
  box('#ffbc63',-1,-11,2)
  c.restore()
}
