/** Original indexed pixel art. The caller positions each actor at their feet. */
type Palette = Record<string, string>
type Canvas = CanvasRenderingContext2D

const hero: Palette = {
  '#': '#10151e', '1': '#1c2632', '2': '#344354', '3': '#4c6170', '4': '#758991', '5': '#afbfba',
  k: '#26202c', h: '#3f3036', H: '#614144', I: '#8a5950',
  s: '#70372d', a: '#a55737', b: '#cf7847', c: '#eca464', d: '#ffca85', e: '#fff0bf',
  p: '#713622', q: '#ae511e', r: '#dd7917', y: '#f7af19', w: '#ffda42', z: '#fff5a5',
  t: '#1c3a41', u: '#2c5863', v: '#4f8690', x: '#8ebfbb',
}

// A dot leaves the lower layer visible. Adjacent pixels of the same color share a draw call.
function ink(c: Canvas, colors: Palette, x: number, y: number, row: string, flip = false) {
  for (let i = 0; i < row.length;) {
    const color = row[i]
    let end = i + 1
    while (row[end] === color) end++
    if (color !== '.') {
      c.fillStyle = colors[color]
      c.fillRect(x + (flip ? row.length - end : i), y, end - i, 1)
    }
    i = end
  }
}

function stamp(c: Canvas, colors: Palette, x: number, y: number, rows: string[], flip = false) {
  for (let i = 0; i < rows.length; i++) ink(c, colors, x, y + i, rows[i], flip)
}

const portrait = [
  '..............###....###................',
  '............##kk#####khh###.............',
  '..........##khhkkhhhhhhHHhh##...........',
  '.......####khhHHHHHhhhHHIHHHh#..........',
  '......#khkHHHIIHHhhkHHHhhHHHhh##........',
  '.....##hHHHhhHHhkkhhhkHHIHHhhkk#........',
  '....#khhHhkkhhkkkhhkkkhHHhhkkkk##.......',
  '....#hHhkkhhkk#kkhk#khhhkk#kkhkk#.......',
  '...#khhhkkk##kkhk##khhkk#kk#k#kk#.......',
  '....#hhkk#kkkhk##khhkk#ksbhk#s##........',
  '...#khkkk#kkk##khkk#ssabccbkasc#........',
  '....#hkk##kk#skk#sabbcccdddbbbc#........',
  '....#kkhkkk#sabbbcccccdddddcbbc#........',
  '....#khkkk#sabbcssssssabbcdcskk#........',
  '.....#hkkk#aabsk######kabbck####........',
  '.....#kk##aasabsaacsshksbbdaass#........',
  '.....#kk#saabbbceee##ssabbdc##b#........',
  '.....#k#bcbaabbcdbb##aabcbdc##a#........',
  '......##catbabbbbaaaabbccbddca#.........',
  '.......#bsasbbbbbcccccddcadddb#.........',
  '.......#aaasabbbccccccccbabcddc#........',
  '........#bbsaabbcccbcccbbssaab#.........',
  '.........#saaaabbccbcbbcccbab#..........',
  '.........#ssaasaabbbbbaaaasss#..........',
  '.........#assaaasabbasssssss#...........',
  '.........#baassasaaaabbcccba#...........',
  '........##bbaasssaasaaaaaab#............',
  '.......#w#bbbaasssssaassss#.............',
  '......#wy#abbbaasssssssss#rr#...........',
  '.....#wzyr#aaabbbaaaasss#qywy#..........',
  '....#zwyyyr#saabbbbbbaaa#qryzr#.........',
  '....#wyrryyr##saaabbbaas#prywqy#........',
  '...#ryyrqryyw#1#ssaassa#t#qyyqr##.......',
  '..#wyrq##qryyw#vt######uv#pyyr##3##.....',
  '.#zyyq#43#qryw#xvuttttuuv#pyr#432#y##...',
  '#wwyr#4321#ryyr#vxvvvxxvu#prq#321#yyr#..',
  'wwyy#43111#qryy#uvvvvuuut#pr#331#rwyyr#.',
  'wyr#431221#pqwy#tuuuuuttt#pq#321#rywyyq#',
  'yyq#53#441#pqyr#tttuutut1#pp#541#qryyyrq',
  'yrq#221111#pqrq#1tttttt11#pp#211#qqryyyq',
]

/** Transparent 40 × 40 HUD portrait of the survivor, looking right. */
export function drawPortrait(c: Canvas): void {
  c.save()
  stamp(c, hero, 0, 0, portrait)
  c.restore()
}

