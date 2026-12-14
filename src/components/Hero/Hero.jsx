import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { MEMBERS } from '../../data/band'
import Cube from './Cube'
import './hero.css'

export default function Hero() {
  const root = useRef(null)
  const shy = useRef(null)

  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      tl.from('.flyer', { y: 80, rotation: -6, opacity: 0, duration: 1.1 })
        .from('.hl-line > span', { yPercent: 110, duration: 0.9, stagger: 0.08 }, '-=0.7')
        .from('.ticket', { x: 120, rotation: 14, opacity: 0, duration: 0.9 }, '-=0.6')
        .from('.cube-wrap', { scale: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(2)' }, '-=0.6')

      // Hitori's name tag is shy: it edges away from the cursor.
      const x = gsap.quickTo(shy.current, 'x', { duration: 0.5, ease: 'power3' })
      const y = gsap.quickTo(shy.current, 'y', { duration: 0.5, ease: 'power3' })
      const r = gsap.quickTo(shy.current, 'rotation', { duration: 0.6, ease: 'power3' })
      const cubes = gsap.utils.toArray('.cube')
      const move = (e) => {
        const b = shy.current.parentElement.getBoundingClientRect()
        const cx = b.left + b.width / 2
        const cy = b.top + b.height / 2
        const dx = cx - e.clientX
        const dy = cy - e.clientY
        const d = Math.hypot(dx, dy)
        const push = Math.max(0, 220 - d) / 220
        x((dx / (d || 1)) * push * 140)
        y((dy / (d || 1)) * push * 60)
        r(push * (dx > 0 ? 8 : -8))
        shy.current.classList.toggle('flustered', push > 0.35)
        const fx = e.clientX / window.innerWidth - 0.5
        const fy = e.clientY / window.innerHeight - 0.5
        cubes.forEach((c, i) => gsap.to(c, { rotationY: 30 + fx * 90 * (i ? -1 : 1), rotationX: -20 + fy * 70, duration: 1.2, overwrite: 'auto' }))
      }
      window.addEventListener('pointermove', move)
      return () => window.removeEventListener('pointermove', move)
    },
    { scope: root },
  )

  return (
    <section className="hero" ref={root} aria-labelledby="hero-title">
      <div className="flyer">
        <span className="tape tape-a" aria-hidden="true" />
        <span className="tape tape-b" aria-hidden="true" />
        <p className="flyer-top">
          <span>an unofficial bocchi the rock! fan site</span>
          <span>open 18:00 · start 18:30</span>
        </p>

        <h1 id="hero-title" className="headline" aria-label="Kessoku Band">
          <span className="hl-line"><span>KESSOKU</span></span>
          <span className="hl-line hl-band">
            <span>
              {'BAND'.split('').map((ch, i) => (
                <b key={i} style={{ color: MEMBERS[i].color }}>
                  {ch}
                </b>
              ))}
            </span>
          </span>
          <span className="hl-line hl-jp"><span>結束バンド・練習中</span></span>
        </h1>

        <div className="flyer-foot">
          <p className="flyer-blurb">
            Four high schoolers in Shimokitazawa, one of whom would rather live in a closet. Pick up any of their
            instruments below and play.
          </p>
          <ul className="flyer-lineup">
            {MEMBERS.map((m) => (
              <li key={m.id} style={{ '--c': m.color }}>
                <span className="lu-role">{m.role}</span>
                {m.id === 'bocchi' ? (
                  <span className="shy-slot">
                    <span className="shy" ref={shy}>{m.name}</span>
                  </span>
                ) : (
                  <span>{m.name}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside className="ticket" aria-label="Ticket">
        <span className="ticket-kicker">admit one</span>
        <span className="ticket-band">結束バンド</span>
        <span className="ticket-price">¥1,500 <small>+ 1 drink</small></span>
        <span className="ticket-no">No. 0001</span>
      </aside>

      <div className="cubes" aria-hidden="true">
        <Cube color="var(--yellow)" size={110} />
        <Cube color="var(--blue)" size={84} />
      </div>

      <a className="hero-cta" href="#room">
        pick up an instrument <span aria-hidden="true">↓</span>
      </a>
    </section>
  )
}
