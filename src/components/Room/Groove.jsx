import { useEffect, useRef, useState } from 'react'
import { GROOVES, onStep, startGroove, stopGroove } from '../../audio/groove'

// Nijika keeps time for whoever you are playing.
export default function Groove() {
  const [on, setOn] = useState(false)
  const [bpm, setBpm] = useState(150)
  const [groove, setGroove] = useState('eight')
  const [step, setStep] = useState(-1)
  const state = useRef({ bpm, groove })
  state.current = { bpm, groove }

  useEffect(() => onStep(setStep), [])
  useEffect(() => () => stopGroove(), [])

  function toggle() {
    if (on) stopGroove()
    else startGroove(() => state.current)
    setOn(!on)
  }

  return (
    <div className="groove">
      <button type="button" className={`groove-go ${on ? 'on' : ''}`} onClick={toggle} aria-pressed={on}>
        {on ? 'stop the beat' : 'nijika, count us in'}
      </button>
      <div className="groove-beat" aria-hidden="true">
        {[0, 4, 8, 12].map((s) => (
          <i key={s} className={step >= s && step < s + 4 ? 'lit' : ''} />
        ))}
      </div>
      <label className="groove-field">
        <span>feel</span>
        <select value={groove} onChange={(e) => setGroove(e.target.value)}>
          {Object.entries(GROOVES).map(([id, g]) => (
            <option key={id} value={id}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
      <label className="groove-field">
        <span>{bpm} bpm</span>
        <input
          type="range"
          min="80"
          max="200"
          step="2"
          value={bpm}
          onChange={(e) => setBpm(+e.target.value)}
          onPointerUp={(e) => e.currentTarget.blur()}
        />
      </label>
    </div>
  )
}
