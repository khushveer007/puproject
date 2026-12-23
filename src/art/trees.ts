/** Original, seeded pixel sprites. The local origin is the foot of the trunk. */
type Tree = 'broadleaf' | 'cypress' | 'palm'
type Canvas = CanvasRenderingContext2D

// Deep blue-green undersides, warm exposed crowns, occasional dry leaf tips.
const leaves = [
  ['#14282a', '#193931', '#254b37', '#38603c', '#52753d', '#718d41', '#93a746', '#baca5b', '#dfdb79', '#f1e095'],
  ['#16272a', '#22372e', '#324731', '#4b5e33', '#6c7738', '#8c8f3e', '#ada343', '#ccba4d', '#e7cc67', '#ffe49a'],
  ['#10272c', '#163535', '#20483e', '#2f6144', '#447845', '#609349', '#84ab4d', '#aabf5d', '#d2d777', '#f1e895'],
]
const bark = ['#191e24', '#2f2728', '#45332b', '#644933', '#846041', '#ad8150', '#ceaa6e']

// Paint onto a small index buffer. This keeps overlapping leaves opaque even
// when the game fades an entire tree to reveal the survivor behind it.
function brushes(seed: number, species: Tree | 'bush') {
  const width = 120, height = 148
  const pixels = new Uint8Array(width * height)
  let state = Math.imul(seed ^ 0x5ba72c95, 2654435761) || 1
  function random() {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 4294967296
  }
  const variation = random()
  const palette = [...leaves[species === 'cypress' || variation < .28 ? 2 : variation < .46 ? 1 : 0], ...bark]
  function dot(x: number, y: number, color: number) {
    const px = Math.round(x) + width / 2, py = Math.round(y) + height - 4
    if (px >= 0 && px < width && py >= 0 && py < height) pixels[py * width + px] = color + 1
  }
  function line(x: number, y: number, u: number, v: number, color: number) {
    const n = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y), 1))
    for (let i = 0; i <= n; i++) dot(x + (u - x) * i / n, y + (v - y) * i / n, color)
  }
  function paint(c: Canvas) {
    c.save()
    for (let i = 0; i < pixels.length;) {
      const color = pixels[i]
      if (color === 0) { i++; continue }
      let end = i + 1
      while (pixels[end] === color) end++
      c.fillStyle = palette[color - 1]
      c.fillRect(i % width - width / 2, Math.floor(i / width) - height + 4, end - i, 1)
      i = end
    }
    c.restore()
  }
  return { dot, line, random, paint }
}
type Brushes = ReturnType<typeof brushes>

// A spray has a solid shaded interior, stepped scalloped edges and broken
// highlights. Light is indexed separately for the whole bough and each leaf.
function spray({ dot, random }: Brushes, x: number, y: number, rx: number, ry: number, light: number) {
  const tilt = random() * .4 - .2
  const count = Math.ceil(rx * ry * .9)
  for (let i = 0; i < count; i++) {
    const dy = 1 - 2 * i / count, dx = (random() * 2 - 1) * Math.sqrt(1 - dy * dy)
    const px = Math.round(x + dx * rx), py = Math.round(y + (dy + tilt * dx) * ry + random() * 2)
    const shade = Math.max(0, Math.min(8, Math.floor(light - 1.7 * dy - dx * .9 + random() * 1.6)))
    const w = 2 + Math.floor(random() * 4)
    for (let j = 0; j < w; j++) {
      dot(px + j - 2, py, shade)
      dot(px + j - 2, py + 1, shade)
      if (j && j < w - 1) dot(px + j - 2, py + 2, Math.max(0, shade - 1))
    }
    const lift = random() < .28
    if (lift) {
      dot(px - 1, py - 1, shade + 1)
      dot(px, py - 2, shade + 1)
    }
    if (random() < .2) dot(px + w - 1, py + 2, shade)
  }
}

function broadleaf(b: Brushes) {
  const { random, line, dot } = b
  const lean = Math.round(random() * 6 - 3), crown = -64 - random() * 9
  const spread = .84 + random() * .16
  // Buttress roots, ridged trunk, forked leaders visible in gaps in the crown.
  for (const dx of [-9, -6, 5, 8]) {
    const y = -Math.floor(random() * 4)
    for (let j = 0; j < 4; j++) line(dx, y, Math.sign(dx) * 2, -5 - 2*j, 10 + j)
  }
  for (let i = 0; i < 54; i++) {
    const x = lean * i / 36 + 1.4 * Math.sin(i * .16)
    const r = Math.round(3.7 - i / 48 + 2.4 * Math.max(0, 1 - i / 10))
    for (let j = -r; j <= r; j++) {
      const shade = j === r || j === -r ? 10 : j === 1 - r ? 14 : j < 0 ? 13 : j < 2 ? 12 : 11
      dot(x + j, -i, shade + (random() < .1 ? 1 : 0))
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const base = -13 - 9 * j - random() * 9
      const fork = (7 + random() * 10) * side, forkY = base - 8 - random() * 7
      const end = (31 + random() * 7) * spread * side
      const elbow = (fork + end) * .5, elbowY = forkY - 9 + random() * 8
      const junction = lean * -base / 36 + 1.4 * Math.sin(-base * .16)
      for (let t = 3; t >= -2; t--) {
        const shade = t >= 2 ? 10 : 12 - t
        line(junction, base + t, fork, forkY + t * .8, shade)
        line(fork, forkY + t * .8, elbow, elbowY + t * .5, shade)
        line(elbow, elbowY + t * .5, end, Math.min(crown + 14, elbowY - 9), shade)
        line(fork + t * .6, forkY, fork + 5 * side, base - 31, t < 0 ? 13 : 11)
      }
      line(elbow, elbowY, elbow - 4 * side, elbowY - 13, 11)
      line(elbow, elbowY - 1, elbow - 6 * side, elbowY - 5, 11)
    }
  }
  // Irregular overlapping boughs. The lower lobes have cooler, darker leaves.
  const tiers = [
    [-17, -6, 18, 13, 2], [16, -8, 22, 16, 2], [2, 5, 27, 18, 1],
    [28, 15, 13, 9, 1], [-25, 15, 14, 9, 2], [8, 21, 15, 8, 1],
    [13, -21, 17, 10, 4], [-9, -22, 16, 10, 5], [32, -4, 12, 11, 3],
    [-32, -4, 12, 11, 4], [21, 6, 14, 9, 3], [-2, -7, 17, 13, 4],
    [-17, 5, 15, 10, 4], [2, 10, 12, 10, 2],
  ]
  for (const [u, v, w, h, shade] of tiers) {
    const x = lean + u * spread + random() * 5 - 2.5
    const y = crown + v + random() * 6 - 3
    spray(b, x, y, w * .9, h * .85, shade - 1.5)
    for (let i = 0; i < 7; i++) {
      const dx = random() * 1.6 - .8, dy = .72 - .24 * i
      const light = shade - dx * 1.3 - dy * 1.7 + random() * 1.5 - 1
      spray(b, x + w * dx, y + h * dy, w * (.3 + random() * .2), h * .48, light)
    }
  }
}

