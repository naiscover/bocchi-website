// Real instruments, measured in inches with the nut at x = 0 and the
// strings' centre line at y = 0. Neck left, low string at the bottom,
// as a right-handed guitar looks lying face up. String spread is widened
// ~25% over real life so single strings stay clickable.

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

// --- body outlines, x = 0 where the neck enters the body ---------------------

const LES_PAUL =
  'M2.8 -1.4 C1.5 -1.55 .45 -2.35 .45 -3.35 C.45 -4.35 1.3 -4.95 2.5 -4.95 C4.1 -4.95 5.4 -4.55 6.7 -4.3 ' +
  'C8 -4.05 8.9 -4.6 10.1 -5.5 C11.7 -6.65 14.7 -6.75 16.3 -5.15 C17.35 -4.1 17.55 -1.9 17.45 0 ' +
  'C17.55 1.9 17.35 4.1 16.3 5.15 C14.7 6.75 11.7 6.65 10.1 5.5 C8.9 4.6 8 4.05 6.7 4.3 ' +
  'C5.3 4.6 3.7 5.25 2 4.9 C.6 4.6 -.1 3.4 0 2.2 L0 1.4 Z'

const JUNIOR_DC =
  'M.5 -1.45 C-.8 -1.6 -1.9 -2.2 -2.4 -3 C-2.75 -3.6 -2.5 -4.3 -1.7 -4.5 C-.4 -4.8 1.8 -5.2 3.8 -5.2 ' +
  'C5.4 -5.25 6.4 -4.6 7.6 -4.6 C9 -4.6 9.9 -6.35 12.4 -6.35 C15.1 -6.35 16.8 -4.3 16.8 0 ' +
  'C16.8 4.3 15.1 6.35 12.4 6.35 C9.9 6.35 9 4.6 7.6 4.6 C6.4 4.6 5.4 5.25 3.8 5.2 ' +
  'C1.8 5.2 -.4 4.8 -1.7 4.5 C-2.5 4.3 -2.75 3.6 -2.4 3 C-1.9 2.2 -.8 1.6 .5 1.45 Z'

// Offset double-cut: bass horn (bottom) reaches further than the treble horn.
const DOUBLE_CUT =
  'M0 -1.15 C-.8 -1.25 -1.8 -1.85 -2.4 -2.7 C-2.8 -3.3 -2.75 -3.9 -2.1 -4.05 C-1.1 -4.3 .3 -4.5 1.8 -5.1 ' +
  'C3.2 -5.65 5 -5.1 6.6 -4.75 C8.2 -4.45 9.4 -6.3 11.8 -6.3 C14.2 -6.3 15.6 -4 15.6 0 ' +
  'C15.6 4 14.2 6.3 11.8 6.3 C9.4 6.3 8.2 4.45 6.6 4.75 C5 5.1 3.6 5.9 1.6 5.6 ' +
  'C-.2 5.3 -2.1 4.85 -3.3 4.35 C-4.1 4 -4 3.2 -3.35 2.8 C-2.4 2.15 -1.1 1.25 0 1.15 Z'

// --- headstocks, x = 0 at the nut --------------------------------------------

const GIBSON_HEAD =
  'M.05 -1.05 C-.6 -1.1 -1 -1.35 -1.5 -1.5 L-6.5 -1.9 C-7 -1.95 -7.35 -1.6 -7.3 -1 ' +
  'C-7.25 -.5 -7 -.2 -6.95 0 C-7 .2 -7.25 .5 -7.3 1 C-7.35 1.6 -7 1.95 -6.5 1.9 ' +
  'L-1.5 1.5 C-1 1.35 -.6 1.1 .05 1.05 Z'

const INLINE_HEAD =
  'M.05 -.98 L-5.6 -1.15 C-6.6 -1.2 -7.4 -.85 -7.4 -.1 C-7.4 .6 -6.9 1 -6.2 1.05 ' +
  'C-5.2 1.1 -4.5 .95 -3.9 1.3 C-3.3 1.65 -2.6 1.75 -1.9 1.55 C-1.3 1.4 -.9 .98 -.5 .98 L.05 .98 Z'

