import { ALBUM } from '../../data/content'

const search = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`結束バンド ${q}`)}`

export default function Setlist() {
  return (
    <section id="setlist" className="setlist" aria-labelledby="setlist-title">
      <header className="sec-head">
        <p className="kicker">side c · tonight</p>
        <h2 id="setlist-title">the setlist</h2>
        <p className="sec-lede">
          Their debut album, <span lang="ja">{ALBUM.title}</span>, released {ALBUM.released}. Fourteen songs, taped
          to the monitor wedge.
        </p>
      </header>
      <div className="setlist-paper reveal">
        <span className="tape tape-s" aria-hidden="true" />
        <ol>
          {ALBUM.tracks.map(([jp, en, tag], i) => (
            <li key={jp}>
              <span className="t-no">{String(i + 1).padStart(2, '0')}</span>
              <span className="t-jp" lang="ja">
                {jp}
              </span>
              <span className="t-en">
                {en !== jp && en}
                {tag && <em>{tag}</em>}
              </span>
              <a className="t-go" href={search(jp)} target="_blank" rel="noreferrer" aria-label={`Find ${en} on YouTube`}>
                listen ↗
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
