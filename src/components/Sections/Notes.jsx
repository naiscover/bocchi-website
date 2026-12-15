export default function Notes() {
  return (
    <section id="notes" className="notes" aria-labelledby="notes-title">
      <header className="sec-head">
        <p className="kicker">side d · small print</p>
        <h2 id="notes-title">notes</h2>
      </header>
      <div className="notes-grid">
        <article className="note reveal">
          <h3>the show</h3>
          <p>
            <i>Bocchi the Rock!</i> started as a four-panel manga by Aki Hamaji, published by Houbunsha. CloverWorks
            adapted it into a twelve-episode anime directed by Keiichiro Saito, which aired from October to December
            2022.
          </p>
        </article>
        <article className="note reveal">
          <h3>how the room works</h3>
          <p>
            No samples. Guitar and bass strings are Karplus–Strong physical models: a burst of noise fed through a
            tuned delay line that loses a little energy every cycle, like a real string. Bocchi’s goes through a
            soft-clipping amp, Kita’s through a chorus, Ryo’s through a warm low-pass. Nijika’s kit is synthesized
            from sine sweeps, filtered noise and six detuned square waves per cymbal.
          </p>
        </article>
        <article className="note reveal">
          <h3>gear sources</h3>
          <p>
            Hitori’s Les Paul Custom and Yamaha PACIFICA611 come from Yamaha’s collaboration pages. Kita’s
            Pelham Blue Les Paul Junior DC and Ryo’s Precision Bass are how Japanese gear guides identify them
            from the anime; Ryo’s cream body and mint guard follow her official figure. The body outlines are
            traced from photos and built in 3D at real size, in inches, with the neck widened a little so single
            strings stay clickable. Nijika’s kit is a generic five-piece, also built in 3D.
          </p>
        </article>
      </div>
    </section>
  )
}
