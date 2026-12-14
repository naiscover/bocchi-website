import { audio, midiToHz } from './engine'

// Karplus–Strong plucked strings, rendered once per note and cached.
const cache = new Map()

const TONES = {
  // decay per period, pick brightness (0 dark .. 1 bright), seconds
  dist: { decay: 0.9975, bright: 0.85, seconds: 2.6, chain: 'dist' },
  clean: { decay: 0.996, bright: 0.6, seconds: 2.4, chain: 'clean' },
  bass: { decay: 0.9965, bright: 0.35, seconds: 2.4, chain: 'bass' },
}

function render(ac, midi, tone) {
  const key = `${tone}:${midi}`
  const hit = cache.get(key)
  if (hit) return hit
  const t = TONES[tone]
  const sr = ac.sampleRate
  const hz = midiToHz(midi)
  const len = Math.floor(sr * t.seconds)
  const buf = ac.createBuffer(1, len, sr)
  const y = buf.getChannelData(0)
  // Averaging adds half a sample of delay, so the period is N + 0.5.
  const N = Math.max(2, Math.round(sr / hz - 0.5))
  // Excitation: noise, low-passed for a softer pick on darker tones.
  let lp = 0
  for (let i = 0; i < N; i++) {
    lp += (Math.random() * 2 - 1 - lp) * t.bright
    y[i] = lp
  }
  // Higher notes ring shorter, like real strings.
  const decay = t.decay ** (hz / 220) ** 0.35
  for (let i = N; i < len; i++) {
    const a = y[i - N]
    const b = i - N - 1 >= 0 ? y[i - N - 1] : 0
    y[i] = decay * 0.5 * (a + b)
  }
  // Normalise and fade the tail.
  let peak = 0
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(y[i]))
  const fade = Math.floor(sr * 0.05)
  for (let i = 0; i < len; i++) {
    y[i] /= peak || 1
    if (i > len - fade) y[i] *= (len - i) / fade
  }
  cache.set(key, buf)
  return buf
}

// One voice per string: a new pluck on a string chokes the old one.
const voices = new Map()

/**
 * Pluck a string. `id` identifies the physical string (for choking).
 * Returns nothing; sound starts at `delay` seconds from now.
 */
export function pluck({ id, midi, tone, velocity = 0.8, delay = 0 }) {
  const { ctx, chains } = audio()
  const when = ctx.currentTime + delay
  const prev = voices.get(id)
  if (prev) {
    prev.gain.gain.cancelScheduledValues(when)
    prev.gain.gain.setTargetAtTime(0, when, 0.015)
    prev.src.stop(when + 0.1)
  }
  const src = ctx.createBufferSource()
  src.buffer = render(ctx, midi, tone)
  const gain = ctx.createGain()
  gain.gain.value = 0.25 + velocity * 0.6
  src.connect(gain).connect(chains[TONES[tone].chain])
  src.start(when)
  const voice = { src, gain }
  voices.set(id, voice)
  src.onended = () => voices.get(id) === voice && voices.delete(id)
}

/** Stop a string ringing (palm mute / letting go). */
export function mute(id) {
  const v = voices.get(id)
  if (!v) return
  const { ctx } = audio()
  v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
}

/** Warm the cache so the first strum isn't spent rendering. */
export function prerender(midis, tone) {
  const { ctx } = audio()
  midis.forEach((m) => render(ctx, m, tone))
}
