// A real CSS 3D cube, after the two hair clips Hitori always wears.
const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom']

export default function Cube({ color, size }) {
  return (
    <div className="cube-wrap" style={{ '--size': `${size}px`, '--c': color }}>
      <div className="cube">
        {FACES.map((f) => (
          <span key={f} className={`face ${f}`} />
        ))}
      </div>
    </div>
  )
}
