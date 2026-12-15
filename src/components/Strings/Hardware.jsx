import { stringY } from './models'

const INK = '#0b0a09'
const S = 0.045 // thin ink line, inches

/** Pole pieces: one per string, sitting under it. */
function Poles({ m, x, r = 0.09, fill = '#9b9b96', per = 1 }) {
  const out = []
  for (let i = 0; i < m.strings; i++) {
    const y = stringY(m, i, x)
    for (let k = 0; k < per; k++) {
      const dy = per === 1 ? 0 : (k - 0.5) * 0.22
      out.push(<circle key={`${i}-${k}`} cx={x} cy={y + dy} r={r} fill={fill} stroke={INK} strokeWidth={0.02} />)
    }
  }
  return out
}

function Humbucker({ m, x, cover, hw }) {
  const w = 1.5
  const h = 3.15
  if (cover === 'gold') {
    return (
      <g>
        <rect x={x - w / 2 - 0.16} y={-h / 2 - 0.3} width={w + 0.32} height={h + 0.6} rx={0.22} fill="#efe6c8" stroke={INK} strokeWidth={S} />
        <rect x={x - w / 2} y={-h / 2} width={w} height={h} rx={0.12} fill={hw} stroke={INK} strokeWidth={S} />
        <rect x={x - w / 2 + 0.08} y={-h / 2 + 0.08} width={w - 0.16} height={h * 0.18} rx={0.08} fill="#fff" opacity=".28" />
        <Poles m={m} x={x - 0.33} r={0.085} fill="#b89235" />
      </g>
    )
  }
  return (
    <g>
      <rect x={x - w / 2 - 0.12} y={-h / 2 - 0.22} width={w + 0.24} height={h + 0.44} rx={0.2} fill="#1b1a19" stroke={INK} strokeWidth={S} />
      <rect x={x - w / 2} y={-h / 2} width={w / 2 - 0.03} height={h} rx={0.1} fill="#101010" stroke="#2c2c2c" strokeWidth={0.03} />
      <rect x={x + 0.03} y={-h / 2} width={w / 2 - 0.03} height={h} rx={0.1} fill="#101010" stroke="#2c2c2c" strokeWidth={0.03} />
      <Poles m={m} x={x - w / 4} r={0.085} />
      <Poles m={m} x={x + w / 4} r={0.085} />
    </g>
  )
}

function P90({ m, x, cover }) {
  const w = 1.4
  const h = 3.4
  const fill = '#141414'
  return (
    <g>
      {cover === 'dogear' && (
        <path
          d={`M${x - 0.55} ${-h / 2 - 0.15} L${x - 0.35} ${-h / 2 - 0.75} L${x + 0.35} ${-h / 2 - 0.75} L${x + 0.55} ${-h / 2 - 0.15} Z M${x - 0.55} ${h / 2 + 0.15} L${x - 0.35} ${h / 2 + 0.75} L${x + 0.35} ${h / 2 + 0.75} L${x + 0.55} ${h / 2 + 0.15} Z`}
          fill={fill}
          stroke={INK}
          strokeWidth={S}
        />
      )}
      <rect x={x - w / 2} y={-h / 2} width={w} height={h} rx={0.22} fill={fill} stroke={INK} strokeWidth={S} />
      <rect x={x - w / 2 + 0.1} y={-h / 2 + 0.1} width={w - 0.2} height={0.45} rx={0.15} fill="#fff" opacity=".08" />
      <Poles m={m} x={x} r={0.1} fill="#bdbdb8" />
    </g>
  )
}

function PSplit({ m, x }) {
  // Two staggered coils, each under two strings, two poles per string.
  const half = (lo, dx) => {
    const ys = [stringY(m, lo, x + dx), stringY(m, lo + 1, x + dx)]
    const top = Math.min(...ys) - 0.55
    const bottom = Math.max(...ys) + 0.55
    return (
      <g key={lo}>
        <rect x={x + dx - 0.48} y={top} width={0.96} height={bottom - top} rx={0.18} fill="#151515" stroke={INK} strokeWidth={S} />
        {ys.map((y, k) => (
          <g key={k}>
            <circle cx={x + dx} cy={y - 0.13} r={0.075} fill="#9b9b96" />
            <circle cx={x + dx} cy={y + 0.13} r={0.075} fill="#9b9b96" />
          </g>
        ))}
      </g>
    )
  }
  return (
    <g>
      {half(0, -0.35)}
      {half(2, 0.35)}
    </g>
  )
}

export function Pickup({ m, p }) {
  if (p.type === 'hb') return <Humbucker m={m} x={p.x} cover={p.cover} hw={m.hardware} />
  if (p.type === 'p90') return <P90 m={m} x={p.x} cover={p.cover} />
  return <PSplit m={m} x={p.x} />
}

