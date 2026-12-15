// Real instruments, measured in inches with the nut at x = 0 and the
// strings' centre line at y = 0. Neck left, low string at y > 0 (nearest
// the viewer), as a right-handed guitar looks lying face up. String spread
// is widened ~25% over real life so single strings stay clickable.
import { JUNIOR_BODY, JUNIOR_GUARD, LESPAUL_BODY, LESPAUL_GUARD, PBASS_BODY, PBASS_GUARD } from './outlines'

export const fretX = (m, n) => m.scale * (1 - 2 ** (-n / 12))

/** Fret under an x position; left of the nut is the open string. */
export function fretAt(m, x) {
  if (x < 0.15) return 0
  for (let n = 1; n <= m.frets; n++) if (x < fretX(m, n)) return n
  return m.frets
}

/** Where a fretting finger sits: just behind the fret. */
export const fingerX = (m, n) => (n === 0 ? -0.5 : fretX(m, n) - (fretX(m, n) - fretX(m, n - 1)) * 0.38)

export const spreadAt = (m, x) => m.nutSpread + ((m.bridgeSpread - m.nutSpread) * x) / m.scale

/** y of string i (0 = lowest) at x. */
export const stringY = (m, i, x) => (0.5 - i / (m.strings - 1)) * spreadAt(m, x)

/** Fingerboard half-width at x. */
export const boardHalf = (m, x) => (m.fbNut + ((m.fbWide - m.fbNut) * x) / m.fbEnd) / 2

/** Where string i crosses its saddle (wraparounds are slanted). */
export const saddleX = (m, i) => m.bridge.x + (m.bridge.slant ?? 0) * stringY(m, i, m.bridge.x)

/** Sample an SVG path of absolute M/L/C/Z commands into points. */
function samplePath(d, dx = 0, steps = 10) {
  const tok = d.match(/[MLCZ]|-?\d*\.?\d+/g)
  const pts = []
  let i = 0
  let cmd = ''
  let cur = [0, 0]
  const num = () => +tok[i++]
  while (i < tok.length) {
    if (/[MLCZ]/.test(tok[i])) cmd = tok[i++]
    if (cmd === 'Z') break
    if (cmd === 'M' || cmd === 'L') {
      cur = [num(), num()]
      pts.push(cur)
    } else if (cmd === 'C') {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()]
      const [x0, y0] = cur
      for (let s = 1; s <= steps; s++) {
        const t = s / steps
        const u = 1 - t
        pts.push([
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        ])
      }
      cur = [x3, y3]
    }
  }
  return pts.map(([x, y]) => [x + dx, y])
}

// Yamaha Pacifica: offset double-cut, the bass horn (y > 0) reaching further.
const DOUBLE_CUT =
  'M0 -1.15 C-.8 -1.25 -1.8 -1.85 -2.4 -2.7 C-2.8 -3.3 -2.75 -3.9 -2.1 -4.05 C-1.1 -4.3 .3 -4.5 1.8 -5.1 ' +
  'C3.2 -5.65 5 -5.1 6.6 -4.75 C8.2 -4.45 9.4 -6.3 11.8 -6.3 C14.2 -6.3 15.6 -4 15.6 0 ' +
  'C15.6 4 14.2 6.3 11.8 6.3 C9.4 6.3 8.2 4.45 6.6 4.75 C5 5.1 3.6 5.9 1.6 5.6 ' +
  'C-.2 5.3 -2.1 4.85 -3.3 4.35 C-4.1 4 -4 3.2 -3.35 2.8 C-2.4 2.15 -1.1 1.25 0 1.15 Z'

// Gibson "open book" headstock, x = 0 at the nut.
const GIBSON_HEAD =
  'M.05 -1.05 C-.6 -1.1 -1 -1.35 -1.5 -1.5 L-6.5 -1.9 C-7 -1.95 -7.35 -1.6 -7.3 -1 ' +
  'C-7.25 -.5 -7 -.2 -6.95 0 C-7 .2 -7.25 .5 -7.3 1 C-7.35 1.6 -7 1.95 -6.5 1.9 ' +
  'L-1.5 1.5 C-1 1.35 -.6 1.1 .05 1.05 Z'

// Six-in-line (Pacifica): keys along the bass edge.
const INLINE_HEAD =
  'M.05 -.98 L-5.6 -1.15 C-6.6 -1.2 -7.4 -.85 -7.4 -.1 C-7.4 .6 -6.9 1 -6.2 1.05 ' +
  'C-5.2 1.1 -4.5 .95 -3.9 1.3 C-3.3 1.65 -2.6 1.75 -1.9 1.55 C-1.3 1.4 -.9 .98 -.5 .98 L.05 .98 Z'

// Fender bass: straight bass edge carrying the keys, the treble edge pinches
// in after the nut and sweeps out into the big rounded tip.
const FENDER_BASS_HEAD =
  'M.05 -.82 C-.7 -.82 -1.4 -.8 -2.2 -.85 C-3.6 -.95 -4.9 -1.6 -6 -2.25 C-6.9 -2.75 -8.1 -2.8 -8.6 -2 ' +
  'C-9 -1.35 -8.85 -.2 -8.45 .5 C-8.15 1 -7.6 1.12 -6.9 1.1 L.05 .82 Z'

