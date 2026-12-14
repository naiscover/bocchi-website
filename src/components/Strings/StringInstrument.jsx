import { useEffect, useImperativeHandle, useRef, useSyncExternalStore } from 'react'
import { mute, pluck, prerender } from '../../audio/strings'
import InstrumentArt from './InstrumentArt'
import { BRIDGE, NUT, STRUM_FROM, VIEW, fingerX, fretAt, fretX, stringYs } from './geometry'

// On phones, zoom in on the upper frets and the body so strings are thumb-sized.
const narrowQuery = typeof window !== 'undefined' ? window.matchMedia('(max-width: 700px)') : null
const subscribe = (fn) => {
  narrowQuery?.addEventListener('change', fn)
  return () => narrowQuery?.removeEventListener('change', fn)
}
const useNarrow = () => useSyncExternalStore(subscribe, () => !!narrowQuery?.matches, () => false)

const GAUGE = { 6: [3.4, 2.8, 2.3, 1.8, 1.3, 1], 4: [5.2, 4.4, 3.6, 3] }

/**
 * A playable neck. Click a string to fret a note where you click;
 * drag across the strings over the body to strum the held chord.
 */
export default function StringInstrument({ ref, member, gear, chord, onNote }) {
  const svg = useRef(null)
  const paths = useRef([])
  const vib = useRef([]) // { amp, from, t }
  const drag = useRef(null)
  const raf = useRef(0)
  const { tuning, tone } = member
  const ys = stringYs(tuning.length)
  const gauge = GAUGE[tuning.length]
  const narrow = useNarrow()

  useEffect(() => {
    // Render this instrument's notes ahead of the first touch.
    const id = setTimeout(() => {
      const notes = new Set()
      tuning.forEach((m) => {
        for (let f = 0; f <= 12; f++) notes.add(m + f)
      })
      prerender([...notes], tone)
    }, 0)
    return () => clearTimeout(id)
  }, [tuning, tone])

  function animate() {
    let live = false
    const now = performance.now()
    vib.current.forEach((v, i) => {
      const p = paths.current[i]
      if (!v || !p) return
      const age = (now - v.t) / 1000
      const amp = v.amp * Math.exp(-age * 5)
      if (amp < 0.15) {
        p.setAttribute('d', line(i, NUT))
        vib.current[i] = null
        return
      }
      live = true
      const wob = amp * Math.sin(age * 95 + i)
      const mid = (v.from + BRIDGE) / 2
      const y = ys[i]
      p.setAttribute('d', `M${NUT - 28} ${y} L${v.from} ${y} Q${mid} ${y + wob * 2} ${BRIDGE} ${y}`)
    })
    raf.current = live ? requestAnimationFrame(animate) : 0
  }

  const line = (i) => `M${NUT - 28} ${ys[i]} L${BRIDGE} ${ys[i]}`

  function play(i, fret, velocity = 0.8, delay = 0) {
    if (fret < 0) return
    pluck({ id: `${member.id}-${i}`, midi: tuning[i] + fret, tone, velocity, delay })
    setTimeout(() => {
      vib.current[i] = { amp: 4 + velocity * 7, from: fret === 0 ? NUT : fretX(fret), t: performance.now() }
      if (!raf.current) raf.current = requestAnimationFrame(animate)
      onNote?.({ string: i, fret, velocity, el: svg.current, x: fret === 0 ? STRUM_FROM + 120 : fingerX(fret), y: ys[i] })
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

  const nearest = (y) => {
    let best = -1
    let d = 15
    ys.forEach((sy, i) => {
      if (Math.abs(sy - y) < d) {
        d = Math.abs(sy - y)
        best = i
      }
    })
    return best
  }

  // Fret where you are, or the chord's fret when over the body.
  const fretFor = (i, x, zone) => (zone === 'body' ? (chord ? chord.frets[i] : 0) : fretAt(x))

  function onDown(e) {
    svg.current.setPointerCapture(e.pointerId)
    const p = toSvg(e)
    const zone = p.x >= STRUM_FROM ? 'body' : 'neck'
    drag.current = { y: p.y, t: performance.now(), zone }
    const i = nearest(p.y)
    if (i >= 0) play(i, fretFor(i, p.x, zone), 0.75)
  }

  function onMove(e) {
    const d = drag.current
    if (!d) return
    const p = toSvg(e)
    const now = performance.now()
    const speed = Math.abs(p.y - d.y) / Math.max(1, now - d.t)
    const velocity = Math.min(1, 0.45 + speed * 0.5)
    const [lo, hi] = [Math.min(d.y, p.y), Math.max(d.y, p.y)]
    const crossed = ys.map((y, i) => [y, i]).filter(([y]) => y > lo && y <= hi)
    if (p.y < d.y) crossed.sort((a, b) => b[0] - a[0])
    else crossed.sort((a, b) => a[0] - b[0])
    crossed.forEach(([, i], k) => play(i, fretFor(i, p.x, d.zone), velocity, k * 0.004))
    d.y = p.y
    d.t = now
  }

  function onUp() {
    drag.current = null
  }

  return (
    <svg
      ref={svg}
      className="instrument"
      viewBox={narrow ? '560 60 640 250' : `0 0 ${VIEW.w} ${VIEW.h}`}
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
      <InstrumentArt gear={gear} strings={tuning} />
      <rect x={STRUM_FROM} y="70" width={BRIDGE - STRUM_FROM - 16} height="220" fill="none" className="strum-zone" />
      {chord &&
        chord.frets.map((f, i) =>
          f > 0 ? <circle key={`${chord.name}-${i}`} className="finger" cx={fingerX(f)} cy={ys[i]} r="11" /> : null,
        )}
      {chord &&
        chord.frets.map((f, i) =>
          f < 0 ? (
            <text key={`x${i}`} className="muted-mark" x={NUT - 44} y={ys[i] + 5}>
              ×
            </text>
          ) : null,
        )}
      {ys.map((y, i) => (
        <path
          key={i}
          ref={(el) => {
            paths.current[i] = el
          }}
          d={line(i)}
          className="string"
          strokeWidth={gauge[i]}
        />
      ))}
    </svg>
  )
}
