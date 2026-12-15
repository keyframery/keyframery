// QR Model 2, byte mode, error correction L. The lower bound of version 3
// keeps space for edits without changing the grid. See ISO/IEC 18004.
type Spec = { data: number; blocks: number; parity: number; centers: number[] }
const specs: Spec[] = [
  { data: 55, blocks: 1, parity: 15, centers: [6, 22] },
  { data: 80, blocks: 1, parity: 20, centers: [6, 26] },
  { data: 108, blocks: 1, parity: 26, centers: [6, 30] },
  { data: 136, blocks: 2, parity: 18, centers: [6, 34] },
  { data: 156, blocks: 2, parity: 20, centers: [6, 22, 38] },
  { data: 194, blocks: 2, parity: 24, centers: [6, 24, 42] },
  { data: 232, blocks: 2, parity: 30, centers: [6, 26, 46] },
  { data: 274, blocks: 4, parity: 18, centers: [6, 28, 50] },
]
export type Matrix = { side: number; cells: Uint8Array }
export const limit = 271

// Multiply in GF(256) using the QR field polynomial x⁸ + x⁴ + x³ + x² + 1.
function multiply(x: number, y: number) {
  let product = 0
  while (y > 0) {
    if (y & 1) product ^= x
    y >>= 1
    x = (x << 1) ^ ((x & 128) ? 0x11d : 0)
  }
  return product
}

function remainder(block: number[], count: number) {
  const poly = new Uint8Array(count + 1)
  poly[0] = 1
  let root = 1
  for (let i = 1; i <= count; i++) {
    for (let j = i; j > 0; j--) poly[j] ^= multiply(poly[j - 1], root)
    root = multiply(root, 2)
  }
  const work = [...block, ...Array<number>(count).fill(0)]
  for (let i = 0; i < block.length; i++) {
    const lead = work[i]
    for (let j = 1; j <= count; j++) work[i + j] ^= multiply(lead, poly[j])
  }
  return work.slice(block.length)
}

function words(bytes: Uint8Array, spec: Spec, version: number) {
  const bits: number[] = []
  function append(value: number, width: number) {
    for (let bit = width - 1; bit >= 0; bit--) bits.push((value >>> bit) & 1)
  }
  append(4, 4)
  append(bytes.length, version < 10 ? 8 : 16)
  bytes.forEach((value) => append(value, 8))
  append(0, 4)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, v) => a * 2 + v, 0))
  for (let i = 0; data.length < spec.data; i++) data.push(i % 2 ? 17 : 236)
  const blocks: number[][] = []
  const small = Math.floor(data.length / spec.blocks)
  const cut = spec.blocks - data.length % spec.blocks
  for (let i = 0; i < spec.blocks; i++) blocks.push(data.splice(0, small + Number(i >= cut)))
  const parity = blocks.map((block) => remainder(block, spec.parity))
  const output: number[] = []
  for (const group of [blocks, parity]) {
    for (let i = 0; i < group[group.length - 1].length; i++) {
      for (const block of group) if (i < block.length) output.push(block[i])
    }
  }
  return output
}

function maskAt(m: number, x: number, y: number) {
  const product = x * y
  switch (m) {
    case 0: return (x + y) % 2
    case 1: return y % 2
    case 2: return x % 3
    case 3: return (x + y) % 3
    case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2
    case 5: return product % 2 + product % 3
    case 6: return (product % 2 + product % 3) % 2
    default: return (product % 3 + (x + y) % 2) % 2
  }
}