const gibsonPosts = (i) => {
  const bass = i < 3
  const k = bass ? i : 5 - i
  return { x: -2.3 - k * 1.55, y: bass ? 1.2 : -1.2, side: bass ? 1 : -1 }
}

const CHROME = '#dcdedf'
const NICKEL = '#cfcbc2'
const GOLD = '#d9b45e'

export const MODELS = {
  lespaul: {
    strings: 6,
    scale: 24.75,
    frets: 22,
    nutSpread: 1.75,
    bridgeSpread: 2.5,
    fbNut: 2.15,
    fbWide: 2.85,
    fbEnd: 18.05,
    neckJoin: 15.2,
    outline: LESPAUL_BODY,
    thick: 2.0,
    round: 0.05,
    finish: { color: '#0c0c0d', roughness: 0.25, clearcoat: 1 },
    binding: '#ece2c4',
    neck: '#0c0c0d',
    board: { color: '#151111', inlay: 'block', binding: true },
    head: { path: samplePath(GIBSON_HEAD), angle: 14, face: '#0c0c0d', posts: gibsonPosts, tuner: 'keystone', inlay: 'diamond', binding: true },
    hardware: GOLD,
    pickups: [
      { type: 'hb', x: 19.25, cover: 'gold' },
      { type: 'hb', x: 23.35, cover: 'gold' },
    ],
    bridge: { type: 'tom', x: 24.8 },
    tailpiece: { type: 'stopbar', x: 26.6 },
    knobs: { style: 'tophat', color: GOLD, at: [[25.63, -4.35], [27.98, -4.36], [26.59, -2.68], [28.89, -2.72]] },
    toggle: [17.9, 3.55],
    guard: { outline: LESPAUL_GUARD, color: '#0d0d0d', edge: '#ece2c4' },
  },

  pacifica: {
    strings: 6,
    scale: 25.5,
    frets: 22,
    nutSpread: 1.75,
    bridgeSpread: 2.5,
    fbNut: 2.15,
    fbWide: 2.8,
    fbEnd: 18.6,
    neckJoin: 15.4,
    outline: samplePath(DOUBLE_CUT, 15.4),
    thick: 1.75,
    round: 0.3,
    finish: { color: '#7a3d1c', roughness: 0.3, clearcoat: 1, flame: true },
    neck: '#d8b07c',
    board: { color: '#3a2318', inlay: 'dot' },
    head: { path: samplePath(INLINE_HEAD), angle: 0, face: '#d8b07c', posts: (i) => ({ x: -1.45 - (5 - i) * 0.92, y: 0.5, side: 1 }), tuner: 'round', reach: 1.15 },
    hardware: CHROME,
    pickups: [
      { type: 'p90', x: 19.75 },
      { type: 'hb', x: 24.05, cover: 'open' },
    ],
    bridge: { type: 'trem', x: 25.5 },
    knobs: { style: 'dome', color: CHROME, at: [[28.4, -3.05], [29.85, -2.35]] },
    toggle: [27.0, -4.35],
  },

  junior: {
    strings: 6,
    scale: 24.75,
    frets: 22,
    nutSpread: 1.75,
    bridgeSpread: 2.45,
    fbNut: 2.15,
    fbWide: 2.85,
    fbEnd: 18.45,
    neckJoin: 18.4,
    outline: JUNIOR_BODY,
    thick: 1.38,
    round: 0.12,
    finish: { color: '#4d86a0', metalness: 0.35, roughness: 0.38, clearcoat: 0.8 },
    neck: '#4d86a0',
    board: { color: '#3a2318', inlay: 'dot' },
    head: { path: samplePath(GIBSON_HEAD), angle: 14, face: '#121212', posts: gibsonPosts, tuner: 'tulip' },
    hardware: NICKEL,
    pickups: [{ type: 'dogear', x: 23.4 }],
    bridge: { type: 'wrap', x: 25.05, slant: 0.1 },
    knobs: { style: 'tophat', color: '#151515', at: [[27.1, -2.87], [29.52, -2.92]] },
    guard: { outline: JUNIOR_GUARD, color: '#0e0e0e', edge: '#e8e4da' },
  },

  pbass: {
    strings: 4,
    scale: 34,
    frets: 20,
    nutSpread: 1.5,
    bridgeSpread: 2.65,
    fbNut: 2,
    fbWide: 3.05,
    fbEnd: 23.5,
    neckJoin: 22.07,
    outline: PBASS_BODY,
    thick: 1.75,
    round: 0.3,
    finish: { color: '#e2d3b4', roughness: 0.28, clearcoat: 1 },
    neck: '#dbb487',
    board: { color: '#3d2a26', inlay: 'dot' },
    head: { path: samplePath(FENDER_BASS_HEAD), angle: 0, face: '#dbb487', posts: (i) => ({ x: -1.6 - (3 - i) * 1.62, y: 0.38, side: 1 }), tuner: 'bass', reach: 1.25 },
    hardware: CHROME,
    pickups: [{ type: 'psplit', x: 27.9, x2: 28.9 }],
    bridge: { type: 'bass', x: 34 },
    knobs: { style: 'fender', color: CHROME, at: [[30.58, -4.94], [32.66, -5.0]] },
    jack: [34.2, -3.73],
    guard: { outline: PBASS_GUARD, color: '#a9d6a0', edge: '#f4f1e8' },
  },
}
