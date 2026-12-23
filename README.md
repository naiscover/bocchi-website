# kessoku band — rehearsal room

A fan-made website for *Bocchi the Rock!* (ぼっち・ざ・ろっく!) where you can play the band's instruments in 3D.

**[Open the site](https://naiscover.github.io/bocchi-website/)**

## sections

- **play** — the rehearsal room: all four members' instruments, playable with a mouse, touch or keyboard. Nijika can keep a beat behind you, with a choice of feel and tempo.
- **lineup** — who's who in the band.
- **setlist** — the fourteen songs on their debut album, each with a YouTube search link.
- **notes** — about the show, how the sound works, and where the gear details come from.

## the instruments

| member | plays | sound |
| --- | --- | --- |
| Bocchi | Gibson Les Paul Custom or Yamaha Pacifica | overdriven |
| Nijika | five-piece drum kit | synthesized |
| Ryo | Fender Precision Bass | warm and round |
| Kita | Gibson Les Paul Junior DC | clean, with chorus |

The guitars and bass are modelled in inches from traced body outlines. Nothing is sampled: strings are Karplus–Strong models and the drums are synthesized, all live with the Web Audio API.

## controls

| | mouse or touch | keyboard |
| --- | --- | --- |
| guitars | click a string to fret a note, drag across the strings over the body to strum | `1`–`8` pick a chord, `space` or `↓` strums down, `↑` strums up |
| bass | same as the guitars | `1`–`8` walk a run, `space` plays the low E |
| drums | click a drum or cymbal; the rim plays softer | `space` kick, `F` snare, `J` hi-hat, `U` open hat, `R` `T` toms, `G` floor tom, `E` crash, `I` ride |

`←` and `→` switch member. Right-click a guitar or the bass to choke the strings.

## running it

```sh
npm install
npm run dev
```

Every push to `main` builds the site and deploys it to GitHub Pages.

Built with Vite, React, three.js, GSAP and Lenis.

## credits

Fan-made. Not affiliated with Houbunsha, Aniplex or CloverWorks. *Bocchi the Rock!* is by Aki Hamaji.

No official art or audio is used: every drawing, model and sound is made in code. Instrument names belong to their makers.
