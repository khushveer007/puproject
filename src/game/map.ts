/** Coordinates are metres on the ground plane, shared by art and collision. */
export type Point = { x: number; y: number }
export type Rect = Point & { w: number; h: number }
import { WORLD, buildings, avenues, borders, pools, grounds, address } from './campus'
export { WORLD, buildings } from './campus'
export const SPAWN = { x: 36, y: 86 }
export const EXIT = { x: 36, y: 11 }
export const EXIT_RADIUS = 3.2
export const GATE_X = 36
export const GATE_Y = 78
export const GATE_SPACING = 9
export const GATE_WIDTH = 3.5
export const GATE_DEPTH = 1.75
export const GATE_LEAF = 1.125
export const GATE_LEAF_Y = GATE_Y + 0.625
export const GATE_WING = 9
export const gateWingY = (t: number) => GATE_Y + 3 * t * t
export type Door = Rect & { id: string; label: string }
export const DOORS: Door[] = [
  { id: 'watchers-park', label: 'Watcher’s Park service gate', x: 34.25, y: 54.25, w: 3.5, h: .55 },
]
export const PARK = { x: 23, y: 26, w: 26, h: 29 }
export const FOUNTAIN = { x: 31, y: 36, w: 10, h: 9 }
export const ZOMBIES: Point[] = [
  { x: 28.3, y: 82.3 }, { x: 44.5, y: 83.5 }, { x: 38, y: 95 },
  { x: 34, y: 73 }, { x: 39, y: 61 }, { x: 21, y: 58 },
  { x: 17.5, y: 41 }, { x: 17, y: 23 }, { x: 53, y: 55 },
  { x: 56, y: 37 }, { x: 51.5, y: 22 }, { x: 34, y: 16 },
]
export const SUPPLIES: Point[] = [
  { x: 29.4, y: 87.5 }, { x: 40, y: 66 }, { x: 15, y: 49 },
  { x: 51, y: 34 }, { x: 29, y: 22 },
]

export const campusSupplies:Point[] = [
  ...SUPPLIES, ...['G3','G11','A16','A18','E2','A25','H25','H33','A22','G7','A12','G5','F8','A19','H31','A9','FG','E5','A23','A11','G1','A21','F4','P4','T'].map(code=>{
    const {x,y}=address(code)
    return {x:x-2.8,y}
  }),
]
export const roads: Rect[] = [
  { x: 30, y: 56, w: 12, h: 44 },
  { x: 13, y: 56, w: 46, h: 9 }, { x: 13, y: 16, w: 46, h: 9 },
  { x: 13, y: 16, w: 9, h: 49 }, { x: 50, y: 16, w: 9, h: 49 },
  { x: 30, y: 6, w: 12, h: 16 },
  ...avenues,
]
export const pillars = [-1, 0, 1].map(side =>
  footprint(GATE_X + side * GATE_SPACING, GATE_Y, false, GATE_WIDTH, GATE_DEPTH))
const planter = footprint(GATE_X, GATE_Y + 2, false, 3, 2.5)
const lanes = [GATE_X - GATE_SPACING / 2, GATE_X + GATE_SPACING / 2]
const passage = GATE_SPACING - GATE_WIDTH - 2 * GATE_LEAF
export const gateOpenings = lanes.map(x => footprint(x, GATE_LEAF_Y, false, passage, 0.5))
const leaves = gateOpenings.flatMap(({ x, w }) => [
  { x: x - GATE_LEAF, y: GATE_LEAF_Y - 0.125, w: GATE_LEAF, h: 0.25 },
  { x: x + w, y: GATE_LEAF_Y - 0.125, w: GATE_LEAF, h: 0.25 },
])

