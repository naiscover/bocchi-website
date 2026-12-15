import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { MEMBERS } from '../../data/band'
import { audio } from '../../audio/engine'
import DrumKit, { PADS } from '../Drums/DrumKit'
import Gag from './Gag'
import Groove from './Groove'
import Controls from './Controls'
import { popSfx } from './sfx'
import './room.css'

// three.js is heavy: load the 3D instruments after the page is up.
const StringInstrument = lazy(() => import('../Strings/StringInstrument'))

export default function RehearsalRoom() {
  const [active, setActive] = useState(0)
  const [gearIdx, setGearIdx] = useState({})
  const [chordIdx, setChordIdx] = useState({ bocchi: 0, kita: 0 })
  const member = MEMBERS[active]
  const gear = member.gear[gearIdx[member.id] ?? 0]
  const chord = member.chords?.[chordIdx[member.id] ?? 0]

  const root = useRef(null)
  const stage = useRef(null)
  const layer = useRef(null)
  const inst = useRef(null)
  const gag = useRef(null)
  const inView = useRef(false)

  // Gentle 3D tilt of the table toward the pointer.
  useGSAP(
    () => {
      const rx = gsap.quickTo(stage.current, 'rotationX', { duration: 0.8, ease: 'power3' })
      const ry = gsap.quickTo(stage.current, 'rotationY', { duration: 0.8, ease: 'power3' })
      const move = (e) => {
        if (!tilted.current) return // string instruments tilt their own 3D camera
        const b = root.current.getBoundingClientRect()
        ry(((e.clientX - b.left) / b.width - 0.5) * 6)
        rx(18 - ((e.clientY - b.top) / b.height - 0.5) * 6)
      }
      gsap.set(stage.current, { rotationX: tilted.current ? 18 : 0, transformPerspective: 1400 })
      root.current.addEventListener('pointermove', move)
      return () => root.current?.removeEventListener('pointermove', move)
    },
    { scope: root },
  )

  // Only the flat drum kit leans the table; the 3D instruments sit level.
  const tilted = useRef(member.kind === 'drums')
  useEffect(() => {
    tilted.current = member.kind === 'drums'
    gsap.to(stage.current, { rotationX: tilted.current ? 18 : 0, rotationY: 0, duration: 0.6, ease: 'power3' })
  }, [member.kind])

  // Each instrument is set down on the table when you switch.
  useGSAP(
    () => {
      gsap.fromTo(
        '.instrument',
        { y: -60, rotationZ: active % 2 ? 4 : -4, opacity: 0, scale: 0.94 },
        { y: 0, rotationZ: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.6)' },
      )
    },
    { scope: stage, dependencies: [active, gear.id], revertOnUpdate: true },
  )

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (inView.current = e.intersectionRatio > 0.3), {
      threshold: [0, 0.3, 0.6],
    })
    io.observe(root.current.querySelector('.room-table'))
    return () => io.disconnect()
  }, [])

  function onNote(n) {
    gag.current?.note(n.velocity)
    const kind = member.kind === 'drums' ? PADS.find((p) => p.x === n.x && p.y === n.y)?.id : member.id
    popSfx(layer.current, { ...n, kind, color: member.color })
  }

  // Keyboard: ←/→ change member; the rest depends on the instrument.
  useEffect(() => {
    function onKey(e) {
      if (!inView.current || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'arrowright') {
        e.preventDefault()
        setActive((a) => (a + (k === 'arrowright' ? 1 : MEMBERS.length - 1)) % MEMBERS.length)
        return
      }
      audio()
      if (member.kind === 'drums') {
        const pad = PADS.find((p) => p.key === k)
        if (pad) {
          e.preventDefault()
          inst.current?.strike(pad.id)
        }
        return
      }
      const num = parseInt(k, 10)
      if (member.chords && num >= 1 && num <= member.chords.length) {
        setChordIdx((c) => ({ ...c, [member.id]: num - 1 }))
      } else if (member.run && num >= 1 && num <= member.run.length) {
        const [s, f] = member.run[num - 1].at
        inst.current?.play(s, f, 0.85)
      } else if (k === ' ' || k === 'arrowdown' || k === 'arrowup') {
        e.preventDefault()
        if (member.chords) inst.current?.strum(k === 'arrowup' ? 'up' : 'down')
        else inst.current?.play(0, 0, 0.9)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [member])

  return (
    <section id="room" className="room" ref={root} style={{ '--accent': member.color }}>
      <header className="room-head">
        <p className="kicker">side a · the main thing</p>
        <h2>
          the rehearsal room<span className="jp">練習スタジオ</span>
        </h2>
        <p className="room-lede">
          Four instruments on a table. Pick a member, then play: click a string where you'd fret it, drag across
          the strings over the body to strum, hit the kit with your mouse or keyboard. Everything you hear is
          synthesized live in your browser.
        </p>
      </header>

      <div className="room-tabs" role="tablist" aria-label="Band members">
        {MEMBERS.map((m, i) => (
          <button
            key={m.id}
            role="tab"
            type="button"
            aria-selected={i === active}
            className="room-tab"
            style={{ '--c': m.color }}
            onClick={() => setActive(i)}
          >
            <span className="tab-num">0{i + 1}</span>
            <span className="tab-name">{m.nick}</span>
            <span className="tab-role">{m.role}</span>
          </button>
        ))}
      </div>

      <div className="room-table" role="tabpanel" aria-label={`${member.name}, ${member.role}`}>
        <div className="stage" ref={stage}>
          {member.kind === 'drums' ? (
            <DrumKit ref={inst} onNote={onNote} />
          ) : (
            <Suspense fallback={<div className="instrument instrument-loading" />}>
              <StringInstrument key={member.id} ref={inst} member={member} gear={gear} chord={chord} onNote={onNote} />
            </Suspense>
          )}
        </div>
        <div className="sfx-layer" ref={layer} aria-hidden="true" />
      </div>

      <div className="room-deck">
        <Controls
          member={member}
          gear={gear}
          chord={chord}
          setGear={(i) => setGearIdx((g) => ({ ...g, [member.id]: i }))}
          setChord={(i) => {
            setChordIdx((c) => ({ ...c, [member.id]: i }))
            requestAnimationFrame(() => inst.current?.strum('down', 0.7))
          }}
          playRun={(s, f) => inst.current?.play(s, f, 0.85)}
        />
        <div className="deck-side">
          <Gag key={member.id} ref={gag} member={member} />
          <Groove />
        </div>
      </div>
    </section>
  )
}
