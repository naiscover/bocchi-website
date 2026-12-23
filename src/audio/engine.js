// One shared AudioContext and the signal chains every instrument plays into.
// Nothing is sampled: strings are Karplus–Strong, drums are synthesized.

let ctx = null
let chains = null
let out = null

// The slider runs 0–1; squaring it makes the steps sound even. 0.5 is about
// 12 dB under full, a safe level for a first click on headphones.
const KEY = 'kessoku-volume'
const DEFAULT_VOLUME = 0.5
const toGain = (v) => 0.9 * v * v

function savedVolume() {
  try {
    const raw = localStorage.getItem(KEY)
    const v = raw === null ? NaN : Number(raw)
    return v >= 0 && v <= 1 ? v : DEFAULT_VOLUME
  } catch {
    return DEFAULT_VOLUME // storage blocked
  }
}

let volume = savedVolume()
export const getVolume = () => volume

export function setVolume(v) {
  volume = v
  // Glide, so dragging the slider doesn't crackle.
  out?.gain.setTargetAtTime(toGain(v), ctx.currentTime, 0.015)
  try {
    localStorage.setItem(KEY, String(v))
  } catch {
    // storage blocked: the level still applies to this visit
  }
}

export const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12)

function makeImpulse(ac, seconds, decay) {
  const len = Math.floor(ac.sampleRate * seconds)
  const buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay
  }
  return buf
}

function driveCurve(amount) {
  const n = 2048
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount)
  }
  return curve
}

function build(ac) {
  const master = ac.createDynamicsCompressor()
  master.threshold.value = -14
  master.ratio.value = 4
  out = ac.createGain()
  out.gain.value = toGain(volume)
  master.connect(out).connect(ac.destination)

  // A small room, shared by everything through a send.
  const verb = ac.createConvolver()
  verb.buffer = makeImpulse(ac, 1.6, 3)
  const verbOut = ac.createGain()
  verbOut.gain.value = 0.22
  verb.connect(verbOut).connect(master)

  const send = (node, amount) => {
    const g = ac.createGain()
    g.gain.value = amount
    node.connect(g).connect(verb)
    node.connect(master)
  }

  // Bocchi: hot amp, cabinet-ish filtering.
  const dist = ac.createGain()
  const pre = ac.createGain()
  pre.gain.value = 3.2
  const shaper = ac.createWaveShaper()
  shaper.curve = driveCurve(4)
  shaper.oversample = '4x'
  const hp = ac.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 90
  const mid = ac.createBiquadFilter()
  mid.type = 'peaking'
  mid.frequency.value = 850
  mid.gain.value = 3
  const cab = ac.createBiquadFilter()
  cab.type = 'lowpass'
  cab.frequency.value = 4200
  cab.Q.value = 0.8
  const distOut = ac.createGain()
  distOut.gain.value = 0.32
  dist.connect(pre).connect(hp).connect(shaper).connect(mid).connect(cab).connect(distOut)
  send(distOut, 0.5)

  // Kita: clean with a slow chorus.
  const clean = ac.createGain()
  const cleanOut = ac.createGain()
  cleanOut.gain.value = 0.7
  const delay = ac.createDelay(0.05)
  delay.delayTime.value = 0.014
  const lfo = ac.createOscillator()
  lfo.frequency.value = 0.9
  const depth = ac.createGain()
  depth.gain.value = 0.0035
  lfo.connect(depth).connect(delay.delayTime)
  lfo.start()
  const wet = ac.createGain()
  wet.gain.value = 0.55
  clean.connect(cleanOut)
  clean.connect(delay).connect(wet).connect(cleanOut)
  send(cleanOut, 0.7)

  // Ryo: round, slightly grown bass.
  const bass = ac.createGain()
  const bassDrive = ac.createWaveShaper()
  bassDrive.curve = driveCurve(1.6)
  const bassLp = ac.createBiquadFilter()
  bassLp.type = 'lowpass'
  bassLp.frequency.value = 1800
  const bassOut = ac.createGain()
  bassOut.gain.value = 1.1
  bass.connect(bassDrive).connect(bassLp).connect(bassOut)
  send(bassOut, 0.12)

  // Nijika: the kit.
  const drums = ac.createGain()
  drums.gain.value = 0.85
  send(drums, 0.25)

  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const nd = noise.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  return { dist, clean, bass, drums, noise }
}

/** Returns the context, creating it on the first user gesture. */
export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
    chains = build(ctx)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return { ctx, chains }
}
