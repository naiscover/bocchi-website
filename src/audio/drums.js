import { audio } from './engine'

function env(ctx, g, when, peak, decay) {
  g.gain.setValueAtTime(0.0001, when)
  g.gain.exponentialRampToValueAtTime(peak, when + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, when + decay)
}

function noiseHit(ctx, chains, when, { type, freq, q = 0.7, peak, decay }) {
  const src = ctx.createBufferSource()
  src.buffer = chains.noise
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  env(ctx, g, when, peak, decay)
  src.connect(f).connect(g).connect(chains.drums)
  src.start(when, Math.random() * 1.5)
  src.stop(when + decay + 0.05)
}

function toneHit(ctx, chains, when, { from, to, peak, decay, type = 'sine', fall = 0.08 }) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, when)
  o.frequency.exponentialRampToValueAtTime(to, when + fall)
  const g = ctx.createGain()
  env(ctx, g, when, peak, decay)
  o.connect(g).connect(chains.drums)
  o.start(when)
  o.stop(when + decay + 0.05)
}

function metal(ctx, chains, when, { peak, decay, hp }) {
  // Six detuned squares through a highpass: the classic cymbal recipe.
  const ratios = [2, 3, 4.16, 5.43, 6.79, 8.21]
  const f = ctx.createBiquadFilter()
  f.type = 'highpass'
  f.frequency.value = hp
  const g = ctx.createGain()
  env(ctx, g, when, peak, decay)
  f.connect(g).connect(chains.drums)
  ratios.forEach((r) => {
    const o = ctx.createOscillator()
    o.type = 'square'
    o.frequency.value = 40 * r
    o.connect(f)
    o.start(when)
    o.stop(when + decay + 0.05)
  })
}

const KIT = {
  kick(ctx, c, t, v) {
    toneHit(ctx, c, t, { from: 160, to: 42, peak: 1.4 * v, decay: 0.5, fall: 0.11 })
    noiseHit(ctx, c, t, { type: 'lowpass', freq: 3000, peak: 0.25 * v, decay: 0.02 })
  },
  snare(ctx, c, t, v) {
    toneHit(ctx, c, t, { from: 240, to: 180, peak: 0.5 * v, decay: 0.12, type: 'triangle' })
    noiseHit(ctx, c, t, { type: 'highpass', freq: 1400, peak: 0.75 * v, decay: 0.22 })
  },
  hat(ctx, c, t, v) {
    metal(ctx, c, t, { peak: 0.18 * v, decay: 0.05, hp: 7000 })
    noiseHit(ctx, c, t, { type: 'highpass', freq: 8000, peak: 0.2 * v, decay: 0.04 })
  },
  openhat(ctx, c, t, v) {
    metal(ctx, c, t, { peak: 0.16 * v, decay: 0.38, hp: 7000 })
    noiseHit(ctx, c, t, { type: 'highpass', freq: 8000, peak: 0.16 * v, decay: 0.32 })
  },
  tom1(ctx, c, t, v) {
    toneHit(ctx, c, t, { from: 260, to: 170, peak: 0.9 * v, decay: 0.35, fall: 0.2 })
  },
  tom2(ctx, c, t, v) {
    toneHit(ctx, c, t, { from: 200, to: 125, peak: 0.9 * v, decay: 0.42, fall: 0.22 })
  },
  floor(ctx, c, t, v) {
    toneHit(ctx, c, t, { from: 140, to: 82, peak: 1 * v, decay: 0.6, fall: 0.3 })
  },
  crash(ctx, c, t, v) {
    metal(ctx, c, t, { peak: 0.2 * v, decay: 1.8, hp: 5000 })
    noiseHit(ctx, c, t, { type: 'highpass', freq: 4500, peak: 0.35 * v, decay: 1.6 })
  },
  ride(ctx, c, t, v) {
    metal(ctx, c, t, { peak: 0.14 * v, decay: 0.9, hp: 3500 })
    toneHit(ctx, c, t, { from: 2400, to: 2300, peak: 0.05 * v, decay: 0.6, type: 'triangle' })
  },
}

export const DRUM_NAMES = Object.keys(KIT)

/** Hit a drum `delay` seconds from now (or at an absolute `at` time). */
export function hit(name, { velocity = 0.9, delay = 0, at } = {}) {
  const { ctx, chains } = audio()
  KIT[name](ctx, chains, at ?? ctx.currentTime + delay, velocity)
}