// Views run from looking straight away to facing the camera. Left is mirrored.
const hair = [
  [
    '..##..##..', '.#khhhHh#.', '#khHHHhhk#', '#hHhhkhkk#', '#khkkhkhk#',
    '#kkhkkkkk#', '#akkkkkka#', '.#kk#kkk#.', '..#ssass#.', '...#sa#...',
  ],
  [
    '...##.###.', '.##hhHHhh#', '#khHHhhHh#', '#hHhkkkhk#', '#khhkhkkk#',
    '#kkkkk#aab', '#kkkkacsac', '.#kkkasab#', '..#sssaab#', '...#sa###.',
  ],
  [
    '...##.###.', '.##hhHHHh#', '#khHHhhhkh', '#hHhkkkk##', '#khhkk#bc#',
    '#kkkbaac##', '.#kkabac#c', '..#ssabbd#', '...#saabc#', '...#sa###.',
  ],
  [
    '..##..###.', '.#khhHHhh#', '#khHHhhkh#', '#hHhkkk#k#', '#kkk#bccb#',
    '#kbaac##c#', '.#abbce#b#', '..#aabbcd#', '..#sabba#.', '...#ss##..',
  ],
  [
    '..##.###..', '.#khhHHh#.', '#khHHhhhH#', '#hHhkkkhk#', '#kk#bccbk#',
    '#as##bb##a', '.#be#bc#b#', '.#abbacba#', '..#baabb#.', '...#ss##..',
  ],
]

const coat = [
  [
    '..########..', '.#zyrrqrryw#', '#w#111111#wy', 'yr#354443#ry', 'rq#222222#qr',
    'pq#133332#qp', '.#13445431#.', '.#21tuu112#.', '.#21uvvu12#.', '.#11utt111#.',
    '.#11111111#.', '.#qpprpppq#.', '..########..',
  ],
  [
    '...########.', '..#yqqryyzy#', '.#111111#2ry', '#3544431#2qy', '#2222221#1qr',
    '#1233321#1pq', '#1345431#1qr', '#21uuu112#qr', '#21uvvu12#qr', '#11ttt112#rp',
    '.#111111#yq#', '..#pqrrryrq#', '...########.',
  ],
  [
    '....######..', '..##qrrwzw#.', '.#111#3#ywy#', '#44312#3#wy#', '#23111#2#wy#',
    '#13211#1#yr#', '#34321#1#ry#', '#21111#1#yr#', '#1uvu112#ry#', '#1tut11#ryq#',
    '.#11111qyrq#', '..#pqrrrqq#.', '...#######..',
  ],
  [
    '..##q####q#.', '.#ywrrbbsqw#', '#1#2rywvt#w#', '#3#32qyvt#yr', '#2#32qyyt#yr',
    '#1#2#qyy#ryq', '#1#2#ryy#yrq', '.##2#qwy#ry#', '.##1#yyw#yr#', '.#qrryyw#rq#',
    '.#prwyyy#yr#', '..#qqrrr#qq#', '...########.',
  ],
  [
    '.###q##q###.', '#ywyrbbarwy#', 'y#32ywvtw23y', 'y#32ryuty23y', 'r#21ryyty12r',
    'q#21ryy#y12q', '.#11qyy#r11#', '.#2#ryy#y#2#', '.#1#ywy#r#1#', '.#qryyy#yrq#',
    '.#rywyy#yyr#', '.#pqqrr#rqp#', '..########..',
  ],
]

const sleeve = [
  '.###.', '#yww#', '#wyyr', '#yyyr', '#ryrq', '#qqy#', '#yyr#', '#ryq#',
  '#pq##', '#21#.', '#ba#.', '#ca#.', '.##..',
]
const pants = [
  '#232#', '#332#', '#321#', '#221#', '#121#', '#321#', '#221#', '#21##', '#111#',
]
const boot = ['#221##', '#14321', '#11111', '.#####']

// The five views share the same gait. Fold the three left-facing views onto the right.
function pose(direction: number) {
  const d = ((Math.round(direction) % 8) + 8) % 8
  const left = d > 2 && d < 6
  return { left, view: left ? 4 - d : d > 5 ? d - 8 : d }
}

