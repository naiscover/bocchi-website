import { MEMBERS } from '../../data/band'
import { BIOS } from '../../data/content'

export default function Lineup() {
  return (
    <section id="lineup" className="lineup" aria-labelledby="lineup-title">
      <header className="sec-head">
        <p className="kicker">side b · liner notes</p>
        <h2 id="lineup-title">the lineup</h2>
      </header>
      <ol className="members">
        {MEMBERS.map((m, i) => {
          const bio = BIOS[m.id]
          return (
            <li key={m.id} className="member reveal" style={{ '--c': m.color }}>
              <span className="m-num" aria-hidden="true">
                0{i + 1}
              </span>
              <div className="m-name">
                <span className="m-role">{m.role}</span>
                <h3>{m.name}</h3>
                <span className="m-jp" lang="ja">
                  {m.jp}
                </span>
              </div>
              <div className="m-text">
                {bio.text.map((p) => (
                  <p key={p.slice(0, 12)}>{p}</p>
                ))}
              </div>
              <dl className="m-facts">
                {bio.facts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
