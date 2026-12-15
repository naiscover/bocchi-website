import { Bridge, Knobs, Pickup, Toggle } from './Hardware'
import Headstock from './Headstock'
import { boardHalf, bodyTransform, fretX } from './models'

const INK = '#0b0a09'
const DOTS = [3, 5, 7, 9, 15, 17, 19, 21]

function Finish({ id, m }) {
  if (m.finish === 'custom')
    return (
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a2a2a" />
        <stop offset=".45" stopColor="#0e0e0e" />
        <stop offset="1" stopColor="#060606" />
      </linearGradient>
    )
  if (m.finish === 'flame')
    return (
      <radialGradient id={id} cx=".55" cy=".5" r=".6">
        <stop offset="0" stopColor="#8a4a26" />
        <stop offset=".6" stopColor="#5a2c17" />
        <stop offset="1" stopColor="#1c0d07" />
      </radialGradient>
    )
  if (m.finish === 'pelham')
    return (
      <linearGradient id={id} x1="0" y1="0" x2=".3" y2="1">
        <stop offset="0" stopColor="#8db9d2" />
        <stop offset=".35" stopColor="#5a90b1" />
        <stop offset="1" stopColor="#3b6a8a" />
      </linearGradient>
    )
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f7f5ee" />
      <stop offset="1" stopColor="#d8d3c5" />
    </linearGradient>
  )
}

function Body({ id, m }) {
  const t = bodyTransform(m)
  return (
    <g>
      <clipPath id={`${id}-clip`}>
        <path d={m.body} transform={t} />
      </clipPath>
      {m.binding && (
        <>
          <path d={m.body} transform={t} fill="none" stroke={INK} strokeWidth={0.46} strokeLinejoin="round" />
          <path d={m.body} transform={t} fill="none" stroke="#e9dfc0" strokeWidth={0.3} strokeLinejoin="round" />
        </>
      )}
      <path d={m.body} transform={t} fill={`url(#${id}-fin)`} stroke={m.binding ? 'none' : INK} strokeWidth={0.07} />
      <g clipPath={`url(#${id}-clip)`}>
        {m.finish === 'flame' &&
          Array.from({ length: 34 }, (_, k) => {
            const x = m.bodyX - 2 + k * 0.52
            return (
              <path
                key={k}
                d={`M${x} -7 C${x + 0.5} -3, ${x - 0.45} 2, ${x + 0.25} 7`}
                stroke={k % 3 ? '#f0b072' : '#2a120a'}
                strokeOpacity={k % 3 ? 0.16 : 0.22}
                strokeWidth={0.22 + (k % 4) * 0.05}
                fill="none"
              />
            )
          })}
        {/* gloss: a soft window reflection along the upper edge */}
        <path
          d={`M${m.bodyX - 2} -6.2 C${m.bodyX + 4} -5.2 ${m.bodyX + 11} -5.6 ${m.bodyX + 19} -4.4 L${m.bodyX + 19} -3.4 C${m.bodyX + 11} -4.6 ${m.bodyX + 4} -4.2 ${m.bodyX - 2} -5.2 Z`}
          fill="#fff"
          opacity={m.finish === 'white' ? 0.5 : 0.12}
        />
      </g>
    </g>
  )
}

function Neck({ m }) {
  const { board } = m
  const top = (x) => -boardHalf(m, x)
  const end = m.fbEnd
  const mid = (n) => (fretX(m, n - 1) + fretX(m, n)) / 2
  return (
    <g>
      <path
        d={`M0 ${top(0)} L${end} ${top(end)} L${end} ${-top(end)} L0 ${-top(0)} Z`}
        fill={board.color}
        stroke={INK}
        strokeWidth={0.06}
      />
      {board.binding && (
        <g stroke="#e9dfc0" strokeWidth={0.07}>
          <line x1={0} y1={top(0) + 0.04} x2={end} y2={top(end) + 0.04} />
          <line x1={0} y1={-top(0) - 0.04} x2={end} y2={-top(end) - 0.04} />
        </g>
      )}
      {Array.from({ length: m.frets }, (_, k) => {
        const x = fretX(m, k + 1)
        return <line key={k} x1={x} x2={x} y1={top(x) + 0.03} y2={-top(x) - 0.03} stroke="#cfcabd" strokeWidth={0.07} />
      })}
      {board.inlay === 'block'
        ? [3, 5, 7, 9, 12, 15, 17, 19, 21].map((n) => {
            const a = fretX(m, n - 1)
            const b = fretX(m, n)
            const w = (b - a) * 0.5
            const h = boardHalf(m, mid(n)) * 1.5
            return <rect key={n} x={mid(n) - w / 2} y={-h / 2} width={w} height={h} fill="#ece6d8" opacity=".92" />
          })
        : DOTS.map((n) => <circle key={n} cx={mid(n)} cy={0} r={0.15} fill="#ece6d8" />).concat(
            [-1, 1].map((s) => <circle key={`12${s}`} cx={mid(12)} cy={s * boardHalf(m, mid(12)) * 0.5} r={0.15} fill="#ece6d8" />),
          )}
      {/* nut */}
      <rect x={-0.2} y={top(0) - 0.02} width={0.2} height={-top(0) * 2 + 0.04} fill="#efe8d4" stroke={INK} strokeWidth={0.03} />
    </g>
  )
}

function Pickguard({ m }) {
  const g = m.pickguard
  if (!g) return null
  return (
    <g>
      <path d={g.path} fill={g.color} stroke={g.edge} strokeWidth={g.bevel ?? 0.07} strokeLinejoin="round" />
      {g.tort && <path d={g.path} fill="url(#tort)" opacity=".8" />}
      <path d={g.path} fill="none" stroke={INK} strokeWidth={0.035} />
    </g>
  )
}

export default function InstrumentArt({ id, m }) {
  return (
    <g className="art">
      <defs>
        <Finish id={`${id}-fin`} m={m} />
        <pattern id="tort" width="1.6" height="1.1" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <rect width="1.6" height="1.1" fill="#6a2a14" />
          <ellipse cx=".35" cy=".25" rx=".32" ry=".09" fill="#2a0d05" opacity=".85" />
          <ellipse cx="1.15" cy=".7" rx=".38" ry=".12" fill="#1c0803" opacity=".7" />
          <ellipse cx="1.3" cy=".2" rx=".16" ry=".06" fill="#3a1407" />
          <ellipse cx=".55" cy=".85" rx=".22" ry=".07" fill="#97461d" opacity=".8" />
          <ellipse cx=".9" cy=".45" rx=".12" ry=".05" fill="#b0592a" opacity=".6" />
        </pattern>
      </defs>
      <Body id={id} m={m} />
      <Pickguard m={m} />
      <Headstock m={m} />
      <Neck m={m} />
      {m.pickups.map((p) => (
        <Pickup key={p.x} m={m} p={p} />
      ))}
      <Bridge m={m} b={m.bridge} />
      {m.tailpiece && <Bridge m={m} b={m.tailpiece} />}
      <Knobs m={m} />
      <Toggle m={m} />
    </g>
  )
}
