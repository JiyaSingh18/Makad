import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const LIME = [205, 245, 5]
const INK = [7, 8, 7]
const PUPIL = [7, 8, 7]
const WHITE = [244, 255, 212]

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const t = Buffer.from(type)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crc])
}

function encode(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    const row = y * w * 4
    raw[y * (w * 4 + 1)] = 0
    rgba.copy(raw, y * (w * 4 + 1) + 1, row, row + w * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function sdRoundBox(px, py, cx, cy, hw, hh, r) {
  const x = Math.abs(px - cx) - hw + r
  const y = Math.abs(py - cy) - hh + r
  return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - r
}

function over(data, i, r, g, b, a) {
  if (a <= 0) return
  const da = data[i + 3] / 255
  const oa = a + da * (1 - a)
  data[i] = (r * a + data[i] * da * (1 - a)) / oa
  data[i + 1] = (g * a + data[i + 1] * da * (1 - a)) / oa
  data[i + 2] = (b * a + data[i + 2] * da * (1 - a)) / oa
  data[i + 3] = oa * 255
}

const FONT = {
  M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
}

function stamp(data, w, text, x, y, scale, rgb) {
  let cursor = x
  for (const ch of text) {
    const rows = FONT[ch]
    if (!rows) continue
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        if (rows[row][col] !== '1') continue
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = cursor + col * scale + sx
            const py = y + row * scale + sy
            if (px < 0 || py < 0 || px >= w || py >= data.length / 4 / w) continue
            over(data, (py * w + px) * 4, rgb[0], rgb[1], rgb[2], 1)
          }
        }
      }
    }
    cursor += 6 * scale
  }
}

function draw({ size, background, eyes, word, mono }) {
  const data = Buffer.alloc(size * size * 4)
  for (let i = 0; i < data.length; i += 4) {
    if (background) {
      data[i] = background[0]
      data[i + 1] = background[1]
      data[i + 2] = background[2]
      data[i + 3] = 255
    }
  }
  const eye = mono ? [255, 255, 255] : LIME
  const pupil = mono ? [0, 0, 0] : PUPIL
  const highlight = mono ? [255, 255, 255] : WHITE
  const cx = size / 2
  const cy = word ? size * 0.4 : size * 0.5
  const gap = size * 0.1
  const hw = size * 0.075
  const hh = size * 0.2
  const centers = [cx - gap - hw, cx + gap + hw]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      for (const ex of centers) {
        const d = sdRoundBox(x + 0.5, y + 0.5, ex, cy, hw, hh, hw)
        const a = Math.max(0, Math.min(1, 0.5 - d))
        if (a > 0) over(data, (y * size + x) * 4, eye[0], eye[1], eye[2], a)
        const pd = Math.hypot(x + 0.5 - ex, y + 0.5 - (cy + hh * 0.12)) - hw * 0.42
        const pa = Math.max(0, Math.min(1, 0.5 - pd))
        if (pa > 0 && eyes) over(data, (y * size + x) * 4, pupil[0], pupil[1], pupil[2], pa)
        const hd = Math.hypot(x + 0.5 - (ex - hw * 0.28), y + 0.5 - (cy - hh * 0.35)) - hw * 0.16
        const ha = Math.max(0, Math.min(1, 0.5 - hd))
        if (ha > 0 && eyes && !mono) over(data, (y * size + x) * 4, highlight[0], highlight[1], highlight[2], ha * 0.85)
      }
    }
  }
  if (word) {
    const scale = Math.max(4, Math.round(size / 48))
    const textW = 'MAKAD'.length * 6 * scale - scale
    stamp(data, size, 'MAKAD', Math.round((size - textW) / 2), Math.round(size * 0.72), scale, eye)
  }
  return encode(size, size, data)
}

const dir = new URL('../assets/images/', import.meta.url)
writeFileSync(new URL('icon.png', dir), draw({ size: 1024, background: INK, eyes: true }))
writeFileSync(new URL('splash-icon.png', dir), draw({ size: 1024, background: INK, eyes: true, word: true }))
writeFileSync(new URL('favicon.png', dir), draw({ size: 64, background: INK, eyes: true }))
writeFileSync(new URL('android-icon-foreground.png', dir), draw({ size: 1024, background: null, eyes: true }))
writeFileSync(new URL('android-icon-background.png', dir), draw({ size: 1024, background: INK, eyes: false }))
writeFileSync(new URL('android-icon-monochrome.png', dir), draw({ size: 1024, background: null, eyes: true, mono: true }))
console.log('icons written')