function leg(c: Canvas, colors: Palette, view: number, side: number, swing: number, lift: number, bob: number) {
  const width = Math.abs(view)
  const hip = (width === 0 ? 1 : 2) * side
  const stride = Math.round((2 - width) * 2.5 * swing)
  const shoeX = hip + stride + (width === 2 ? side : 0)
  const shoeY = -4 + Math.round(view * swing * .6) - Math.round(lift * 2) - (side * view > 0 && width === 1 ? 1 : 0)
  const top = -13 + bob
  for (let y = top; y <= shoeY; y++) {
    const t = (y - top) / (shoeY - top)
    const x = Math.round(hip + (shoeX - hip) * t + (2 - width) * t * (1 - t) * 2)
    ink(c, colors, x - 2, y, pants[Math.round(t * (pants.length - 1))], side > 0)
  }
  stamp(c, colors, shoeX - 2 - (width === 2 && side < 0 ? 1 : 0), shoeY, boot, width === 2 && side < 0)
}

const jackets = [
  ['#183944','#1e6771','#2e92a1','#57c7d5','#99e0ea','#d5faff'],
  ['#412c54','#624681','#895bbb','#b085ea','#d0b5ff','#eee6ff'],
  ['#254530','#3f743f','#639a4d','#89c764','#b8eb89','#efffd1'],
  ['#67312c','#a44232','#da5841','#fe7f5d','#ffb387','#ffe1b8'],
].map(([p,q,r,y,w,z]):Palette=>({...hero,p,q,r,y,w,z}))

function arm(c: Canvas, colors:Palette, view: number, side: number, swing: number, bob: number) {
  const nearSide = view < 0 ? 1 : -1
  const shoulder = (view === 0 ? 1 : 5) * side
  const reach = (2 - Math.abs(view)) * swing * 2.6
  // Foreshorten the retreating sleeve so the arms still swing in head-on views.
  const length = sleeve.length - 1 + Math.round(view * swing)
  for (let i = 0; i <= length; i++) {
    const t = i / length
    const x = shoulder + Math.round(t * (reach + side) - (view === 0 ? Math.sin(t * Math.PI) : 0))
    const y = -23 + bob + i + (nearSide === side && Math.abs(view) === 1 ? 1 : 0)
    ink(c, colors, x - 2, y, sleeve[Math.round(t * (sleeve.length - 1))], side > 0)
  }
}

/** Direction 0 points right. Each clockwise step turns 45°. Phase is one gait cycle. */
export function drawSurvivor(c: Canvas, direction: number, phase: number, walking: boolean, slot=-1): void {
  const colors=jackets[slot]??hero
  const { left, view } = pose(direction)
  const a = phase * Math.PI * 2
  const swing = walking ? Math.sin(a) : 0
  const lift = walking ? Math.cos(a) : 0
  const bob = Math.abs(swing) > .65 ? 1 : 0
  const near = view < 0 ? 1 : -1
  const first = view === 0 ? -near : swing * view > 0 ? -1 : 1
  c.save()
  if (left) c.scale(-1, 1)
  leg(c, hero, view, first, swing * first, Math.max(0, lift * first), bob)
  leg(c, hero, view, -first, -swing * first, Math.max(0, -lift * first), bob)
  arm(c, colors, view, -near, near * swing, bob)
  stamp(c, colors, -6, -23 + bob, coat[view + 2])
  arm(c, colors, view, near, -near * swing, bob)
  stamp(c, hero, Math.abs(view) === 2 ? -5 : -4, -32 + bob, hair[view + 2])
  c.restore()
}

// Base coat colors vary by zombie. The fourth shade also lights the ripped sleeve.
const decay = [
  ['#322431', '#65353c', '#a94942', '#d46b56'],
  ['#172830', '#254651', '#3c6973', '#719197'],
  ['#242331', '#3b4051', '#575e74', '#878ea3'],
  ['#372a28', '#6d5644', '#8d7e67', '#c0b08d'],
  ['#26332e', '#3e4a37', '#5c6e48', '#8b9864'],
  ['#322131', '#4e2c3c', '#7c4255', '#a9656a'],
].map(([p, q, r, y]): Palette => ({
  ...hero, p, q, r, y,
  s: '#33332e', a: '#556344', b: '#7e9061', c: '#aaba7b', d: '#ccdc92', e: '#ffed90',
  L: '#491c26', R: '#85202a', B: '#ce4130',
}))

