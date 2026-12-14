import { PADS } from '../Drums/DrumKit'

// The card under the instrument: gear choice, chords or notes, and key hints.
export default function Controls({ member, gear, chord, setGear, setChord, playRun }) {
  return (
    <div className="controls">
      {member.gear.length > 1 && (
        <div className="gear-pick" role="radiogroup" aria-label="Guitar">
          {member.gear.map((g, i) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={g.id === gear.id}
              className="chip"
              onClick={() => setGear(i)}
            >
              {g.label}
            </button>
          ))}
        </div>
      )}
      <p className="gear-note">
        <b>{gear.label}.</b> {gear.note}
      </p>

      {member.chords && (
        <>
          <p className="ctl-title">chords <span>keys 1–{member.chords.length} · space/↓ strum down · ↑ strum up</span></p>
          <div className="chord-row">
            {member.chords.map((c, i) => (
              <button
                key={c.name + i}
                type="button"
                className="chord"
                aria-pressed={chord?.name === c.name}
                onClick={() => setChord(i)}
              >
                <kbd>{i + 1}</kbd>
                {c.name}
              </button>
            ))}
          </div>
        </>
      )}

      {member.run && (
        <>
          <p className="ctl-title">a walking run <span>keys 1–8 · space for the low E</span></p>
          <div className="chord-row">
            {member.run.map((r, i) => (
              <button key={i} type="button" className="chord" onClick={() => playRun(...r.at)}>
                <kbd>{i + 1}</kbd>
                {r.name}
              </button>
            ))}
          </div>
        </>
      )}

      {member.kind === 'drums' && (
        <>
          <p className="ctl-title">the kit <span>hit the pads or use the keys</span></p>
          <ul className="key-map">
            {PADS.map((p) => (
              <li key={p.id}>
                <kbd>{p.keyLabel ?? p.key.toUpperCase()}</kbd> {p.label}
              </li>
            ))}
          </ul>
        </>
      )}

      {member.kind === 'string' && (
        <p className="hint">Right-click the neck to choke the strings. ←/→ switches member.</p>
      )}
    </div>
  )
}