/** Bridges and tailpieces, with one saddle per string. */
export function Bridge({ m, b }) {
  const hw = m.hardware
  const y0 = stringY(m, m.strings - 1, b.x) - 0.45
  const y1 = stringY(m, 0, b.x) + 0.45
  const saddles = Array.from({ length: m.strings }, (_, i) => stringY(m, i, b.x))
  const stud = (y) => <circle cx={b.x} cy={y} r={0.2} fill={hw} stroke={INK} strokeWidth={S} />

  if (b.type === 'tom' || b.type === 'wrap' || b.type === 'stopbar') {
    const thick = b.type === 'tom' ? 0.42 : 0.5
    return (
      <g>
        <rect x={b.x - thick / 2} y={y0 - 0.1} width={thick} height={y1 - y0 + 0.2} rx={thick / 2} fill={hw} stroke={INK} strokeWidth={S} />
        {b.type !== 'stopbar' &&
          saddles.map((y, i) => <rect key={i} x={b.x - 0.13} y={y - 0.11} width={0.26} height={0.22} rx={0.04} fill="#fff" opacity=".45" />)}
        {stud(y0 - 0.12)}
        {stud(y1 + 0.12)}
      </g>
    )
  }
  if (b.type === 'trem') {
    return (
      <g>
        <rect x={b.x - 0.55} y={y0 - 0.35} width={1.6} height={y1 - y0 + 0.7} rx={0.12} fill={hw} stroke={INK} strokeWidth={S} />
        {saddles.map((y, i) => (
          <rect key={i} x={b.x - 0.25} y={y - 0.16} width={0.5} height={0.32} rx={0.06} fill="#e6e6e2" stroke={INK} strokeWidth={0.02} />
        ))}
        {[-1, 1].map((s) => [0.15, 0.75].map((dx) => <circle key={`${s}${dx}`} cx={b.x + dx} cy={s < 0 ? y0 - 0.15 : y1 + 0.15} r={0.07} fill="#888" />))}
      </g>
    )
  }
  // bass: a bent-steel plate with four barrel saddles
  return (
    <g>
      <rect x={b.x - 0.5} y={y0 - 0.25} width={1.85} height={y1 - y0 + 0.5} rx={0.1} fill={hw} stroke={INK} strokeWidth={S} />
      {saddles.map((y, i) => (
        <rect key={i} x={b.x - 0.32} y={y - 0.2} width={0.62} height={0.4} rx={0.18} fill="#e6e6e2" stroke={INK} strokeWidth={0.02} />
      ))}
    </g>
  )
}

export function Knobs({ m }) {
  const { style, at, plate } = m.knobs
  return (
    <g>
      {plate &&
        (() => {
          // a long chrome plate lying along the line through the knobs
          const [[ax, ay], [bx, by]] = at
          const len = Math.hypot(bx - ax, by - ay)
          const deg = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
          return (
            <rect
              x={ax - 0.85}
              y={ay - 0.6}
              width={len + 1.7}
              height={1.2}
              rx={0.6}
              transform={`rotate(${deg} ${ax} ${ay})`}
              fill={m.hardware}
              stroke={INK}
              strokeWidth={S}
            />
          )
        })()}
      {at.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={0.42} fill={style === 'tophat' ? '#151515' : style === 'tophat-black' ? '#151515' : style === 'fender' ? '#1a1a1a' : m.hardware} stroke={INK} strokeWidth={S} />
          <circle cx={x} cy={y} r={0.36} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth={0.06} strokeDasharray="0.06 0.06" />
          {style === 'tophat' && <circle cx={x} cy={y} r={0.2} fill={m.hardware} />}
          {style === 'tophat-black' && <circle cx={x} cy={y} r={0.2} fill="#c9c9c4" />}
          {style === 'dome' && <circle cx={x - 0.1} cy={y - 0.1} r={0.12} fill="#fff" opacity=".5" />}
        </g>
      ))}
    </g>
  )
}

export function Toggle({ m }) {
  if (!m.toggle) return null
  const [x, y] = m.toggle
  return (
    <g>
      <circle cx={x} cy={y} r={0.5} fill="#efe6c8" stroke={INK} strokeWidth={S} opacity={m.finish === 'custom' ? 1 : 0} />
      <circle cx={x} cy={y} r={0.24} fill={m.hardware} stroke={INK} strokeWidth={S} />
      <circle cx={x - 0.1} cy={y + 0.05} r={0.13} fill="#efe6c8" stroke={INK} strokeWidth={0.02} />
    </g>
  )
}
