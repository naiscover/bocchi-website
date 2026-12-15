import { useEffect, useImperativeHandle, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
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
const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const ELEVATION = THREE.MathUtils.degToRad(57)

function cssColor(c) {
  const v = c.startsWith('var(') ? getComputedStyle(document.documentElement).getPropertyValue(c.slice(4, -1)).trim() : c
  return v || '#ff6fae'
}

/** The WebGL room: renderer, lights, a shadow-catching table, the camera. */
function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.45

  const key = new THREE.DirectionalLight('#fff3e2', 2.4)
  key.position.set(-12, 34, 16)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 16, bottom: -16, near: 1, far: 90 })
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.02
  scene.add(key, key.target)
  const rim = new THREE.DirectionalLight('#c9d6ff', 0.7)
  rim.position.set(14, 12, -22)
  scene.add(rim, new THREE.HemisphereLight('#ffffff', '#2a2420', 0.35))

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.5 }))
  floor.position.y = -0.01
  floor.receiveShadow = true
  scene.add(floor)

  const camera = new THREE.PerspectiveCamera(26, 2, 1, 500)
  return {
    renderer,
    scene,
    camera,
    dispose() {
      floor.geometry.dispose()
      floor.material.dispose()
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}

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
    st.renderer.setSize(c.clientWidth, c.clientHeight, false)
    const aspect = c.clientWidth / c.clientHeight
    st.camera.aspect = aspect
    st.camera.updateProjectionMatrix()
    const b = it.bounds
    const x0 = narrow ? m.fbEnd - 4 : b.min.x
    const x1 = b.max.x
    it.root.position.x = -(x0 + x1) / 2
    const v = view.current
    v.target.set(0, 1.2, (b.min.z + b.max.z) / 2)
    // Pull the camera back until every corner of the box projects inside
    // the frame (perspective makes the near edge of the body the widest).
    const half = (x1 - x0) / 2
    const corners = []
    for (const x of [-half, half]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) corners.push(new THREE.Vector3(x, y, z))
    const cam = st.camera
    const spill = (d) => {
      cam.position.set(0, v.target.y + d * Math.sin(ELEVATION), v.target.z + d * Math.cos(ELEVATION))
      cam.lookAt(v.target)
      cam.updateMatrixWorld()
      return Math.max(...corners.map((p) => {
        const q = p.clone().project(cam)
        return Math.max(Math.abs(q.x), Math.abs(q.y))
      }))
    }
    let [lo, hi] = [5, 400]
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2
      if (spill(mid) > 0.93) lo = mid
      else hi = mid
    }
    v.dist = hi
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
      v.sway.lerp(v.aim, 0.06)
      const az = v.sway.x * 0.08
      const el = ELEVATION + v.sway.y * 0.06
      st.camera.position.set(
        v.target.x + v.dist * Math.cos(el) * Math.sin(az),
        v.target.y + v.dist * Math.sin(el),
        v.target.z + v.dist * Math.cos(el) * Math.cos(az),
      )
      st.camera.lookAt(v.target)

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
    const move = (e) => {
      if (still || !canvas.current) return
      const r = canvas.current.getBoundingClientRect()
      v.aim.set(
        THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
        THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1),
      )
    }
    window.addEventListener('pointermove', move)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', move)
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