const gibsonPosts = (i) => {
  const bass = i < 3
  const k = bass ? i : 5 - i
  return { x: -2.3 - k * 1.55, y: bass ? 1.25 : -1.25, side: bass ? 1 : -1 }
}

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
    bodyX: 14.95,
    body: LES_PAUL,
    view: [-7.9, -7.3, 40.7, 14.6],
    head: { path: GIBSON_HEAD, posts: gibsonPosts, tuner: 'keystone', inlay: 'diamond' },
    board: { color: '#17110d', inlay: 'block', binding: true },
    finish: 'custom',
    binding: true,
    hardware: '#d6b35a',
    pickups: [
      { type: 'hb', x: 19.25, cover: 'gold' },
      { type: 'hb', x: 23.35, cover: 'gold' },
    ],
    bridge: { type: 'tom', x: 24.85 },
    tailpiece: { type: 'stopbar', x: 26.35 },
    tail: 26.35,
    knobs: { style: 'tophat', at: [[27.3, -3.35], [29.05, -2.75], [27.85, -5.05], [29.75, -4.45]] },
    toggle: [16.35, -4.05],
    pickguard: {
      color: '#111',
      edge: '#e9dfc0',
      path: 'M18.2 -1.62 C20.3 -1.66 22.6 -1.6 24.3 -1.75 C25.1 -2.4 24.7 -3.5 23.4 -3.75 C21.4 -4.15 19.1 -3.9 18.2 -3 Z',
    },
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
    bodyX: 15.4,
    body: DOUBLE_CUT,
    view: [-7.7, -6.9, 39.5, 13.8],
    head: { path: INLINE_HEAD, posts: (i) => ({ x: -1.45 - (5 - i) * 0.92, y: 0.5, side: 1 }), tuner: 'locking', reach: 1.15 },
    board: { color: '#3a2318', inlay: 'dot' },
    finish: 'flame',
    hardware: '#cfd0cc',
    pickups: [
      { type: 'p90', x: 19.75, cover: 'black' },
      { type: 'hb', x: 24.05, cover: 'open' },
    ],
    bridge: { type: 'trem', x: 25.5 },
    tail: 26.25,
    knobs: { style: 'dome', at: [[28.4, -3.05], [29.85, -2.35]] },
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
    fbEnd: 18.05,
    bodyX: 17.9,
    body: JUNIOR_DC,
    view: [-7.9, -6.95, 43, 13.9],
    head: { path: GIBSON_HEAD, posts: gibsonPosts, tuner: 'tulip' },
    board: { color: '#3a2318', inlay: 'dot' },
    finish: 'pelham',
    hardware: '#cfd0cc',
    pickups: [{ type: 'p90', x: 23.15, cover: 'dogear' }],
    bridge: { type: 'wrap', x: 25.05 },
    tail: 25.05,
    knobs: { style: 'tophat-black', at: [[29.1, -3.4], [30.8, -2.55]] },
    pickguard: {
      color: '#151312',
      edge: '#e4ded0',
      path: 'M18.6 -1.62 C20.3 -1.66 22.4 -1.66 24.05 -1.78 C24.65 -2.4 24.4 -3.5 23.3 -3.95 C21.8 -4.5 19.6 -4.25 18.7 -3.55 C18.1 -3.05 18.1 -2.1 18.6 -1.62 Z',
    },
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
    bodyX: 20.6,
    body: DOUBLE_CUT,
    bodyScale: [1.15, 1.07],
    view: [-9.4, -7.4, 48.6, 14.8],
    head: { path: INLINE_HEAD, scale: 1.25, posts: (i) => ({ x: -1.9 - (3 - i) * 1.55, y: 0.62, side: 1 }), tuner: 'bass', reach: 1.35 },
    board: { color: '#3a2318', inlay: 'dot' },
    finish: 'white',
    hardware: '#cfd0cc',
    pickups: [{ type: 'psplit', x: 28.1 }],
    bridge: { type: 'bass', x: 34 },
    tail: 35.1,
    knobs: { style: 'fender', at: [[35.7, -3.75], [37.05, -2.75]], plate: true },
    pickguard: {
      color: '#5a2417',
      edge: '#2a120c',
      tort: true,
      path:
        'M20.5 -1.6 C20.2 -3 20.6 -4.3 21.9 -4.55 C23.7 -4.95 26.5 -5 28.6 -4.4 C30.3 -3.8 31 -2.6 30.6 -1.4 ' +
        'L30.2 1 C30.4 2.4 29.6 3.6 28 3.9 C26.6 4.2 25 4 23.9 3.4 C23.2 3 22.4 2 21.2 1.8 L20.5 1.6 Z',
    },
  },
}

export function bodyTransform(m) {
  const [sx, sy] = m.bodyScale ?? [1, 1]
  return `translate(${m.bodyX} 0) scale(${sx} ${sy})`
}
