import { BRIDGE, FRETS, NECK, NUT, fretX } from './geometry'

// Flat, inked silhouettes. Only the lower half of each body is in frame,
// like looking down at the guitar on your lap.
const BODIES = {
  lespaul:
    'M760 96 C752 40 840 6 950 16 C1060 26 1120 -8 1230 8 L1230 352 C1120 368 1070 336 960 344 C850 352 742 330 736 266 Z',
  pacifica:
    'M800 96 C776 34 836 12 866 62 C916 24 1030 22 1230 40 L1230 322 C1030 340 916 336 866 300 C836 348 776 326 800 266 Z',
  bass:
    'M712 96 C640 46 682 -6 772 34 C880 18 1020 26 1230 46 L1230 316 C1020 336 900 348 810 322 C744 352 690 322 724 266 Z',
  slab:
    'M790 96 C770 52 810 26 850 44 C930 18 1040 30 1230 36 L1230 326 C1040 334 930 344 850 318 C810 336 770 310 790 266 Z',
}

const INLAYS = [3, 5, 7, 9, 15, 17, 19]

export default function InstrumentArt({ gear, strings }) {
  const isBass = gear.body === 'bass'
  const pickups = isBass ? [940, 1046] : [928, 1044]
  const mid = (NECK.top + NECK.bottom) / 2
  return (
    <g className="art">
      {/* body; the Les Paul Custom gets its cream binding */}
      {gear.body === 'lespaul' ? (
        <>
          <path d={BODIES.lespaul} fill="none" stroke="#0b0a09" strokeWidth="20" strokeLinejoin="round" />
          <path d={BODIES.lespaul} fill="none" stroke="#efe6c8" strokeWidth="11" strokeLinejoin="round" />
          <path d={BODIES.lespaul} fill={gear.finish} />
        </>
      ) : (
        <path d={BODIES[gear.body]} fill={gear.finish} className="ink" />
      )}
      {gear.body === 'pacifica' && (
        <g opacity=".22" stroke="#e8b48a" strokeWidth="3" fill="none">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${880 + i * 50} 30 C ${910 + i * 50} 140, ${860 + i * 50} 220, ${900 + i * 50} 330`} />
          ))}
        </g>
      )}

      {/* headstock */}
      <path
        d={`M${NUT} ${NECK.top + 6} L40 ${NECK.top - 18} C18 ${NECK.top - 18} 8 ${mid} 18 ${NECK.bottom + 18} L${NUT} ${NECK.bottom - 6} Z`}
        fill={gear.body === 'bass' ? '#e9e4d4' : '#161616'}
        className="ink"
      />
      {strings.map((_, i) => (
        <circle key={i} cx={34 + i * 12} cy={i % 2 ? NECK.top - 4 : NECK.bottom + 4} r="7" fill={gear.hardware} className="ink thin" />
      ))}

      {/* neck + frets */}
      <rect x={NUT} y={NECK.top} width={fretX(FRETS) - NUT + 6} height={NECK.bottom - NECK.top} fill="#2a1c16" className="ink" />
      <rect x={NUT - 6} y={NECK.top} width="8" height={NECK.bottom - NECK.top} fill="#efe6c8" />
      {Array.from({ length: FRETS }, (_, i) => (
        <line key={i} x1={fretX(i + 1)} x2={fretX(i + 1)} y1={NECK.top + 2} y2={NECK.bottom - 2} stroke="#bdb6a4" strokeWidth="3" />
      ))}
      {INLAYS.map((n) => (
        <circle key={n} cx={(fretX(n - 1) + fretX(n)) / 2} cy={mid} r="6" fill="#efe6c8" opacity=".85" />
      ))}
      <circle cx={(fretX(11) + fretX(12)) / 2} cy={mid - 30} r="6" fill="#efe6c8" opacity=".85" />
      <circle cx={(fretX(11) + fretX(12)) / 2} cy={mid + 30} r="6" fill="#efe6c8" opacity=".85" />

      {/* pickups, bridge, knobs */}
      {pickups.map((x) => (
        <rect key={x} x={x - 26} y={NECK.top + 8} width="52" height={NECK.bottom - NECK.top - 16} rx="6" fill={isBass ? '#151515' : gear.body === 'lespaul' ? gear.hardware : '#151515'} className="ink thin" />
      ))}
      <rect x={BRIDGE - 8} y={NECK.top + 10} width="22" height={NECK.bottom - NECK.top - 20} fill={gear.hardware} className="ink thin" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={1150 - i * 46} cy={312 + (i % 2) * 14} r="13" fill={gear.hardware} className="ink thin" />
      ))}
    </g>
  )
}