function penalty({ cells, side }: Matrix) {
  let score = 0, dark = 0
  for (let i = 0; i < cells.length; i++) {
    const v = cells[i]
    dark += v
    if (i >= side && i % side && v === cells[i - 1] && v === cells[i - side] && v === cells[i - side - 1]) score += 3
  }
  for (const step of [1, side]) {
    for (let start = 0; start < side; start++) {
      let last = -1, run = 0, pattern = 0
      for (let i = 0; i < side; i++) {
        const value = cells[start * (step === 1 ? side : 1) + i * step]
        run = value === last ? run + 1 : 1
        if (run === 5) score += 3
        if (run > 5) score++
        last = value
        pattern = ((pattern << 1) | value) & 2047
        if (i >= 10 && (pattern === 0x5d0 || pattern === 0x05d)) score += 40
      }
    }
  }
  return score + 10 * Math.floor(Math.abs(20 * dark / cells.length - 10))
}

// Non-data regions are built once. Eight masks compete for the lowest
// pattern penalty. Masking never changes a finder, alignment or timing cell.
export function encode(text: string): Matrix {
  const bytes = new TextEncoder().encode(text)
  const index = specs.findIndex(({ data }, i) => bytes.length <= data - (i === 7 ? 3 : 2))
  if (index < 0) throw new RangeError("This address is too long")
  const version = index + 3, spec = specs[index]
  const stream = words(bytes, spec, version)
  const side = 17 + 4 * version
  const fixed = new Uint8Array(side * side)
  const reserved = new Uint8Array(fixed.length)
  function put(x: number, y: number, v: number) {
    if (x < 0 || x >= side || y < 0 || y >= side) return
    fixed[y * side + x] = v & 1
    reserved[y * side + x] = 1
  }
  for (let i = 0; i < side; i++) {
    put(6, i, 1 - i % 2)
    put(i, 6, 1 - i % 2)
  }
  for (const [x, y] of [[3, 3], [3, side - 4], [side - 4, 3]]) {
    for (let dx = -4; dx <= 4; dx++) {
      for (let dy = -4; dy <= 4; dy++) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy))
        put(x + dx, y + dy, Number(distance !== 2 && distance !== 4))
      }
    }
  }
  for (const x of spec.centers) for (const y of spec.centers) {
    if ((x === 6 && (y === 6 || y === side - 7)) || (x === side - 7 && y === 6)) continue
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      put(x + i, y + j, Number(Math.max(Math.abs(i), Math.abs(j)) !== 1))
    }
  }
  if (version >= 7) {
    let check = version
    for (let i = 0; i < 12; i++) check = (check << 1) ^ ((check & 0x800) ? 0x1f25 : 0)
    const info = version * 4096 + check
    for (let i = 0; i < 18; i++) {
      const a = side - 11 + i % 3, b = Math.floor(i / 3)
      put(a, b, info >> i)
      put(b, a, info >> i)
    }
  }
  function maskInfo(m: number) {
    const format = 8 | m
    let code = format
    for (let i = 0; i < 10; i++) code = (code << 1) ^ ((code & 512) ? 0x537 : 0)
    const bits = ((format << 10) | code) ^ 0x5412
    for (let i = 0; i < 15; i++) {
      if (i < 8) put(8, i < 6 ? i : i + 1, bits >> i)
      else put(i === 8 ? 7 : 14 - i, 8, bits >> i)
      if (i < 8) put(side - 1 - i, 8, bits >> i)
      else put(8, side - 15 + i, bits >> i)
    }
    put(8, side - 8, 1)
  }

  let best = { side, cells: fixed }, lowest = Infinity
  for (let m = 0; m < 8; m++) {
    maskInfo(m)
    const cells = fixed.slice()
    let bit = 0, up = true
    for (let right = side - 1; right > 0; right -= 2) {
      if (right === 6) right--
      for (let row = 0; row < side; row++) {
        const y = up ? side - 1 - row : row
        for (let x = right; x > right - 2; x--) {
          const i = y * side + x
          if (reserved[i]) continue
          const value = (stream[bit >> 3] >> (7 - bit % 8)) & 1
          cells[i] = value ^ Number(maskAt(m, x, y) === 0)
          bit++
        }
      }
      up = !up
    }
    const score = penalty({ side, cells })
    if (score < lowest) { best = { side, cells }; lowest = score }
  }
  return best
}
