import { audio } from './engine'
import { hit } from './drums'

// Nijika's backing beat: a 16-step pattern on a lookahead scheduler.
export const GROOVES = {
  eight: {
    label: '8-beat',
    steps: {
      kick: [0, 7, 8, 10],
      snare: [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
    },
  },
  dbeat: {
    label: 'fast punk',
    steps: {
      kick: [0, 3, 8, 11],
      snare: [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      openhat: [14],
    },
  },
  half: {
    label: 'half-time',
    steps: {
      kick: [0, 3, 10],
      snare: [8],
      ride: [0, 2, 4, 6, 8, 10, 12, 14],
    },
  },
}

let timer = null
let step = 0
let nextTime = 0
let bar = 0
const listeners = new Set()

export function onStep(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function startGroove(getState) {
  const { ctx } = audio()
  stopGroove()
  step = 0
  bar = 0
  nextTime = ctx.currentTime + 0.08
  timer = setInterval(() => {
    const { bpm, groove } = getState()
    const pattern = GROOVES[groove].steps
    const stepDur = 60 / bpm / 4
    while (nextTime < ctx.currentTime + 0.12) {
      for (const [drum, steps] of Object.entries(pattern)) {
        if (steps.includes(step)) hit(drum, { at: nextTime, velocity: step % 4 === 0 ? 0.95 : 0.7 })
      }
      if (step === 0 && bar % 4 === 0) hit('crash', { at: nextTime, velocity: 0.6 })
      const s = step
      const wait = Math.max(0, (nextTime - ctx.currentTime) * 1000)
      setTimeout(() => listeners.forEach((fn) => fn(s)), wait)
      nextTime += stepDur
      step = (step + 1) % 16
      if (step === 0) bar++
    }
  }, 25)
}

export function stopGroove() {
  clearInterval(timer)
  timer = null
  listeners.forEach((fn) => fn(-1))
}
