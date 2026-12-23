/** Coordinates are metres on the ground plane, shared by art and collision. */
export type Point = { x: number; y: number }
export type Rect = Point & { w: number; h: number }
export const WORLD = { w: 72, h: 100 }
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
export type CampusLandmark = { label: string; x: number; y: number; tone: 'admin' | 'green' | 'sports' | 'hostel' | 'food' | 'hospital' }
/** Simplified positions adapted from the supplied Parul University guide map. */
export const LANDMARKS: CampusLandmark[] = [
  { label: 'ENTRY GATE', x: 36, y: 92, tone: 'admin' },
  { label: 'C1 ADMIN / LIBRARY', x: 20, y: 53, tone: 'admin' },
  { label: 'E2 SEVASHRAM HOSPITAL', x: 22, y: 66, tone: 'hospital' },
  { label: 'G3 FOOTBALL GROUND', x: 25, y: 34, tone: 'sports' },
  { label: 'WATCHER’S PARK', x: 45, y: 39, tone: 'green' },
  { label: 'FOUNTAIN GARDEN', x: 49, y: 52, tone: 'green' },
  { label: 'F7 FOOD COURT', x: 36, y: 9, tone: 'food' },
  { label: 'H1–H4 HOSTELS', x: 58, y: 34, tone: 'hostel' },
  { label: 'G11 INDOOR SPORTS', x: 57, y: 48, tone: 'sports' },
  { label: 'A23 SUBHASH CHANDRA BOSE', x: 63, y: 57, tone: 'admin' },
  { label: 'G7 MULTI-PURPOSE GROUND', x: 66, y: 68, tone: 'sports' },
  { label: 'G5 CRICKET GROUND', x: 57, y: 88, tone: 'sports' },
]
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

export const roads: Rect[] = [
  { x: 30, y: 56, w: 12, h: 44 },
  { x: 13, y: 56, w: 46, h: 9 }, { x: 13, y: 16, w: 46, h: 9 },
  { x: 13, y: 16, w: 9, h: 49 }, { x: 50, y: 16, w: 9, h: 49 },
  { x: 30, y: 6, w: 12, h: 16 },
]
export const buildings: (Rect & { name: string; floors: number })[] = [
  { x: 24, y: 0, w: 24, h: 6, name: 'F7 FOOD COURT', floors: 1 },
  { x: 2, y: 4, w: 15, h: 8, name: 'C1 CENTRAL LIBRARY', floors: 2 },
  { x: 54, y: 3, w: 14, h: 8, name: 'F8 CANTEEN', floors: 1 },
  { x: 1, y: 19, w: 9, h: 15, name: 'A1 ACADEMIC', floors: 2 },
  { x: 2, y: 40, w: 8, h: 18, name: 'E2 HOSPITAL', floors: 3 },
  { x: 62, y: 23, w: 9, h: 15, name: 'H1 HOSTELS', floors: 3 },
  { x: 62, y: 43, w: 8, h: 18, name: 'G11 SPORTS', floors: 2 },
  { x: 8, y: 69, w: 13, h: 6, name: 'C2 ADMISSIONS', floors: 2 },
  { x: 51, y: 69, w: 12, h: 6, name: 'A23 ACADEMIC', floors: 1 },
  { x: 11, y: 87, w: 8, h: 10, name: 'V1 SECURITY', floors: 1 },
  { x: 50, y: 88, w: 12, h: 9, name: 'P4 BUS PARKING', floors: 1 },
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
  { x: 0, y: gateWingY(1) - 0.2, w: leftEnd, h: 0.4 },
  { x: rightEnd, y: gateWingY(1) - 0.2, w: WORLD.w - rightEnd, h: 0.4 },
  { x: 23, y: 26, w: 26, h: 0.4 }, { x: 23, y: 54.6, w: 11, h: 0.4 }, { x: 39, y: 54.6, w: 10, h: 0.4 },
  ...[23,48.6].flatMap(x => [26,44.5].map(y => ({ x, y, w: 0.4, h: 10.5 }))),
  { x: 26, y: 86, w: 0.4, h: 14 }, { x: 46, y: 86, w: 0.4, h: 14 },
]
export const cars = [
  [32.4, 93.2, 'police'], [42.2, 83.9, 'sedan'], [32.2, 69, 'jeep'],
  [38.2, 56.8, 'taxi', true], [23.8, 63.1, 'sedan', true], [19.8, 47.4, 'police'],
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
export const BLOCKS: Rect[] = [
  ...buildings, ...fences, ...pillars, ...leaves, ...wings, planter, FOUNTAIN,
  ...cars.map(([x,y,,flip]) => footprint(x,y,!!flip,2.04,4.48)),
  ...barriers.map(([x,y,flip]) => footprint(x,y,flip,0.55,2.48)),
]
const points = (...pairs:number[][]):Point[] => pairs.map(([x,y]) => ({x,y}))
const throughGate = (x: number) => points([x, GATE_Y + 3.5], [x, GATE_Y - 1.5], [GATE_X, 72])
export const ROUTES = [
  [SPAWN, ...throughGate(lanes[0]), ...points([36,61.1],[16,61.1],[16,38],[15,35],[17.6,32],[17.6,20.5],[36,20.5]), EXIT],
  [SPAWN, ...throughGate(lanes[1]), ...points([36,60.5],[54,60.5],[54,46],[51.4,44.5],[51.4,39],[54,36],[54,20.5],[36,20.5]), EXIT],
]
