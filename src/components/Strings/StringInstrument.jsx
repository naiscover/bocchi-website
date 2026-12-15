import { useEffect, useImperativeHandle, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { boxCorners, createStage, cssColor, fitDistance, orbit, trackPointer } from '../three/stage'
import { mute, pluck, prerender } from '../../audio/strings'
import { buildInstrument } from './build3d'
import { MODELS, fingerX, fretAt, fretX, spreadAt, stringY } from './models'

// On phones, frame the upper frets and the body so strings are thumb-sized.
const narrowQuery = typeof window !== 'undefined' ? window.matchMedia('(max-width: 700px)') : null
const subscribe = (fn) => {
  narrowQuery?.addEventListener('change', fn)
  return () => narrowQuery?.removeEventListener('change', fn)
}
const useNarrow = () => useSyncExternalStore(subscribe, () => !!narrowQuery?.matches, () => false)
const ELEVATION = THREE.MathUtils.degToRad(57)

/**
 * A playable instrument in 3D. Click a string to fret a note where you click;
 * drag across the strings over the body to strum the held chord.
 */
export default function StringInstrument({ ref, member, gear, chord, onNote }) {
  const m = MODELS[gear.body]
  const canvas = useRef(null)
  const stage = useRef(null) // createStage() result
  const inst = useRef(null) // buildInstrument() result
  const view = useRef({ dist: 60, target: new THREE.Vector3(), sway: new THREE.Vector2(), aim: new THREE.Vector2() })
  const vib = useRef([]) // { amp, from, t }
  const drag = useRef(null)
  const ray = useRef(new THREE.Raycaster())
  const fitRef = useRef(null)
  const narrow = useNarrow()
  const { tuning, tone } = member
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

  // Frame the instrument: the whole thing, or the business end on phones.
  fitRef.current = () => {
    const st = stage.current
    const it = inst.current
    const c = canvas.current
    if (!st || !it || !c?.clientWidth) return
    st.resize(c)
    const b = it.bounds
    const x0 = narrow ? m.fbEnd - 4 : b.min.x
    const x1 = b.max.x
    it.root.position.x = -(x0 + x1) / 2
    const v = view.current
    v.target.set(0, 1.2, (b.min.z + b.max.z) / 2)
    const half = (x1 - x0) / 2
    const box = new THREE.Box3(new THREE.Vector3(-half, b.min.y, b.min.z), new THREE.Vector3(half, b.max.y, b.max.z))
    v.dist = fitDistance(st.camera, boxCorners(box), v.target, ELEVATION)
  }

  // Renderer, render loop, resizing and the pointer sway: once per mount.
  useEffect(() => {
    const st = createStage(canvas.current)
    stage.current = st
    const v = view.current
    let visible = true
    let raf = 0

    const frame = () => {
      raf = requestAnimationFrame(frame)
      if (!visible || !inst.current) return
      const c = canvas.current
      if (c.width !== Math.floor(c.clientWidth * st.renderer.getPixelRatio())) fitRef.current()
      v.sway.lerp(v.aim, 0.06)
      orbit(st.camera, v.target, v.dist, ELEVATION + v.sway.y * 0.06, v.sway.x * 0.08)

      const now = performance.now()
      vib.current.forEach((s, i) => {
        if (!s) return
        const str = inst.current.strings[i]
        const age = (now - s.t) / 1000
        const amp = s.amp * Math.exp(-age * 5)
        if (amp < 0.003) {
          str.set()
          vib.current[i] = null
          return
        }
        str.set(s.from, amp * Math.sin(age * 95 + i))
      })
      st.renderer.render(st.scene, st.camera)
    }
    raf = requestAnimationFrame(frame)

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas.current)
    const ro = new ResizeObserver(() => fitRef.current())
    ro.observe(canvas.current)
    const untrack = trackPointer(canvas.current, v.aim)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      untrack()
      stage.current = null
      st.dispose()
    }
  }, [])

  // (Re)build the instrument when the gear changes.
  useEffect(() => {
    const st = stage.current
    if (!st) return
    const it = buildInstrument(m, cssColor(member.color))
    st.scene.add(it.root)
    inst.current = it
    vib.current = []
    fitRef.current()
    return () => {
      st.scene.remove(it.root)
      it.dispose()
      if (inst.current === it) inst.current = null
    }
  }, [m, member.color])

  useEffect(() => fitRef.current(), [narrow])

  useEffect(() => {
    inst.current?.setChord(chord?.frets, (f) => fingerX(m, f))
  }, [chord, m])

  function toScreen(x, y) {
    const it = inst.current
    const p = new THREE.Vector3(x + it.root.position.x, it.heights.string(x), y).project(stage.current.camera)
    const r = canvas.current.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
  }

  function toModel(e) {
    const st = stage.current
    const it = inst.current
    if (!st || !it) return null
    const r = canvas.current.getBoundingClientRect()
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.current.setFromCamera(ndc, st.camera)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -it.heights.string(m.scale * 0.6))
    const hit = ray.current.ray.intersectPlane(plane, new THREE.Vector3())
    return hit && { x: hit.x - it.root.position.x, y: hit.z }
  }

  function play(i, fret, velocity = 0.8, delay = 0) {
    if (fret < 0) return
    pluck({ id: `${member.id}-${i}`, midi: tuning[i] + fret, tone, velocity, delay })
    setTimeout(() => {
      if (!inst.current) return
      const from = fret === 0 ? 0 : fretX(m, fret)
      vib.current[i] = { amp: 0.05 + velocity * 0.1, from, t: performance.now() }
      const x = fret === 0 ? (strumFrom + bridge) / 2 : fingerX(m, fret)
      onNote?.({ string: i, fret, velocity, screen: toScreen(x, sy(i, x)) })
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
    const p = toModel(e)
    if (!p) return
    canvas.current.setPointerCapture(e.pointerId)
    const zone = p.x >= strumFrom ? 'body' : 'neck'
    drag.current = { y: p.y, t: performance.now(), zone }
    const i = nearest(p.x, p.y)
    if (i >= 0) play(i, fretFor(i, p.x, zone), 0.75)
  }

  function onMove(e) {
    const d = drag.current
    if (!d) return
    const p = toModel(e)
    if (!p) return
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

  return (
    <canvas
      ref={canvas}
      className="instrument"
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
    />
  )
}