function cypress(b: Brushes) {
  const { random, line } = b
  const height = 73 + random() * 14, lean = random() * 5 - 2.5
  for (let j = -3; j <= 3; j++) line(j, 0, lean, -height + 5, j === -2 ? 15 : j === -3 ? 10 : 12 - Math.floor(j / 2))
  for (let i = 0; i < 22; i++) {
    const t = i / 22, x = lean * t, y = -14 - t * (height - 14)
    const w = 2 + 10 * (1 - t) ** .67
    spray(b, x, y, w, 6, 1)
    for (const side of [1, -1]) {
      spray(b, x + (w - 2) * side * .65, y - random() * 4, w * .54, 5, (side === 1 ? 1.4 : 3.8) + 1.6 * t)
    }
  }
}

function palm(b: Brushes) {
  const { random, line, dot } = b
  const height = 92 + Math.floor(random() * 13), lean = random() * 14 - 7
  for (let i = 0; i <= height; i++) {
    const x = lean * (i / height) ** 2
    const w = i < 3 ? 5 : i < 14 ? 4 : 3
    for (let j = -w; j <= w; j++) {
      const ring = (i + Math.floor(j * .5)) % 5
      const shade = j === -w || j === w ? 10 : j < 0 ? 14 : j < 2 ? 13 : 12
      dot(x + j, -i, ring === 0 ? Math.max(10, shade - 2) : ring === 1 ? shade + 1 : shade)
    }
  }
  // Each frond is an arched midrib carrying staggered pointed leaflets.
  function frond(dx: number, dy: number, arch: number, light: number) {
    dx *= .88 + .2 * random()
    dy += random() * 9 - 4.5
    arch += random() * 4 - 2
    const count = Math.max(16, Math.floor(Math.hypot(dx, dy) * .61))
    const centerX = (t: number) => lean + dx * Math.sin(1.3 * t)
    const centerY = (t: number) => -height + dy * t - 4 * arch * t * (1 - t)
    for (let i = count; i > 0; i--) {
      const t = i / count, x = centerX(t), y = centerY(t)
      const length = (5 + random() * 5) * Math.sin(Math.PI * t) ** .6
      const shade = light + Math.floor(random() * 2 - .5)
      const tipX = x + (dx < 0 ? -1 : 1) * length * (.65 - t * .5)
      const tipY = y + length * (1.15 + t * .5)
      line(x, y, tipX + 1, tipY + 1, Math.max(0, shade - 2))
      line(x, y, tipX, tipY, shade)
      line(x, y, x + Math.sign(dx) * length * .95, y + length * .3, shade + 1)
      line(x, y, centerX(t - 1 / count), centerY(t - 1 / count), light + 2)
    }
  }
  frond(-23, -20, 12, 4)
  frond(12, -27, 14, 3)
  frond(-9, -22, 8, 4)
  frond(26, -19, 9, 2)
  for (const side of [1, -1]) {
    frond(side * 35, -12 + random() * 7, 15, 4)
    frond(side * 28, 24, 12, 1)
    frond(side * (37 + random() * 8), 8, 17, side > 0 ? 3 : 5)
    frond(side * (17 + random() * 8), 30, 16, 2)
    frond(side * 34, 19, 16, side > 0 ? 3 : 4)
    frond(side * 9, 32, 10, 2)
  }
  frond(-13, 14, 13, 4)
  frond(15, 19, 13, 3)
  for (const offset of [-3, 1, 4]) {
    const x = lean + offset, y = -height + random() * 3
    line(x, y, x, y + 3, 12)
    line(x - 1, y, x - 1, y + 2, 14)
    dot(x - 1, y, 16)
  }
}

export function drawTree(c: Canvas, kind: Tree, seed: number): void {
  const brush = brushes(seed, kind)
  if (kind === 'broadleaf') broadleaf(brush)
  else if (kind === 'palm') palm(brush)
  else cypress(brush)
  brush.paint(c)
}

export function drawBush(c: Canvas, seed: number): void {
  const b = brushes(seed, 'bush')
  spray(b, 0, -7, 12, 5, .2)
  spray(b, 6, -9, 6, 5, 1.4)
  spray(b, -3, -12, 7, 5, 3.8)
  spray(b, -8, -7, 5, 4, 3)
  spray(b, 1, -6, 5, 3, 2.1)
  b.paint(c)
}
