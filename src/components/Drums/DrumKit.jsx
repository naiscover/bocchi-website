import { useEffect, useImperativeHandle, useRef } from 'react'
import { hit } from '../../audio/drums'
import { onStep } from '../../audio/groove'

// Top-down kit. Cymbals are drawn as lathe-ringed discs, drums as heads with rims.
export const PADS = [
  { id: 'crash', label: 'crash', key: 'e', x: 236, y: 104, r: 80, cym: true },
  { id: 'ride', label: 'ride', key: 'i', x: 960, y: 122, r: 92, cym: true },
  { id: 'tom1', label: 'tom 1', key: 'r', x: 470, y: 112, r: 58 },
  { id: 'tom2', label: 'tom 2', key: 't', x: 640, y: 112, r: 62 },
  { id: 'hat', label: 'hi-hat', key: 'j', x: 128, y: 268, r: 70, cym: true },
  { id: 'openhat', label: 'open hat', key: 'u', x: 128, y: 268, r: 70, cym: true, ghost: true },
  { id: 'snare', label: 'snare', key: 'f', x: 330, y: 282, r: 68 },
  { id: 'floor', label: 'floor tom', key: 'g', x: 810, y: 290, r: 80 },
  { id: 'kick', label: 'kick', key: ' ', keyLabel: 'space', x: 568, y: 300, r: 92 },
]

const visible = PADS.filter((p) => !p.ghost)

export default function DrumKit({ ref, onNote }) {
  const els = useRef({})

  function strike(id, velocity = 0.9) {
    hit(id, { velocity })
    const pad = PADS.find((p) => p.id === id)
    const el = els.current[pad.ghost ? 'hat' : id]
    if (!el) return
    el.classList.remove('hit')
    void el.getBBox() // restart the CSS animation
    el.classList.add('hit')
    if (id === 'openhat') el.classList.add('open')
    else el.classList.remove('open')
    onNote?.({ el: el.ownerSVGElement, x: pad.x, y: pad.y, velocity })
  }

  useImperativeHandle(ref, () => ({ strike }))

  // Light the pads the backing groove is playing, softly.
  useEffect(
    () =>
      onStep((s) => {
        if (s < 0) return
        const k = els.current.kick
        if (s % 4 === 0 && k) {
          k.classList.remove('pulse')
          void k.getBBox()
          k.classList.add('pulse')
        }
      }),
    [],
  )

  return (
    <svg className="instrument kit" viewBox="0 0 1200 420" role="group" aria-label="Drum kit">
      <rect x="20" y="10" width="1160" height="400" rx="4" className="rug" />
      {visible.map((p) => (
        <g
          key={p.id}
          ref={(el) => {
            els.current[p.id] = el
          }}
          className={`pad ${p.cym ? 'cym' : 'drum'} pad-${p.id}`}
          style={{ transformOrigin: `${p.x}px ${p.y}px` }}
          role="button"
          tabIndex={-1}
          aria-label={p.label}
          onPointerDown={(e) => {
            e.preventDefault()
            // Edge of a cymbal or rim of a drum: a bit quieter.
            const box = e.currentTarget.getBoundingClientRect()
            const dx = (e.clientX - (box.left + box.width / 2)) / (box.width / 2)
            const dy = (e.clientY - (box.top + box.height / 2)) / (box.height / 2)
            const edge = Math.min(1, Math.hypot(dx, dy))
            strike(p.id, 1 - edge * 0.35)
          }}
        >
          {p.cym ? (
            <>
              <circle cx={p.x} cy={p.y} r={p.r} className="cym-disc" />
              {[0.8, 0.6, 0.42].map((k) => (
                <circle key={k} cx={p.x} cy={p.y} r={p.r * k} className="cym-ring" />
              ))}
              <circle cx={p.x} cy={p.y} r={p.r * 0.16} className="cym-bell" />
            </>
          ) : (
            <>
              <circle cx={p.x} cy={p.y} r={p.r} className="shell" />
              <circle cx={p.x} cy={p.y} r={p.r - 9} className="head" />
              {p.id === 'kick' && (
                <text x={p.x} y={p.y + 4} className="kick-logo">
                  結束
                </text>
              )}
            </>
          )}
          <circle cx={p.x} cy={p.y} r={p.r} className="ripple" />
          <text x={p.x} y={p.cym ? p.y + p.r + 24 : p.id === 'kick' ? p.y + 52 : p.y + 6} className="pad-label">
            {p.label} <tspan className="key">{p.keyLabel ?? p.key.toUpperCase()}</tspan>
            {p.id === 'hat' && <tspan className="key"> / U</tspan>}
          </text>
        </g>
      ))}
    </svg>
  )
}