// Approximate each curved wing with overlapping metre-wide collision strips.
const wingStart = GATE_SPACING + GATE_WIDTH / 2
const wingEnd = wingStart + GATE_WING
const wings = [-1, 1].flatMap(side => [
  ...Array.from({ length: GATE_WING }, (_, i) => {
    const t = (i + 0.5) / GATE_WING
    return footprint(GATE_X + side * (wingStart + t * GATE_WING), gateWingY(t), false, 1.05, 1.25)
  }),
  footprint(GATE_X + side * wingEnd, gateWingY(1), false, 2, 2),
])
const leftEnd = GATE_X - wingEnd - 1
const rightEnd = GATE_X + wingEnd + 1
export const fences: Rect[] = [
  { x: WORLD.x, y: gateWingY(1) - 0.2, w: leftEnd - WORLD.x, h: 0.4 },
  { x: rightEnd, y: gateWingY(1) - 0.2, w: WORLD.x + WORLD.w - rightEnd, h: 0.4 },
  { x: 23, y: 26, w: 26, h: 0.4 }, { x: 23, y: 54.6, w: 11, h: 0.4 }, { x: 37.75, y: 54.6, w: 11.25, h: 0.4 },
  ...[23,48.6].flatMap(x => [26,44.5].map(y => ({ x, y, w: 0.4, h: 10.5 }))),
  { x: 26, y: 86, w: 0.4, h: 14 }, { x: 46, y: 86, w: 0.4, h: 14 },
]
type Car = readonly [number, number, 'police' | 'sedan' | 'jeep' | 'taxi', boolean?]
const parked: Car[] = grounds.filter(g=>g.surface==='parking' && !['P2','P3','P4'].includes(g.code)).flatMap(g=>{
  const across=g.h>g.w, n=Math.floor((across?g.h:g.w)/4)
  return Array.from({length:n},(_,i):Car=>[g.x+(across?3:i*4+2),g.y+(across?i*4+2:3),i%3===0?'jeep':'sedan',across]).filter((_,i)=>i%4!==1)
})
export const cars: Car[] = [
  ...parked, [-75,62,'sedan',true], [-41,29,'taxi'], [-39,-97,'police'], [15,-47,'jeep'],
  [76.8,36,'sedan'], [53,-117,'taxi'], [54,-205,'jeep'],[121,29,'police'],[124,-151,'sedan'],
  [-102,-123,'jeep'], [-7,109,'taxi',true], [34,128,'jeep'], [67,-63,'sedan',true],
  [32.4, 93.2, 'police'], [42.2, 83.9, 'sedan'], [32.2, 69, 'jeep'],
  [40.1, 57.4, 'taxi', true], [23.8, 63.1, 'sedan', true], [19.8, 47.4, 'police'],
  [15, 30, 'taxi'], [19.8, 24.5, 'jeep'], [29, 17.9, 'jeep', true],
  [52, 48.8, 'sedan'], [54.5, 42, 'jeep', true], [57, 27, 'taxi'],
  [43, 22.9, 'police', true], [32, 11.4, 'sedan'],
] as const
export const barriers = [
  [29.6, 83.7, true], [38.8, 92, true], [40.7, 74, false],
  [27, 59, false], [27, 56.5, false], [17.7, 35, true], [20.2, 35, true],
  [55.5, 58.3, false], [57.8, 42, true], [49.35, 42, true],
  [41.4, 17, false], [24.7, 24.5, true],
] as const
function footprint(x: number, y: number, across: boolean, width: number, length: number): Rect {
  const [w,h] = across ? [length,width] : [width,length]
  return {x:x-w/2, y:y-h/2, w,h}
}
export const buses=Array.from({length:6},(_,i)=>({x:-29+i*6.3,y:-130}))
export const BLOCKS: Rect[] = [
  ...buildings, ...borders, ...pools, ...fences, ...pillars, ...leaves, ...wings, planter, FOUNTAIN,
  ...buses.map(({x,y})=>footprint(x,y,false,2.2,8.4)),
  ...cars.map(([x,y,,flip]) => footprint(x,y,!!flip,2.04,4.48)),
  ...barriers.map(([x,y,flip]) => footprint(x,y,flip,0.55,2.48)),
]
const points = (...pairs:number[][]):Point[] => pairs.map(([x,y]) => ({x,y}))
const throughGate = (x: number) => points([x, GATE_Y + 3.5], [x, GATE_Y - 1.5], [GATE_X, 72])
export const ROUTES = [
  [SPAWN, ...throughGate(lanes[0]), ...points([36,61.1],[16,61.1],[16,38],[15,35],[17.6,32],[17.6,20.5],[36,20.5]), EXIT],
  [SPAWN, ...throughGate(lanes[1]), ...points([36,60.5],[54,60.5],[54,46],[51.4,44.5],[51.4,39],[54,36],[54,20.5],[36,20.5]), EXIT],
]
