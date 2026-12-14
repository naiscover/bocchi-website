const INK = '#0b0a09'

const HEAD_FILL = { custom: '#0e0e0e', pelham: '#141414', flame: '#d9b47a', white: '#e2c48a' }

function Button({ x, y, side, kind, hw, reach }) {
  // Tuner button, sticking out past the headstock edge.
  const by = y + side * reach
  if (kind === 'keystone')
    return <path d={`M${x - 0.3} ${by - 0.28} L${x + 0.3} ${by - 0.28} L${x + 0.22} ${by + 0.32} L${x - 0.22} ${by + 0.32} Z`} fill={hw} stroke={INK} strokeWidth={0.04} />
  if (kind === 'tulip') return <ellipse cx={x} cy={by} rx={0.24} ry={0.34} fill="#f1ead6" stroke={INK} strokeWidth={0.04} />
  if (kind === 'bass')
    return <rect x={x - 0.42} y={by - 0.38} width={0.84} height={0.76} rx={0.34} fill={hw} stroke={INK} strokeWidth={0.04} />
  return <circle cx={x} cy={by} r={0.27} fill={hw} stroke={INK} strokeWidth={0.04} />
}

export default function Headstock({ m }) {
  const h = m.head
  const scale = h.scale ?? 1
  const fill = HEAD_FILL[m.finish]
  const reach = h.reach ?? 0.95
  const posts = Array.from({ length: m.strings }, (_, i) => h.posts(i))
  return (
    <g>
      {/* shafts and buttons first: they sit behind the headstock face */}
      {posts.map((p, i) => (
        <g key={i}>
          <rect x={p.x - 0.07} y={Math.min(p.y, p.y + p.side * reach)} width={0.14} height={reach} fill={m.hardware} stroke={INK} strokeWidth={0.03} />
          <Button {...p} kind={h.tuner} hw={m.hardware} reach={reach} />
        </g>
      ))}
      <path d={h.path} transform={`scale(${scale})`} fill={fill} stroke={INK} strokeWidth={0.07 / scale} />
      {m.binding && <path d={h.path} transform="scale(.94)" fill="none" stroke="#e9dfc0" strokeWidth={0.08} />}
      {h.inlay === 'diamond' && (
        <path d="M-5.9 0 L-5 -.55 L-4.55 0 L-5 .55 Z M-4.45 0 L-4 -.55 L-3.1 0 L-4 .55 Z" fill="#ece6d8" opacity=".9" />
      )}
      {posts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={0.24} fill={m.hardware} stroke={INK} strokeWidth={0.04} />
          <circle cx={p.x} cy={p.y} r={0.1} fill="#7a7a74" />
        </g>
      ))}
    </g>
  )
}
