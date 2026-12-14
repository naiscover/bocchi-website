// Shared layout of a string instrument in a 1200 x 360 viewBox.
export const VIEW = { w: 1200, h: 360 }
export const NUT = 118
export const BRIDGE = 1128
export const SCALE = BRIDGE - NUT
export const STRUM_FROM = 860 // right of this, dragging strums the chord
export const FRETS = 21

export const fretX = (n) => NUT + SCALE * (1 - 2 ** (-n / 12))

/** Fret under an x position: left of the nut is the open string. */
export function fretAt(x) {
  if (x < NUT + 4) return 0
  for (let n = 1; n <= FRETS; n++) if (x < fretX(n)) return n
  return FRETS
}

/** Where a fretted note's finger sits (between the frets). */
export const fingerX = (n) => (n === 0 ? NUT - 26 : (fretX(n - 1) + fretX(n)) / 2)

/** y of each string, index 0 = lowest string, drawn at the bottom. */
export function stringYs(count) {
  const top = count === 4 ? 136 : 118
  const bottom = count === 4 ? 226 : 244
  const gap = (bottom - top) / (count - 1)
  return Array.from({ length: count }, (_, i) => bottom - i * gap)
}

export const NECK = { top: 96, bottom: 266 }
