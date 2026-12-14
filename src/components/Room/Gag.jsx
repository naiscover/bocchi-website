import { useEffect, useImperativeHandle, useState } from 'react'

// A little running joke per member, fed by the notes you play.
const BOCCHI_STATES = [
  [80, 'hiding in a mango box'],
  [55, 'staring at the floor'],
  [30, 'eyes up, barely'],
  [0, 'guitar hero mode'],
]

export default function Gag({ ref, member }) {
  const [n, setN] = useState(member.id === 'bocchi' ? 100 : 0)

  useImperativeHandle(ref, () => ({
    note(v = 0.8) {
      if (member.id === 'bocchi') setN((x) => Math.max(0, x - 0.6 * v))
      else if (member.id === 'kita') setN((x) => Math.min(100, x + 1.4 * v))
      else setN((x) => x + 1)
    },
  }))

  // Bocchi's nerves creep back when you stop; Kita's aura fades.
  useEffect(() => {
    if (member.id !== 'bocchi' && member.id !== 'kita') return
    const id = setInterval(() => {
      setN((x) => (member.id === 'bocchi' ? Math.min(100, x + 1.2) : Math.max(0, x - 1.5)))
    }, 250)
    return () => clearInterval(id)
  }, [member.id])

  if (member.id === 'bocchi') {
    const label = BOCCHI_STATES.find(([min]) => n >= min)[1]
    return (
      <Meter title="nerves" value={n} note={label} />
    )
  }
  if (member.id === 'kita') {
    return <Meter title="aura" value={n} note={n > 85 ? 'blinding. look away.' : n > 40 ? 'sparkling' : 'warming up'} />
  }
  if (member.id === 'ryo') {
    return (
      <div className="gag">
        <span className="gag-title">borrowed from nijika</span>
        <span className="gag-big">¥{(n * 100).toLocaleString()}</span>
        <span className="gag-note">{n > 50 ? 'lunch is weeds again' : 'will pay back. someday.'}</span>
      </div>
    )
  }
  return (
    <div className="gag">
      <span className="gag-title">hits</span>
      <span className="gag-big">{n}</span>
      <span className="gag-note">{n > 200 ? 'the band is held together' : 'keep the band together'}</span>
    </div>
  )
}

function Meter({ title, value, note }) {
  return (
    <div className="gag">
      <span className="gag-title">{title}</span>
      <span className="meter" role="meter" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={title}>
        <span style={{ width: `${value}%` }} />
      </span>
      <span className="gag-note">{note}</span>
    </div>
  )
}
