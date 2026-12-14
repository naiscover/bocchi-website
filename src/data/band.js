// Open strings, low to high, as MIDI note numbers.
const GUITAR = [40, 45, 50, 55, 59, 64]
const BASS = [28, 33, 38, 43]

// Fret per string, low E first; -1 = muted.
const POWER = [
  { name: 'E5', frets: [0, 2, 2, -1, -1, -1] },
  { name: 'G5', frets: [3, 5, 5, -1, -1, -1] },
  { name: 'A5', frets: [-1, 0, 2, 2, -1, -1] },
  { name: 'B5', frets: [-1, 2, 4, 4, -1, -1] },
  { name: 'C5', frets: [-1, 3, 5, 5, -1, -1] },
  { name: 'D5', frets: [-1, 5, 7, 7, -1, -1] },
  { name: 'F#5', frets: [2, 4, 4, -1, -1, -1] },
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0] },
]

const OPEN = [
  { name: 'G', frets: [3, 2, 0, 0, 0, 3] },
  { name: 'D', frets: [-1, -1, 0, 2, 3, 2] },
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0] },
  { name: 'C', frets: [-1, 3, 2, 0, 1, 0] },
  { name: 'Am', frets: [-1, 0, 2, 2, 1, 0] },
  { name: 'E', frets: [0, 2, 2, 1, 0, 0] },
  { name: 'A', frets: [-1, 0, 2, 2, 2, 0] },
  { name: 'Fmaj7', frets: [-1, -1, 3, 2, 1, 0] },
]

// Bass: number keys walk an E-minor pentatonic run (string, fret).
const BASS_RUN = [
  { name: 'E', at: [0, 0] },
  { name: 'G', at: [0, 3] },
  { name: 'A', at: [1, 0] },
  { name: 'B', at: [1, 2] },
  { name: 'D', at: [2, 0] },
  { name: 'E', at: [2, 2] },
  { name: 'G', at: [3, 0] },
  { name: 'A', at: [3, 2] },
]

export const MEMBERS = [
  {
    id: 'bocchi',
    name: 'Hitori Gotoh',
    nick: 'Bocchi',
    jp: '後藤ひとり',
    role: 'lead guitar',
    color: 'var(--pink)',
    kind: 'string',
    tone: 'dist',
    tuning: GUITAR,
    chords: POWER,
    gear: [
      {
        id: 'lespaul',
        label: "dad's Les Paul Custom",
        note: 'Gibson Les Paul Custom, borrowed from her father. Black, cream binding, gold hardware.',
        body: 'lespaul',
        finish: '#121212',
        hardware: '#d9b55a',
      },
      {
        id: 'pacifica',
        label: 'Yamaha Pacifica',
        note: 'Yamaha PACIFICA611, the guitar she buys for herself later in the story.',
        body: 'pacifica',
        finish: '#3b2a26',
        hardware: '#c9c9c4',
      },
    ],
  },
  {
    id: 'nijika',
    name: 'Nijika Ijichi',
    nick: 'Nijika',
    jp: '伊地知虹夏',
    role: 'drums',
    color: 'var(--yellow)',
    kind: 'drums',
    gear: [{ id: 'kit', label: 'her drum kit', note: 'A five-piece kit with hi-hat, crash and ride.' }],
  },
  {
    id: 'ryo',
    name: 'Ryo Yamada',
    nick: 'Ryo',
    jp: '山田リョウ',
    role: 'bass',
    color: 'var(--blue)',
    kind: 'string',
    tone: 'bass',
    tuning: BASS,
    run: BASS_RUN,
    gear: [
      {
        id: 'bass',
        label: 'four-string bass',
        note: 'Four strings in standard E–A–D–G tuning.',
        body: 'bass',
        finish: '#e9e4d4',
        hardware: '#c9c9c4',
      },
    ],
  },
  {
    id: 'kita',
    name: 'Ikuyo Kita',
    nick: 'Kita',
    jp: '喜多郁代',
    role: 'rhythm guitar · vocals',
    color: 'var(--red)',
    kind: 'string',
    tone: 'clean',
    tuning: GUITAR,
    chords: OPEN,
    gear: [
      {
        id: 'kita-gtr',
        label: 'her electric',
        note: 'Played clean through a chorus here, for strummed open chords.',
        body: 'slab',
        finish: '#d8433a',
        hardware: '#c9c9c4',
      },
    ],
  },
]
