import { useEffect, useImperativeHandle, useRef } from 'react'
import * as THREE from 'three'
import { hit } from '../../audio/drums'
import { onStep } from '../../audio/groove'
import { createStage, cssColor, fitDistance, orbit, trackPointer } from '../three/stage'
import { buildKit } from './kit3d'
import { PADS } from './pads'

const ELEVATION = THREE.MathUtils.degToRad(44)
const LABELS = PADS.filter((p) => p.id !== 'openhat')

/** Nijika's kit in 3D. Click a drum or cymbal (the rim plays softer), or use the keys. */
export default function DrumKit3D({ ref, member, onNote }) {
  const wrap = useRef(null)
  const canvas = useRef(null)
  const labels = useRef({})
  const stage = useRef(null)
  const kit = useRef(null)
  const view = useRef({ dist: 120, target: new THREE.Vector3(), sway: new THREE.Vector2(), aim: new THREE.Vector2() })
  const ray = useRef(new THREE.Raycaster())

  function toScreen(p) {
    const q = p.clone().project(stage.current.camera)
    const r = canvas.current.getBoundingClientRect()
    return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height }
  }

  function strike(id, velocity = 0.9) {
    hit(id, { velocity })
    const k = kit.current
    if (!k) return
    k.strike(id, velocity)
    onNote?.({ pad: id, velocity, screen: toScreen(k.anchor(id)) })
  }

  useImperativeHandle(ref, () => ({ strike }))

  useEffect(() => {
    const st = createStage(canvas.current, { shadow: [55, 50], reach: 3 })
    stage.current = st
    const k = buildKit({ shell: cssColor(member.color), accent: cssColor(member.color) })
    st.scene.add(k.root)
    kit.current = k
    const v = view.current

    const fit = () => {
      const c = canvas.current
      if (!c?.clientWidth) return
      st.resize(c)
      const b = k.bounds
      v.target.set((b.min.x + b.max.x) / 2, 20, (b.min.z + b.max.z) / 2)
      v.dist = fitDistance(st.camera, k.points, v.target, ELEVATION, 0.94)
    }

    let visible = true
    let raf = 0
    const tmp = new THREE.Vector3()
    const frame = () => {
      raf = requestAnimationFrame(frame)
      if (!visible) return
      const c = canvas.current
      if (c.width !== Math.floor(c.clientWidth * st.renderer.getPixelRatio())) fit()
      v.sway.lerp(v.aim, 0.06)
      orbit(st.camera, v.target, v.dist, ELEVATION + v.sway.y * 0.05, 0.12 + v.sway.x * 0.1)
      k.update(performance.now())
      st.renderer.render(st.scene, st.camera)
      // key labels ride along with the pads
      const r = canvas.current.getBoundingClientRect()
      for (const p of LABELS) {
        const el = labels.current[p.id]
        if (!el) continue
        tmp.copy(k.anchor(p.id)).project(st.camera)
        el.style.transform = `translate(${((tmp.x + 1) / 2) * r.width}px, ${((1 - tmp.y) / 2) * r.height}px) translate(-50%, -50%)`
      }
    }
    raf = requestAnimationFrame(frame)

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas.current)
    const ro = new ResizeObserver(fit)
    ro.observe(canvas.current)
    const untrack = trackPointer(canvas.current, v.aim)
    // Pulse the kick head softly on the beat while the groove plays.
    const off = onStep((s) => s >= 0 && s % 4 === 0 && k.pulse())

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      untrack()
      off()
      st.scene.remove(k.root)
      k.dispose()
      kit.current = null
      stage.current = null
      st.dispose()
    }
  }, [member.color])

  function onDown(e) {
    const st = stage.current
    const k = kit.current
    if (!st || !k) return
    const r = canvas.current.getBoundingClientRect()
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.current.setFromCamera(ndc, st.camera)
    const p = k.pick(ray.current)
    if (!p) return
    e.preventDefault()
    strike(p.id, 1 - p.edge * 0.35)
  }

  return (
    <div className="instrument kit3d" ref={wrap}>
      <canvas ref={canvas} onPointerDown={onDown} aria-label="Drum kit: click a drum or cymbal to play it" />
      <div className="kit-labels" aria-hidden="true">
        {LABELS.map((p) => (
          <span
            key={p.id}
            ref={(el) => {
              labels.current[p.id] = el
            }}
          >
            {p.keyLabel ?? p.key.toUpperCase()}
            {p.id === 'hat' && ' / U'}
          </span>
        ))}
      </div>
    </div>
  )
}