const skull = [
  [
    '..######..', '.#ahhaca#.', '#abkbbcca#', '#abbabRab#', '#kaabbbha#',
    '#ahkahaka#', '.#kahksa#.', '..#kaass#.', '...#ss##..', '...#sa#...',
  ],
  [
    '..######..', '.#ahhcca#.', '#abkbbcbc#', '#abbacRbca', '#kabbabbh#',
    '#askaa#ha#', '.#kaasabc#', '..#ksaabR#', '...#ss#LL#',
  ],
  [
    '..######..', '.#ahhccb#.', '#abkbccdc#', '#abbccRcb#', '#kaaba###.',
    '.#asba#ee#', '..#saab#bc', '...#LaLLL#', '....#aBe#.', '.....#LR#.',
  ],
  [
    '..######..', '.#ahbbcRb#', '#abkbccdc#', '#abbccbcba', '#kaa###c##',
    '.#ab#e#b#e', '..#sba##b#', '...#bLeLR#', '....#R#LL#', '.....#Ra#.',
  ],
  [
    '..######..', '.#abcccR#.', '#kabbcbdc#', '#bbRbcbbb#', '#a###c###b',
    '.#e#bba#e#', '.#ab##baa#', '..#bLeLR#.', '..#LL#RL#.', '...#asR#..',
  ],
]

const bloodyHair = [
  '...###.##.', '.##hHh#hh#', '#hkhhkLLk#', '#kk#k.RB..', '#h#...L...', '.k........',
]
const splitScalp = [
  '...#LL#...', '..#BBRLL..', '.#LRLB....', '.RLL......', '..L.......',
]
const raggedShirt = [
  '..########..', '.#yrrRLBry#.', '#qryrqRLqrq#', '#qryqrRRqrq#', '#qrqrqpLrq#.',
  '.#qrprqLqr#.', '.#qpqqqrrq#.', '.#pqprqrqp#.', '.#21qpp#p1#.', '.#21#21321#.',
  '..###1#1##..',
]
const tornBack = [
  '...######...', '.##yrqryyr#.', '#yrrLpqrrrq#', '#qrqBRrrqrq#', '#prrLLqqrq#.',
  '.#qrLrqrqp#.', '.#qqrqrrpq#.', '.#qrpqrLpq#.', '.#22qpqRrq#.', '.#21#21p21#.',
  '..###1#1##..',
]
const reaching = [
  '.##...........', '#yy#...##..##.', '#ryr###ab##cb#', '#qrrrabcaab#.#',
  '.#rq#ba##as#..', '..#q##a#..#R#.', '...##.#....#..',
]
const dangling = [
  '.###.', '#ryr#', '#qrq#', '#qrp#', '.#ba#', '.#ca#', '.#ba#', '#aab#',
  '#ab#.', '#baR#', '#a#R#', '##.#.',
]

function deadArm(c: Canvas, colors: Palette, view: number, side: number, raised: boolean, bob: number) {
  const reach = 2 - Math.abs(view)
  const x = side * (reach === 2 ? 1 : 5)
  if (raised && (view === 0 || (view === 1 && side === -1))) {
    stamp(c, colors, x - 2, -20 + bob + view, reaching)
  } else {
    for (let i = 0; i < dangling.length; i++) {
      const shift = raised ? Math.round(i * .14 * side) : 0
      const sx = x + Math.round(i * (reach + side) * .13) + shift
      ink(c, colors, sx - 2, -20 + bob + i + (raised ? -2 : 0), dangling[i], side > 0)
    }
  }
}

/** One zombie with an asymmetric limp, one of six coats, and two arm poses. */
export function drawZombie(c: Canvas, direction: number, phase: number, walking: boolean, variant: number): void {
  const { left, view } = pose(direction)
  const colors = decay[variant % decay.length]
  const a = phase * Math.PI * 2
  const swing = walking ? Math.sin(a) : .1
  const lift = walking ? Math.cos(a) : 0
  const bob = Math.abs(swing) > .65 ? 1 : 0
  const near = view < 0 ? 1 : -1
  const first = view === 0 ? -near : swing * view > 0 ? -1 : 1
  const shoulder = Math.abs(view) === 2 ? 0 : 1
  const stretch = variant % 2 === 0
  c.save()
  if (left) c.scale(-1, 1)
  leg(c, colors, view, first, swing * first * .65, Math.max(0, lift * first * .7), bob)
  leg(c, colors, view, -first, -swing * first * .65, Math.max(0, -lift * first * .7), bob)
  deadArm(c, colors, view, -near, !stretch, bob)
  stamp(c, colors, -6 + shoulder, -21 + bob, view < 0 ? tornBack : raggedShirt)
  deadArm(c, colors, view, near, stretch, bob + Math.round(swing))
  const headX = -5 + (2 - Math.abs(view)) * 2
  const headY = -29 + bob + view
  stamp(c, colors, headX, headY, skull[view + 2])
  if (variant >= 6) stamp(c, colors, headX, headY - 1, bloodyHair)
  else if (variant % 3 === 0) stamp(c, colors, headX, headY, splitScalp)
  c.restore()
}
