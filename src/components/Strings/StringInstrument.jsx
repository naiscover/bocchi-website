import { useEffect, useImperativeHandle, useRef, useSyncExternalStore } from 'react'
import { mute, pluck, prerender } from '../../audio/strings'
import InstrumentArt from './InstrumentArt'
import { MODELS, fingerX, fretAt, fretX, spreadAt, stringY } from './models'

// On phones, zoom in on the upper frets and the body so strings are thumb-sized.
const narrowQuery = typeof window !== 'undefined' ? window.matchMedia('(max-width: 700px)') : null
const subscribe = (fn) => {
  narrowQuery?.addEventListener('change', fn)
  return () => narrowQuery?.removeEventListener('change', fn)
}
const useNarrow = () => useSyncExternalStore(subscribe, () => !!narrowQuery?.matches, () => false)

// String thickness in inches, exaggerated so they read on screen.
const GAUGE = { 6: [0.085, 0.074, 0.064, 0.052, 0.042, 0.034], 4: [0.12, 0.105, 0.09, 0.076] }

/**
 * A playable instrument. Click a string to fret a note where you click;
 * drag across the strings over the body to strum the held chord.
 */
export default function StringInstrument({ ref, member, gear, chord, onNote }) {
  const m = MODELS[gear.body]
  const svg = useRef(null)
  const paths = useRef([])
  const vib = useRef([]) // { amp, from, t }
  const drag = useRef(null)
  const raf = useRef(0)
  const narrow = useNarrow()
  const { tuning, tone } = member
  const gauge = GAUGE[tuning.length]
  const bridge = m.bridge.x
  const strumFrom = m.fbEnd + 0.2
  const sy = (i, x) => stringY(m, i, x)

  useEffect(() => {
    // Render this instrument's notes ahead of the first touch.
    const id = setTimeout(() => {
      const notes = new Set()
      tuning.forEach((n) => {
        for (let f = 0; f <= 12; f++) notes.add(n + f)
      })
      prerender([...notes], tone)
    }, 0)
    return () => clearTimeout(id)
  }, [tuning, tone])

  const rest = (i) => `M0 ${sy(i, 0)} L${bridge} ${sy(i, bridge)}`

  function animate() {
    let live = false
    const now = performance.now()
    vib.current.forEach((v, i) => {
      const p = paths.current[i]
      if (!v || !p) return
      const age = (now - v.t) / 1000
      const amp = v.amp * Math.exp(-age * 5)
      if (amp < 0.004) {
        p.setAttribute('d', rest(i))
        vib.current[i] = null
        return
      }
      live = true
      const wob = amp * Math.sin(age * 95 + i)
      const mid = (v.from + bridge) / 2
      p.setAttribute('d', `M0 ${sy(i, 0)} L${v.from} ${sy(i, v.from)} Q${mid} ${sy(i, mid) + wob * 2} ${bridge} ${sy(i, bridge)}`)
    })
    raf.current = live ? requestAnimationFrame(animate) : 0
  }

  function play(i, fret, velocity = 0.8, delay = 0) {
    if (fret < 0) return
    pluck({ id: `${member.id}-${i}`, midi: tuning[i] + fret, tone, velocity, delay })
    setTimeout(() => {
      const from = fret === 0 ? 0 : fretX(m, fret)
      vib.current[i] = { amp: 0.07 + velocity * 0.12, from, t: performance.now() }
      if (!raf.current) raf.current = requestAnimationFrame(animate)
      const x = fret === 0 ? (strumFrom + bridge) / 2 : fingerX(m, fret)
      onNote?.({ string: i, fret, velocity, el: svg.current, x, y: sy(i, x) })
    }, delay * 1000)
  }

  function strum(direction = 'down', velocity = 0.85) {
    if (!chord) return
    const order = tuning.map((_, i) => i)
    if (direction === 'up') order.reverse()
    let n = 0
    order.forEach((i) => {
      if (chord.frets[i] < 0) return
      play(i, chord.frets[i], velocity, n++ * 0.013)
    })
  }

  useImperativeHandle(ref, () => ({ strum, play }))
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  function toSvg(e) {
    const pt = svg.current.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    return pt.matrixTransform(svg.current.getScreenCTM().inverse())
  }

  // Nearest string at this x, if the pointer is close enough to it.
  function nearest(x, y) {
    const cx = Math.min(Math.max(x, 0), bridge)
    let best = -1
    let d = (spreadAt(m, cx) / (tuning.length - 1)) * 0.6
    tuning.forEach((_, i) => {
      const dy = Math.abs(sy(i, cx) - y)
      if (dy < d) {
        d = dy
        best = i
      }
    })
    return best
  }

  const fretFor = (i, x, zone) => (zone === 'body' ? (chord ? chord.frets[i] : 0) : fretAt(m, x))

  function onDown(e) {
    svg.current.setPointerCapture(e.pointerId)
    const p = toSvg(e)
    const zone = p.x >= strumFrom ? 'body' : 'neck'
    drag.current = { y: p.y, t: performance.now(), zone }
    const i = nearest(p.x, p.y)
    if (i >= 0) play(i, fretFor(i, p.x, zone), 0.75)
  }

  function onMove(e) {
    const d = drag.current
    if (!d) return
    const p = toSvg(e)
    const now = performance.now()
    const speed = Math.abs(p.y - d.y) / Math.max(1, now - d.t)
    const velocity = Math.min(1, 0.45 + speed * 18)
    const cx = Math.min(Math.max(p.x, 0), bridge)
    const [lo, hi] = [Math.min(d.y, p.y), Math.max(d.y, p.y)]
    const crossed = tuning.map((_, i) => [sy(i, cx), i]).filter(([y]) => y > lo && y <= hi)
    crossed.sort((a, b) => (p.y < d.y ? b[0] - a[0] : a[0] - b[0]))
    crossed.forEach(([, i], k) => play(i, fretFor(i, p.x, d.zone), velocity, k * 0.004))
    d.y = p.y
    d.t = now
  }

  function onUp() {
    drag.current = null
  }

  const [vx, vy, vw, vh] = m.view
  const viewBox = narrow ? `${m.fbEnd - 5} ${vy + 0.6} ${vx + vw - m.fbEnd + 5} ${vh - 1.2}` : m.view.join(' ')
  const half = spreadAt(m, bridge) / 2 + 0.55

  return (
    <svg
      ref={svg}
      className="instrument"
      viewBox={viewBox}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onContextMenu={(e) => {
        e.preventDefault()
        tuning.forEach((_, i) => mute(`${member.id}-${i}`))
      }}
      role="img"
      aria-label={`${gear.label}. Click a string to play a note, drag across the strings over the body to strum.`}
    >
      <InstrumentArt id={gear.id} m={m} />
      <rect x={strumFrom} y={-half} width={bridge - strumFrom - 0.3} height={half * 2} rx={0.2} className="strum-zone" />
      {/* string ends: nut to tuner post, bridge to tailpiece */}
      {tuning.map((_, i) => {
        const post = m.head.posts(i)
        return (
          <g key={i} className="string-end" strokeWidth={gauge[i] * 0.8}>
            <line x1={0} y1={sy(i, 0)} x2={post.x} y2={post.y} />
            {m.tail > bridge && <line x1={bridge} y1={sy(i, bridge)} x2={m.tail} y2={sy(i, bridge) * 0.98} />}
          </g>
        )
      })}
      {tuning.map((_, i) => (
        <path
          key={i}
          ref={(el) => {
            paths.current[i] = el
          }}
          d={rest(i)}
          className="string"
          strokeWidth={gauge[i]}
        />
      ))}
      {chord &&
        chord.frets.map((f, i) =>
          f > 0 ? <circle key={`${chord.name}-${i}`} className="finger" cx={fingerX(m, f)} cy={sy(i, fingerX(m, f))} r={0.2} /> : null,
        )}
      {chord &&
        chord.frets.map((f, i) =>
          f < 0 ? (
            <text key={`x${i}`} className="muted-mark" x={-0.55} y={sy(i, 0) + 0.14}>
              ×
            </text>
          ) : null,
        )}
    </svg>
  )
}
