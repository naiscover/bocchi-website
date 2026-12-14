import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Hero from './components/Hero/Hero'
import RehearsalRoom from './components/Room/RehearsalRoom'
import Lineup from './components/Sections/Lineup'
import Setlist from './components/Sections/Setlist'
import Notes from './components/Sections/Notes'
import './components/Sections/sections.css'

gsap.registerPlugin(ScrollTrigger)

const LINKS = [
  ['room', 'play'],
  ['lineup', 'lineup'],
  ['setlist', 'setlist'],
  ['notes', 'notes'],
]

export default function App() {
  useEffect(() => {
    const lenis = new Lenis({ anchors: { offset: -60 } })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t) => lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    // A context reverts the from() states, so StrictMode's second run starts clean.
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal').forEach((el) =>
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%' },
        }),
      )
    })
    return () => {
      ctx.revert()
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [])

  return (
    <>
      <nav className="nav" aria-label="Main">
        <a className="nav-mark" href="#top">
          <i style={{ background: 'var(--yellow)' }} />
          <i style={{ background: 'var(--blue)' }} />
          結束バンド
        </a>
        <ul>
          {LINKS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <main id="top">
        <Hero />
        <RehearsalRoom />
        <Lineup />
        <Setlist />
        <Notes />
      </main>
      <footer className="footer">
        <span>An unofficial fan site. Not affiliated with Houbunsha, Aniplex or CloverWorks.</span>
        <span>No official art is used: every drawing and sound here is made in code.</span>
      </footer>
    </>
  )
}
